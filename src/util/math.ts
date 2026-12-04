/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { vec2 } from "gl-matrix";

import { crossProduct } from "../primitives/Vector";

export const TAU = 2 * Math.PI;

export function linMap(
    value: number,
    inMin: number,
    inMax: number,
    outMin: number,
    outMax: number,
) {
    return ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin;
}

export function lerp(a: number, b: number, t: number) {
    return a + (b - a) * t;
}

export function deg2rad(deg: number) {
    return (deg / 180) * Math.PI;
}

// The cross and dot products give the sine and cosine of the turn up to
// a common scale. atan2 preserves its sign and resolves small angles
// between nearly parallel vectors during repeated arc subdivision.
export function vectorAngle(u: [number, number], v: [number, number]) {
    return Math.atan2(crossProduct(u, v), vec2.dot(u, v));
}

function quadraticRoots(a: number, b: number, c: number): number[] {
    if (a === 0) return b === 0 ? [] : [-c / b];
    const d = b * b - 4 * a * c;
    if (d < 0) return [];
    const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(d)) / 2;
    return q === 0 ? [-b / (2 * a)] : [q / a, c / q];
}

/** Interior stationary parameters of a scalar quadratic or cubic Bezier, in order. */
export function bezierExtrema([a, b, c, d]: number[]): number[] {
    const roots =
        d === undefined
            ? quadraticRoots(0, a - 2 * b + c, b - a)
            : quadraticRoots(
                  -a + 3 * b - 3 * c + d,
                  2 * (a - 2 * b + c),
                  b - a,
              );
    return roots.filter((t) => t > 0 && t < 1).sort((a, b) => a - b);
}
