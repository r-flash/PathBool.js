/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { QuadTree } from "./QuadTree";
import { assertCondition, assertDefined, assertEqual } from "./assert";
import {
    ANGLE_MIN_DIFF,
    DEV_ASSERTS,
    EPS,
    Epsilons,
    epsilonsForExtent,
} from "./config";
import { parameterTolerance } from "./intersections/parameter-tolerance";
import { pathCubicSegmentSelfIntersection } from "./intersections/path-cubic-segment-self-intersection";
import {
    pathSegmentIntersection,
    segmentsEqual,
} from "./intersections/path-segment";
import {
    AABB,
    boundingBoxAroundPoint,
    boundingBoxMaxExtent,
    expandBoundingBox,
    mergeBoundingBoxes,
} from "./primitives/AABB";
import { Path } from "./primitives/Path";
import {
    getEndPoint,
    translateSegment,
    isPointSegment,
    getStartPoint,
    PathSegment,
    isNearlyLinearSegment,
    lineariseDegenerateSegment,
    pathSegmentBoundingBox,
    pathSegmentTangentAtInto,
    reversePathSegment,
    samplePathSegmentAt,
    samplePathSegmentAtInto,
    splitCubicSegmentAt,
    splitSegmentAt,
} from "./primitives/PathSegment";
import { createVector, Vector, vectorsEqual } from "./primitives/Vector";
import { segmentArea } from "./primitives/segment-area";
import { countIf, memoizeWeak } from "./util/generic";
import { map } from "./util/iterators";
import { bezierExtrema, linMap, TAU } from "./util/math";
import { orientation } from "./util/orientation";

const INTERSECTION_TREE_DEPTH = 8;
const POINT_TREE_DEPTH = 8;

export enum PathBooleanOperation {
    Union,
    Difference,
    Intersection,
    Exclusion,
    Division,
    Fracture,
}

export enum FillRule {
    NonZero,
    EvenOdd,
}

type InputEdge = {
    seg: PathSegment;
    input: number;
};

type MajorGraphEdge = {
    seg: PathSegment;
    incidentVertices: [MajorGraphVertex, MajorGraphVertex];
    directionFlag: boolean;
    windings: number[];
    twin: MajorGraphEdge | null;
};

type MajorGraphVertex = {
    point: Vector;
    outgoingEdges: MajorGraphEdge[];
};

type MajorGraph = {
    edges: MajorGraphEdge[];
    vertices: MajorGraphVertex[];
};

type MinorGraphEdge = {
    segments: PathSegment[];
    incidentVertices: [MinorGraphVertex, MinorGraphVertex];
    windings: number[];
    twin: MinorGraphEdge | null;
    indexInVertex?: number;
};

type MinorGraphVertex = {
    outgoingEdges: MinorGraphEdge[];
};

type MinorGraphCycle = {
    segments: PathSegment[];
    windings: number[];
};

type MinorGraph = {
    edges: MinorGraphEdge[];
    vertices: MinorGraphVertex[];
    cycles: MinorGraphCycle[];
};

type DualGraphHalfEdge = {
    segments: PathSegment[];
    incidentVertex: DualGraphVertex;
    directionFlag: boolean;
    windings: number[];
    twin: DualGraphHalfEdge | null;
};

type DualGraphVertex = {
    incidentEdges: DualGraphHalfEdge[];
    flags: boolean[];
};

type DualGraphComponent = {
    edges: DualGraphHalfEdge[];
    vertices: DualGraphVertex[];
    outerFace: DualGraphVertex | null;
};

type NestingTree = {
    component: DualGraphComponent;
    outgoingEdges: Map<DualGraphVertex, NestingTree[]>;
};

function assertMajorGraphInvariants(graph: MajorGraph) {
    if (!DEV_ASSERTS) return;
    for (const vertex of graph.vertices) {
        assertCondition(
            vertex.outgoingEdges.length > 0,
            "Vertex has no outgoing edges.",
        );
    }
    for (const edge of graph.edges) {
        assertDefined(edge.twin, "Edge doesn't have a twin.");
        assertCondition(
            edge.twin.twin === edge,
            "Edge twin relationship is broken.",
        );
        const [v0, v1] = edge.incidentVertices;
        assertCondition(
            v0.outgoingEdges.includes(edge),
            "Edge missing from incident vertex outgoing edges.",
        );
        assertCondition(
            v1.outgoingEdges.includes(edge.twin),
            "Twin edge missing from incident vertex outgoing edges.",
        );
    }
}

function assertMinorGraphInvariants(graph: MinorGraph) {
    if (!DEV_ASSERTS) return;
    for (const vertex of graph.vertices) {
        assertCondition(
            vertex.outgoingEdges.length > 0,
            "Minor vertex has no outgoing edges.",
        );
    }
    for (const edge of graph.edges) {
        assertDefined(edge.twin, "Minor edge doesn't have a twin.");
        assertCondition(
            edge.twin.twin === edge,
            "Minor edge twin relationship is broken.",
        );
        const [v0, v1] = edge.incidentVertices;
        assertCondition(
            v0.outgoingEdges.includes(edge),
            "Minor edge missing from incident vertex outgoing edges.",
        );
        assertCondition(
            v1.outgoingEdges.includes(edge.twin),
            "Minor twin edge missing from incident vertex outgoing edges.",
        );
    }
}

function assertDualGraphInvariants(components: DualGraphComponent[]) {
    if (!DEV_ASSERTS) return;
    for (const component of components) {
        for (const vertex of component.vertices) {
            assertCondition(
                vertex.incidentEdges.length > 0,
                "Dual graph vertex has no incident edges.",
            );
        }
        for (const edge of component.edges) {
            assertDefined(edge.twin, "Dual edge doesn't have a twin.");
            assertCondition(
                edge.twin.twin === edge,
                "Dual edge twin relationship is broken.",
            );
            assertCondition(
                edge.incidentVertex.incidentEdges.includes(edge),
                "Dual edge missing from incident vertex edges.",
            );
        }
    }
}

function withEndpoints(
    seg: PathSegment,
    start: Vector,
    end: Vector,
): PathSegment {
    const copy = seg.slice() as PathSegment;
    copy[1] = start;
    copy[copy.length - 1] = end;
    return copy;
}

// Endpoint coincidence belongs to input normalization, before intersections.
// Snapping already-split edges can create new crossings without splitting them.
function normalizeInputEndpoints(
    edges: InputEdge[],
    eps: Epsilons,
    extent: number,
) {
    const radii = new Map<number, Map<number, number>>();
    const radius = (p: Vector) => radii.get(p[0])?.get(p[1]) ?? eps.point;
    const roundoff = 64 * Number.EPSILON * extent;
    for (const { seg } of edges) {
        const a = getStartPoint(seg),
            b = getEndPoint(seg);
        const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
        // Retain deliberately short input edges; numerical copies of one
        // endpoint must not reduce the entire neighborhood to a zero radius.
        if (length <= roundoff) continue;
        for (const p of [a, b]) {
            let column = radii.get(p[0]);
            if (!column) radii.set(p[0], (column = new Map()));
            column.set(p[1], Math.min(radius(p), length / 2));
        }
    }
    let bounds: AABB | null = null;
    for (const { seg } of edges)
        for (const p of [getStartPoint(seg), getEndPoint(seg)])
            bounds = mergeBoundingBoxes(
                bounds,
                boundingBoxAroundPoint(p, eps.point),
            );
    if (!bounds) return;
    type Point = { point: Vector; radius: number };
    const tree = new QuadTree<Point>(bounds, POINT_TREE_DEPTH);
    const representatives = new WeakMap<Vector, Vector>();
    const order = (a: Vector, b: Vector) => a[0] - b[0] || a[1] - b[1];
    // Prefer original incoming endpoints when a path stores the same join
    // with slightly different coordinates on its two incident segments.
    const points = [
        ...edges.map(({ seg }) => getEndPoint(seg)).sort(order),
        ...edges.map(({ seg }) => getStartPoint(seg)).sort(order),
    ];
    for (const point of points) {
        let closest: Point | undefined,
            distance = radius(point);
        for (const p of tree.find(boundingBoxAroundPoint(point, distance))) {
            const d = Math.hypot(point[0] - p.point[0], point[1] - p.point[1]);
            if (d === 0 || d < Math.min(distance, p.radius)) {
                closest = p;
                distance = d;
            }
        }
        if (!closest) {
            closest = { point, radius: radius(point) };
            tree.insert(boundingBoxAroundPoint(point, 0), closest);
        } else closest.radius = Math.min(closest.radius, radius(point));
        representatives.set(point, closest.point);
    }
    for (const edge of edges) {
        edge.seg = withEndpoints(
            edge.seg,
            representatives.get(getStartPoint(edge.seg))!,
            representatives.get(getEndPoint(edge.seg))!,
        );
    }
}

// A collinear Bezier can overshoot and retrace its chord. Split at its
// derivative extrema before representing each monotone traversal as a line;
// coincident-edge winding accumulation then cancels the retraced runs.
function splitLinearBeziers(edges: InputEdge[]) {
    const count = edges.length;
    for (let i = 0; i < count; i++) {
        const edge = edges[i],
            seg = edge.seg;
        if (seg[0] !== "C" && seg[0] !== "Q") continue;
        const start = getStartPoint(seg),
            end = getEndPoint(seg);
        if (vectorsEqual(start, end)) continue;
        const points = seg.slice(1) as Vector[];
        if (!points.every((p) => orientation(start, end, p) === 0)) continue;
        const axis =
            Math.abs(end[0] - start[0]) >= Math.abs(end[1] - start[1]) ? 0 : 1;
        const values = points.map((p) => p[axis] - start[axis]);
        const scale = Math.max(...values.map(Math.abs));
        const cuts = [...new Set(bezierExtrema(values.map((v) => v / scale)))];
        const vertices = [
            start,
            ...cuts.map((t) => samplePathSegmentAt(seg, t)),
            end,
        ];
        for (let j = 1; j < vertices.length; j++) {
            const child: InputEdge = {
                seg: ["L", vertices[j - 1], vertices[j]],
                input: edge.input,
            };
            if (j === 1) edges[i] = child;
            else edges.push(child);
        }
    }
}

function splitAtSelfIntersections(edges: InputEdge[]) {
    // A non-collinear cubic has at most one isolated self-intersection.
    // Its children cannot introduce another one. Rechecking appended children
    // rediscovered rounded endpoint contacts and grew the edge array forever.
    const originalCount = edges.length;
    for (let i = 0; i < originalCount; i++) {
        const edge = edges[i];
        if (edge.seg[0] !== "C") continue;
        const intersection = pathCubicSegmentSelfIntersection(edge.seg);
        if (!intersection) continue;
        let segment = edge.seg;
        let previous = 0;
        const children: (typeof segment)[] = [];
        for (const t of intersection) {
            if (t <= previous || t >= 1) continue;
            const [first, rest] = splitCubicSegmentAt(
                segment,
                (t - previous) / (1 - previous),
            );
            children.push(first);
            segment = rest;
            previous = t;
        }
        if (!children.length) continue;
        children.push(segment);
        // Both parameter values describe one self-intersection. Keep one
        // shared endpoint instead of relying on a later proximity snap.
        const point = children[0][4];
        for (let j = 0; j < children.length - 1; j++) {
            children[j][4] = point;
            children[j + 1][1] = point;
        }
        edge.seg = children[0];
        for (const seg of children.slice(1))
            edges.push({ seg, input: edge.input });
    }
}

// Each cut on either curve references the same event. Joining events updates
// the vertex used by every incident segment.
type IntersectionEvent = {
    point: Vector;
    endpoint: boolean;
    parent?: IntersectionEvent;
    rank: number;
};
function eventRoot(event: IntersectionEvent): IntersectionEvent {
    let root = event;
    while (root.parent) root = root.parent;
    while (event.parent) {
        const next = event.parent;
        event.parent = root;
        event = next;
    }
    return root;
}

const before = (a: Vector, b: Vector) =>
    a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

// Prefer an input endpoint as the shared vertex. Coordinate order breaks ties
// independently of the order in which the incident edges were intersected.
function joinEvents(a: IntersectionEvent, b: IntersectionEvent) {
    a = eventRoot(a);
    b = eventRoot(b);
    if (a === b) return;
    if (a.rank < b.rank) [a, b] = [b, a];
    b.parent = a;
    if (a.rank === b.rank) a.rank++;
    if (
        (b.endpoint && !a.endpoint) ||
        (b.endpoint === a.endpoint && before(b.point, a.point))
    ) {
        a.point = b.point;
        a.endpoint = b.endpoint;
    }
}

function splitAtIntersections(edges: InputEdge[], eps: Epsilons) {
    // Broad-phase bounds cover the same endpoint tolerance as the narrow phase.
    const boxes = edges.map(({ seg }) => {
        const box = pathSegmentBoundingBox(seg);
        return expandBoundingBox(
            box,
            eps.point + eps.param * boundingBoxMaxExtent(box),
        );
    });
    const totalBoundingBox = boxes.reduce<AABB | null>(
        mergeBoundingBoxes,
        null,
    );
    if (!totalBoundingBox) return [];

    const edgeTree = new QuadTree<number>(
        totalBoundingBox,
        INTERSECTION_TREE_DEPTH,
    );

    const endpointEvents = new Map<string, IntersectionEvent>();
    const endpoint = (point: Vector) => {
        const key = JSON.stringify(point);
        let event = endpointEvents.get(key);
        if (!event) {
            event = { point, endpoint: true, rank: 0 };
            endpointEvents.set(key, event);
        }
        return event;
    };
    const ends = edges.map(({ seg }) => [
        endpoint(getStartPoint(seg)),
        endpoint(getEndPoint(seg)),
    ]);
    type Split = { t: number; resolved: boolean; event: IntersectionEvent };
    const splitsPerEdge: Split[][] = edges.map(() => []);

    for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        const candidates = edgeTree.find(boxes[i]);
        for (const j of candidates) {
            const candidate = edges[j];
            const intersection = pathSegmentIntersection(
                edge.seg,
                candidate.seg,
                eps,
            );
            const resolved = edge.seg[0] !== "A" && candidate.seg[0] !== "A";
            for (const [t0, t1] of intersection) {
                const p = samplePathSegmentAt(
                    edge.seg,
                    Math.max(0, Math.min(1, t0)),
                );
                const q = samplePathSegmentAt(
                    candidate.seg,
                    Math.max(0, Math.min(1, t1)),
                );
                if (DEV_ASSERTS)
                    assertCondition(
                        Math.hypot(p[0] - q[0], p[1] - q[1]) <= eps.point,
                        "Intersection parameters do not resolve a common point",
                    );
                const event: IntersectionEvent = {
                    point: before(p, q) ? p : q,
                    endpoint: false,
                    rank: 0,
                };
                splitsPerEdge[i].push({ t: t0, resolved, event });
                splitsPerEdge[j].push({ t: t1, resolved, event });
            }
        }

        /*
         Insert the edge to the tree here, after checking intersections.
         That way, each pair is only tested once.
        */
        edgeTree.insert(boxes[i], i);
    }

    // Parameter reports inside the evaluation envelope do not locate distinct
    // vertices. Consolidate their shared events on every incident edge, rather
    // than independently discarding one half of an intersection.
    const splitEps = {
        ...eps,
        point: Math.min(
            eps.point,
            Math.max(
                Number.MIN_VALUE,
                64 * Number.EPSILON * boundingBoxMaxExtent(totalBoundingBox),
            ),
        ),
    };
    const pieces: {
        edge: InputEdge;
        start: IntersectionEvent;
        end: IntersectionEvent;
    }[] = [];

    for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        const splits = splitsPerEdge[i];
        if (!splits.length) {
            pieces.push({ edge, start: ends[i][0], end: ends[i][1] });
            continue;
        }
        // Numeric, not the default lexicographic sort: a parameter small
        // enough to stringify in exponential form ("1e-7") would otherwise
        // sort after "0.9" and the segment would be cut in the wrong order.
        splits.sort(
            (a, b) => a.t - b.t || Number(b.resolved) - Number(a.resolved),
        );
        let tmpSeg = edge.seg;
        // Arc contacts are resolved to a distance, not a fixed parameter
        // width. A parameter cap can leave two vertices inside one endpoint's
        // coincidence neighborhood and manufacture a tiny duplicate face.
        const contactParam = parameterTolerance(edge.seg, {
            ...eps,
            param: Infinity,
        });
        const preciseParam = parameterTolerance(edge.seg, splitEps);
        let prevT = 0,
            start = ends[i][0];
        for (const { t, resolved, event } of splits) {
            // Both kinds of consolidation preserve event identity, so every
            // incident edge agrees on the resulting vertex.
            const param = resolved ? preciseParam : contactParam;
            if (t >= 1 - param) {
                joinEvents(event, ends[i][1]);
                continue;
            }
            if (t <= prevT + param) {
                joinEvents(event, start);
                continue;
            }
            const tt = (t - prevT) / (1 - prevT);
            if (tt <= 0) {
                joinEvents(event, start);
                continue;
            }
            if (tt >= 1) {
                joinEvents(event, ends[i][1]);
                continue;
            }

            prevT = t;
            const [seg1, seg2] = splitSegmentAt(tmpSeg, tt);
            pieces.push({
                edge: {
                    seg: seg1,
                    input: edge.input,
                },
                start,
                end: event,
            });
            start = event;
            tmpSeg = seg2;
        }
        pieces.push({
            edge: {
                seg: tmpSeg,
                input: edge.input,
            },
            start,
            end: ends[i][1],
        });
    }

    return pieces.map(({ edge, start, end }) => {
        let seg = withEndpoints(
            edge.seg,
            eventRoot(start).point,
            eventRoot(end).point,
        );
        // Subdivision can round a Bezier piece to an exact straight run. Give
        // it the same representation as an incident line before merging edges.
        // No tolerance is used: a narrow but nonzero region must survive.
        if (seg[0] === "C" || seg[0] === "Q") {
            const points = seg.slice(1) as Vector[];
            const a = points[0],
                b = points[points.length - 1];
            const axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
            const direction = Math.sign(b[axis] - a[axis]);
            if (
                direction &&
                points.every(
                    (p, i) =>
                        (p === a || p === b || orientation(a, b, p) === 0) &&
                        (!i ||
                            direction * (p[axis] - points[i - 1][axis]) >= 0),
                )
            )
                seg = ["L", a, b];
        }
        return { ...edge, seg };
    });
}

function findVertices(
    edges: InputEdge[],
    inputCount: number,
    eps: Epsilons,
): MajorGraph {
    // Splitting has already consolidated every shared event. A second spatial
    // snap would move unrelated endpoints together after their curves were
    // intersected, introducing crossings that the graph does not represent.
    // Only exact coordinate identity is pooled here.
    edges = edges
        .map((edge) => ({ edge, key: JSON.stringify(edge.seg) }))
        .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
        .map(({ edge }) => edge);
    const newVertices: MajorGraphVertex[] = [];
    const coordinates = new Map<number, Map<number, MajorGraphVertex>>();
    function getVertex(point: Vector): MajorGraphVertex {
        let column = coordinates.get(point[0]);
        if (!column) coordinates.set(point[0], (column = new Map()));
        let vertex = column.get(point[1]);
        if (!vertex) {
            vertex = { point, outgoingEdges: [] };
            column.set(point[1], vertex);
            newVertices.push(vertex);
        }
        return vertex;
    }

    // Parallel edges between the same vertices can follow different curves.
    const byEndpoints = new Map<
        MajorGraphVertex,
        Map<MajorGraphVertex, MajorGraphEdge[]>
    >();

    const newEdges = edges.flatMap((edge) => {
        const startPoint = getStartPoint(edge.seg);
        const endPoint = getEndPoint(edge.seg);

        // Remove only exact point segments. A nontrivial Bezier with coincident
        // endpoints can enclose a region and must remain in the arrangement.
        if (isPointSegment(edge.seg)) return [];

        const startVertex = getVertex(startPoint);
        const endVertex = getVertex(endPoint);

        // Share the exact endpoint object with every incident edge.
        const seg = withEndpoints(edge.seg, startVertex.point, endVertex.point);
        let byEnd = byEndpoints.get(startVertex);
        if (!byEnd) byEndpoints.set(startVertex, (byEnd = new Map()));
        let forward = byEnd.get(endVertex);
        if (!forward) byEnd.set(endVertex, (forward = []));

        let shared = forward.find((other) =>
            segmentsEqual(other.seg, seg, eps.point),
        );
        if (!shared) {
            const backward = byEndpoints.get(endVertex)?.get(startVertex);
            if (backward?.length) {
                const reversed = reversePathSegment(seg);
                shared =
                    backward.find((other) =>
                        segmentsEqual(other.seg, reversed, eps.point),
                    )?.twin ?? undefined;
            }
        }
        // Count each traversal in its own direction. Opposite traversals cancel.
        if (shared) {
            shared.windings[edge.input]++;
            shared.twin!.windings[edge.input]--;
            return [];
        }

        const windings = new Array<number>(inputCount).fill(0);
        const reverseWindings = windings.slice();
        windings[edge.input] = 1;
        reverseWindings[edge.input] = -1;
        const fwdEdge: MajorGraphEdge = {
            seg,
            incidentVertices: [startVertex, endVertex],
            directionFlag: false,
            windings,
            twin: null,
        };
        const bwdEdge: MajorGraphEdge = {
            seg,
            incidentVertices: [endVertex, startVertex],
            directionFlag: true,
            windings: reverseWindings,
            twin: fwdEdge,
        };
        fwdEdge.twin = bwdEdge;

        startVertex.outgoingEdges.push(fwdEdge);
        endVertex.outgoingEdges.push(bwdEdge);

        forward.push(fwdEdge);

        return [fwdEdge, bwdEdge];
    });

    const contributesToBoundary = (edge: MajorGraphEdge): boolean =>
        edge.windings.some((winding) => winding !== 0);
    const keptEdges = newEdges.filter(contributesToBoundary);
    for (const vertex of newVertices) {
        vertex.outgoingEdges = vertex.outgoingEdges.filter(
            contributesToBoundary,
        );
    }

    return {
        edges: keptEdges,
        vertices: newVertices.filter((vertex) => vertex.outgoingEdges.length),
    };
}

function computeMinor({ vertices }: MajorGraph): MinorGraph {
    const newEdges: MinorGraphEdge[] = [];
    const newVertices: MinorGraphVertex[] = [];

    const toMinorVertex = memoizeWeak((_majorVertex: MajorGraphVertex) => {
        const minorVertex: MinorGraphVertex = { outgoingEdges: [] };
        newVertices.push(minorVertex);
        return minorVertex;
    });

    const chainsByStart = new Map<MajorGraphEdge, MinorGraphEdge>();
    const visited = new WeakSet<MajorGraphVertex>();

    // A degree-two vertex can disappear only when traversal across it keeps
    // the same signed winding for every input. Segment storage direction is
    // independent: store every minor segment in its actual traversal direction.
    const isChainVertex = (vertex: MajorGraphVertex) => {
        if (vertex.outgoingEdges.length !== 2) return false;
        const [a, b] = vertex.outgoingEdges;
        return a.windings.every((w, i) => w === -b.windings[i]);
    };
    const orientedSegment = (edge: MajorGraphEdge) =>
        edge.directionFlag ? reversePathSegment(edge.seg) : edge.seg;
    const nextEdge = (edge: MajorGraphEdge) => {
        const [a, b] = edge.incidentVertices[1].outgoingEdges;
        assertCondition(
            a.twin === edge || b.twin === edge,
            "Wrong twin structure.",
        );
        return a.twin === edge ? b : a;
    };
    for (const vertex of vertices) {
        if (isChainVertex(vertex)) continue;
        const startVertex = toMinorVertex(vertex);
        for (const startEdge of vertex.outgoingEdges) {
            const segments: PathSegment[] = [];
            let edge = startEdge;
            for (;;) {
                segments.push(orientedSegment(edge));
                const end = edge.incidentVertices[1];
                if (!isChainVertex(end)) break;
                visited.add(end);
                edge = nextEdge(edge);
            }
            const endVertex = toMinorVertex(edge.incidentVertices[1]);
            assertDefined(edge.twin, "Edge doesn't have a twin.");
            const twin = chainsByStart.get(edge.twin) ?? null;
            const newEdge: MinorGraphEdge = {
                segments,
                incidentVertices: [startVertex, endVertex],

                windings: startEdge.windings,
                twin,
            };
            if (twin) twin.twin = newEdge;
            chainsByStart.set(startEdge, newEdge);
            startVertex.outgoingEdges.push(newEdge);
            newEdges.push(newEdge);
        }
    }
    const cycles: MinorGraphCycle[] = [];
    for (const vertex of vertices) {
        if (!isChainVertex(vertex) || visited.has(vertex)) continue;
        let edge = vertex.outgoingEdges[0];
        const cycle: MinorGraphCycle = {
            segments: [],

            windings: edge.windings,
        };
        do {
            cycle.segments.push(orientedSegment(edge));
            visited.add(edge.incidentVertices[0]);
            assertCondition(
                isChainVertex(edge.incidentVertices[1]),
                "Unvisited chain boundary.",
            );
            edge = nextEdge(edge);
        } while (edge.incidentVertices[0] !== vertex);
        cycles.push(cycle);
    }

    return {
        edges: newEdges,
        vertices: newVertices,
        cycles,
    };
}

function removeDanglingEdges(graph: MinorGraph, pathCount: number) {
    function walk(parentIndex: number) {
        const keptVertices = new WeakSet<MinorGraphVertex>();
        const vertexToLevel = new WeakMap<MinorGraphVertex, number>();

        function visit(
            vertex: MinorGraphVertex,
            incomingEdge: MinorGraphEdge | null,
            level: number,
        ): number {
            if (vertexToLevel.has(vertex)) {
                return vertexToLevel.get(vertex)!;
            }
            const frame = (
                vertex: MinorGraphVertex,
                incomingEdge: MinorGraphEdge | null,
                level: number,
            ) => {
                vertexToLevel.set(vertex, level);
                return {
                    vertex,
                    incomingEdge,
                    level,
                    index: 0,
                    minLevel: Infinity,
                };
            };
            // Explicit DFS frames preserve the recursive return value and edge
            // order without making the call stack proportional to the drawing.
            const stack = [frame(vertex, incomingEdge, level)];
            for (;;) {
                const current = stack[stack.length - 1];
                if (current.index === current.vertex.outgoingEdges.length) {
                    if (current.minLevel <= current.level)
                        keptVertices.add(current.vertex);
                    stack.pop();
                    if (!stack.length) return current.minLevel;
                    const parent = stack[stack.length - 1];
                    parent.minLevel = Math.min(
                        parent.minLevel,
                        current.minLevel,
                    );
                    continue;
                }
                const edge = current.vertex.outgoingEdges[current.index++];
                if (
                    !edge.windings[parentIndex] ||
                    edge === current.incomingEdge
                )
                    continue;
                const next = edge.incidentVertices[1];
                const known = vertexToLevel.get(next);
                if (known !== undefined)
                    current.minLevel = Math.min(current.minLevel, known);
                else stack.push(frame(next, edge.twin, current.level + 1));
            }
        }

        for (const edge of graph.edges) {
            if (edge.windings[parentIndex]) {
                visit(edge.incidentVertices[0], null, 0);
            }
        }

        return keptVertices;
    }

    const keptVerticesPerPath: WeakSet<MinorGraphVertex>[] = [];
    for (let i = 0; i < pathCount; i++) {
        keptVerticesPerPath.push(walk(i));
    }

    function keepVertex(vertex: MinorGraphVertex): boolean {
        return keptVerticesPerPath.some((kept) => kept.has(vertex));
    }

    function keepEdge(edge: MinorGraphEdge): boolean {
        for (let i = 0; i < pathCount; i++) {
            if (
                edge.windings[i] &&
                keptVerticesPerPath[i].has(edge.incidentVertices[0]) &&
                keptVerticesPerPath[i].has(edge.incidentVertices[1])
            ) {
                return true;
            }
        }
        return false;
    }

    graph.vertices = graph.vertices.filter(keepVertex);

    for (const vertex of graph.vertices) {
        vertex.outgoingEdges = vertex.outgoingEdges.filter(keepEdge);
    }

    graph.edges = graph.edges.filter(keepEdge);
}

/*
 Parametric speed |P'| where an edge meets its vertex. Used to convert a
 distance along the curve into a step in parameter space, so that edges whose
 segments are parametrized at different rates can be stepped by the same arc
 length.
*/
const getIncidenceSpeed = (() => {
    const tangent = createVector();

    return function getIncidenceSpeed({ segments }: MinorGraphEdge) {
        pathSegmentTangentAtInto(segments[0], 0, tangent);
        return Math.hypot(tangent[0], tangent[1]);
    };
})();

const getIncidenceAngle = (() => {
    const p0 = createVector();
    const pNext = createVector();
    const tangent = createVector();

    // Sample a tangent a short distance along each incident curve to measure
    // how its direction changes. Equal distances distinguish tangent circles
    // of different radii even when equal parameter steps turn by equal angles.
    return function getIncidenceAngle(
        edge: MinorGraphEdge,
        offsetDistance = 0,
    ) {
        const { segments } = edge;
        const seg = segments[0];
        let t0 = 0;
        if (offsetDistance > 0) {
            const speed = getIncidenceSpeed(edge);
            // Cap the step so a slow parametrization cannot walk out of the
            // segment and pick up an angle from somewhere else entirely.
            t0 = speed > 0 ? Math.min(1, offsetDistance / speed) : EPS.param;
        }

        // First attempt: analytical tangent
        pathSegmentTangentAtInto(seg, t0, tangent);
        if (tangent[0] !== 0 || tangent[1] !== 0) {
            return Math.atan2(tangent[1], tangent[0]);
        }

        // At a stationary Bezier endpoint, the first distinct control point
        // gives the first nonzero derivative's direction. A chord fallback
        // loses this direction entirely for a closed cubic.
        if (t0 === 0 && (seg[0] === "C" || seg[0] === "Q")) {
            const points = seg.slice(1) as Vector[];
            for (const point of points.slice(1)) {
                const dx = point[0] - points[0][0],
                    dy = point[1] - points[0][1];
                if (dx !== 0 || dy !== 0) return Math.atan2(dy, dx);
            }
        }
        samplePathSegmentAtInto(seg, t0, p0);
        let dt = EPS.param;
        for (;;) {
            const tNext = Math.min(1, t0 + dt);
            samplePathSegmentAtInto(seg, tNext, pNext);
            const dx = pNext[0] - p0[0],
                dy = pNext[1] - p0[1];
            if (dx !== 0 || dy !== 0) return Math.atan2(dy, dx);
            if (tNext === 1) return 0;
            dt *= 2;
        }
    };
})();

// Equal leading Bezier control points imply equal leading power coefficients.
// The first differing control point then determines which curve departs to
// the left. This also resolves third-order contacts that tangent sampling
// rounds to a tie. A purely tangential difference needs reparametrization;
// return zero so the caller can compare curvature at equal arc length.
function compareBezierDeparture(a: MinorGraphEdge, b: MinorGraphEdge): number {
    const sa = a.segments[0],
        sb = b.segments[0];
    if (sa[0] === "A" || sa[0] !== sb[0]) return 0;
    const pa = sa.slice(1) as Vector[],
        pb = sb.slice(1) as Vector[];
    if (pa[0][0] !== pb[0][0] || pa[0][1] !== pb[0][1]) return 0;
    let tangent: Vector | undefined;
    for (let i = 1; i < pa.length; i++) {
        if (pa[i][0] !== pb[i][0] || pa[i][1] !== pb[i][1]) {
            if (!tangent) return 0;
            return (
                tangent[0] * (pa[i][1] - pb[i][1]) -
                tangent[1] * (pa[i][0] - pb[i][0])
            );
        }
        const dx = pa[i][0] - pa[0][0],
            dy = pa[i][1] - pa[0][1];
        if (!tangent && (dx !== 0 || dy !== 0)) tangent = [dx, dy];
    }
    return 0;
}

function bezierCurvature(edge: MinorGraphEdge) {
    const seg = edge.segments[0];
    if (seg[0] !== "C" && seg[0] !== "Q") return undefined;
    const p = seg.slice(1) as Vector[];
    const n = p.length - 1;
    const d = p
        .slice(1)
        .map((q, i) => [q[0] - p[i][0], q[1] - p[i][1]] as Vector);
    const v = d[0].map((x) => n * x) as Vector;
    const a = [
        n * (n - 1) * (d[1][0] - d[0][0]),
        n * (n - 1) * (d[1][1] - d[0][1]),
    ] as Vector;
    const j =
        n === 3
            ? ([
                  6 * (d[2][0] - 2 * d[1][0] + d[0][0]),
                  6 * (d[2][1] - 2 * d[1][1] + d[0][1]),
              ] as Vector)
            : ([0, 0] as Vector);
    const cross = (a: Vector, b: Vector) => a[0] * b[1] - a[1] * b[0];
    const speed = Math.hypot(...v),
        speed2 = speed * speed;
    if (speed === 0) return undefined;
    const va = cross(v, a),
        dot = v[0] * a[0] + v[1] * a[1];
    const curvature = va / (speed2 * speed);
    const derivative =
        (cross(v, j) * speed2 - 3 * va * dot) / (speed2 * speed2 * speed2);
    // Propagate coordinate roundoff through the endpoint derivatives. This
    // separates equal curvature with unequal curvature derivative without
    // letting the last bits of a subdivided control point decide the order.
    const error = 64 * Number.EPSILON * Math.max(...p.flat().map(Math.abs));
    const acceleration = Math.hypot(...a),
        jerk = Math.hypot(...j);
    const curvatureError = (error * (1 + acceleration / speed)) / speed2;
    const derivativeError =
        (error *
            (1 +
                (acceleration + jerk) / speed +
                (acceleration * acceleration) / speed2)) /
        (speed2 * speed);
    return { curvature, derivative, curvatureError, derivativeError };
}

// Starting the cyclic order in an empty sector keeps nearly equal tangents
// together even when atan2 places them on opposite sides of its branch cut.
function sortOutgoingEdgesByAngle({ vertices }: MinorGraph) {
    // TODO: this will hardly be a bottleneck, but profile whether memoization
    //  actually helps and maybe use a simpler function that's monotonic
    //  in angle.

    for (const vertex of vertices) {
        if (vertex.outgoingEdges.length > 2) {
            const angleCache = new WeakMap<MinorGraphEdge, number>();
            /*
             The tie-break step has to be one distance shared by every edge at
             this vertex, otherwise each edge would be sampled somewhere
             different along its own curve and the comparison would be
             meaningless. Deriving it from the slowest parametrization keeps
             the step at EPS.param for that edge — the size the tie-break has
             always used — and shrinks it proportionally for the rest.
            */
            let minSpeed = Infinity;
            for (const edge of vertex.outgoingEdges) {
                const speed = getIncidenceSpeed(edge);
                if (speed > 0) minSpeed = Math.min(minSpeed, speed);
            }
            const tieBreakDistance = Number.isFinite(minSpeed)
                ? EPS.param * minSpeed
                : EPS.param;

            /*
             Two keys per edge: the direction it leaves in, and how far it has
             turned by the time it has gone `tieBreakDistance` along itself.
             The turn is the curvature, and it is what orders edges that leave
             in the same direction.

             The turn is compared on its own rather than as part of the
             offset angle, because the two share whatever error the direction
             carries and subtracting cancels it. Where a tangency cannot be
             located exactly — the contact between a circle and the cubic that
             approximates it can only be pinned to about 1e-7 along the curve —
             the directions of the two curves at the vertex differ by around
             6e-10 while their curvatures differ by only 5e-11. Comparing
             offset angles lets that 6e-10 decide, and it has no geometric
             meaning: it orders the pair backwards, and the faces traced from
             it come out wrong.
            */
            const turnCache = new WeakMap<MinorGraphEdge, number>();
            const curvatureCache = new WeakMap<
                MinorGraphEdge,
                ReturnType<typeof bezierCurvature>
            >();
            for (const edge of vertex.outgoingEdges) {
                curvatureCache.set(edge, bezierCurvature(edge));
                const primary = getIncidenceAngle(edge);
                angleCache.set(edge, primary);
                turnCache.set(
                    edge,
                    normalizeAngle(
                        getIncidenceAngle(edge, tieBreakDistance) - primary,
                    ),
                );
            }
            // Put the angular branch cut in the largest empty sector. atan2
            // spells the same leftward tangent as both -pi and +pi; leaving
            // that seam through a tangent group reverses the cyclic order.
            const angles = vertex.outgoingEdges
                .map((edge) => angleCache.get(edge)!)
                .sort((a, b) => a - b);
            let largestGap = -1,
                cut = 0;
            for (let i = 0; i < angles.length; i++) {
                const next =
                    i + 1 < angles.length
                        ? angles[i + 1]
                        : angles[0] + TAU;
                if (next - angles[i] > largestGap) {
                    largestGap = next - angles[i];
                    cut = (angles[i] + next) / 2;
                }
            }
            for (const edge of vertex.outgoingEdges) {
                angleCache.set(
                    edge,
                    (((angleCache.get(edge)! - cut) % TAU) + TAU) %
                        TAU,
                );
            }
            vertex.outgoingEdges.sort((a, b) => {
                const turnA = turnCache.get(a)!;
                const turnB = turnCache.get(b)!;
                /*
                 Directions count as the same when they differ by less than
                 either edge turns over that step: below that the measurement
                 cannot tell a genuine corner from the error in placing the
                 vertex, and curvature is the better discriminator. Pairs of
                 straight departures use the exact orientation test below.
                */
                const tolerance = Math.max(
                    ANGLE_MIN_DIFF,
                    Math.abs(turnA),
                    Math.abs(turnB),
                );
                const diff = angleCache.get(a)! - angleCache.get(b)!;
                // Straight departures have no curvature to break a tolerance
                // tie. Compare their actual orientation, including directions
                // whose atan2 values round to the same number.
                const sa = a.segments[0],
                    sb = b.segments[0];
                if (
                    sa[0] === "L" &&
                    sb[0] === "L" &&
                    Math.abs(diff) < Math.PI
                ) {
                    const turn = orientation(sa[1], sa[2], sb[2]);
                    if (turn) return -turn;
                    return diff;
                }
                if (Math.abs(diff) > tolerance) return diff;
                const exact = compareBezierDeparture(a, b);
                if (exact) return exact;
                const ca = curvatureCache.get(a),
                    cb = curvatureCache.get(b);
                if (ca && cb) {
                    const curvature = ca.curvature - cb.curvature;
                    if (
                        Math.abs(curvature) >
                        ca.curvatureError + cb.curvatureError
                    )
                        return curvature;
                    const derivative = ca.derivative - cb.derivative;
                    if (
                        Math.abs(derivative) >
                        ca.derivativeError + cb.derivativeError
                    )
                        return derivative;
                }
                return turnA - turnB;
            });
        }
        for (let i = 0; i < vertex.outgoingEdges.length; i++) {
            vertex.outgoingEdges[i].indexInVertex = i;
        }
    }
}
function normalizeAngle(angle: number): number {
    const wrapped = (((angle + Math.PI) % TAU) + TAU) % TAU;
    return wrapped - Math.PI;
}

function getNextEdge(edge: MinorGraphEdge) {
    const { outgoingEdges } = edge.incidentVertices[1];
    const index = edge.twin?.indexInVertex;
    assertCondition(index !== undefined, "Twin edge index not found.");
    return outgoingEdges[(index + 1) % outgoingEdges.length];
}

function intervalCrossesPoint(a: number, b: number, p: number) {
    /*
     This deserves its own routine because of the following trick.
     We use different inequalities here to make sure we only count one of
     two intervals that meet precisely at p.
    */
    const dy1 = a >= p;
    const dy2 = b < p;
    return dy1 === dy2;
}

function lineSegmentIntersectsHorizontalRay(
    a: Vector,
    b: Vector,
    point: Vector,
): boolean {
    if (!intervalCrossesPoint(a[1], b[1], point[1])) return false;
    const x = linMap(point[1], a[1], b[1], a[0], b[0]);
    return x >= point[0];
}

// The sign of the curve integral distinguishes the exterior face. A local
// origin and compensated summation preserve small areas at large offsets.
const faceSignedArea = memoizeWeak((face: DualGraphVertex) => {
    const origin = getStartPoint(face.incidentEdges[0].segments[0]);
    let total = 0,
        correction = 0;
    for (const edge of face.incidentEdges)
        for (const seg of edge.segments) {
            const term =
                segmentArea(seg, origin) * (edge.directionFlag ? -1 : 1);
            const adjusted = term - correction,
                next = total + adjusted;
            correction = next - total - adjusted;
            total = next;
        }
    return total;
});

// Consistent links alone do not certify a planar embedding. Diagnose invalid
// rotations during development; production strips this check and its traversal.
function assertComponentTopology(
    edges: DualGraphHalfEdge[],
    vertices: DualGraphVertex[],
    outerFace: DualGraphVertex | undefined,
) {
    if (!DEV_ASSERTS) return;
    const primalVertices = new Set<Vector>();
    for (const edge of edges) {
        const first = edge.segments[0];
        primalVertices.add(
            edge.directionFlag ? getEndPoint(first) : getStartPoint(first),
        );
    }
    assertEqual(
        primalVertices.size - edges.length / 2 + vertices.length,
        2,
        "Non-planar face arrangement.",
    );
    assertDefined(outerFace, "No outer face of a component found.");
    assertEqual(
        countIf(vertices, (face) => faceSignedArea(face) > 0),
        1,
        "Multiple outer faces found.",
    );
}

function computeDual({ edges, cycles }: MinorGraph): DualGraphComponent[] {
    const newVertices: DualGraphVertex[] = [];

    const minorToDualEdge = new WeakMap<MinorGraphEdge, DualGraphHalfEdge>();
    for (const startEdge of edges) {
        if (minorToDualEdge.has(startEdge)) continue;
        const face: DualGraphVertex = {
            incidentEdges: [],
            flags: [],
        };
        let edge = startEdge;
        do {
            assertDefined(edge.twin, "Edge doesn't have a twin");
            const twin = minorToDualEdge.get(edge.twin) ?? null;
            const newEdge = {
                segments: edge.segments,
                incidentVertex: face,
                directionFlag: false,
                windings: edge.windings,
                twin,
            };
            if (twin) {
                twin.twin = newEdge;
            }
            minorToDualEdge.set(edge, newEdge);
            face.incidentEdges.push(newEdge);
            edge = getNextEdge(edge);
        } while (edge !== startEdge);
        newVertices.push(face);
    }

    for (const cycle of cycles) {
        const innerFace: DualGraphVertex = {
            incidentEdges: [],
            flags: [],
        };

        const innerHalfEdge: DualGraphHalfEdge = {
            segments: cycle.segments,
            incidentVertex: innerFace,
            directionFlag: false,
            windings: cycle.windings,
            twin: null,
        };

        const outerFace: DualGraphVertex = {
            incidentEdges: [],
            flags: [],
        };

        const outerHalfEdge: DualGraphHalfEdge = {
            segments: [...cycle.segments].reverse(),
            incidentVertex: outerFace,
            directionFlag: true,
            windings: cycle.windings.map((w) => -w),
            twin: innerHalfEdge,
        };

        innerHalfEdge.twin = outerHalfEdge;
        innerFace.incidentEdges.push(innerHalfEdge);
        outerFace.incidentEdges.push(outerHalfEdge);

        newVertices.push(innerFace, outerFace);
    }

    // Inner faces come out negative under this tracing, the outer one positive.
    const isOuterFace = (face: DualGraphVertex) => faceSignedArea(face) > 0;

    const components: DualGraphComponent[] = [];

    const visitedVertices = new WeakSet<DualGraphVertex>();
    const visitedEdges = new WeakSet<DualGraphHalfEdge>();
    for (const vertex of newVertices) {
        if (visitedVertices.has(vertex)) continue;
        const componentVertices: DualGraphVertex[] = [];
        const componentEdges: DualGraphHalfEdge[] = [];
        const enter = (vertex: DualGraphVertex) => {
            if (!visitedVertices.has(vertex)) {
                componentVertices.push(vertex);
            }
            visitedVertices.add(vertex);
            return { vertex, index: 0 };
        };
        const stack = [enter(vertex)];
        while (stack.length) {
            const current = stack[stack.length - 1];
            if (current.index === current.vertex.incidentEdges.length) {
                stack.pop();
            } else {
                const edge = current.vertex.incidentEdges[current.index++];
                if (visitedEdges.has(edge)) {
                    continue;
                }
                const { twin } = edge;
                assertDefined(twin, "Edge doesn't have a twin.");
                componentEdges.push(edge, twin);
                visitedEdges.add(edge);
                visitedEdges.add(twin);
                stack.push(enter(twin.incidentVertex));
            }
        }
        const outerFace = componentVertices.find(isOuterFace);
        assertComponentTopology(componentEdges, componentVertices, outerFace);
        components.push({
            vertices: componentVertices,
            edges: componentEdges,
            outerFace: outerFace!,
        });
    }

    return components;
}

function boundingBoxIntersectsHorizontalRay(
    boundingBox: AABB,
    point: Vector,
): boolean {
    return (
        intervalCrossesPoint(boundingBox.top, boundingBox.bottom, point[1]) &&
        boundingBox.right >= point[0]
    );
}

function pathSegmentHorizontalRayIntersectionCount(
    origSeg: PathSegment,
    point: Vector,
    eps: Epsilons,
    totalBoundingBox: AABB = pathSegmentBoundingBox(origSeg),
): number {
    type IntersectionSegment = {
        boundingBox: AABB;
        seg: PathSegment;
        lo: number;
        hi: number;
    };
    if (!boundingBoxIntersectsHorizontalRay(totalBoundingBox, point)) return 0;
    const param = parameterTolerance(origSeg, eps);
    const segments: IntersectionSegment[] = [
        { boundingBox: totalBoundingBox, seg: origSeg, lo: 0, hi: 1 },
    ];
    let count = 0;
    while (segments.length) {
        const { boundingBox, seg, lo, hi } = segments.pop()!;
        if (
            isNearlyLinearSegment(seg) ||
            boundingBoxMaxExtent(boundingBox) < eps.linear ||
            hi - lo <= param
        ) {
            if (
                lineSegmentIntersectsHorizontalRay(
                    getStartPoint(seg),
                    getEndPoint(seg),
                    point,
                )
            )
                count++;
            continue;
        }
        const mid = (lo + hi) / 2;
        if (!(lo < mid && mid < hi))
            throw new Error(
                "Ray subdivision cannot advance its parameter interval",
            );
        const split = splitSegmentAt(seg, 0.5);
        for (let i = 0; i < 2; i++) {
            const box = pathSegmentBoundingBox(split[i]);
            if (boundingBoxIntersectsHorizontalRay(box, point)) {
                segments.push({
                    boundingBox: box,
                    seg: split[i],
                    lo: i ? mid : lo,
                    hi: i ? hi : mid,
                });
            }
        }
    }
    return count;
}

function getComponentBoundaryPoint(component: DualGraphComponent): Vector {
    // Different connected components have no intersections. A boundary vertex
    // therefore lies in exactly the same face of every other component as the
    // whole component does. No sampled polygon or representable interior of a
    // potentially tiny face is needed to establish containment.
    const face = component.outerFace;
    assertDefined(face, "Component has no outer face.");
    return getStartPoint(face.incidentEdges[0].segments[0]);
}

const getFaceIntersectionSegments = memoizeWeak((face: DualGraphVertex) =>
    face.incidentEdges.flatMap((edge) =>
        edge.segments.map((seg) => ({
            seg,
            boundingBox: pathSegmentBoundingBox(seg),
        })),
    ),
);

const getFaceBoundingBox = memoizeWeak((face: DualGraphVertex) => {
    let boundingBox: AABB | null = null;
    for (const { boundingBox: segBoundingBox } of getFaceIntersectionSegments(
        face,
    )) {
        boundingBox = mergeBoundingBoxes(boundingBox, segBoundingBox);
    }
    assertDefined(boundingBox, "Face has no segments.");
    return boundingBox;
});

const getComponentBoundingBox = memoizeWeak((component: DualGraphComponent) => {
    let boundingBox: AABB | null = null;
    for (const face of component.vertices) {
        if (face === component.outerFace) continue;
        boundingBox = mergeBoundingBoxes(boundingBox, getFaceBoundingBox(face));
    }
    assertDefined(boundingBox, "Component has no inner face.");
    return boundingBox;
});

function boundingBoxContainsPoint(
    boundingBox: AABB,
    point: Vector,
    eps: Epsilons,
): boolean {
    return (
        point[0] >= boundingBox.left - eps.point &&
        point[0] <= boundingBox.right + eps.point &&
        point[1] >= boundingBox.top - eps.point &&
        point[1] <= boundingBox.bottom + eps.point
    );
}

function boundingBoxArea({ top, right, bottom, left }: AABB): number {
    return (right - left) * (bottom - top);
}

function findContainingFace(
    component: DualGraphComponent,
    testedPoint: Vector,
    eps: Epsilons,
): DualGraphVertex | null {
    // TODO: Intersection counting will fail if a curve touches the horizontal line but doesn't go through.
    for (const face of component.vertices) {
        if (face === component.outerFace) continue;
        if (
            !boundingBoxContainsPoint(
                getFaceBoundingBox(face),
                testedPoint,
                eps,
            )
        ) {
            continue;
        }

        let count = 0;
        for (const { seg, boundingBox } of getFaceIntersectionSegments(face)) {
            if (!boundingBoxIntersectsHorizontalRay(boundingBox, testedPoint)) {
                continue;
            }
            count += pathSegmentHorizontalRayIntersectionCount(
                seg,
                testedPoint,
                eps,
                boundingBox,
            );
        }

        if (count % 2 === 1) return face;
    }
    return null;
}

function computeNestingTree(
    components: DualGraphComponent[],
    eps: Epsilons,
): NestingTree[] {
    type ComponentInfo = {
        index: number;
        component: DualGraphComponent;
        boundaryPoint: Vector;
        boundingBox: AABB;
        area: number;
    };

    if (components.length === 0) {
        return [];
    }

    let totalBoundingBox: AABB | null = null;

    const info: ComponentInfo[] = components.map((component, index) => {
        const boundaryPoint = getComponentBoundaryPoint(component);
        const boundingBox = getComponentBoundingBox(component);
        totalBoundingBox = mergeBoundingBoxes(totalBoundingBox, boundingBox);
        return {
            index,
            component,
            boundaryPoint,
            boundingBox,
            area: boundingBoxArea(boundingBox),
        };
    });

    assertDefined(totalBoundingBox, "No total component bounding box found.");

    const treeByComponent = new WeakMap<DualGraphComponent, NestingTree>();
    for (const component of components) {
        treeByComponent.set(component, { component, outgoingEdges: new Map() });
    }

    const componentTree = new QuadTree<number>(
        totalBoundingBox,
        POINT_TREE_DEPTH,
    );
    for (const entry of info) {
        componentTree.insert(entry.boundingBox, entry.index);
    }

    const roots: NestingTree[] = [];

    for (const entry of info) {
        const point = entry.boundaryPoint;
        const queryBox = boundingBoxAroundPoint(point, eps.point);
        const candidateIds = componentTree.find(queryBox);
        let bestParent: ComponentInfo | null = null;
        let bestFace: DualGraphVertex | null = null;

        for (const candidateId of candidateIds) {
            if (candidateId === entry.index) continue;
            const candidate = info[candidateId];
            if (!boundingBoxContainsPoint(candidate.boundingBox, point, eps)) {
                continue;
            }

            // One interior sample can lie inside a smaller component (for
            // example inside a hole). A parent must enclose the child's whole
            // bounds, not merely that sample, or nesting can become cyclic.
            const a = candidate.boundingBox,
                b = entry.boundingBox;
            if (
                a.left > b.left + eps.point ||
                a.right < b.right - eps.point ||
                a.top > b.top + eps.point ||
                a.bottom < b.bottom - eps.point
            )
                continue;
            const face = findContainingFace(candidate.component, point, eps);
            if (!face) continue;

            if (!bestParent || candidate.area < bestParent.area) {
                bestParent = candidate;
                bestFace = face;
            }
        }

        const tree = treeByComponent.get(entry.component)!;

        if (!bestParent || !bestFace) {
            roots.push(tree);
            continue;
        }

        const parentTree = treeByComponent.get(bestParent.component)!;
        if (parentTree.outgoingEdges.has(bestFace)) {
            parentTree.outgoingEdges.get(bestFace)!.push(tree);
        } else {
            parentTree.outgoingEdges.set(bestFace, [tree]);
        }
    }

    return roots;
}

function getFlag(count: number, fillRule: FillRule): boolean {
    switch (fillRule) {
        case FillRule.NonZero:
            return count !== 0;
        case FillRule.EvenOdd:
            return count % 2 !== 0;
    }
}

function flagFaces(nestingTrees: NestingTree[], fillRules: FillRule[]) {
    type Work = { tree: NestingTree; face: DualGraphVertex; counts: number[] };
    const stack: Work[] = [];
    const visited = new WeakSet<DualGraphVertex>();
    for (let i = nestingTrees.length - 1; i >= 0; i--) {
        const tree = nestingTrees[i];
        assertDefined(tree.component.outerFace, "Component has no outer face.");
        stack.push({
            tree,
            face: tree.component.outerFace,
            counts: fillRules.map(() => 0),
        });
    }
    while (stack.length) {
        const { tree, face, counts } = stack.pop()!;
        if (visited.has(face)) continue;
        visited.add(face);
        face.flags = counts.map((count, i) => getFlag(count, fillRules[i]));
        // LIFO scheduling preserves the original face-first depth-first walk:
        // adjacent faces are visited before nested components inherit counts.
        const children = tree.outgoingEdges.get(face) ?? [];
        for (let i = children.length - 1; i >= 0; i--) {
            const child = children[i];
            assertDefined(
                child.component.outerFace,
                "Component has no outer face.",
            );
            stack.push({
                tree: child,
                face: child.component.outerFace,
                counts,
            });
        }
        for (let i = face.incidentEdges.length - 1; i >= 0; i--) {
            const edge = face.incidentEdges[i];
            assertDefined(edge.twin, "Edge doesn't have a twin.");
            stack.push({
                tree,
                face: edge.twin.incidentVertex,
                counts: counts.map((count, i) => count + edge.windings[i]),
            });
        }
    }
}

function* walkNestingTrees(trees: NestingTree[]): Iterable<NestingTree> {
    const stack = [trees[Symbol.iterator]()];
    while (stack.length) {
        const next = stack[stack.length - 1].next();
        if (next.done) {
            stack.pop();
            continue;
        }
        const tree = next.value;
        yield tree;
        // Iterator frames avoid recursion and keep component enumeration order.
        stack.push(
            (function* () {
                for (const children of tree.outgoingEdges.values())
                    yield* children;
            })(),
        );
    }
}

function* getSelectedFaces(
    nestingTrees: NestingTree[],
    predicate: (face: DualGraphVertex) => boolean,
): Iterable<DualGraphVertex> {
    for (const tree of walkNestingTrees(nestingTrees))
        for (const face of tree.component.vertices)
            if (predicate(face)) yield face;
}

function* walkFaces(faces: Set<DualGraphVertex>) {
    function isRemovedEdge(edge: DualGraphHalfEdge) {
        assertDefined(edge.twin, "Edge doesn't have a twin.");
        return (
            faces.has(edge.incidentVertex) ===
            faces.has(edge.twin.incidentVertex)
        );
    }

    const edgeToNext = new WeakMap<DualGraphHalfEdge, DualGraphHalfEdge>();
    for (const face of faces) {
        let prevEdge = face.incidentEdges[face.incidentEdges.length - 1];
        for (const edge of face.incidentEdges) {
            edgeToNext.set(prevEdge, edge);
            prevEdge = edge;
        }
    }

    const visitedEdges = new WeakSet<DualGraphHalfEdge>();
    for (const face of faces) {
        for (const startEdge of face.incidentEdges) {
            if (isRemovedEdge(startEdge) || visitedEdges.has(startEdge)) {
                continue;
            }
            let edge = startEdge;
            do {
                if (edge.directionFlag) {
                    yield* map(edge.segments, reversePathSegment);
                } else {
                    yield* edge.segments;
                }
                visitedEdges.add(edge);
                edge = edgeToNext.get(edge)!;
                while (isRemovedEdge(edge)) {
                    assertDefined(edge.twin, "Edge doesn't have a twin.");
                    edge = edgeToNext.get(edge.twin)!;
                }
            } while (edge !== startEdge);
        }
    }
}

function enumerateFaces(
    nestingTrees: NestingTree[],
    predicate: (face: DualGraphVertex) => boolean,
): { faces: DualGraphVertex[]; paths: Path[] } {
    const faces: DualGraphVertex[] = [];
    const paths: Path[] = [];

    for (const tree of walkNestingTrees(nestingTrees)) {
        for (const face of tree.component.vertices) {
            if (!predicate(face) || face === tree.component.outerFace) {
                continue;
            }

            const path: Path = [];

            for (const edge of face.incidentEdges) {
                if (edge.directionFlag) {
                    for (const segment of edge.segments)
                        path.push(reversePathSegment(segment));
                } else {
                    for (const segment of edge.segments) path.push(segment);
                }
            }

            // poke holes in the face
            if (tree.outgoingEdges.has(face)) {
                for (const subtree of tree.outgoingEdges.get(face)!) {
                    const { outerFace } = subtree.component;

                    assertDefined(outerFace, "Component has no outer face.");

                    for (const edge of outerFace.incidentEdges) {
                        if (edge.directionFlag) {
                            for (const segment of edge.segments)
                                path.push(reversePathSegment(segment));
                        } else {
                            for (const segment of edge.segments)
                                path.push(segment);
                        }
                    }
                }
            }

            faces.push(face);
            paths.push(path);
        }
    }

    return { faces, paths };
}

function dumpFaces(
    nestingTrees: NestingTree[],
    predicate: (face: DualGraphVertex) => boolean,
): Path[] {
    return enumerateFaces(nestingTrees, predicate).paths;
}

/*
 Adds the outer face of each nested child component whose parent face is already
 selected. `walkFaces` then traces those outer faces as holes, mirroring the
 hole-poking `enumerateFaces`/`dumpFaces` perform per face — except here the
 selected regions are unioned, so a child whose own region is also selected has
 its boundary removed as an internal edge instead of becoming a hole.
*/
function addNestedOuterFaces(
    nestingTrees: NestingTree[],
    selected: Set<DualGraphVertex>,
) {
    for (const tree of walkNestingTrees(nestingTrees)) {
        for (const [parentFace, subtrees] of tree.outgoingEdges) {
            if (selected.has(parentFace)) {
                for (const subtree of subtrees) {
                    const { outerFace } = subtree.component;
                    assertDefined(outerFace, "Component has no outer face.");
                    selected.add(outerFace);
                }
            }
        }
    }
}

/*
 Operation predicates over the per-path inside/outside flags. The binary
 operations generalize to N paths by a left-fold ("first vs the rest"):
 Difference is the first path minus the union of the others, Exclusion is the
 XOR (odd number of paths), and Division dumps the faces of the first path.
*/
const operationPredicates: Record<
    PathBooleanOperation,
    (flags: boolean[]) => boolean
> = {
    [PathBooleanOperation.Union]: (flags) => flags.some(Boolean),
    [PathBooleanOperation.Difference]: (flags) =>
        flags[0] && !flags.slice(1).some(Boolean),
    [PathBooleanOperation.Intersection]: (flags) => flags.every(Boolean),
    [PathBooleanOperation.Exclusion]: (flags) =>
        flags.reduce((count, f) => count + (f ? 1 : 0), 0) % 2 === 1,
    [PathBooleanOperation.Division]: (flags) => flags[0],
    [PathBooleanOperation.Fracture]: (flags) => flags.some(Boolean),
};

export type PathBooleanInput = {
    path: Path;
    fillRule: FillRule;
};

function signedPathArea(path: Path): number {
    if (!path.length) return 0;
    const origin = getStartPoint(path[0]);
    let total = 0,
        correction = 0;
    for (const seg of path) {
        const adjusted = segmentArea(seg, origin) - correction;
        const next = total + adjusted;
        correction = next - total - adjusted;
        total = next;
    }
    return total;
}

/*
 Runs the boolean-operation pipeline up to and including face flagging for a set
 of N input paths in the constructor, then selects faces per operation in `get`.
 The expensive geometric work happens once; multiple `get` calls reuse it.
*/
export class PathBoolean {
    private readonly origin: Vector = [0, 0];
    private restore(path: Path): Path {
        const translated = path.map((seg) =>
            translateSegment(seg, this.origin[0], this.origin[1]),
        );
        // Restoring the origin can round distinct controls to one output point.
        // Remove only exact collapses; coincident endpoints alone do not make
        // a Bezier loop empty. SVG arcs with coincident endpoints are omitted.
        const restored = translated.filter((seg) => !isPointSegment(seg));
        if (this.origin[0] !== 0 || this.origin[1] !== 0) {
            // Adding the offset rounds coordinates to the output's precision.
            // For a very thin region that can reverse its signed area. Keep
            // the traversal convention without changing the rounded boundary
            // or the relative winding of its contours and holes.
            const before = Math.sign(signedPathArea(path)),
                after = Math.sign(signedPathArea(restored));
            if (before && after && before !== after)
                return restored.reverse().map(reversePathSegment);
        }
        return restored;
    }
    private readonly nestingTrees: NestingTree[];
    private regions?: { faces: DualGraphVertex[]; paths: Path[] };

    constructor(inputs: PathBooleanInput[]) {
        const pathCount = inputs.length;

        const unsplitEdges = inputs.flatMap(({ path }, i) =>
            path.map((seg) => ({ seg, input: i })),
        );

        /*
         Length-valued tolerances scale with how big the geometry is; see
         epsilonsForExtent. Measured before anything is split, so that every
         stage of a run shares one set of values.
        */
        let inputBoundingBox: AABB | null = null;
        for (const { seg } of unsplitEdges) {
            inputBoundingBox = mergeBoundingBoxes(
                inputBoundingBox,
                pathSegmentBoundingBox(seg),
            );
        }
        // Keep arithmetic near the drawing. Choose the point of the bounding
        // box nearest the origin: an axis already spanning zero stays put.
        // This avoids subtracting large almost-equal area and curve terms for
        // tiny drawings located far away, without moving near-zero detail far.
        if (inputBoundingBox) {
            const nearest = (lo: number, hi: number) =>
                lo > 0 ? lo : hi < 0 ? hi : 0;
            this.origin = [
                nearest(inputBoundingBox.left, inputBoundingBox.right),
                nearest(inputBoundingBox.top, inputBoundingBox.bottom),
            ];
            for (const edge of unsplitEdges)
                edge.seg = translateSegment(
                    edge.seg,
                    -this.origin[0],
                    -this.origin[1],
                );
        }
        const extent = inputBoundingBox
            ? boundingBoxMaxExtent(inputBoundingBox)
            : 0;
        const eps = epsilonsForExtent(extent);

        // Normalize input joins before intersecting curves. Converting straight
        // traversals to lines lets coincident pieces share one graph edge.
        normalizeInputEndpoints(unsplitEdges, eps, extent);
        for (const edge of unsplitEdges) {
            edge.seg = lineariseDegenerateSegment(edge.seg, eps.point);
        }

        splitLinearBeziers(unsplitEdges);
        splitAtSelfIntersections(unsplitEdges);

        const splitEdges = splitAtIntersections(unsplitEdges, eps);
        const majorGraph = findVertices(splitEdges, pathCount, eps);
        assertMajorGraphInvariants(majorGraph);

        const minorGraph = computeMinor(majorGraph);

        removeDanglingEdges(minorGraph, pathCount);
        assertMinorGraphInvariants(minorGraph);

        sortOutgoingEdgesByAngle(minorGraph);

        const dualGraphComponents = computeDual(minorGraph);
        assertDualGraphInvariants(dualGraphComponents);

        const nestingTrees = computeNestingTree(dualGraphComponents, eps);

        flagFaces(
            nestingTrees,
            inputs.map(({ fillRule }) => fillRule),
        );

        this.nestingTrees = nestingTrees;
    }

    get(op: PathBooleanOperation): Path[] {
        const predicate = (face: DualGraphVertex) =>
            operationPredicates[op](face.flags);

        switch (op) {
            case PathBooleanOperation.Division:
            case PathBooleanOperation.Fracture:
                return dumpFaces(this.nestingTrees, predicate).map((path) =>
                    this.restore(path),
                );
            default: {
                const selectedFaces = new Set(
                    getSelectedFaces(this.nestingTrees, predicate),
                );
                return [this.restore([...walkFaces(selectedFaces)])];
            }
        }
    }

    /*
     The atomic regions of the arrangement — one `Path` per face covered by at
     least one input path (each path under its own fill rule), in the same order
     as the `Fracture` operation. The index of a region in this array is the
     handle passed to `buildShape`. Drives the Shape Builder use case: render
     these as selectable regions, then merge a chosen subset with `buildShape`.
    */
    getFaces(): Path[] {
        return this.getRegions().paths;
    }

    /*
     Merges the regions at the given `getFaces` indices into a single shape,
     tracing the outline of their union (with holes where appropriate). Indices
     out of range are ignored. This is the Shape Builder "combine selection"
     operation.
    */
    buildShape(indices: Iterable<number>): Path {
        const { faces } = this.getRegions();
        const selected = new Set<DualGraphVertex>();
        for (const i of indices) {
            const face = faces[i];
            if (face) selected.add(face);
        }
        addNestedOuterFaces(this.nestingTrees, selected);
        return this.restore([...walkFaces(selected)]);
    }

    private getRegions(): { faces: DualGraphVertex[]; paths: Path[] } {
        if (!this.regions) {
            const regions = enumerateFaces(this.nestingTrees, (face) =>
                face.flags.some(Boolean),
            );
            this.regions = {
                faces: regions.faces,
                paths: regions.paths.map((path) => this.restore(path)),
            };
        }
        return this.regions;
    }
}

export const __testOnly = {
    computeDual,
    assertMajorGraphInvariants,
    assertMinorGraphInvariants,
    assertDualGraphInvariants,
};
