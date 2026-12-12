import { afterAll, expect, test } from "@jest/globals";
import { readFileSync } from "node:fs";

import { epsilonsForExtent } from "../../src/config";
import * as lib from "../../src/index";
import { PathBooleanInput } from "../../src/path-boolean";
import { Path } from "../../src/primitives/Path";
import {
    PathCubicSegment,
    reversePathSegment,
    samplePathSegmentAt,
} from "../../src/primitives/PathSegment";
import { orientation } from "../../src/util/orientation";
import { createOracle as algebraicOracle } from "../corpus/support/algebraic-oracle";
import { OP_NAMES } from "../corpus/support/corpus";
import { closeWorkers, isolated } from "../corpus/support/isolated";
import { createOracle as structuralOracle } from "../corpus/support/structural-oracle";
import { originFor, signedArea } from "../support/area";

const root = "tests/regressions/fixtures/artworks";
const inputs = (name: string): PathBooleanInput[] =>
    JSON.parse(readFileSync(`${root}/${name}/inputs.json`, "utf8"));
const structural = structuralOracle(lib);

// commons-160137822/03: a flat cubic is not parametrized linearly along its
// chord. An arc contact must be refined against both actual curves.
test("arc-cubic contact parameters locate the same point", () => {
    const path = inputs("bird")[0].path;
    const eps = epsilonsForExtent(16);
    const contacts = lib.pathSegmentIntersection(path[2], path[5], eps);
    expect(contacts.length).toBeGreaterThan(0);
    for (const [a, b] of contacts) {
        const p = samplePathSegmentAt(path[2], a),
            q = samplePathSegmentAt(path[5], b);
        expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeLessThan(eps.point);
    }
});

// Exercise the assertion-stripped production build, where these failures
// originally escaped graph checks and returned missing or overlapping regions.
afterAll(closeWorkers);
test.each(OP_NAMES)(
    "reduced bird: production %s coverage and partition overlap",
    async (op) => {
        expect(await isolated(`${root}/bird`, "raster", op)).toBeNull();
    },
);

// Two cubics from commons-179098913/00, each closed by two straight edges.
test("a shallow cubic crossing survives beside a shared endpoint", () => {
    const pair = inputs("cubic-endpoint-crossing");
    const [a, b] = pair.map((input) => input.path[0]);
    const contacts = lib.pathSegmentIntersection(a, b, epsilonsForExtent(18));
    expect(contacts).toHaveLength(3);
    expect(contacts).toContainEqual([0, 0]);
    expect(contacts).toContainEqual([1, 1]);
    // Solve the two cubic Bernstein polynomials at high precision using
    // the stored binary64 controls. This root is distinct on both curves.
    const interior = contacts.find(([t]) => t > 0 && t < 1)!;
    expect(interior[0]).toBeCloseTo(0.9999979244412769, 10);
    expect(interior[1]).toBeCloseTo(0.9999979244671043, 10);
    expect(
        new lib.PathBoolean(pair).get(lib.PathBooleanOperation.Intersection)[0]
            .length,
    ).toBeGreaterThan(0);
});

test("shared-endpoint cubics retain production intersection coverage", async () => {
    expect(
        await isolated(
            `${root}/cubic-endpoint-crossing`,
            "raster",
            "intersection",
        ),
    ).toBeNull();
});

test("nearly coincident cubics from commons-138187217/03 meet only at their endpoints", () => {
    const a: PathCubicSegment = [
        "C",
        [0, 0],
        [0, -0.7161177599998609],
        [-0.8982247679999773, -1.3076812799998834],
        [-2.0086617599999954, -1.3228531199999907],
    ];
    const b: PathCubicSegment = [
        "C",
        a[1],
        [0, -0.7161177599999746],
        [-0.8982247679999773, -1.307681279999997],
        a[4],
    ];
    const eps = epsilonsForExtent(50);
    // Both x polynomials are identical and strictly decreasing. At equal
    // parameters, both interior Bernstein terms place B strictly below A.
    expect(lib.pathSegmentIntersection(a, b, eps)).toEqual([
        [0, 0],
        [1, 1],
    ]);
    expect(lib.pathSegmentIntersection(a, reversePathSegment(b), eps)).toEqual([
        [0, 1],
        [1, 0],
    ]);
});

// commons-80539109/02: the comparator must distinguish straight departures
// separated by less than ANGLE_MIN_DIFF rather than falling through to a tie.
test("nested outlines joined by a thin triangle have one exterior face", () => {
    const b = new lib.PathBoolean(inputs("apollo-outer"));
    for (const op of [
        lib.PathBooleanOperation.Union,
        lib.PathBooleanOperation.Fracture,
    ])
        expect(structural.checkNoDegenerateSegments(b.get(op))).toBeNull();
});

test("orientation resolves cancellation, underflow and overflow", () => {
    const u = Number.EPSILON;
    expect(orientation([0, 0], [1 + u, 1], [1, 1 - u])).toBe(-1);
    expect(orientation([0, 0], [1e-200, 0], [0, 1e-200])).toBe(1);
    expect(orientation([0, 0], [1e200, 0], [0, 1e200])).toBe(1);
    expect(orientation([1, 2], [3, 4], [5, 6])).toBe(0);
});

// commons-80539109/00: adding the origin rounds four distinct cubic controls
// to one point. Every public output path goes through the same restoration.
test("restored outputs omit exactly collapsed segments", () => {
    const b = new lib.PathBoolean(inputs("collapsed"));
    for (let op = 0; op <= lib.PathBooleanOperation.Fracture; op++)
        expect(structural.checkNoDegenerateSegments(b.get(op))).toBeNull();
    const faces = b.getFaces();
    expect(structural.checkNoDegenerateSegments(faces)).toBeNull();
    for (const indices of [[], [0], faces.map((_, i) => i)])
        expect(
            structural.checkNoDegenerateSegments([b.buildShape(indices)]),
        ).toBeNull();
    const loop: Path = [["C", [0, 0], [1, 0], [0, 1], [0, 0]]];
    const result = new lib.PathBoolean([
        { path: loop, fillRule: lib.FillRule.NonZero },
    ]).get(lib.PathBooleanOperation.Union);
    expect(Math.abs(signedArea(result[0], [0, 0]))).toBeCloseTo(0.15, 12);
});

function rectangle(x0: number, y0: number, x1: number, y1: number): Path {
    return [
        ["L", [x0, y0], [x1, y0]],
        ["L", [x1, y0], [x1, y1]],
        ["L", [x1, y1], [x0, y1]],
        ["L", [x0, y1], [x0, y0]],
    ];
}

test("connected face traversal scales with the graph rather than the call stack", () => {
    const n = 2000;
    const b = new lib.PathBoolean([
        { path: rectangle(0, 0, n, 1), fillRule: lib.FillRule.NonZero },
        {
            path: Array.from({ length: n }, (_, i) =>
                rectangle(i + 0.25, -1, i + 0.75, 2),
            ).flat(),
            fillRule: lib.FillRule.NonZero,
        },
    ]);
    const area = (paths: Path[]) =>
        paths.reduce(
            (sum, p) => sum + Math.abs(signedArea(p, originFor([p]))),
            0,
        );
    expect(area(b.get(lib.PathBooleanOperation.Union))).toBeCloseTo(2 * n, 8);
    expect(area(b.get(lib.PathBooleanOperation.Intersection))).toBeCloseTo(
        n / 2,
        8,
    );
    expect(area(b.get(lib.PathBooleanOperation.Fracture))).toBeCloseTo(
        2 * n,
        8,
    );
});

// Preserve exact doubles: rounding the SVG spelling can erase these contacts.
test.each([
    "michael",
    "carol",
    "slovenia",
    "sao-paulo",
    "spacehab",
    "spacehab-endpoints",
    "apollo-planar",
])("%s retains a planar arrangement at near-coincident contacts", (name) => {
    for (const swapped of [false, true]) {
        const source = inputs(name);
        if (swapped) source.reverse();
        const b = new lib.PathBoolean(source);
        for (let op = 0; op <= lib.PathBooleanOperation.Fracture; op++) {
            const result = b.get(op);
            expect(structural.checkNoDegenerateSegments(result)).toBeNull();
            expect(structural.checkLoopsClose(result, 1e-10)).toBeNull();
        }
    }
});

test.each(["C -30 0 70 0 40 0", "Q 80 0 40 0"])(
    "%s: collinear overshoots cancel instead of producing zero-area faces",
    (curve) => {
        const b = new lib.PathBoolean([
            {
                path: lib.pathFromPathData(`M 0 0 ${curve} L 40 40 L 0 40 Z`),
                fillRule: lib.FillRule.EvenOdd,
            },
            { path: rectangle(40, 0, 60, 40), fillRule: lib.FillRule.NonZero },
        ]);
        const faces = b.get(lib.PathBooleanOperation.Fracture);
        expect(faces.length).toBe(2);
        expect(
            faces
                .map((p) => Math.abs(signedArea(p, [0, 0])))
                .sort((a, b) => a - b),
        ).toEqual([800, 1600]);
    },
);

// Raster coverage alone does not detect a reversed tiny face. Analytic areas
// independently check the partition signs and the boolean area identities.
test.each(algebraicOracle(lib).IDENTITIES)(
    "reduced bird: production $name",
    async ({ name }) => {
        expect(await isolated(`${root}/bird`, "algebraic", name)).toBeNull();
    },
);

test("nearly opposite straight departures retain a planar cyclic order", () => {
    const graph = new lib.PathBoolean(inputs("opposite-departures"));
    expect(
        graph.get(lib.PathBooleanOperation.Intersection)[0].length,
    ).toBeGreaterThan(0);
});

test("production intersection covers the overlap at nearly opposite departures", async () => {
    expect(
        await isolated(`${root}/opposite-departures`, "raster", "intersection"),
    ).toBeNull();
});

test("collapsed partition boundaries leave selectable face indices aligned", () => {
    const graph = new lib.PathBoolean(inputs("collapsed-face"));
    const faces = graph.getFaces();
    expect(faces.length).toBeGreaterThan(0);
    expect(faces).toEqual(graph.get(lib.PathBooleanOperation.Fracture));
    for (const op of [
        lib.PathBooleanOperation.Fracture,
        lib.PathBooleanOperation.Division,
    ])
        expect(graph.get(op)).not.toContainEqual([]);
    faces.forEach((face, i) => {
        const shape = graph.buildShape([i]);
        expect(shape.length).toBeGreaterThan(0);
        const origin = originFor([face]);
        expect(signedArea(shape, origin)).toBeCloseTo(
            signedArea(face, origin),
            10,
        );
    });
});

test("a thin closed cubic has one face and its self-contact is exactly at closure", () => {
    const source = inputs("closed-cubic-closure");
    const curve = source[0].path[0];
    if (curve[0] !== "C") throw new Error("Expected a cubic fixture");
    expect(lib.pathCubicSegmentSelfIntersection(curve)).toEqual([0, 1]);
    expect(
        new lib.PathBoolean(source).get(lib.PathBooleanOperation.Division),
    ).toHaveLength(1);
});
