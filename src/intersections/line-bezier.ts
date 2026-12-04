import { vec2 } from "gl-matrix";

import { Epsilons } from "../config";
import { PathSegment, samplePathSegmentAt } from "../primitives/PathSegment";
import { createVector, crossProduct, Vector } from "../primitives/Vector";
import { bezierExtrema } from "../util/math";
import { orientation } from "../util/orientation";

/** Isolate roots between derivative extrema; no subdivision contact grouping. */
export const lineBezierIntersection = (() => {
    const direction = createVector();
    const unit = createVector();
    const offset = createVector();
    return function lineBezierIntersection(
        line: PathSegment,
        curve: PathSegment,
        eps: Epsilons,
    ): [number, number][] | null {
        if (line[0] !== "L" || (curve[0] !== "C" && curve[0] !== "Q"))
            return null;
        vec2.sub(direction, line[2], line[1]);
        const length = Math.hypot(...direction);
        if (length === 0) return [];
        vec2.set(unit, direction[0] / length, direction[1] / length);
        const points = curve.slice(1) as Vector[];
        const values = points.map((p) => {
            if (vec2.exactEquals(p, line[1]) || vec2.exactEquals(p, line[2]))
                return 0;
            vec2.sub(offset, p, line[1]);
            return crossProduct(unit, offset);
        });
        const project = (p: Vector) =>
            vec2.dot(unit, vec2.sub(offset, p, line[1])) / length;
        if (points.every((p) => orientation(line[1], line[2], p) === 0)) {
            const axis =
                Math.abs(direction[0]) >= Math.abs(direction[1]) ? 0 : 1;
            const controls = points.map(
                (p) =>
                    (p[axis] - line[1][axis]) / (line[2][axis] - line[1][axis]),
            );
            const hits = new Map<number, number>();
            for (const t of [0, ...bezierExtrema(controls), 1]) {
                const s = project(samplePathSegmentAt(curve, t));
                if (s >= 0 && s <= 1) hits.set(t, s);
            }
            for (const s of [0, 1])
                for (const t of scalarRoots(controls.map((v) => v - s)))
                    hits.set(t, s);
            return [...hits].sort(([a], [b]) => a - b).map(([t, s]) => [s, t]);
        }
        return scalarRoots(values).flatMap((t) => {
            const s = project(samplePathSegmentAt(curve, t));
            return s >= -eps.param && s <= 1 + eps.param
                ? [[Math.max(0, Math.min(1, s)), t] as [number, number]]
                : [];
        });
    };
})();

function scalarRoots(values: number[]): number[] {
    const at = (t: number) => {
        const v = values.slice();
        for (let n = v.length - 1; n > 0; n--)
            for (let i = 0; i < n; i++) v[i] = (1 - t) * v[i] + t * v[i + 1];
        return v[0];
    };
    const cuts = [0, ...bezierExtrema(values), 1];
    const roots = new Set<number>();
    const sameSign = (a: number, b: number) => a < 0 === b < 0;
    // The distance controls and degree-three De Casteljau evaluation use
    // fewer than 32 rounded operations along any dependency chain. Retain a
    // stationary contact whose residual cannot be distinguished from that
    // arithmetic error; a geometry-length tolerance would merge real roots.
    const roundoff = 32 * Number.EPSILON * Math.max(...values.map(Math.abs));
    for (let i = 0; i < cuts.length; i++) {
        const t = cuts[i],
            f = at(t);
        if (
            f === 0 ||
            (i > 0 &&
                i < cuts.length - 1 &&
                Math.abs(f) <= roundoff &&
                sameSign(at(cuts[i - 1]), f) &&
                sameSign(at(cuts[i + 1]), f))
        )
            roots.add(t);
    }
    for (let i = 1; i < cuts.length; i++) {
        let lo = cuts[i - 1],
            hi = cuts[i],
            flo = at(lo),
            fhi = at(hi);
        if (flo === 0 || fhi === 0 || sameSign(flo, fhi)) continue;
        for (;;) {
            const mid = (lo + hi) / 2;
            if (mid === lo || mid === hi) break;
            const f = at(mid);
            if (f === 0) {
                lo = hi = mid;
                break;
            }
            if (sameSign(f, flo)) {
                lo = mid;
                flo = f;
            } else {
                hi = mid;
                fhi = f;
            }
        }
        roots.add(Math.abs(flo) <= Math.abs(fhi) ? lo : hi);
    }
    return [...roots].sort((a, b) => a - b);
}
