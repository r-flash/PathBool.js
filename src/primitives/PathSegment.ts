/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
import { mat2, mat2d, vec2 } from "gl-matrix";

import { assertUnreachableValue } from "../assert";
import { NEARLY_LINEAR_EPS } from "../config";
import { deg2rad, lerp, TAU, vectorAngle } from "../util/math";
import {
    AABB,
    boundingBoxAroundPoint,
    expandBoundingBox,
    extendBoundingBox,
    mergeBoundingBoxes,
} from "./AABB";
import { crossProduct, createVector, Vector, vectorsEqual } from "./Vector";

export type PathLineSegment = ["L", Vector, Vector];

export type PathCubicSegment = ["C", Vector, Vector, Vector, Vector];

export type PathQuadraticSegment = ["Q", Vector, Vector, Vector];

export type PathArcSegment = [
    "A",
    Vector,
    number, // rx
    number, // ry
    number, // rotation
    boolean, // large-arc-flag
    boolean, // sweep-flag
    Vector,
];

export type PathSegment =
    PathLineSegment | PathCubicSegment | PathQuadraticSegment | PathArcSegment;

type PathArcSegmentCenterParametrization = {
    center: Vector;
    theta1: number;
    deltaTheta: number;
    rx: number;
    ry: number;
    phi: number;
};

/*
 gl-matrix allocates its matrices as Float32Array unless the host application
 changes ARRAY_TYPE globally, which a library has no business doing — a
 consumer may be feeding the same gl-matrix straight into WebGL buffers and
 want float32.

 Float32 costs about nine digits, and everything here flows through these
 matrices. An arc's rotation matrix rounded to float32 shifts the recovered
 centre parametrization by ~1e-8, which is enormous next to EPS.param: the arc
 then no longer passes through its own stated endpoint, and its tangent at
 that endpoint is wrong by the same order. That is far bigger than the
 differences the incidence-angle sort has to resolve, so tangent curves ended
 up ordered wrongly around a vertex.

 The identity initializers match what mat2.create()/mat2d.create() return.
*/
function createMat2(): mat2 {
    return new Float64Array([1, 0, 0, 1]);
}

function createMat2d(): mat2d {
    return new Float64Array([1, 0, 0, 1, 0, 0]);
}

function isFiniteNumber(value: number): boolean {
    return Number.isFinite(value);
}

function isFiniteVector([x, y]: Vector): boolean {
    return Number.isFinite(x) && Number.isFinite(y);
}

function normalizeArcRotationDegrees(phi: number): number {
    if (!Number.isFinite(phi)) return 0;
    let normalized = ((phi % 360) + 360) % 360;
    if (normalized > 180) normalized -= 360;
    return normalized;
}

const pointLineDistance = (() => {
    const chord = createVector();
    const offset = createVector();
    return function pointLineDistance(
        p: Vector,
        a: Vector,
        b: Vector,
        eps: number,
    ): number {
        vec2.sub(chord, b, a);
        vec2.sub(offset, p, a);
        const lenSq = vec2.squaredLength(chord);
        if (lenSq <= eps * eps) return Math.hypot(...offset);
        const cross = Math.abs(crossProduct(offset, chord));
        return cross / Math.sqrt(lenSq);
    };
})();

// Collinearity does not imply linear parameterization or monotone traversal.
// Sampling, derivatives, bounds and subdivision must retain Bezier controls.
export function isNearlyLinearSegment(
    seg: PathSegment,
    eps: number = NEARLY_LINEAR_EPS,
): boolean {
    const a = seg[1];
    const b = getEndPoint(seg);
    // A closed cubic can enclose area. When its chord has negligible length,
    // pointLineDistance measures each control’s distance from the start.
    const chordIsDegenerate = vec2.squaredDistance(a, b) <= eps * eps;

    switch (seg[0]) {
        case "L":
            return true;
        case "Q":
            return pointLineDistance(seg[2], a, b, eps) <= eps;
        case "C":
            return (
                pointLineDistance(seg[2], a, b, eps) <= eps &&
                pointLineDistance(seg[3], a, b, eps) <= eps
            );
        case "A":
            return (
                chordIsDegenerate ||
                !Number.isFinite(seg[2]) ||
                !Number.isFinite(seg[3]) ||
                seg[2] === 0 ||
                seg[3] === 0
            );
    }
}

/*
 Rewrites a segment that draws a straight line as one, and collapses closed
 Beziers that only retrace a line to a point for boolean operations.

 An arc with a zero radius is a line by SVG F.6.2, and a cubic or quadratic
 whose control points sit on its chord draws one too. Leaving such a segment in
 the spelling it arrived in costs twice over. `segmentsEqual` compares
 representations, so it never merges with the plain line it lies exactly on top
 of, and two paths that draw the same outline in different spellings are left
 as two boundaries with nothing between them. And a zero-radius arc that
 survives to the output hands the caller back a segment the SVG spec says is a
 line.

 The control points have to run *along* the chord, not out past an end and
 back: collinear controls outside the endpoints draw a zero-area spike, and
 flattening one to a line would throw geometry away rather than restate it.
 Written as the Bezier derivative staying single-signed, which is the same
 condition and needs no case analysis.

 Radii are tested rather than the chord. An arc whose endpoints coincide is
 omitted by SVG regardless of its flags, and `findVertices` drops it; an arc
 whose radii are merely too small for its chord is instead grown to fit by
 F.6.6 and is not degenerate at all.
*/
export const lineariseDegenerateSegment = (() => {
    const chord = createVector();
    const offset = createVector();
    return function lineariseDegenerateSegment(
        seg: PathSegment,
        eps: number,
    ): PathSegment {
        const a = seg[1];
        const b = getEndPoint(seg);

        if (seg[0] === "A") {
            const degenerateRadii =
                !isFiniteNumber(seg[2]) ||
                !isFiniteNumber(seg[3]) ||
                seg[2] === 0 ||
                seg[3] === 0;
            return degenerateRadii ? ["L", a, b] : normalizeArcSegment(seg);
        }

        if (seg[0] !== "C" && seg[0] !== "Q") return seg;

        vec2.sub(chord, b, a);
        const chordSq = vec2.squaredLength(chord);
        if (vec2.exactEquals(a, b)) {
            // A closed quadratic always retraces a line. A closed cubic does too
            // when both controls lie on the same line through its start. Such a
            // segment contributes no winding, but leaving it as a curve can create
            // a face with no interior. Use the farther control to define the line:
            // the endpoint chord has no direction, and either control may equal a.
            if (seg[0] === "Q") return ["L", a, b];
            const distSq = (p: Vector) => vec2.squaredDistance(p, a);
            const [far, near] =
                distSq(seg[2]) >= distSq(seg[3])
                    ? [seg[2], seg[3]]
                    : [seg[3], seg[2]];
            if (
                pointLineDistance(near, a, far, NEARLY_LINEAR_EPS) <=
                NEARLY_LINEAR_EPS
            ) {
                return ["L", a, b];
            }
            return seg;
        }
        // A short chord alone says nothing about the area enclosed by a curve.
        if (chordSq <= eps * eps) return seg;

        const along = (p: Vector) =>
            vec2.dot(vec2.sub(offset, p, a), chord) / chordSq;
        const slack = eps / Math.sqrt(chordSq);

        if (seg[0] === "Q") {
            if (pointLineDistance(seg[2], a, b, eps) > eps) return seg;
            const t = along(seg[2]);
            if (t < -slack || t > 1 + slack) return seg;
            return ["L", a, b];
        }

        if (
            pointLineDistance(seg[2], a, b, eps) > eps ||
            pointLineDistance(seg[3], a, b, eps) > eps
        ) {
            return seg;
        }
        const t1 = along(seg[2]);
        const t2 = along(seg[3]);
        if (t1 < -slack || t2 - t1 < -slack || t2 > 1 + slack) return seg;
        return ["L", a, b];
    };
})();

export function normalizeArcSegment(seg: PathArcSegment): PathArcSegment {
    let rx = Math.abs(seg[2]);
    let ry = Math.abs(seg[3]);
    let phi = seg[4];

    /*
     The same ellipse can be written with its radii exchanged and its frame
     turned by a quarter turn. Pick one spelling before segments are compared:
     otherwise the intersection solver can prove that two arcs share a rim,
     only for the graph builder to reject the resulting pieces as different
     edges. A half turn is another symmetry, and a circle has no meaningful
     frame at all.
    */
    if (rx < ry) {
        [rx, ry] = [ry, rx];
        phi += 90;
    }
    if (rx === ry) {
        phi = 0;
    } else {
        phi = ((normalizeArcRotationDegrees(phi) % 180) + 180) % 180;
    }

    return ["A", seg[1], rx, ry, phi, seg[5], seg[6], seg[7]];
}

export const translateSegment = (() => {
    const offset = createVector();
    return function translateSegment(
        seg: PathSegment,
        dx: number,
        dy: number,
    ): PathSegment {
        vec2.set(offset, dx, dy);
        return seg.map((value) =>
            Array.isArray(value)
                ? vec2.add(createVector(), value, offset)
                : value,
        ) as PathSegment;
    };
})();

// SVG omits an arc with equal endpoints. A closed Bezier can still enclose area.
export function isPointSegment(seg: PathSegment): boolean {
    const start = seg[1];
    if (!vectorsEqual(start, getEndPoint(seg))) return false;
    switch (seg[0]) {
        case "C":
            return vectorsEqual(start, seg[2]) && vectorsEqual(start, seg[3]);
        case "Q":
            return vectorsEqual(start, seg[2]);
        default:
            return true;
    }
}

export function getStartPoint(seg: PathSegment): Vector {
    return seg[1];
}

export function getEndPoint(seg: PathSegment): Vector {
    switch (seg[0]) {
        case "L":
            return seg[2];
        case "C":
            return seg[4];
        case "Q":
            return seg[3];
        case "A":
            return seg[7];
    }
}

export function reversePathSegment(seg: PathSegment): PathSegment {
    switch (seg[0]) {
        case "L":
            return ["L", seg[2], seg[1]];
        case "C":
            return ["C", seg[4], seg[3], seg[2], seg[1]];
        case "Q":
            return ["Q", seg[3], seg[2], seg[1]];
        case "A":
            return [
                "A",
                seg[7],
                seg[2],
                seg[3],
                seg[4],
                seg[5],
                !seg[6],
                seg[1],
            ];
    }
}

export const arcSegmentToCenter = (() => {
    const xy1Prime = createVector();
    const rotationMatrix = createMat2();
    const addend = createVector();
    const centerPrime = createVector(),
        radii = createVector(),
        startDirection = createVector(),
        endDirection = createVector();
    const xAxis: Vector = [1, 0];
    const cxy = createVector();

    return function arcSegmentToCenter([
        _A,
        xy1,
        rx,
        ry,
        phi,
        fA,
        fS,
        xy2,
    ]: PathArcSegment): PathArcSegmentCenterParametrization | null {
        if (!isFiniteVector(xy1) || !isFiniteVector(xy2)) {
            return null;
        }
        phi = normalizeArcRotationDegrees(phi);
        // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
        if (
            !isFiniteNumber(rx) ||
            !isFiniteNumber(ry) ||
            rx === 0 ||
            ry === 0
        ) {
            return null;
        }

        // https://svgwg.org/svg2-draft/implnote.html#ArcConversionEndpointToCenter

        mat2.fromRotation(rotationMatrix, -deg2rad(phi));

        vec2.sub(xy1Prime, xy1, xy2);
        vec2.scale(xy1Prime, xy1Prime, 0.5);
        vec2.transformMat2(xy1Prime, xy1Prime, rotationMatrix);

        const rx2 = rx * rx;
        const ry2 = ry * ry;
        const x1Prime2 = xy1Prime[0] * xy1Prime[0];
        const y1Prime2 = xy1Prime[1] * xy1Prime[1];

        // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
        rx = Math.abs(rx);
        ry = Math.abs(ry);
        // Apply SVG radius correction only when the chord is too long. Padding
        // lambda would inflate the corrected ellipse and displace its center.
        const lambda = x1Prime2 / rx2 + y1Prime2 / ry2;
        // Corrected radii make the endpoints diametrically opposite. Their
        // center offset is exactly zero; recomputing it from the rounded radii
        // loses precision when subtracting nearly equal products.
        vec2.set(centerPrime, 0, 0);
        if (!Number.isFinite(lambda)) {
            if (xy1Prime[0] === 0 && xy1Prime[1] === 0) return null;
            // Form the corrected radii directly when squaring a tiny input
            // radius underflows or the squared correction factor overflows.
            const aspect = rx / ry;
            rx = Math.hypot(
                xy1Prime[0],
                xy1Prime[1] === 0 ? 0 : xy1Prime[1] * aspect,
            );
            ry = Math.hypot(
                xy1Prime[1],
                xy1Prime[0] === 0 ? 0 : xy1Prime[0] / aspect,
            );
        } else if (lambda > 1) {
            const lambdaSqrt = Math.sqrt(lambda);
            rx *= lambdaSqrt;
            ry *= lambdaSqrt;
        } else {
            const denom = rx2 * y1Prime2 + ry2 * x1Prime2;
            if (denom === 0) return null;
            const numer = rx2 * ry2 - rx2 * y1Prime2 - ry2 * x1Prime2;
            const sign = fA === fS ? -1 : 1;
            const multiplier = sign * Math.sqrt(Math.max(0, numer / denom));
            vec2.set(
                centerPrime,
                multiplier * ((rx * xy1Prime[1]) / ry),
                multiplier * ((-ry * xy1Prime[0]) / rx),
            );
        }

        mat2.transpose(rotationMatrix, rotationMatrix);
        vec2.add(addend, xy1, xy2);
        vec2.scale(addend, addend, 0.5);
        vec2.transformMat2(cxy, centerPrime, rotationMatrix);
        vec2.add(cxy, cxy, addend);

        vec2.set(radii, rx, ry);
        vec2.sub(startDirection, xy1Prime, centerPrime);
        vec2.divide(startDirection, startDirection, radii);
        vec2.negate(endDirection, xy1Prime);
        vec2.sub(endDirection, endDirection, centerPrime);
        vec2.divide(endDirection, endDirection, radii);
        const theta1 = vectorAngle(xAxis, startDirection);
        let deltaTheta = vectorAngle(startDirection, endDirection);

        if (!fS && deltaTheta > 0) {
            deltaTheta -= TAU;
        } else if (fS && deltaTheta < 0) {
            deltaTheta += TAU;
        }

        return {
            center: [cxy[0], cxy[1]],
            theta1,
            deltaTheta,
            rx,
            ry,
            phi,
        };
    };
})();

export const arcSegmentFromCenter = (() => {
    const xy1 = createVector();
    const xy2 = createVector();
    const rotationMatrix = createMat2();

    return function arcSegmentFromCenter({
        center,
        theta1,
        deltaTheta,
        rx,
        ry,
        phi,
    }: PathArcSegmentCenterParametrization): PathArcSegment {
        // https://svgwg.org/svg2-draft/implnote.html#ArcConversionCenterToEndpoint
        // `phi` is in degrees, as everywhere else in a PathArcSegment, while
        // fromRotation takes radians. Rotating by phi directly puts the arc
        // somewhere else entirely — invisibly so at phi = 0, which is why only
        // rotated arcs were affected.
        mat2.fromRotation(rotationMatrix, deg2rad(phi));

        vec2.set(xy1, rx * Math.cos(theta1), ry * Math.sin(theta1));
        vec2.transformMat2(xy1, xy1, rotationMatrix);
        vec2.add(xy1, xy1, center);

        vec2.set(
            xy2,
            rx * Math.cos(theta1 + deltaTheta),
            ry * Math.sin(theta1 + deltaTheta),
        );
        vec2.transformMat2(xy2, xy2, rotationMatrix);
        vec2.add(xy2, xy2, center);

        const fA = Math.abs(deltaTheta) > Math.PI;

        const fS = deltaTheta > 0;

        return ["A", [xy1[0], xy1[1]], rx, ry, phi, fA, fS, [xy2[0], xy2[1]]];
    };
})();

export const samplePathSegmentAtInto = (() => {
    const p01 = createVector();
    const p12 = createVector();
    const p23 = createVector();
    const p012 = createVector();
    const p123 = createVector();
    const p = createVector();

    return function samplePathSegmentAtInto(
        seg: PathSegment,
        t: number,
        out: Vector,
    ): Vector {
        // SVG endpoints are exact constraints. Reconstructing an arc endpoint
        // through trigonometry gives a nonzero residual at a known contact,
        // allowing a rounded interior sample to displace that exact root.
        // Interpolation at t=1 can also lose low bits through cancellation.
        if (t === 0 || t === 1) {
            const endpoint = t === 0 ? seg[1] : getEndPoint(seg);
            out[0] = endpoint[0];
            out[1] = endpoint[1];
            return out;
        }
        if (seg[0] === "A" && isNearlyLinearSegment(seg, 0)) {
            vec2.lerp(p, seg[1], getEndPoint(seg), t);
            out[0] = p[0];
            out[1] = p[1];
            return out;
        }
        switch (seg[0]) {
            case "L":
                vec2.lerp(p, seg[1], seg[2], t);
                break;
            case "C":
                vec2.lerp(p01, seg[1], seg[2], t);
                vec2.lerp(p12, seg[2], seg[3], t);
                vec2.lerp(p23, seg[3], seg[4], t);
                vec2.lerp(p012, p01, p12, t);
                vec2.lerp(p123, p12, p23, t);
                vec2.lerp(p, p012, p123, t);
                break;
            case "Q":
                vec2.lerp(p01, seg[1], seg[2], t);
                vec2.lerp(p12, seg[2], seg[3], t);
                vec2.lerp(p, p01, p12, t);
                break;
            case "A": {
                const centerParametrization = arcSegmentToCenter(seg);
                if (!centerParametrization) {
                    // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
                    vec2.lerp(p, seg[1], seg[7], t);
                    break;
                }
                const { deltaTheta, phi, theta1, rx, ry, center } =
                    centerParametrization;
                const theta = theta1 + t * deltaTheta;
                vec2.set(p, rx * Math.cos(theta), ry * Math.sin(theta));
                // SVG stores the ellipse rotation in degrees.
                vec2.rotate(p, p, [0, 0], deg2rad(phi));
                vec2.add(p, p, center);
                break;
            }
        }

        out[0] = p[0];
        out[1] = p[1];
        return out;
    };
})();

export const samplePathSegmentAt = (() => {
    const out = createVector();

    return function samplePathSegmentAt(seg: PathSegment, t: number): Vector {
        samplePathSegmentAtInto(seg, t, out);
        return [out[0], out[1]];
    };
})();

export const pathSegmentTangentAtInto = (() => {
    const first = createVector(),
        second = createVector(),
        third = createVector();

    return function pathSegmentTangentAtInto(
        seg: PathSegment,
        t: number,
        out: Vector,
    ): Vector {
        if (
            seg[0] === "L" ||
            (seg[0] === "A" && isNearlyLinearSegment(seg, 0))
        ) {
            const start = seg[1];
            const end = getEndPoint(seg);
            vec2.sub(out, end, start);
            return out;
        }

        switch (seg[0]) {
            case "Q":
            case "C": {
                vec2.sub(first, seg[2], seg[1]);
                vec2.sub(second, seg[3], seg[2]);
                const u = 1 - t;
                if (seg[0] === "Q") {
                    vec2.scale(out, first, u);
                    vec2.scaleAndAdd(out, out, second, t);
                    vec2.scale(out, out, 2);
                } else {
                    vec2.sub(third, seg[4], seg[3]);
                    vec2.scale(out, first, u * u);
                    vec2.scaleAndAdd(out, out, second, 2 * u * t);
                    vec2.scaleAndAdd(out, out, third, t * t);
                    vec2.scale(out, out, 3);
                }
                return out;
            }
            case "A": {
                const centerParametrization = arcSegmentToCenter(
                    normalizeArcSegment(seg),
                );
                if (!centerParametrization) {
                    vec2.sub(out, seg[7], seg[1]);
                    return out;
                }
                const { deltaTheta, phi, theta1, rx, ry } =
                    centerParametrization;
                const theta = theta1 + t * deltaTheta;
                const cosPhi = Math.cos(deg2rad(phi));
                const sinPhi = Math.sin(deg2rad(phi));
                const dx = -rx * Math.sin(theta) * deltaTheta;
                const dy = ry * Math.cos(theta) * deltaTheta;
                vec2.set(
                    out,
                    cosPhi * dx - sinPhi * dy,
                    sinPhi * dx + cosPhi * dy,
                );
                return out;
            }
        }

        assertUnreachableValue(seg[0], "Unexpected segment type " + seg[0]);
    };
})();

export const pathSegmentTangentAt = (() => {
    const out = createVector();

    return function pathSegmentTangentAt(seg: PathSegment, t: number): Vector {
        pathSegmentTangentAtInto(seg, t, out);
        return [out[0], out[1]];
    };
})();

export const arcSegmentToCubics = (() => {
    const fromUnit = createMat2d();
    const matrix = createMat2d();

    return function arcSegmentToCubics(
        arc: PathArcSegment,
        maxDeltaTheta: number = Math.PI / 2,
    ): PathCubicSegment[] | [PathLineSegment] {
        const centerParametrization = arcSegmentToCenter(
            normalizeArcSegment(arc),
        );

        if (!centerParametrization) {
            // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
            // "If rx = 0 or ry = 0, then treat this as a straight line from (x1, y1) to (x2, y2) and stop."
            return [["L", arc[1], arc[7]]];
        }

        const { center, theta1, deltaTheta, rx, ry, phi } =
            centerParametrization;

        const count = Math.ceil(Math.abs(deltaTheta) / maxDeltaTheta);

        mat2d.fromTranslation(fromUnit, center);
        mat2d.rotate(fromUnit, fromUnit, deg2rad(phi));
        mat2d.scale(fromUnit, fromUnit, [rx, ry]);

        // https://pomax.github.io/bezierinfo/#circles_cubic
        const cubics: PathCubicSegment[] = [];
        const theta = deltaTheta / count;
        const k = (4 / 3) * Math.tan(theta / 4);
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        for (let i = 0; i < count; i++) {
            const start: Vector = [1, 0];
            const control1: Vector = [1, k];
            const control2: Vector = [
                cosTheta + k * sinTheta,
                sinTheta - k * cosTheta,
            ];
            const end: Vector = [cosTheta, sinTheta];

            mat2d.fromRotation(matrix, theta1 + i * theta);
            mat2d.mul(matrix, fromUnit, matrix);
            vec2.transformMat2d(start, start, matrix);
            vec2.transformMat2d(control1, control1, matrix);
            vec2.transformMat2d(control2, control2, matrix);
            vec2.transformMat2d(end, end, matrix);

            cubics.push(["C", start, control1, control2, end]);
        }

        return cubics;
    };
})();

function evalCubic1d(
    p0: number,
    p1: number,
    p2: number,
    p3: number,
    t: number,
) {
    const p01 = lerp(p0, p1, t);
    const p12 = lerp(p1, p2, t);
    const p23 = lerp(p2, p3, t);
    const p012 = lerp(p01, p12, t);
    const p123 = lerp(p12, p23, t);
    return lerp(p012, p123, t);
}

function cubicBoundingInterval(p0: number, p1: number, p2: number, p3: number) {
    let min = Math.min(p0, p3);
    let max = Math.max(p0, p3);

    function consider(t: number) {
        if (!(0 < t && t < 1)) return;
        const x = evalCubic1d(p0, p1, p2, p3, t);
        min = Math.min(min, x);
        max = Math.max(max, x);
    }

    // The derivative, a*t^2 + b*t + c, whose roots are the interior extremes.
    const a = 3 * (-p0 + 3 * p1 - 3 * p2 + p3);
    const b = 6 * (p0 - 2 * p1 + p2);
    const c = 3 * (p1 - p0);

    // A symmetric arch has a linear derivative in its symmetric coordinate.
    // Roundoff can leave a tiny quadratic coefficient. Solving the linear
    // equation at that scale preserves the extremum at the arch’s midpoint.
    if (Math.abs(a) <= 1e-12 * Math.max(Math.abs(b), Math.abs(c))) {
        if (b !== 0) consider(-c / b);
        return [min, max];
    }

    const D = b * b - 4 * a * c;
    if (D < 0) return [min, max];

    /*
     Solved through `q` rather than by the schoolbook formula twice: taking
     both roots as (-b +- sqrt(D)) / 2a subtracts two nearly equal numbers for
     whichever sign opposes b, and loses most of that root's precision.
    */
    const q = -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(D));
    consider(q / a);
    if (q !== 0) consider(c / q);

    return [min, max];
}

function evalQuadratic1d(p0: number, p1: number, p2: number, t: number) {
    const p01 = lerp(p0, p1, t);
    const p12 = lerp(p1, p2, t);
    return lerp(p01, p12, t);
}

function quadraticBoundingInterval(p0: number, p1: number, p2: number) {
    let min = Math.min(p0, p2);
    let max = Math.max(p0, p2);

    const denominator = p0 - 2 * p1 + p2;

    if (denominator === 0) {
        return [min, max];
    }

    const t = (p0 - p1) / denominator;
    if (0 <= t && t <= 1) {
        const x = evalQuadratic1d(p0, p1, p2, t);
        min = Math.min(min, x);
        max = Math.max(max, x);
    }

    return [min, max];
}

// A sweep spans at most one revolution. Shift the target by whole turns
// to the first equivalent angle at or beyond the start of the sorted interval.
function sweepContainsAngle(target: number, theta1: number, theta2: number) {
    const lo = Math.min(theta1, theta2);
    const hi = Math.max(theta1, theta2);
    return target + TAU * Math.ceil((lo - target) / TAU) <= hi;
}

export function pathSegmentBoundingBox(seg: PathSegment): AABB {
    if (seg[0] === "A" && isNearlyLinearSegment(seg, 0)) {
        const start = seg[1];
        const end = getEndPoint(seg);
        return {
            top: Math.min(start[1], end[1]),
            right: Math.max(start[0], end[0]),
            bottom: Math.max(start[1], end[1]),
            left: Math.min(start[0], end[0]),
        };
    }
    switch (seg[0]) {
        case "L":
            return {
                top: Math.min(seg[1][1], seg[2][1]),
                right: Math.max(seg[1][0], seg[2][0]),
                bottom: Math.max(seg[1][1], seg[2][1]),
                left: Math.min(seg[1][0], seg[2][0]),
            };
        case "C": {
            const [left, right] = cubicBoundingInterval(
                seg[1][0],
                seg[2][0],
                seg[3][0],
                seg[4][0],
            );
            const [top, bottom] = cubicBoundingInterval(
                seg[1][1],
                seg[2][1],
                seg[3][1],
                seg[4][1],
            );
            return { top, right, bottom, left };
        }
        case "Q": {
            const [left, right] = quadraticBoundingInterval(
                seg[1][0],
                seg[2][0],
                seg[3][0],
            );
            const [top, bottom] = quadraticBoundingInterval(
                seg[1][1],
                seg[2][1],
                seg[3][1],
            );
            return { top, right, bottom, left };
        }
        case "A": {
            const centerParametrization = arcSegmentToCenter(
                normalizeArcSegment(seg),
            );

            if (!centerParametrization) {
                return extendBoundingBox(
                    boundingBoxAroundPoint(seg[1], 0),
                    seg[7],
                );
            }

            const { theta1, deltaTheta, phi, center, rx, ry } =
                centerParametrization;

            if (phi === 0 || rx === ry) {
                const theta2 = theta1 + deltaTheta;
                let boundingBox = extendBoundingBox(
                    boundingBoxAroundPoint(seg[1], 0),
                    seg[7],
                );
                // For a circle, a world-axis extremum at angle a occurs at parameter
                // angle a − phi. An axis-aligned ellipse has phi = 0. Include only
                // those extrema reached by the arc’s sweep.
                const offset = deg2rad(phi);
                const extremes: [number, Vector][] = [
                    [Math.PI - offset, [center[0] - rx, center[1]]],
                    [-Math.PI / 2 - offset, [center[0], center[1] - ry]],
                    [-offset, [center[0] + rx, center[1]]],
                    [Math.PI / 2 - offset, [center[0], center[1] + ry]],
                ];
                for (const [angle, point] of extremes) {
                    if (sweepContainsAngle(angle, theta1, theta2)) {
                        boundingBox = extendBoundingBox(boundingBox, point);
                    }
                }
                // Bound rounding in centre +/- radius and rotated samples. A
                // fixed padding can exceed a tiny arc's entire subdivision
                // tolerance, making unrelated leaves overlap at every depth.
                return expandBoundingBox(
                    boundingBox,
                    4 *
                        Number.EPSILON *
                        Math.max(
                            Math.abs(boundingBox.left),
                            Math.abs(boundingBox.right),
                            Math.abs(boundingBox.top),
                            Math.abs(boundingBox.bottom),
                            rx,
                            ry,
                        ),
                );
            }

            // Approximate the bounds of a rotated, noncircular ellipse with short cubic arcs.
            const cubics = arcSegmentToCubics(seg, Math.PI / 16);
            let boundingBox: AABB | null = null;
            for (const seg of cubics) {
                boundingBox = mergeBoundingBoxes(
                    boundingBox,
                    pathSegmentBoundingBox(seg),
                );
            }
            return boundingBox ?? boundingBoxAroundPoint(seg[1], 0);
        }
    }
}

function splitLinearSegmentAt(
    seg: PathLineSegment,
    t: number,
): [PathLineSegment, PathLineSegment] {
    const a = seg[1];
    const b = seg[2];

    const p = vec2.lerp(createVector(), a, b, t) as Vector;

    return [
        ["L", a, p],
        ["L", p, b],
    ];
}

export function splitCubicSegmentAt(
    seg: PathCubicSegment,
    t: number,
): [PathCubicSegment, PathCubicSegment] {
    // https://en.wikipedia.org/wiki/De_Casteljau%27s_algorithm
    const p0 = seg[1];
    const p1 = seg[2];
    const p2 = seg[3];
    const p3 = seg[4];

    const p01 = vec2.lerp(createVector(), p0, p1, t) as Vector;
    const p12 = vec2.lerp(createVector(), p1, p2, t) as Vector;
    const p23 = vec2.lerp(createVector(), p2, p3, t) as Vector;
    const p012 = vec2.lerp(createVector(), p01, p12, t) as Vector;
    const p123 = vec2.lerp(createVector(), p12, p23, t) as Vector;
    const p = vec2.lerp(createVector(), p012, p123, t) as Vector;

    return [
        ["C", p0, p01, p012, p],
        ["C", p, p123, p23, p3],
    ];
}

function splitQuadraticSegmentAt(
    seg: PathQuadraticSegment,
    t: number,
): [PathQuadraticSegment, PathQuadraticSegment] {
    // https://en.wikipedia.org/wiki/De_Casteljau%27s_algorithm
    const p0 = seg[1];
    const p1 = seg[2];
    const p2 = seg[3];

    const p01 = vec2.lerp(createVector(), p0, p1, t) as Vector;
    const p12 = vec2.lerp(createVector(), p1, p2, t) as Vector;
    const p = vec2.lerp(createVector(), p01, p12, t) as Vector;

    return [
        ["Q", p0, p01, p],
        ["Q", p, p12, p2],
    ];
}

function splitArcSegmentAt(
    seg: PathArcSegment,
    t: number,
): [PathArcSegment, PathArcSegment] | [PathLineSegment, PathLineSegment] {
    const centerParametrization = arcSegmentToCenter(normalizeArcSegment(seg));

    if (!centerParametrization) {
        // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
        return splitLinearSegmentAt(["L", seg[1], seg[7]], t);
    }

    const midDeltaTheta = centerParametrization.deltaTheta * t;
    const pieces: [PathArcSegment, PathArcSegment] = [
        arcSegmentFromCenter({
            ...centerParametrization,
            deltaTheta: midDeltaTheta,
        }),
        arcSegmentFromCenter({
            ...centerParametrization,
            theta1: centerParametrization.theta1 + midDeltaTheta,
            deltaTheta: centerParametrization.deltaTheta - midDeltaTheta,
        }),
    ];
    // Endpoints are exact constraints of the SVG segment. Reconstructing them
    // through trigonometry can move a shared endpoint across a ray or leave
    // adjacent children with different copies of their junction.
    pieces[0][1] = seg[1];
    pieces[1][1] = pieces[0][7];
    pieces[1][7] = seg[7];
    return pieces;
}

export function splitSegmentAt(
    seg: PathSegment,
    t: number,
): [PathSegment, PathSegment] {
    if (seg[0] === "A" && isNearlyLinearSegment(seg, 0)) {
        return splitLinearSegmentAt(["L", seg[1], getEndPoint(seg)], t);
    }
    switch (seg[0]) {
        case "L":
            return splitLinearSegmentAt(seg, t);
        case "C":
            return splitCubicSegmentAt(seg, t);
        case "Q":
            return splitQuadraticSegmentAt(seg, t);
        case "A":
            return splitArcSegmentAt(seg, t);
    }
}
