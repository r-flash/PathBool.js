import { Vector } from "../primitives/Vector";

const bits = new DataView(new ArrayBuffer(8));

// Represent a finite double exactly as an integer times a power of two.
function dyadic(value: number): [bigint, number] {
    if (!Number.isFinite(value))
        throw new Error("Non-finite orientation coordinate");
    bits.setFloat64(0, value);
    const hi = bits.getUint32(0),
        lo = bits.getUint32(4);
    const exponent = (hi >>> 20) & 2047;
    let significand = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
    if (exponent) significand |= 1n << 52n;
    if (hi >>> 31) significand = -significand;
    return [significand, exponent ? exponent - 1075 : -1074];
}

// Sign of (a - origin) x (b - origin). The fast determinant is accepted only
// outside its subtraction/product rounding envelope. Ambiguous signs, overflow
// and underflow fall back to exact arithmetic on the input doubles, so a tiny
// real angle is never classified as collinear by a scene-sized tolerance.
export function orientation(origin: Vector, a: Vector, b: Vector): number {
    const left = (a[0] - origin[0]) * (b[1] - origin[1]);
    const right = (a[1] - origin[1]) * (b[0] - origin[0]);
    const determinant = left - right;
    const error = 8 * Number.EPSILON * (Math.abs(left) + Math.abs(right));
    if (Number.isFinite(error) && error > 0 && Math.abs(determinant) > error)
        return Math.sign(determinant);
    const values = [...origin, ...a, ...b].map(dyadic);
    const exponent = Math.min(...values.map(([, e]) => e));
    const [ox, oy, ax, ay, bx, by] = values.map(
        ([n, e]) => n << BigInt(e - exponent),
    );
    const exact = (ax - ox) * (by - oy) - (ay - oy) * (bx - ox);
    return exact > 0n ? 1 : exact < 0n ? -1 : 0;
}
