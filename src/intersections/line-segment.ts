/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { vec2 } from "gl-matrix";

import { Epsilons } from "../config";
import { createVector, crossProduct, Vector } from "../primitives/Vector";

type LineSegment = [Vector, Vector];

export const lineSegmentIntersection = (() => {
    const a = createVector();
    const b = createVector();
    const c = createVector();
    return function lineSegmentIntersection(
        [p1, p2]: LineSegment,
        [p3, p4]: LineSegment,
        eps: Epsilons,
    ): [number, number] | null {
        // https://en.wikipedia.org/wiki/Intersection_(geometry)#Two_line_segments

        vec2.sub(a, p2, p1);
        vec2.sub(b, p3, p4);
        vec2.sub(c, p3, p1);
        const denom = crossProduct(a, b);
        if (Math.abs(denom) <= eps.collinear) return null;

        const s = crossProduct(c, b) / denom;
        const t = crossProduct(a, c) / denom;

        if (
            -eps.param <= s &&
            s <= 1 + eps.param &&
            -eps.param <= t &&
            t <= 1 + eps.param
        ) {
            return [s, t];
        }

        return null;
    };
})();

export function lineSegmentsIntersect(
    seg1: LineSegment,
    seg2: LineSegment,
    eps: Epsilons,
) {
    return !!lineSegmentIntersection(seg1, seg2, eps);
}
