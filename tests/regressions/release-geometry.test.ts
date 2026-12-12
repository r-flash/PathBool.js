import { expect, test } from "@jest/globals";

import {
    FillRule,
    PathBoolean,
    PathBooleanOperation,
    pathFromPathData,
    pathSegmentIntersection,
    pathSegmentBoundingBox,
    samplePathSegmentAt,
} from "../../src";
import { EPS } from "../../src/config";
import type {
    PathArcSegment,
    PathSegment,
} from "../../src/primitives/PathSegment";

test("moving a disjoint square preserves a small face at the origin", () => {
    const small = pathFromPathData("M0 0h0.0000005v0.0000005h-0.0000005Z");
    const input = (path: typeof small) => ({
        path,
        fillRule: FillRule.NonZero,
    });
    const expected = new PathBoolean([input(small)]).getFaces()[0];
    expect(expected).toHaveLength(4);
    for (const x of [100, 1e9]) {
        const graph = new PathBoolean([
            input(small),
            input(pathFromPathData(`M${x} 0h1v1h-1Z`)),
        ]);
        expect(graph.getFaces()).toHaveLength(2);
        expect(graph.getFaces()).toContainEqual(expected);
        expect(graph.get(PathBooleanOperation.Union)[0]).toHaveLength(8);
    }
});

test("tiny positive SVG radii correct to the unit semicircle", () => {
    const arc = (r: number): PathArcSegment => [
        "A",
        [0, 0],
        r,
        r,
        0,
        false,
        true,
        [2, 0],
    ];
    for (const r of [1e-160, Number.MIN_VALUE]) {
        const [x, y] = samplePathSegmentAt(arc(r), 0.5);
        expect(x).toBeCloseTo(1, 14);
        expect(y).toBeCloseTo(-1, 14);
        expect(pathSegmentBoundingBox(arc(r))).toEqual(
            pathSegmentBoundingBox(arc(1)),
        );
    }
});

test("collinear overlap endpoints use the quadratic's original parameters", () => {
    const line: PathSegment = ["L", [1, 0], [2, 0]];
    const curve: PathSegment = ["Q", [0, 0], [0, 0], [4, 0]];
    const hits = pathSegmentIntersection(line, curve, EPS).sort(
        (a, b) => a[0] - b[0],
    );
    expect(hits).toHaveLength(2);
    for (const [i, t] of [0.5, Math.SQRT1_2].entries()) {
        expect(hits[i][0]).toBeCloseTo(i, 14);
        expect(hits[i][1]).toBeCloseTo(t, 14);
    }
});

test("line and radius-corrected arc parameters resolve the same crossing", () => {
    const line: PathSegment = [
        "L",
        [32.682336, 31.159195],
        [32.682336, 159195],
    ];
    const arc: PathArcSegment = [
        "A",
        line[2],
        15.840806,
        15.840806,
        0,
        false,
        true,
        [84153, 47.000001],
    ];
    // The specified circle is too small, so its endpoints form a diameter.
    // The other crossing of the vertical line is the reflection of the
    // shared endpoint across the horizontal diameter, at the end's y.
    const expected = [line[1][0], arc[7][1]];
    const hits = pathSegmentIntersection(line, arc, EPS);
    expect(hits).toHaveLength(2);
    expect(hits).toContainEqual([1, 0]);
    const [s, t] = hits.find(([s]) => s !== 1)!;
    const a = samplePathSegmentAt(line, s);
    const b = samplePathSegmentAt(arc, t);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThanOrEqual(EPS.point);
    for (const point of [a, b])
        expect(
            Math.hypot(point[0] - expected[0], point[1] - expected[1]),
        ).toBeLessThanOrEqual(EPS.point);
});
