/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { vec2 } from "gl-matrix";

export type Vector = [number, number];

export function createVector(): Vector {
    return [0, 0];
}

export function vectorsEqual(a: Vector, b: Vector, eps: number = 0) {
    return Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps;
}

const crossResult: [number, number, number] = [0, 0, 0];
export function crossProduct(a: Vector, b: Vector): number {
    return vec2.cross(crossResult, a, b)[2];
}

// Math.hypot scales the coordinates before squaring to avoid overflow and underflow.
const displacement = createVector();
export function vectorDistance(a: Vector, b: Vector): number {
    vec2.subtract(displacement, a, b);
    return Math.hypot(displacement[0], displacement[1]);
}
