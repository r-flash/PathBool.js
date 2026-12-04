/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { vec2 } from "gl-matrix";

import { PathCubicSegment } from "../primitives/PathSegment";
import { createVector, crossProduct } from "../primitives/Vector";
import { orientation } from "../util/orientation";

export const pathCubicSegmentSelfIntersection = (() => {
    const d0 = createVector();
    const d1 = createVector();
    const d2 = createVector();
    const a = createVector();
    const b = createVector();
    const c = createVector();
    return function pathCubicSegmentSelfIntersection(
        seg: PathCubicSegment,
    ): [number, number] | null {
        // A noncollinear cubic has at most one pair of distinct parameters
        // meeting at an isolated crossing. Closure already supplies that pair.
        if (vec2.exactEquals(seg[1], seg[4])) {
            return orientation(seg[1], seg[2], seg[3]) === 0 ? null : [0, 1];
        }
        // P(t) = a*t^3 + b*t^2 + c*t + d. For distinct parameters t,u,
        // P(t)=P(u) gives a*((t+u)^2-tu) + b*(t+u) + c = 0.
        // Form coefficients from successive differences: translating the curve
        // must not turn endpoint closure into a tiny interior loop.
        vec2.sub(d0, seg[2], seg[1]);
        vec2.sub(d1, seg[3], seg[2]);
        vec2.sub(d2, seg[4], seg[3]);
        vec2.scaleAndAdd(a, d2, d1, -2);
        vec2.add(a, a, d0);
        vec2.sub(b, d1, d0);
        vec2.scale(b, b, 3);
        vec2.scale(c, d0, 3);
        const denominator = crossProduct(b, a);
        if (denominator === 0) return null;
        const sum = crossProduct(a, c) / denominator;
        const discriminant =
            -3 * sum * sum - (4 * crossProduct(b, c)) / denominator;
        if (!(discriminant >= 0)) return null;
        const difference = Math.sqrt(discriminant);
        const t = (sum - difference) / 2,
            u = (sum + difference) / 2;
        return Number.isFinite(t) && Number.isFinite(u) && t >= 0 && u <= 1
            ? [t, u]
            : null;
    };
})();
