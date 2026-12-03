import { expect, test } from "@jest/globals";

import {
    PathSegment,
    pathSegmentBoundingBox,
    pathSegmentTangentAt,
    samplePathSegmentAt,
    splitSegmentAt,
} from "../../src/primitives/PathSegment";

// Collinear controls still describe polynomial speed and can overshoot the
// endpoints. These values follow from the Bernstein polynomials, not a chord.
const straightCurves: {
    name: string;
    segment: PathSegment;
    t: number;
    point: number;
    tangent: number;
    initialTangent: number;
}[] = [
    {
        name: "cubic",
        segment: ["C", [0, 0], [-30, 0], [70, 0], [40, 0]],
        t: 0.25,
        point: -2.1875,
        tangent: 56.25,
        initialTangent: -90,
    },
    {
        name: "quadratic",
        segment: ["Q", [0, 0], [20, 0], [10, 0]],
        t: 0.5,
        point: 12.5,
        tangent: 10,
        initialTangent: 40,
    },
];

test.each(straightCurves)(
    "straight $name samples retain polynomial speed",
    ({ segment, t, point }) => {
        expect(samplePathSegmentAt(segment, t)).toEqual([point, 0]);
    },
);

test.each(straightCurves)(
    "straight $name tangents retain polynomial speed",
    ({ segment, t, tangent, initialTangent }) => {
        expect(pathSegmentTangentAt(segment, t)).toEqual([tangent, 0]);
        expect(pathSegmentTangentAt(segment, 0)).toEqual([initialTangent, 0]);
    },
);

test.each(straightCurves)(
    "straight $name bounds contain its overshoot",
    ({ segment }) => {
        const bounds = pathSegmentBoundingBox(segment);
        if (segment[0] === "C") {
            expect(bounds.left).toBeLessThan(-2);
            expect(bounds.right).toBeGreaterThan(42);
        } else {
            // Q(t) = 40t - 30t² reaches its maximum at t = 2/3.
            expect(bounds.right).toBeCloseTo(40 / 3, 12);
        }
    },
);

test.each(straightCurves)(
    "straight $name subdivision preserves both polynomial pieces",
    ({ segment, t, point }) => {
        const [left, right] = splitSegmentAt(segment, t);
        expect(left[0]).toBe(segment[0]);
        expect(right[0]).toBe(segment[0]);
        expect(left[left.length - 1]).toEqual([point, 0]);
        expect(right[1]).toEqual([point, 0]);
        for (const u of [0, 0.25, 0.5, 0.75, 1]) {
            expect(samplePathSegmentAt(left, u)[0]).toBeCloseTo(
                samplePathSegmentAt(segment, t * u)[0],
                12,
            );
            expect(samplePathSegmentAt(right, u)[0]).toBeCloseTo(
                samplePathSegmentAt(segment, t + (1 - t) * u)[0],
                12,
            );
        }
    },
);

const endpointSegments: PathSegment[] = [
    ["L", [1e16, 0], [1, 0]],
    ["Q", [1e16, 0], [2e16, 0], [1, 0]],
    ["C", [1e16, 0], [2e16, 0], [-1e16, 0], [1, 0]],
    ["A", [0, 1], 1, 1, 0, false, true, [-1, 0]],
    ["A", [-1, 0], 1, 1, 0, false, true, [0, -1]],
];
test.each(endpointSegments.map((segment) => ({ segment })))(
    "$segment endpoint samples preserve the supplied coordinates exactly",
    ({ segment }) => {
        expect(samplePathSegmentAt(segment, 0)).toEqual(segment[1]);
        expect(samplePathSegmentAt(segment, 1)).toEqual(
            segment[segment.length - 1],
        );
    },
);
