/*
 * SPDX-FileCopyrightText: 2026 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { expect, jest, test } from "@jest/globals";

import { AssertionError } from "../../src/assert";
import { __testOnly } from "../../src/path-boolean";
import { pathSegmentBoundingBox } from "../../src/primitives/PathSegment";

const { assertMajorGraphInvariants } = __testOnly;

const createValidGraph = () => {
    const v0: any = { point: [0, 0], outgoingEdges: [] };
    const v1: any = { point: [1, 0], outgoingEdges: [] };
    const seg: any = ["L", [0, 0], [1, 0]];
    const segTwin: any = ["L", [1, 0], [0, 0]];

    const edge: any = {
        seg,
        parent: 1,
        boundingBox: pathSegmentBoundingBox(seg),
        incidentVertices: [v0, v1],
        directionFlag: false,
        directionFlagA: false,
        directionFlagB: false,
        twin: null,
    };
    const twin: any = {
        seg: segTwin,
        parent: 1,
        boundingBox: pathSegmentBoundingBox(segTwin),
        incidentVertices: [v1, v0],
        directionFlag: false,
        directionFlagA: false,
        directionFlagB: false,
        twin: edge,
    };

    edge.twin = twin;
    v0.outgoingEdges.push(edge);
    v1.outgoingEdges.push(twin);

    return {
        graph: { edges: [edge, twin], vertices: [v0, v1] },
        edge,
        twin,
        v0,
        v1,
    };
};

test("dev invariants catch broken twin structure", () => {
    const v0: any = { point: [0, 0], outgoingEdges: [] };
    const v1: any = { point: [1, 0], outgoingEdges: [] };
    const seg: any = ["L", [0, 0], [1, 0]];
    const edge: any = {
        seg,
        parent: 1,
        boundingBox: pathSegmentBoundingBox(seg),
        incidentVertices: [v0, v1],
        directionFlag: false,
        directionFlagA: false,
        directionFlagB: false,
        twin: null,
    };

    v0.outgoingEdges.push(edge);
    v1.outgoingEdges.push(edge);

    const graph: any = { edges: [edge], vertices: [v0, v1] };

    expect(() => assertMajorGraphInvariants(graph)).toThrow(AssertionError);
});

test("dev invariants catch vertex without outgoing edges", () => {
    const { graph, v0 } = createValidGraph();
    v0.outgoingEdges = [];

    expect(() => assertMajorGraphInvariants(graph)).toThrow(AssertionError);
});

test("dev invariants catch edge without twin", () => {
    const { graph, edge } = createValidGraph();
    edge.twin = null;

    expect(() => assertMajorGraphInvariants(graph)).toThrow(AssertionError);
});

test("dev invariants catch non-reciprocal twin", () => {
    const { graph, twin } = createValidGraph();
    twin.twin = null;

    expect(() => assertMajorGraphInvariants(graph)).toThrow(AssertionError);
});

test("dev invariants catch edge missing from outgoing edges", () => {
    const { graph, v0, twin } = createValidGraph();
    v0.outgoingEdges = [twin];

    expect(() => assertMajorGraphInvariants(graph)).toThrow(AssertionError);
});

test("dev invariants catch twin missing from outgoing edges", () => {
    const { graph, v1 } = createValidGraph();
    v1.outgoingEdges = [];

    expect(() => assertMajorGraphInvariants(graph)).toThrow(AssertionError);
});

// K3,3 has reciprocal half-edges and closed face walks, but no planar embedding.
// Development checks diagnose the invalid topology before face selection.
function nonPlanarGraph() {
    const points = [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 0],
        [1, 1],
        [1, 2],
    ];
    const vertices = points.map(() => ({ outgoingEdges: [] as any[] }));
    const edges: any[] = [];
    for (let a = 0; a < 3; a++)
        for (let b = 3; b < 6; b++) {
            const forward: any = {
                segments: [["L", points[a], points[b]]],
                parents: [true],
                windings: [1],
                directionFlag: false,
                incidentVertices: [vertices[a], vertices[b]],
                twin: null,
            };
            const backward: any = {
                segments: [["L", points[b], points[a]]],
                parents: [true],
                windings: [-1],
                directionFlag: false,
                incidentVertices: [vertices[b], vertices[a]],
                twin: forward,
            };
            forward.twin = backward;
            vertices[a].outgoingEdges.push(forward);
            vertices[b].outgoingEdges.push(backward);
            edges.push(forward, backward);
        }
    for (const vertex of vertices)
        vertex.outgoingEdges.forEach((edge, index) => {
            edge.indexInVertex = index;
        });
    return { edges, vertices, cycles: [] };
}

// A theta graph has two vertices joined by three curves. Reversing its
// rotation at both vertices preserves Euler's identity and all links, but
// produces two exterior faces. A zero-area cycle has no exterior face.
function multipleOuterFacesGraph() {
    const a: [number, number] = [0, 0],
        b: [number, number] = [1, 0];
    const vertices = [
        { outgoingEdges: [] as any[] },
        { outgoingEdges: [] as any[] },
    ];
    const edges: any[] = [];
    for (const y of [-1, 0, 1]) {
        const forward: any = {
            segments: [["Q", a, [0.5, y], b]],
            parents: [true],
            windings: [1],
            directionFlag: false,
            incidentVertices: vertices,
            twin: null,
        };
        const backward: any = {
            segments: [["Q", b, [0.5, y], a]],
            parents: [true],
            windings: [-1],
            directionFlag: false,
            incidentVertices: [...vertices].reverse(),
            twin: forward,
        };
        forward.twin = backward;
        vertices[0].outgoingEdges.push(forward);
        vertices[1].outgoingEdges.unshift(backward);
        edges.push(forward, backward);
    }
    for (const vertex of vertices)
        vertex.outgoingEdges
            .reverse()
            .forEach((edge, index) => (edge.indexInVertex = index));
    return { edges, vertices, cycles: [] };
}

function noOuterFaceGraph(): Parameters<typeof __testOnly.computeDual>[0] {
    const p: [number, number] = [0, 0];
    return {
        edges: [],
        vertices: [],
        cycles: [
            {
                segments: [["L", p, p]],
                parents: [true],
                windings: [1],
                directionFlag: false,
            },
        ],
    };
}

// Import afresh: changing the environment after import cannot change DEV_ASSERTS.
function withDevChecks(
    value: string,
    run: (lib: typeof import("../../src/path-boolean")) => void,
) {
    const previous = process.env.PATH_BOOL_DEV_ASSERTS;
    process.env.PATH_BOOL_DEV_ASSERTS = value;
    try {
        jest.isolateModules(() => {
            expect(require("../../src/config").DEV_ASSERTS).toBe(value === "1");
            run(require("../../src/path-boolean"));
        });
    } finally {
        if (previous === undefined) delete process.env.PATH_BOOL_DEV_ASSERTS;
        else process.env.PATH_BOOL_DEV_ASSERTS = previous;
    }
}

const invalidGraphs = [
    {
        name: "non-planar rotation",
        graph: nonPlanarGraph,
        error: "Non-planar face arrangement.",
    },
    {
        name: "multiple exterior faces",
        graph: multipleOuterFacesGraph,
        error: "Multiple outer faces found.",
    },
    {
        name: "missing exterior face",
        graph: noOuterFaceGraph,
        error: "No outer face of a component found.",
    },
];
test.each(
    invalidGraphs.flatMap((entry) =>
        ["0", "1"].map((value) => ({ ...entry, value })),
    ),
)("$name diagnostics follow DEV_ASSERTS=$value", ({ graph, error, value }) => {
    withDevChecks(value, ({ __testOnly: { computeDual } }) => {
        const construct = () => computeDual(graph());
        if (value === "1") {
            expect(construct).toThrow(error);
            expect(construct).toThrow(require("../../src/assert").AssertionError);
        } else expect(construct).not.toThrow();
    });
});

test.each(["0", "1"])(
    "intersection residual diagnostics follow DEV_ASSERTS=%s",
    (value) => {
        withDevChecks(value, ({ PathBoolean }) => {
            // Simulate a solver returning parameters that locate different points.
            const solver = require("../../src/intersections/path-segment");
            const spy = jest
                .spyOn(solver, "pathSegmentIntersection")
                .mockReturnValue([[0.5, 0.5]]);
            try {
                const construct = () =>
                    new PathBoolean([
                        {
                            path: require("../../src/index").pathFromPathData(
                                "M0 0 H10 V10 H0 Z",
                            ),
                            fillRule: 0,
                        },
                    ]);
                const error =
                    "Intersection parameters do not resolve a common point";
                if (value === "1") {
                    expect(construct).toThrow(error);
                    expect(construct).toThrow(
                        require("../../src/assert").AssertionError,
                    );
                } else {
                    // Other failures may follow from the injected bad solve;
                    // disabling diagnostics does not guarantee valid output.
                    try {
                        construct();
                    } catch (failure) {
                        expect((failure as Error).message).not.toContain(error);
                    }
                }
            } finally {
                spy.mockRestore();
            }
        });
    },
);
