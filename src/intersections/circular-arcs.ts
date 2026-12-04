import { vec2 } from "gl-matrix";

import { Epsilons } from "../config";
import { arcSegmentToCenter, PathSegment } from "../primitives/PathSegment";
import { createVector, crossProduct, Vector } from "../primitives/Vector";

export const circularArcIntersection = (() => {
    const direction = createVector();
    const normal = createVector();
    const base = createVector();
    const first = createVector();
    const second = createVector();
    const radius = createVector();
    const offset = createVector();
    return function circularArcIntersection(
        a: PathSegment,
        b: PathSegment,
        eps: Epsilons,
    ): [number, number][] | null {
        if (
            a[0] !== "A" ||
            b[0] !== "A" ||
            Math.abs(a[2]) !== Math.abs(a[3]) ||
            Math.abs(b[2]) !== Math.abs(b[3])
        )
            return null;
        const ca = arcSegmentToCenter(a),
            cb = arcSegmentToCenter(b);
        if (!ca || !cb) return null;
        vec2.sub(direction, cb.center, ca.center);
        const d = Math.hypot(...direction);
        if (d === 0) return null;
        vec2.set(direction, direction[0] / d, direction[1] / d);
        vec2.set(normal, -direction[1], direction[0]);
        let points: Vector[];
        const shared = [a[1], a[7]].find((p) =>
            [b[1], b[7]].some((q) => p[0] === q[0] && p[1] === q[1]),
        );
        if (shared) {
            // One root is known exactly from the SVG endpoints. Factor it out
            // rather than subtracting nearly equal squared radii at tangency.
            vec2.sub(radius, shared, ca.center);
            const step = -2 * vec2.dot(radius, normal);
            vec2.scaleAndAdd(second, shared, normal, step);
            points = [shared, second];
        } else {
            const sum = ca.rx + cb.rx,
                difference = ca.rx - cb.rx;
            if (d > sum || d < Math.abs(difference)) return [];
            const along = (d + (difference * sum) / d) / 2;
            const h =
                Math.sqrt(
                    Math.max(
                        0,
                        (sum - d) *
                            (sum + d) *
                            (d - difference) *
                            (d + difference),
                    ),
                ) /
                (2 * d);
            vec2.scaleAndAdd(base, ca.center, direction, along);
            vec2.scaleAndAdd(first, base, normal, h);
            vec2.scaleAndAdd(second, base, normal, -h);
            points = [first, second];
        }
        const parameter = (seg: typeof a, c: typeof ca, p: Vector) => {
            if (p[0] === seg[1][0] && p[1] === seg[1][1]) return 0;
            if (p[0] === seg[7][0] && p[1] === seg[7][1]) return 1;
            vec2.sub(radius, seg[1], c.center);
            vec2.sub(offset, p, c.center);
            let angle = Math.atan2(
                crossProduct(radius, offset),
                vec2.dot(radius, offset),
            );
            const tau = 2 * Math.PI;
            if (c.deltaTheta > 0 && angle < -eps.param * Math.abs(c.deltaTheta))
                angle += tau;
            if (c.deltaTheta < 0 && angle > eps.param * Math.abs(c.deltaTheta))
                angle -= tau;
            const t = angle / c.deltaTheta;
            return t >= -eps.param && t <= 1 + eps.param
                ? Math.max(0, Math.min(1, t))
                : null;
        };
        const out: [number, number][] = [];
        for (const p of points) {
            const s = parameter(a, ca, p),
                t = parameter(b, cb, p);
            if (
                s !== null &&
                t !== null &&
                !out.some(([u, v]) => u === s && v === t)
            )
                out.push([s, t]);
        }
        return out;
    };
})();
