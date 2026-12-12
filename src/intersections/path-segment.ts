/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { vec2 } from "gl-matrix";

import { Epsilons, NEARLY_LINEAR_EPS } from "../config";
import {
    AABB,
    boundingBoxesOverlap,
    boundingBoxMaxExtent,
} from "../primitives/AABB";
import {
    arcSegmentToCenter,
    getEndPoint,
    translateSegment,
    PathSegment,
    pathSegmentBoundingBox,
    isNearlyLinearSegment,
    normalizeArcSegment,
    reversePathSegment,
    samplePathSegmentAt,
    pathSegmentTangentAtInto,
    splitSegmentAt,
} from "../primitives/PathSegment";
import {
    crossProduct,
    vectorDistance,
    createVector,
    Vector,
    vectorsEqual,
} from "../primitives/Vector";
import { deg2rad, lerp } from "../util/math";
import { circularArcIntersection } from "./circular-arcs";
import { lineBezierIntersection } from "./line-bezier";
import { lineSegmentIntersection, lineSegmentsIntersect } from "./line-segment";
import { lineSegmentAABBIntersect } from "./line-segment-AABB";
import { parameterTolerance } from "./parameter-tolerance";

type IntersectionSegment = {
    seg: PathSegment;
    startParam: number;
    endParam: number;
    boundingBox: AABB;
};

const hasAtMostOneCrossing = (() => {
    const first = [createVector(), createVector(), createVector()];
    const second = [createVector(), createVector(), createVector()];
    function differences(seg: PathSegment, scratch: Vector[]) {
        const active: Vector[] = [];
        for (let i = 2; i < seg.length; i++) {
            const delta = scratch[i - 2];
            vec2.sub(delta, seg[i] as Vector, seg[i - 1] as Vector);
            if (delta[0] !== 0 || delta[1] !== 0) active.push(delta);
        }
        return active;
    }
    return function hasAtMostOneCrossing(
        a: PathSegment,
        b: PathSegment,
    ): boolean {
        const da = differences(a, first),
            db = differences(b, second);
        if (!da.length || !db.length) return false;
        const monotone = (d: Vector[], axis: number) =>
            d.every((v) => v[axis] > 0) || d.every((v) => v[axis] < 0);
        if (![0, 1].some((axis) => monotone(da, axis) && monotone(db, axis)))
            return false;
        // Bezier derivatives lie in the convex hull of these control differences.
        // A shared monotone coordinate makes both curves graphs. Disjoint slope
        // ranges make their difference monotone, so it has at most one zero.
        let sign = 0;
        for (const u of da)
            for (const v of db) {
                const p = u[0] * v[1],
                    q = u[1] * v[0],
                    cross = p - q;
                // Cover the short subtraction/product dependency chain; a determinant
                // indistinguishable from zero cannot certify separate tangent ranges.
                if (
                    !Number.isFinite(cross) ||
                    Math.abs(cross) <=
                        8 * Number.EPSILON * (Math.abs(p) + Math.abs(q)) +
                            Number.MIN_VALUE
                )
                    return false;
                const next = Math.sign(cross);
                if (sign && sign !== next) return false;
                sign = next;
            }
        return true;
    };
})();

function subdivideIntersectionSegment(
    intSeg: IntersectionSegment,
): IntersectionSegment[] {
    const [seg0, seg1] = splitSegmentAt(intSeg.seg, 0.5);
    const midParam = (intSeg.startParam + intSeg.endParam) / 2;
    if (!(intSeg.startParam < midParam && midParam < intSeg.endParam))
        throw new Error(
            "Intersection subdivision cannot advance its parameter interval",
        );
    return [
        {
            seg: seg0,
            startParam: intSeg.startParam,
            endParam: midParam,
            boundingBox: pathSegmentBoundingBox(seg0),
        },
        {
            seg: seg1,
            startParam: midParam,
            endParam: intSeg.endParam,
            boundingBox: pathSegmentBoundingBox(seg1),
        },
    ];
}

function pathSegmentToLineSegment(seg: PathSegment): [Vector, Vector] {
    return [seg[1], getEndPoint(seg)];
}

function intersectionSegmentsOverlap(
    { seg: seg0, boundingBox: boundingBox0 }: IntersectionSegment,
    { seg: seg1, boundingBox: boundingBox1 }: IntersectionSegment,
    eps: Epsilons,
) {
    if (seg0[0] === "L") {
        if (seg1[0] === "L") {
            return lineSegmentsIntersect(
                [seg0[1], seg0[2]],
                [seg1[1], seg1[2]],
                eps,
            );
        } else {
            return lineSegmentAABBIntersect([seg0[1], seg0[2]], boundingBox1);
        }
    } else {
        if (seg1[0] === "L") {
            return lineSegmentAABBIntersect([seg1[1], seg1[2]], boundingBox0);
        } else {
            return boundingBoxesOverlap(boundingBox0, boundingBox1);
        }
    }
}

export function segmentsEqual(
    seg0: PathSegment,
    seg1: PathSegment,
    eps: number,
): boolean {
    if (seg0[0] !== seg1[0]) return false;
    if (seg0[0] === "A" && seg1[0] === "A") {
        // Rotation of a circular arc leaves its shape unchanged. Elliptical
        // arcs entering the graph have their radii and rotation normalized.
        return (
            vectorsEqual(seg0[1], seg1[1], eps) &&
            Math.abs(seg0[2] - seg1[2]) < eps &&
            Math.abs(seg0[3] - seg1[3]) < eps &&
            (Math.abs(seg0[2] - seg0[3]) < eps ||
                Math.abs(seg0[4] - seg1[4]) < eps) &&
            seg0[5] === seg1[5] &&
            seg0[6] === seg1[6] &&
            vectorsEqual(seg0[7], seg1[7], eps)
        );
    }
    // Line and Bezier tuples contain only points after the segment type.
    for (let i = 1; i < seg0.length; i++) {
        if (!vectorsEqual(seg0[i] as Vector, seg1[i] as Vector, eps))
            return false;
    }
    return true;
}

const lineSegmentsCollinear = (() => {
    const direction = createVector();
    const offset = createVector();
    return function lineSegmentsCollinear(
        a: [Vector, Vector],
        b: [Vector, Vector],
        eps: number,
    ): boolean {
        // Parallel directions alone do not establish collinearity; nor is a
        // normalized dot product exactly one for every truly parallel pair.
        // Bound the perpendicular displacement of both endpoints, symmetrically.
        const onLine = (line: [Vector, Vector], points: [Vector, Vector]) => {
            vec2.sub(direction, line[1], line[0]);
            const length = Math.hypot(...direction);
            if (length === 0) return false;
            return points.every((p) => {
                vec2.sub(offset, p, line[0]);
                return (
                    Math.abs(crossProduct(direction, offset)) <= eps * length
                );
            });
        };
        return onLine(a, b) && onLine(b, a);
    };
})();

function collinearLineSegmentIntersection(
    a: [Vector, Vector],
    b: [Vector, Vector],
): [number, number][] {
    // Project onto A's dominant coordinate, then intersect parameter intervals.
    // Reporting their endpoints once avoids duplicate rounded endpoint splits.
    const axis =
        Math.abs(a[1][0] - a[0][0]) >= Math.abs(a[1][1] - a[0][1]) ? 0 : 1;
    const delta = a[1][axis] - a[0][axis];
    if (delta === 0) return [];
    const s0 = (b[0][axis] - a[0][axis]) / delta;
    const s1 = (b[1][axis] - a[0][axis]) / delta;
    if (s0 === s1) return [];
    const lo = Math.max(0, Math.min(s0, s1)),
        hi = Math.min(1, Math.max(s0, s1));
    if (lo > hi) return [];
    const pair = (s: number): [number, number] => [
        s,
        Math.max(0, Math.min(1, (s - s0) / (s1 - s0))),
    ];
    return lo === hi ? [pair(lo)] : [pair(lo), pair(hi)];
}

/* One reported crossing: where it lands on each curve, and how far apart the
 two curves are at those parameters. */
type Candidate = {
    t0: number;
    t1: number;
    gap: number;
};

// Adjacent subdivision leaves can report the same shallow contact. Sample
// the distance between the curves along the parameter interval joining two
// reports. Separation inside that interval distinguishes nearby crossings.
const SEPARATION_SAMPLES = 8;

// Refine both curve parameters together. A correspondence constrained to a
// straight line in parameter space can miss a second, shallow crossing.
// This includes arcs: chord fractions are only initial parameter estimates,
// especially for a flat Bezier whose speed along the chord is not constant.
const refineRoot = (() => {
    const a = createVector();
    const b = createVector();
    const residual = createVector();
    return function refineRoot(
        seg0: PathSegment,
        seg1: PathSegment,
        initial: Candidate,
    ): Candidate {
        let best = initial;
        const roundoff =
            32 *
            Number.EPSILON *
            (segmentCoordinateScale(seg0) + segmentCoordinateScale(seg1));

        for (;;) {
            const p = samplePathSegmentAt(seg0, best.t0),
                q = samplePathSegmentAt(seg1, best.t1);
            pathSegmentTangentAtInto(seg0, best.t0, a);
            pathSegmentTangentAtInto(seg1, best.t1, b);
            const det = crossProduct(a, b);
            if (det === 0 || best.gap <= roundoff) return best;
            vec2.sub(residual, p, q);
            const dt0 = -crossProduct(residual, b) / det,
                dt1 = -crossProduct(residual, a) / det;
            if (!Number.isFinite(dt0) || !Number.isFinite(dt1)) return best;
            let step = 1;
            for (;;) {
                const t0 = Math.max(0, Math.min(1, best.t0 + step * dt0));
                const t1 = Math.max(0, Math.min(1, best.t1 + step * dt1));
                if (t0 === best.t0 && t1 === best.t1) return best;
                const p = samplePathSegmentAt(seg0, t0),
                    q = samplePathSegmentAt(seg1, t1);
                const gap = vectorDistance(p, q);
                if (gap < best.gap) {
                    const improvement = best.gap - gap;
                    best = { t0, t1, gap };
                    if (improvement <= roundoff) return best;
                    break;
                }
                step /= 2;
            }
        }
    };
})();

function segmentCoordinateScale(seg: PathSegment): number {
    let scale =
        seg[0] === "A" ? Math.max(Math.abs(seg[2]), Math.abs(seg[3])) : 0;
    for (const p of seg)
        if (Array.isArray(p))
            scale = Math.max(scale, Math.abs(p[0]), Math.abs(p[1]));
    return scale;
}

const rootUncertainty = (() => {
    const a = createVector();
    const b = createVector();
    return function rootUncertainty(
        seg0: PathSegment,
        seg1: PathSegment,
        candidate: Candidate,
    ): [number, number] {
        // The polynomial rounding estimate excludes ellipse reconstruction and
        // trigonometry. For arcs, staysTogether compares sampled distances alone.
        if (seg0[0] === "A" || seg1[0] === "A") return [Infinity, Infinity];

        pathSegmentTangentAtInto(seg0, candidate.t0, a);
        pathSegmentTangentAtInto(seg1, candidate.t1, b);
        const determinant = Math.abs(crossProduct(a, b));
        if (determinant === 0) return [Infinity, Infinity];
        // Sampling and tangent evaluation each have a short arithmetic dependency
        // chain. Propagate their rounding envelope through the inverse Jacobian;
        // unlike a fixed angular threshold, this scales with the actual geometry.
        const error =
            candidate.gap +
            32 *
                Number.EPSILON *
                (segmentCoordinateScale(seg0) + segmentCoordinateScale(seg1));
        // Near a multiple root, the Newton correction underestimates parameter
        // error by its multiplicity. Bezout bounds that multiplicity by the
        // product of degrees (a conic for an ellipse, at most cubic for Beziers).
        const degree = (seg: PathSegment) =>
            seg[0] === "C" ? 3 : seg[0] === "L" ? 1 : 2;
        const multiplicity = degree(seg0) * degree(seg1);
        return [
            (multiplicity * error * Math.hypot(...b)) / determinant,
            (multiplicity * error * Math.hypot(...a)) / determinant,
        ];
    };
})();

function staysTogether(
    seg0: PathSegment,
    seg1: PathSegment,
    a: Candidate,
    b: Candidate,
    eps: Epsilons,
): boolean {
    const ua = rootUncertainty(seg0, seg1, a),
        ub = rootUncertainty(seg0, seg1, b);
    if (
        Math.abs(a.t0 - b.t0) > ua[0] + ub[0] + eps.param ||
        Math.abs(a.t1 - b.t1) > ua[1] + ub[1] + eps.param
    )
        return false;
    for (let k = 1; k < SEPARATION_SAMPLES; k++) {
        const s = k / SEPARATION_SAMPLES;
        const p = samplePathSegmentAt(seg0, lerp(a.t0, b.t0, s));
        const q = samplePathSegmentAt(seg1, lerp(a.t1, b.t1, s));
        if (vectorDistance(p, q) > eps.point) return false;
    }
    return true;
}

// For arcs on a common ellipse, intersect their angular intervals directly.
// An empty interval means the arcs are disjoint. Return null if this test
// cannot establish a common ellipse and subdivision must decide.
const TAU_ARC = 2 * Math.PI;

function coincidentArcIntersection(
    seg0: PathSegment,
    seg1: PathSegment,
    eps: Epsilons,
): [number, number][] | null {
    if (seg0[0] !== "A" || seg1[0] !== "A") return null;

    const c0 = arcSegmentToCenter(normalizeArcSegment(seg0));
    const c1 = arcSegmentToCenter(normalizeArcSegment(seg1));
    if (!c0 || !c1) return null;

    if (
        Math.abs(c0.center[0] - c1.center[0]) > eps.point ||
        Math.abs(c0.center[1] - c1.center[1]) > eps.point ||
        Math.abs(c0.rx - c1.rx) > eps.point ||
        Math.abs(c0.ry - c1.ry) > eps.point
    ) {
        return null;
    }

    const biggest = Math.max(c0.rx, c0.ry);
    if (!(biggest > 0)) return null;
    // Convert the point tolerance to an angle using the largest radius.
    const angleEps = eps.point / biggest;

    /*
     A circle looks the same however it is turned, an ellipse only after half a
     turn. The remaining way to spell one ellipse — radii swapped and a quarter
     turn applied — is left to the subdivision rather than guessed at.
    */
    if (Math.abs(c0.rx - c0.ry) > eps.point) {
        const turned = Math.abs((((c0.phi - c1.phi) % 180) + 180) % 180);
        if (Math.min(turned, 180 - turned) > (angleEps * 180) / Math.PI) {
            return null;
        }
    }

    if (
        Math.abs(c0.deltaTheta) < angleEps ||
        Math.abs(c1.deltaTheta) < angleEps
    ) {
        return null;
    }

    // Arc parameters are relative to each ellipse’s rotated axes. Add the
    // axis rotation before comparing spans so equivalent circles and
    // half-turned ellipses use a common angular frame.
    const off0 = deg2rad(c0.phi);
    const off1 = deg2rad(c1.phi);

    // Each arc as an increasing interval of angle; direction is carried by
    // `deltaTheta` and put back when converting to a parameter.
    const span = (c: typeof c0, off: number): [number, number] => {
        const a = c.theta1 + off;
        const b = c.theta1 + c.deltaTheta + off;
        return a <= b ? [a, b] : [b, a];
    };
    const [lo0, hi0] = span(c0, off0);
    const [lo1, hi1] = span(c1, off1);

    const paramAt = (c: typeof c0, off: number, theta: number) => {
        const t = (theta - off - c.theta1) / c.deltaTheta;
        return t < 0 ? 0 : t > 1 ? 1 : t;
    };

    /*
     Neither arc spans more than a full turn, so at most two whole-turn shifts
     of the second can meet the first, and the overlap is at most two intervals.
    */
    const out: [number, number][] = [];
    const kFrom = Math.floor((lo0 - hi1) / TAU_ARC);
    const kTo = Math.ceil((hi0 - lo1) / TAU_ARC);
    for (let k = kFrom; k <= kTo; k++) {
        const shift = k * TAU_ARC;
        const from = Math.max(lo0, lo1 + shift);
        const to = Math.min(hi0, hi1 + shift);
        if (to < from - angleEps) continue;

        if (to - from <= angleEps) {
            // Meeting at a single angle: a contact, not an overlap.
            const mid = (from + to) / 2;
            out.push([paramAt(c0, off0, mid), paramAt(c1, off1, mid - shift)]);
            continue;
        }

        out.push([paramAt(c0, off0, from), paramAt(c1, off1, from - shift)]);
        out.push([paramAt(c0, off0, to), paramAt(c1, off1, to - shift)]);
    }

    return out;
}

/*
 Whether two pieces of curve are the same piece traversed opposite ways.

 Reversing allocates, and this sits in the subdivision's innermost loop, so the
 endpoints are checked first: they have to cross-match before it is worth
 building the reversed segment at all.
*/
function leavesCoincideReversed(
    seg0: PathSegment,
    seg1: PathSegment,
    eps: Epsilons,
): boolean {
    if (seg0[0] !== seg1[0]) return false;

    // `seg[1]` is the start point whatever the type. Read the endpoints in
    // place rather than through `pathSegmentToLineSegment`, which builds a
    // pair: this runs on every surviving leaf pair of every subdivision.
    if (
        !vectorsEqual(seg0[1], getEndPoint(seg1), eps.point) ||
        !vectorsEqual(getEndPoint(seg0), seg1[1], eps.point)
    ) {
        return false;
    }

    return segmentsEqual(seg0, reversePathSegment(seg1), eps.point);
}

// For overlapping segments with a linear parameter correspondence, fit the
// map from the first and last reports. Intersect both parameter domains
// and sample the proposed overlap to verify the curves coincide. A short
// or poorly conditioned run falls back to a single contact.
const OVERLAP_VERIFY_SAMPLES = 16;

function overlapEnds(
    seg0: PathSegment,
    seg1: PathSegment,
    group: Candidate[],
    eps: Epsilons,
): [[number, number], [number, number]] | null {
    if (group.length < 2) return null;

    const first = group[0];
    const last = group[group.length - 1];

    const dt0 = last.t0 - first.t0;
    const dt1 = last.t1 - first.t1;
    if (Math.abs(dt0) < eps.param || Math.abs(dt1) < eps.param) return null;

    const slope = dt1 / dt0;
    if (!Number.isFinite(slope)) return null;

    const t1At = (t0: number) => first.t1 + (t0 - first.t0) * slope;
    const t0At = (t1: number) => first.t0 + (t1 - first.t1) / slope;

    // Where the correspondence keeps both parameters inside their own segment.
    const bound0 = t0At(0);
    const bound1 = t0At(1);
    let lo = Math.max(0, Math.min(bound0, bound1));
    let hi = Math.min(1, Math.max(bound0, bound1));
    if (!(hi > lo)) return null;

    const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
    // Land exactly on the ends rather than a hair inside them, so that
    // `splitAtIntersections` recognizes and drops a split it should not make.
    const snap = (t: number) => (t < eps.param ? 0 : t > 1 - eps.param ? 1 : t);

    lo = snap(lo);
    hi = snap(hi);

    const ends: [[number, number], [number, number]] = [
        [lo, snap(clamp01(t1At(lo)))],
        [hi, snap(clamp01(t1At(hi)))],
    ];

    const a = samplePathSegmentAt(seg0, ends[0][0]);
    const b = samplePathSegmentAt(seg0, ends[1][0]);
    if (vectorDistance(a, b) <= eps.point) return null;

    for (let k = 0; k <= OVERLAP_VERIFY_SAMPLES; k++) {
        const s = k / OVERLAP_VERIFY_SAMPLES;
        const p = samplePathSegmentAt(seg0, lerp(ends[0][0], ends[1][0], s));
        const q = samplePathSegmentAt(seg1, lerp(ends[0][1], ends[1][1], s));
        if (vectorDistance(p, q) > eps.point) return null;
    }

    return ends;
}

// A shallow crossing can lie close to an exact shared endpoint. At the scale
// of the full control polygons their residuals can round to the same value.
// Recheck that cluster in coordinates measured from the join, on the short
// portions containing the reports. Both parameters then increase away from
// zero and the error bound reflects only the geometry being sampled.
function resolveEndpointCluster(
    seg0: PathSegment,
    seg1: PathSegment,
    group: Candidate[],
    eps: Epsilons,
): [number, number][] | null {
    if (seg0[0] === "A" || seg1[0] === "A") return null;
    const endpoint = group.find(
        (c) =>
            (c.t0 === 0 || c.t0 === 1) &&
            (c.t1 === 0 || c.t1 === 1) &&
            c.gap === 0,
    );
    if (!endpoint) return null;
    const distance = (t: number, end: number) => (end === 0 ? t : 1 - t);
    let width0 = 0,
        width1 = 0;
    for (const c of group) {
        width0 = Math.max(width0, 2 * distance(c.t0, endpoint.t0));
        width1 = Math.max(width1, 2 * distance(c.t1, endpoint.t1));
    }
    if (!(width0 > 0 && width0 < 1 && width1 > 0 && width1 < 1)) return null;
    const prefix = (seg: PathSegment, end: number, width: number) => {
        const oriented = end === 0 ? seg : reversePathSegment(seg);
        const [x, y] = oriented[1];
        return splitSegmentAt(translateSegment(oriented, -x, -y), width)[0];
    };
    const a = prefix(seg0, endpoint.t0, width0);
    const b = prefix(seg1, endpoint.t1, width1);
    const local = group.map((c) => {
        const t0 = distance(c.t0, endpoint.t0) / width0;
        const t1 = distance(c.t1, endpoint.t1) / width1;
        const gap = vectorDistance(
            samplePathSegmentAt(a, t0),
            samplePathSegmentAt(b, t1),
        );
        return refineRoot(a, b, { t0, t1, gap });
    });
    const roundoff =
        32 *
        Number.EPSILON *
        (segmentCoordinateScale(a) + segmentCoordinateScale(b));
    const localEps = {
        ...eps,
        point: Math.min(eps.point, roundoff),
        param: eps.param / Math.max(width0, width1),
    };
    const contacts = clusterCandidates(a, b, local, localEps).map(
        (cluster): [number, number] => {
            const [u, v] = refineContact(a, b, cluster);
            return [
                distance(u * width0, endpoint.t0),
                distance(v * width1, endpoint.t1),
            ];
        },
    );
    return endpoint.t0 === 1 ? contacts.reverse() : contacts;
}

function clusterCandidates(
    seg0: PathSegment,
    seg1: PathSegment,
    candidates: Candidate[],
    eps: Epsilons,
): Candidate[][] {
    const sorted = [...candidates].sort((a, b) => a.t0 - b.t0);
    const groups: Candidate[][] = [[sorted[0]]];
    for (let i = 1; i < sorted.length; i++) {
        const group = groups[groups.length - 1];
        const previous = group[group.length - 1];
        if (staysTogether(seg0, seg1, previous, sorted[i], eps)) {
            group.push(sorted[i]);
        } else {
            groups.push([sorted[i]]);
        }
    }

    return groups;
}

function groupCandidates(
    seg0: PathSegment,
    seg1: PathSegment,
    candidates: Candidate[],
    eps: Epsilons,
): [number, number][] {
    if (candidates.length <= 1) {
        return candidates.map((c) => [c.t0, c.t1]);
    }

    // Coincident edges can merge only when their segment representations
    // match. Input normalization gives straight traversals a common form.
    const sameType = seg0[0] === seg1[0];

    return clusterCandidates(seg0, seg1, candidates, eps).flatMap((group) => {
        const ends = sameType ? overlapEnds(seg0, seg1, group, eps) : null;
        if (ends) return ends as [number, number][];
        if (group.length > 1) {
            const contacts = resolveEndpointCluster(seg0, seg1, group, eps);
            if (contacts) return contacts;
        }
        return [refineContact(seg0, seg1, group) as [number, number]];
    });
}

// Approximate the contact by minimizing the gap along the parameter line
// between the outermost reports. Keep the best original report if the
// golden-section search cannot improve its residual.
const INV_GOLDEN = (Math.sqrt(5) - 1) / 2;

function refineContact(
    seg0: PathSegment,
    seg1: PathSegment,
    group: Candidate[],
): [number, number] {
    let best = group[0];
    for (const c of group) if (c.gap < best.gap) best = c;
    if (group.length < 2) return [best.t0, best.t1];

    // The group is in order of t0, so its ends bracket the contact.
    const first = group[0];
    const last = group[group.length - 1];
    const at = (s: number): Candidate => {
        const t0 = lerp(first.t0, last.t0, s);
        const t1 = lerp(first.t1, last.t1, s);
        const p = samplePathSegmentAt(seg0, t0);
        const q = samplePathSegmentAt(seg1, t1);
        return { t0, t1, gap: vectorDistance(p, q) };
    };

    let lo = 0;
    let hi = 1;
    let c = hi - INV_GOLDEN * (hi - lo);
    let d = lo + INV_GOLDEN * (hi - lo);
    let fc = at(c);
    let fd = at(d);
    while (lo < c && c < d && d < hi) {
        if (fc.gap < fd.gap) {
            hi = d;
            d = c;
            fd = fc;
            c = hi - INV_GOLDEN * (hi - lo);
            fc = at(c);
        } else {
            lo = c;
            c = d;
            fc = fd;
            d = lo + INV_GOLDEN * (hi - lo);
            fd = at(d);
        }
    }

    const refined = fc.gap < fd.gap ? fc : fd;
    return refined.gap < best.gap
        ? [refined.t0, refined.t1]
        : [best.t0, best.t1];
}

const polynomialHullsOverlap = (() => {
    const direction = createVector();
    const offset = createVector();
    return function polynomialHullsOverlap(
        a: PathSegment,
        b: PathSegment,
    ): boolean {
        const pa = a.slice(1) as Vector[],
            pb = b.slice(1) as Vector[];
        const origin = pa[0];
        // A shared endpoint already witnesses a hull intersection.
        for (const p of [pa[0], pa[pa.length - 1]])
            for (const q of [pb[0], pb[pb.length - 1]])
                if (p[0] === q[0] && p[1] === q[1]) return true;
        const roundoff =
            32 *
            Number.EPSILON *
            (segmentCoordinateScale(a) + segmentCoordinateScale(b));
        // Any separating axis proves the convex control hulls disjoint. Testing
        // every control-polygon pair includes every hull edge without constructing
        // either hull; projection is relative to one point to avoid cancellation.
        for (const polygon of [pa, pb])
            for (let i = 0; i < polygon.length; i++)
                for (let j = i + 1; j < polygon.length; j++) {
                    vec2.sub(direction, polygon[j], polygon[i]);
                    const [dx, dy] = direction;
                    if (dx === 0 && dy === 0) continue;
                    let minA = Infinity,
                        maxA = -Infinity,
                        minB = Infinity,
                        maxB = -Infinity;
                    for (const p of pa) {
                        vec2.sub(offset, p, origin);
                        const v = crossProduct(direction, offset);
                        minA = Math.min(minA, v);
                        maxA = Math.max(maxA, v);
                    }
                    for (const p of pb) {
                        vec2.sub(offset, p, origin);
                        const v = crossProduct(direction, offset);
                        minB = Math.min(minB, v);
                        maxB = Math.max(maxB, v);
                    }
                    const error = roundoff * Math.hypot(dx, dy);
                    if (maxA < minB - error || maxB < minA - error)
                        return false;
                }
        return true;
    };
})();

// When one coordinate is identical and strictly monotone in the parameter,
// a contact must occur at equal parameters after aligning the traversals.
// One-signed control differences in the other coordinate then rule out
// interior contacts by positivity of the Bernstein basis.
function separatedBezierContacts(
    a: PathSegment,
    b: PathSegment,
): [number, number][] | null {
    if ((a[0] !== "Q" && a[0] !== "C") || a[0] !== b[0]) return null;
    const last = a.length - 1;
    for (const axis of [0, 1] as const) {
        const start = a[1][axis],
            end = getEndPoint(a)[axis];
        if (start === end) continue;
        const forward = b[1][axis] === start && getEndPoint(b)[axis] === end;
        if (!forward && (b[1][axis] !== end || getEndPoint(b)[axis] !== start))
            continue;

        const other = axis === 0 ? 1 : 0;
        const indexInB = (i: number) => (forward ? i : last + 1 - i);
        let previous = start,
            positive = false,
            negative = false;
        let matched = true;
        for (let i = 1; i <= last; i++) {
            const p = a[i] as Vector,
                q = b[indexInB(i)] as Vector;
            if (
                p[axis] !== q[axis] ||
                (start < end ? p[axis] < previous : p[axis] > previous)
            ) {
                matched = false;
                break;
            }
            previous = p[axis];
            positive ||= p[other] > q[other];
            negative ||= p[other] < q[other];
        }
        if (!matched || positive === negative) continue;
        const contacts: [number, number][] = [];
        if (a[1][other] === (b[indexInB(1)] as Vector)[other])
            contacts.push([0, forward ? 0 : 1]);
        if (getEndPoint(a)[other] === (b[indexInB(last)] as Vector)[other])
            contacts.push([1, forward ? 1 : 0]);
        return contacts;
    }
    return null;
}

export function pathSegmentIntersection(
    a: PathSegment,
    b: PathSegment,
    eps: Epsilons,
): [number, number][] {
    const resolution = eps.point;
    if (
        [a, b].some(
            (s) => s[0] === "L" && s[1][0] === s[2][0] && s[1][1] === s[2][1],
        )
    )
        return [];
    // Prove separation before pair-local translation can round the controls.
    const separated = separatedBezierContacts(a, b);
    if (separated) return separated;
    // Intersections depend on relative coordinates. A distant unrelated path
    // must not enlarge the arithmetic envelope of this pair's tiny contacts.
    const p = a[1],
        q = b[1];
    const origin = p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]) ? p : q;
    a = translateSegment(a, -origin[0], -origin[1]);
    b = translateSegment(b, -origin[0], -origin[1]);
    // Nearby polynomial curves are not necessarily coincident. Bound that
    // comparison by evaluation error, independently of subdivision resolution.
    if (a[0] !== "A" && b[0] !== "A")
        eps = {
            ...eps,
            point: Math.min(
                eps.point,
                32 *
                    Number.EPSILON *
                    (segmentCoordinateScale(a) + segmentCoordinateScale(b)),
            ),
        };
    // An endpoint can meet the other line within the input coincidence
    // tolerance without making the two supporting lines collinear. Using the
    // arithmetic overlap envelope for both decisions misses such contacts.
    const endpointEps =
        a[0] === "L" && b[0] === "L" ? { ...eps, point: resolution } : eps;
    eps = {
        ...eps,
        param: Math.min(
            parameterTolerance(a, endpointEps),
            parameterTolerance(b, endpointEps),
        ),
    };
    // Give each unordered pair the same numerical solve regardless of which
    // operand the broad-phase traversal encounters first. This does not decide
    // correctness: the resulting arrangement still faces independent coverage
    // and area checks, but avoids two answers from rounding-dependent seeds.
    if (JSON.stringify(a) > JSON.stringify(b))
        return intersectOrdered(b, a, eps, resolution).map(([s, t]) => [t, s]);
    return intersectOrdered(a, b, eps, resolution);
}

function intersectOrdered(
    seg0: PathSegment,
    seg1: PathSegment,
    eps: Epsilons,
    resolution: number,
): [number, number][] {
    if (seg0[0] === "L" && seg1[0] === "L") {
        const segLine0: [Vector, Vector] = [seg0[1], seg0[2]];
        const segLine1: [Vector, Vector] = [seg1[1], seg1[2]];

        if (lineSegmentsCollinear(segLine0, segLine1, eps.point)) {
            return collinearLineSegmentIntersection(segLine0, segLine1);
        }

        const st = lineSegmentIntersection(segLine0, segLine1, eps);

        return st ? [st] : [];
    }

    const lineBezier = lineBezierIntersection(seg0, seg1, eps);
    if (lineBezier) return lineBezier;
    const reversedLineBezier = lineBezierIntersection(seg1, seg0, eps);
    if (reversedLineBezier) return reversedLineBezier.map(([a, b]) => [b, a]);

    const coincidentArcs = coincidentArcIntersection(seg0, seg1, eps);
    if (coincidentArcs) return coincidentArcs;
    const circularArcs = circularArcIntersection(seg0, seg1, eps);
    if (circularArcs) return circularArcs;

    // https://math.stackexchange.com/questions/20321/how-can-i-tell-when-two-cubic-b%C3%A9zier-curves-intersect

    const pairs: [IntersectionSegment, IntersectionSegment][] = [
        [
            {
                seg: seg0,
                startParam: 0,
                endParam: 1,
                boundingBox: pathSegmentBoundingBox(seg0),
            },
            {
                seg: seg1,
                startParam: 0,
                endParam: 1,
                boundingBox: pathSegmentBoundingBox(seg1),
            },
        ],
    ];

    const polynomialPair = seg0[0] !== "A" && seg1[0] !== "A";
    const candidates: Candidate[] = [];

    function pushCandidate(t0: number, t1: number) {
        const p = samplePathSegmentAt(seg0, t0);
        const q = samplePathSegmentAt(seg1, t1);
        candidates.push({
            t0,
            t1,
            gap: vectorDistance(p, q),
        });
    }

    // Connected segments provide exact endpoint roots. Seed them explicitly:
    // subdivision near a tangent can otherwise report only an approximate
    // nearby contact and introduce a spurious short edge.
    for (const t0 of [0, 1]) {
        const p = t0 ? getEndPoint(seg0) : seg0[1];
        for (const t1 of [0, 1]) {
            const q = t1 ? getEndPoint(seg1) : seg1[1];
            if (p[0] === q[0] && p[1] === q[1]) pushCandidate(t0, t1);
        }
    }

    function pushLineSegmentIntersection(
        seg0: IntersectionSegment,
        seg1: IntersectionSegment,
    ) {
        const lineSegment0 = pathSegmentToLineSegment(seg0.seg);
        const lineSegment1 = pathSegmentToLineSegment(seg1.seg);
        const st = lineSegmentIntersection(lineSegment0, lineSegment1, eps);
        if (st) {
            pushCandidate(
                lerp(seg0.startParam, seg0.endParam, st[0]),
                lerp(seg1.startParam, seg1.endParam, st[1]),
            );
        }
    }

    function isLinear(seg: IntersectionSegment) {
        return (
            isNearlyLinearSegment(
                seg.seg,
                Math.min(NEARLY_LINEAR_EPS, eps.point / 4),
            ) ||
            boundingBoxMaxExtent(seg.boundingBox) <= eps.linear ||
            seg.endParam - seg.startParam < eps.param
        );
    }

    function withinPointResolution(seg: IntersectionSegment) {
        const box = seg.boundingBox;
        return (
            isNearlyLinearSegment(seg.seg, 0) ||
            Math.hypot(box.right - box.left, box.bottom - box.top) <=
                resolution ||
            seg.endParam - seg.startParam < eps.param
        );
    }

    // Depth first traversal keeps pending work proportional to subdivision
    // depth rather than the breadth of a coincident run. No pair is discarded.
    while (pairs.length) {
        const [seg0, seg1] = pairs.pop()!;
        if (segmentsEqual(seg0.seg, seg1.seg, eps.point)) {
            // The ends of a coincident leaf delimit a shared boundary.
            pushCandidate(seg0.startParam, seg1.startParam);
            pushCandidate(seg0.endParam, seg1.endParam);
            continue;
        }

        if (leavesCoincideReversed(seg0.seg, seg1.seg, eps)) {
            pushCandidate(seg0.startParam, seg1.endParam);
            pushCandidate(seg0.endParam, seg1.startParam);
            continue;
        }

        if (polynomialPair && !polynomialHullsOverlap(seg0.seg, seg1.seg))
            continue;
        let isLinear0 = isLinear(seg0);
        let isLinear1 = isLinear(seg1);
        if (
            polynomialPair &&
            isLinear0 &&
            isLinear1 &&
            !hasAtMostOneCrossing(seg0.seg, seg1.seg)
        ) {
            // Flatness cannot rule out a shallow excursion with two crossings.
            // If their tangent ranges do not certify a single crossing, refine
            // until no two points in either remaining piece can be distinct
            // vertices at the configured geometric resolution.
            isLinear0 = withinPointResolution(seg0);
            isLinear1 = withinPointResolution(seg1);
        }

        if (isLinear0 && isLinear1) {
            pushLineSegmentIntersection(seg0, seg1);
            continue;
        }

        // Split the larger unresolved piece, or both on a tie. This lets a
        // subdivided curve meet an identical unsplit child on the next visit.
        let split0 = !isLinear0;
        let split1 = !isLinear1;
        if (split0 && split1) {
            const extent0 = boundingBoxMaxExtent(seg0.boundingBox);
            const extent1 = boundingBoxMaxExtent(seg1.boundingBox);
            if (extent0 < extent1) split0 = false;
            if (extent1 < extent0) split1 = false;
        }
        const parts0 = split0 ? subdivideIntersectionSegment(seg0) : [seg0];
        const parts1 = split1 ? subdivideIntersectionSegment(seg1) : [seg1];
        for (const a of parts0) {
            for (const b of parts1) {
                if (intersectionSegmentsOverlap(a, b, eps)) pairs.push([a, b]);
            }
        }
    }

    return groupCandidates(
        seg0,
        seg1,
        candidates.map((c) => refineRoot(seg0, seg1, c)),
        eps,
    );
}
