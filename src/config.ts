/*
 * SPDX-FileCopyrightText: 2026 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */

const DEV_ASSERTS_ENV =
    typeof process !== "undefined" && process.env.PATH_BOOL_DEV_ASSERTS;
export const DEV_ASSERTS =
    DEV_ASSERTS_ENV === "1"
        ? true
        : DEV_ASSERTS_ENV === "0"
          ? false
          : typeof process !== "undefined" &&
            process.env.NODE_ENV !== "production";

// Numerical precision
export const NEARLY_LINEAR_EPS = 1e-10;
// Computed tangent angles can differ by roundoff at a genuine tangency.
// ANGLE_MIN_DIFF sets the minimum angular tolerance for comparing how
// curves depart from a shared vertex.
export const ANGLE_MIN_DIFF = 1e-12;

// Geometry precision
export type Epsilons = {
    point: number;
    linear: number;
    param: number;
    collinear: number;
};

export const EPS: Epsilons = {
    point: 1e-6, // distance tolerance in SVG units for point coincidence and endpoint merging
    linear: 1e-4, // curve-piece size in SVG units below which subdivision may stop when resolving intersections
    param: 1e-8, // dimensionless tolerance in the segment parameter t in [0, 1]
    collinear: 0, // cross-product threshold for parallel line directions
};

// EPS.point and EPS.linear are calibrated for drawings about this wide.
// Reduce both lengths together on smaller drawings so subdivision can
// resolve the endpoints that the graph treats as distinct.
const REFERENCE_EXTENT = 50;

// Use the drawing’s width or height to scale length tolerances. Large
// drawings can still contain fine detail, so cap the scale at one.
// PathBoolean handles large coordinate offsets by translating the inputs.
export function epsilonsForExtent(extent: number): Epsilons {
    const scale =
        Number.isFinite(extent) && extent > 0
            ? Math.min(1, extent / REFERENCE_EXTENT)
            : 1;
    return {
        point: EPS.point * scale,
        linear: EPS.linear * scale,
        // Parameter tolerance is dimensionless; the default determinant threshold is exactly zero.
        param: EPS.param,
        collinear: EPS.collinear,
    };
}
