/**
 * Common utilities
 * @module glMatrix
 */

var ARRAY_TYPE = typeof Float32Array !== "undefined" ? Float32Array : Array;

/**
 * Transpose the values of a mat2
 *
 * @param {mat2} out the receiving matrix
 * @param {ReadonlyMat2} a the source matrix
 * @returns {mat2} out
 */
function transpose(out, a) {
  // If we are transposing ourselves we can skip a few steps but have to cache
  // some values
  if (out === a) {
    var a1 = a[1];
    out[1] = a[2];
    out[2] = a1;
  } else {
    out[0] = a[0];
    out[1] = a[2];
    out[2] = a[1];
    out[3] = a[3];
  }
  return out;
}

/**
 * Creates a matrix from a given angle
 * This is equivalent to (but much faster than):
 *
 *     mat2.identity(dest);
 *     mat2.rotate(dest, dest, rad);
 *
 * @param {mat2} out mat2 receiving operation result
 * @param {Number} rad the angle to rotate the matrix by
 * @returns {mat2} out
 */
function fromRotation$1(out, rad) {
  var s = Math.sin(rad);
  var c = Math.cos(rad);
  out[0] = c;
  out[1] = s;
  out[2] = -s;
  out[3] = c;
  return out;
}

/**
 * Multiplies two mat2d's
 *
 * @param {mat2d} out the receiving matrix
 * @param {ReadonlyMat2d} a the first operand
 * @param {ReadonlyMat2d} b the second operand
 * @returns {mat2d} out
 */
function multiply(out, a, b) {
  var a0 = a[0],
    a1 = a[1],
    a2 = a[2],
    a3 = a[3],
    a4 = a[4],
    a5 = a[5];
  var b0 = b[0],
    b1 = b[1],
    b2 = b[2],
    b3 = b[3],
    b4 = b[4],
    b5 = b[5];
  out[0] = a0 * b0 + a2 * b1;
  out[1] = a1 * b0 + a3 * b1;
  out[2] = a0 * b2 + a2 * b3;
  out[3] = a1 * b2 + a3 * b3;
  out[4] = a0 * b4 + a2 * b5 + a4;
  out[5] = a1 * b4 + a3 * b5 + a5;
  return out;
}

/**
 * Rotates a mat2d by the given angle
 *
 * @param {mat2d} out the receiving matrix
 * @param {ReadonlyMat2d} a the matrix to rotate
 * @param {Number} rad the angle to rotate the matrix by
 * @returns {mat2d} out
 */
function rotate$1(out, a, rad) {
  var a0 = a[0],
    a1 = a[1],
    a2 = a[2],
    a3 = a[3],
    a4 = a[4],
    a5 = a[5];
  var s = Math.sin(rad);
  var c = Math.cos(rad);
  out[0] = a0 * c + a2 * s;
  out[1] = a1 * c + a3 * s;
  out[2] = a0 * -s + a2 * c;
  out[3] = a1 * -s + a3 * c;
  out[4] = a4;
  out[5] = a5;
  return out;
}

/**
 * Scales the mat2d by the dimensions in the given vec2
 *
 * @param {mat2d} out the receiving matrix
 * @param {ReadonlyMat2d} a the matrix to translate
 * @param {ReadonlyVec2} v the vec2 to scale the matrix by
 * @returns {mat2d} out
 **/
function scale$1(out, a, v) {
  var a0 = a[0],
    a1 = a[1],
    a2 = a[2],
    a3 = a[3],
    a4 = a[4],
    a5 = a[5];
  var v0 = v[0],
    v1 = v[1];
  out[0] = a0 * v0;
  out[1] = a1 * v0;
  out[2] = a2 * v1;
  out[3] = a3 * v1;
  out[4] = a4;
  out[5] = a5;
  return out;
}

/**
 * Creates a matrix from a given angle
 * This is equivalent to (but much faster than):
 *
 *     mat2d.identity(dest);
 *     mat2d.rotate(dest, dest, rad);
 *
 * @param {mat2d} out mat2d receiving operation result
 * @param {Number} rad the angle to rotate the matrix by
 * @returns {mat2d} out
 */
function fromRotation(out, rad) {
  var s = Math.sin(rad),
    c = Math.cos(rad);
  out[0] = c;
  out[1] = s;
  out[2] = -s;
  out[3] = c;
  out[4] = 0;
  out[5] = 0;
  return out;
}

/**
 * Creates a matrix from a vector translation
 * This is equivalent to (but much faster than):
 *
 *     mat2d.identity(dest);
 *     mat2d.translate(dest, dest, vec);
 *
 * @param {mat2d} out mat2d receiving operation result
 * @param {ReadonlyVec2} v Translation vector
 * @returns {mat2d} out
 */
function fromTranslation(out, v) {
  out[0] = 1;
  out[1] = 0;
  out[2] = 0;
  out[3] = 1;
  out[4] = v[0];
  out[5] = v[1];
  return out;
}

/**
 * Alias for {@link mat2d.multiply}
 * @function
 */
var mul = multiply;

/**
 * 2 Dimensional Vector
 * @module vec2
 */

/**
 * Creates a new, empty vec2
 *
 * @returns {vec2} a new 2D vector
 */
function create() {
  var out = new ARRAY_TYPE(2);
  if (ARRAY_TYPE != Float32Array) {
    out[0] = 0;
    out[1] = 0;
  }
  return out;
}

/**
 * Set the components of a vec2 to the given values
 *
 * @param {vec2} out the receiving vector
 * @param {Number} x X component
 * @param {Number} y Y component
 * @returns {vec2} out
 */
function set(out, x, y) {
  out[0] = x;
  out[1] = y;
  return out;
}

/**
 * Adds two vec2's
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @returns {vec2} out
 */
function add(out, a, b) {
  out[0] = a[0] + b[0];
  out[1] = a[1] + b[1];
  return out;
}

/**
 * Subtracts vector b from vector a
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @returns {vec2} out
 */
function subtract(out, a, b) {
  out[0] = a[0] - b[0];
  out[1] = a[1] - b[1];
  return out;
}

/**
 * Divides two vec2's
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @returns {vec2} out
 */
function divide(out, a, b) {
  out[0] = a[0] / b[0];
  out[1] = a[1] / b[1];
  return out;
}

/**
 * Scales a vec2 by a scalar number
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the vector to scale
 * @param {Number} b amount to scale the vector by
 * @returns {vec2} out
 */
function scale(out, a, b) {
  out[0] = a[0] * b;
  out[1] = a[1] * b;
  return out;
}

/**
 * Adds two vec2's after scaling the second operand by a scalar value
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @param {Number} scale the amount to scale b by before adding
 * @returns {vec2} out
 */
function scaleAndAdd(out, a, b, scale) {
  out[0] = a[0] + b[0] * scale;
  out[1] = a[1] + b[1] * scale;
  return out;
}

/**
 * Calculates the squared euclidian distance between two vec2's
 *
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @returns {Number} squared distance between a and b
 */
function squaredDistance(a, b) {
  var x = b[0] - a[0],
    y = b[1] - a[1];
  return x * x + y * y;
}

/**
 * Calculates the squared length of a vec2
 *
 * @param {ReadonlyVec2} a vector to calculate squared length of
 * @returns {Number} squared length of a
 */
function squaredLength(a) {
  var x = a[0],
    y = a[1];
  return x * x + y * y;
}

/**
 * Negates the components of a vec2
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a vector to negate
 * @returns {vec2} out
 */
function negate(out, a) {
  out[0] = -a[0];
  out[1] = -a[1];
  return out;
}

/**
 * Calculates the dot product of two vec2's
 *
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @returns {Number} dot product of a and b
 */
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1];
}

/**
 * Computes the cross product of two vec2's
 * Note that the cross product must by definition produce a 3D vector
 *
 * @param {vec3} out the receiving vector
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @returns {vec3} out
 */
function cross(out, a, b) {
  var z = a[0] * b[1] - a[1] * b[0];
  out[0] = out[1] = 0;
  out[2] = z;
  return out;
}

/**
 * Performs a linear interpolation between two vec2's
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the first operand
 * @param {ReadonlyVec2} b the second operand
 * @param {Number} t interpolation amount, in the range [0-1], between the two inputs
 * @returns {vec2} out
 */
function lerp$1(out, a, b, t) {
  var ax = a[0],
    ay = a[1];
  out[0] = ax + t * (b[0] - ax);
  out[1] = ay + t * (b[1] - ay);
  return out;
}

/**
 * Transforms the vec2 with a mat2
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the vector to transform
 * @param {ReadonlyMat2} m matrix to transform with
 * @returns {vec2} out
 */
function transformMat2(out, a, m) {
  var x = a[0],
    y = a[1];
  out[0] = m[0] * x + m[2] * y;
  out[1] = m[1] * x + m[3] * y;
  return out;
}

/**
 * Transforms the vec2 with a mat2d
 *
 * @param {vec2} out the receiving vector
 * @param {ReadonlyVec2} a the vector to transform
 * @param {ReadonlyMat2d} m matrix to transform with
 * @returns {vec2} out
 */
function transformMat2d(out, a, m) {
  var x = a[0],
    y = a[1];
  out[0] = m[0] * x + m[2] * y + m[4];
  out[1] = m[1] * x + m[3] * y + m[5];
  return out;
}

/**
 * Rotate a 2D vector
 * @param {vec2} out The receiving vec2
 * @param {ReadonlyVec2} a The vec2 point to rotate
 * @param {ReadonlyVec2} b The origin of the rotation
 * @param {Number} rad The angle of rotation in radians
 * @returns {vec2} out
 */
function rotate(out, a, b, rad) {
  //Translate point to the origin
  var p0 = a[0] - b[0],
    p1 = a[1] - b[1],
    sinC = Math.sin(rad),
    cosC = Math.cos(rad);

  //perform rotation and translate to correct position
  out[0] = p0 * cosC - p1 * sinC + b[0];
  out[1] = p0 * sinC + p1 * cosC + b[1];
  return out;
}

/**
 * Set the components of a vec2 to zero
 *
 * @param {vec2} out the receiving vector
 * @returns {vec2} out
 */
function zero(out) {
  out[0] = 0.0;
  out[1] = 0.0;
  return out;
}

/**
 * Returns whether or not the vectors exactly have the same elements in the same position (when compared with ===)
 *
 * @param {ReadonlyVec2} a The first vector.
 * @param {ReadonlyVec2} b The second vector.
 * @returns {Boolean} True if the vectors are equal, false otherwise.
 */
function exactEquals(a, b) {
  return a[0] === b[0] && a[1] === b[1];
}

/**
 * Alias for {@link vec2.subtract}
 * @function
 */
var sub = subtract;

/**
 * Perform some operation over an array of vec2s.
 *
 * @param {Array} a the array of vectors to iterate over
 * @param {Number} stride Number of elements between the start of each vec2. If 0 assumes tightly packed
 * @param {Number} offset Number of elements to skip at the beginning of the array
 * @param {Number} count Number of vec2s to iterate over. If 0 iterates over entire array
 * @param {Function} fn Function to call for each vector in the array
 * @param {Object} [arg] additional argument to pass to fn
 * @returns {Array} a
 * @function
 */
(function () {
  var vec = create();
  return function (a, stride, offset, count, fn, arg) {
    var i, l;
    if (!stride) {
      stride = 2;
    }
    if (!offset) {
      offset = 0;
    }
    if (count) {
      l = Math.min(count * stride + offset, a.length);
    } else {
      l = a.length;
    }
    for (i = offset; i < l; i += stride) {
      vec[0] = a[i];
      vec[1] = a[i + 1];
      fn(vec, vec, arg);
      a[i] = vec[0];
      a[i + 1] = vec[1];
    }
    return a;
  };
})();

// https://en.wikipedia.org/wiki/Cohen%E2%80%93Sutherland_algorithm
const INSIDE = 0;
const LEFT = 1;
const RIGHT = 1 << 1;
const BOTTOM = 1 << 2;
const TOP = 1 << 3;
function outCode(x, y, boundingBox) {
    let code = INSIDE;
    if (x < boundingBox.left) {
        code |= LEFT;
    }
    else if (x > boundingBox.right) {
        code |= RIGHT;
    }
    if (y < boundingBox.top) {
        code |= BOTTOM;
    }
    else if (y > boundingBox.bottom) {
        code |= TOP;
    }
    return code;
}
function lineSegmentAABBIntersect(seg, boundingBox) {
    let [[x0, y0], [x1, y1]] = seg;
    let outcode0 = outCode(x0, y0, boundingBox);
    let outcode1 = outCode(x1, y1, boundingBox);
    while (true) {
        if (!(outcode0 | outcode1)) {
            // bitwise OR is 0: both points inside window; trivially accept and exit loop
            return true;
        }
        else if (outcode0 & outcode1) {
            // bitwise AND is not 0: both points share an outside zone (LEFT, RIGHT, TOP,
            // or BOTTOM), so both must be outside window; exit loop (accept is false)
            return false;
        }
        else {
            const { top, right, bottom, left } = boundingBox;
            // failed both tests, so calculate the line segment to clip
            // from an outside point to an intersection with clip edge
            let x, y;
            // At least one endpoint is outside the clip rectangle; pick it.
            const outcodeOut = outcode1 > outcode0 ? outcode1 : outcode0;
            // Now find the intersection point;
            // use formulas:
            //   slope = (y1 - y0) / (x1 - x0)
            //   x = x0 + (1 / slope) * (ym - y0), where ym is ymin or ymax
            //   y = y0 + slope * (xm - x0), where xm is xmin or xmax
            // No need to worry about divide-by-zero because, in each case, the
            // outcode bit being tested guarantees the denominator is non-zero
            if (outcodeOut & TOP) {
                // point is above the clip window
                x = x0 + ((x1 - x0) * (bottom - y0)) / (y1 - y0);
                y = bottom;
            }
            else if (outcodeOut & BOTTOM) {
                // point is below the clip window
                x = x0 + ((x1 - x0) * (top - y0)) / (y1 - y0);
                y = top;
            }
            else if (outcodeOut & RIGHT) {
                // point is to the right of clip window
                y = y0 + ((y1 - y0) * (right - x0)) / (x1 - x0);
                x = right;
            }
            else if (outcodeOut & LEFT) {
                // point is to the left of clip window
                y = y0 + ((y1 - y0) * (left - x0)) / (x1 - x0);
                x = left;
            }
            // Now we move outside point to intersection point to clip
            // and get ready for next pass.
            if (outcodeOut == outcode0) {
                x0 = x;
                y0 = y;
                outcode0 = outCode(x0, y0, boundingBox);
            }
            else {
                x1 = x;
                y1 = y;
                outcode1 = outCode(x1, y1, boundingBox);
            }
        }
    }
}

function boundingBoxesOverlap(a, b) {
    return (a.left <= b.right &&
        b.left <= a.right &&
        a.top <= b.bottom &&
        b.top <= a.bottom);
}
function mergeBoundingBoxes(a, b) {
    if (!a)
        return b;
    return {
        top: Math.min(a.top, b.top),
        right: Math.max(a.right, b.right),
        bottom: Math.max(a.bottom, b.bottom),
        left: Math.min(a.left, b.left),
    };
}
function extendBoundingBox(boundingBox, point) {
    if (!boundingBox) {
        return {
            top: point[1],
            right: point[0],
            bottom: point[1],
            left: point[0],
        };
    }
    return {
        top: Math.min(boundingBox.top, point[1]),
        right: Math.max(boundingBox.right, point[0]),
        bottom: Math.max(boundingBox.bottom, point[1]),
        left: Math.min(boundingBox.left, point[0]),
    };
}
function boundingBoxMaxExtent(boundingBox) {
    return Math.max(boundingBox.right - boundingBox.left, boundingBox.bottom - boundingBox.top);
}
function boundingBoxAroundPoint(point, padding) {
    return {
        top: point[1] - padding,
        right: point[0] + padding,
        bottom: point[1] + padding,
        left: point[0] - padding,
    };
}
function expandBoundingBox(boundingBox, padding) {
    return {
        top: boundingBox.top - padding,
        right: boundingBox.right + padding,
        bottom: boundingBox.bottom + padding,
        left: boundingBox.left - padding,
    };
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
class QuadTree {
    constructor(boundingBox, depth, innerNodeCapacity = 16) {
        this.boundingBox = boundingBox;
        this.depth = depth;
        this.innerNodeCapacity = innerNodeCapacity;
        this.subtrees = null;
        this.pairs = [];
    }
    insert(boundingBox, value) {
        if (!boundingBoxesOverlap(boundingBox, this.boundingBox))
            return false;
        if (this.subtrees) {
            for (let i = 0; i < this.subtrees.length; i++) {
                const tree = this.subtrees[i];
                tree.insert(boundingBox, value);
            }
            return true;
        }
        if (this.depth > 0 && this.pairs.length >= this.innerNodeCapacity) {
            this.ensureSubtrees();
            for (let i = 0; i < this.pairs.length; i++) {
                const [pairBox, pairValue] = this.pairs[i];
                for (let j = 0; j < this.subtrees.length; j++) {
                    this.subtrees[j].insert(pairBox, pairValue);
                }
            }
            this.pairs.length = 0;
            for (let i = 0; i < this.subtrees.length; i++) {
                const tree = this.subtrees[i];
                tree.insert(boundingBox, value);
            }
            return true;
        }
        this.pairs.push([boundingBox, value]);
        return true;
    }
    find(boundingBox, set = new Set()) {
        if (!boundingBoxesOverlap(boundingBox, this.boundingBox))
            return set;
        for (let i = 0; i < this.pairs.length; i++) {
            const [key, value] = this.pairs[i];
            if (boundingBoxesOverlap(boundingBox, key)) {
                set.add(value);
            }
        }
        if (this.subtrees) {
            for (let i = 0; i < this.subtrees.length; i++) {
                const tree = this.subtrees[i];
                tree.find(boundingBox, set);
            }
        }
        return set;
    }
    findOnLineSegment(seg, set = new Set()) {
        if (!lineSegmentAABBIntersect(seg, this.boundingBox))
            return set;
        for (const [key, value] of this.pairs) {
            if (lineSegmentAABBIntersect(seg, key)) {
                set.add(value);
            }
        }
        if (this.subtrees) {
            for (const tree of this.subtrees) {
                tree.findOnLineSegment(seg, set);
            }
        }
        return set;
    }
    ensureSubtrees() {
        if (this.subtrees)
            return;
        const { top, right, bottom, left } = this.boundingBox;
        const midX = (this.boundingBox.left + this.boundingBox.right) / 2;
        const midY = (this.boundingBox.top + this.boundingBox.bottom) / 2;
        this.subtrees = [
            new QuadTree({ top, right: midX, bottom: midY, left }, this.depth - 1, this.innerNodeCapacity),
            new QuadTree({ top, right, bottom: midY, left: midX }, this.depth - 1, this.innerNodeCapacity),
            new QuadTree({ top: midY, right: midX, bottom, left }, this.depth - 1, this.innerNodeCapacity),
            new QuadTree({ top: midY, right, bottom, left: midX }, this.depth - 1, this.innerNodeCapacity),
        ];
    }
}

/*
 * SPDX-FileCopyrightText: 2026 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
const DEV_ASSERTS_ENV = typeof process !== "undefined" && process.env.PATH_BOOL_DEV_ASSERTS;
DEV_ASSERTS_ENV === "1"
    ? true
    : DEV_ASSERTS_ENV === "0"
        ? false
        : typeof process !== "undefined" &&
            process.env.NODE_ENV !== "production";
// Numerical precision
const NEARLY_LINEAR_EPS = 1e-10;
// Computed tangent angles can differ by roundoff at a genuine tangency.
// ANGLE_MIN_DIFF sets the minimum angular tolerance for comparing how
// curves depart from a shared vertex.
const ANGLE_MIN_DIFF = 1e-12;
const EPS = {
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
function epsilonsForExtent(extent) {
    const scale = Number.isFinite(extent) && extent > 0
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

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
function createVector() {
    return [0, 0];
}
function vectorsEqual(a, b, eps = 0) {
    return Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps;
}
const crossResult = [0, 0, 0];
function crossProduct(a, b) {
    return cross(crossResult, a, b)[2];
}
// Math.hypot scales the coordinates before squaring to avoid overflow and underflow.
const displacement = createVector();
function vectorDistance(a, b) {
    subtract(displacement, a, b);
    return Math.hypot(displacement[0], displacement[1]);
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
const TAU = 2 * Math.PI;
function linMap(value, inMin, inMax, outMin, outMax) {
    return ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin;
}
function lerp(a, b, t) {
    return a + (b - a) * t;
}
function deg2rad(deg) {
    return (deg / 180) * Math.PI;
}
// The cross and dot products give the sine and cosine of the turn up to
// a common scale. atan2 preserves its sign and resolves small angles
// between nearly parallel vectors during repeated arc subdivision.
function vectorAngle(u, v) {
    return Math.atan2(crossProduct(u, v), dot(u, v));
}
function quadraticRoots(a, b, c) {
    if (a === 0)
        return b === 0 ? [] : [-c / b];
    const d = b * b - 4 * a * c;
    if (d < 0)
        return [];
    const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(d)) / 2;
    return q === 0 ? [-b / (2 * a)] : [q / a, c / q];
}
/** Interior stationary parameters of a scalar quadratic or cubic Bezier, in order. */
function bezierExtrema([a, b, c, d]) {
    const roots = d === undefined
        ? quadraticRoots(0, a - 2 * b + c, b - a)
        : quadraticRoots(-a + 3 * b - 3 * c + d, 2 * (a - 2 * b + c), b - a);
    return roots.filter((t) => t > 0 && t < 1).sort((a, b) => a - b);
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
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
function createMat2() {
    return new Float64Array([1, 0, 0, 1]);
}
function createMat2d() {
    return new Float64Array([1, 0, 0, 1, 0, 0]);
}
function isFiniteNumber(value) {
    return Number.isFinite(value);
}
function isFiniteVector([x, y]) {
    return Number.isFinite(x) && Number.isFinite(y);
}
function normalizeArcRotationDegrees(phi) {
    if (!Number.isFinite(phi))
        return 0;
    let normalized = ((phi % 360) + 360) % 360;
    if (normalized > 180)
        normalized -= 360;
    return normalized;
}
const pointLineDistance = (() => {
    const chord = createVector();
    const offset = createVector();
    return function pointLineDistance(p, a, b, eps) {
        sub(chord, b, a);
        sub(offset, p, a);
        const lenSq = squaredLength(chord);
        if (lenSq <= eps * eps)
            return Math.hypot(...offset);
        const cross = Math.abs(crossProduct(offset, chord));
        return cross / Math.sqrt(lenSq);
    };
})();
// Collinearity does not imply linear parameterization or monotone traversal.
// Sampling, derivatives, bounds and subdivision must retain Bezier controls.
function isNearlyLinearSegment(seg, eps = NEARLY_LINEAR_EPS) {
    const a = seg[1];
    const b = getEndPoint(seg);
    // A closed cubic can enclose area. When its chord has negligible length,
    // pointLineDistance measures each control’s distance from the start.
    const chordIsDegenerate = squaredDistance(a, b) <= eps * eps;
    switch (seg[0]) {
        case "L":
            return true;
        case "Q":
            return pointLineDistance(seg[2], a, b, eps) <= eps;
        case "C":
            return (pointLineDistance(seg[2], a, b, eps) <= eps &&
                pointLineDistance(seg[3], a, b, eps) <= eps);
        case "A":
            return (chordIsDegenerate ||
                !Number.isFinite(seg[2]) ||
                !Number.isFinite(seg[3]) ||
                seg[2] === 0 ||
                seg[3] === 0);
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
const lineariseDegenerateSegment = (() => {
    const chord = createVector();
    const offset = createVector();
    return function lineariseDegenerateSegment(seg, eps) {
        const a = seg[1];
        const b = getEndPoint(seg);
        if (seg[0] === "A") {
            const degenerateRadii = !isFiniteNumber(seg[2]) ||
                !isFiniteNumber(seg[3]) ||
                seg[2] === 0 ||
                seg[3] === 0;
            return degenerateRadii ? ["L", a, b] : normalizeArcSegment(seg);
        }
        if (seg[0] !== "C" && seg[0] !== "Q")
            return seg;
        sub(chord, b, a);
        const chordSq = squaredLength(chord);
        if (exactEquals(a, b)) {
            // A closed quadratic always retraces a line. A closed cubic does too
            // when both controls lie on the same line through its start. Such a
            // segment contributes no winding, but leaving it as a curve can create
            // a face with no interior. Use the farther control to define the line:
            // the endpoint chord has no direction, and either control may equal a.
            if (seg[0] === "Q")
                return ["L", a, b];
            const distSq = (p) => squaredDistance(p, a);
            const [far, near] = distSq(seg[2]) >= distSq(seg[3])
                ? [seg[2], seg[3]]
                : [seg[3], seg[2]];
            if (pointLineDistance(near, a, far, NEARLY_LINEAR_EPS) <=
                NEARLY_LINEAR_EPS) {
                return ["L", a, b];
            }
            return seg;
        }
        // A short chord alone says nothing about the area enclosed by a curve.
        if (chordSq <= eps * eps)
            return seg;
        const along = (p) => dot(sub(offset, p, a), chord) / chordSq;
        const slack = eps / Math.sqrt(chordSq);
        if (seg[0] === "Q") {
            if (pointLineDistance(seg[2], a, b, eps) > eps)
                return seg;
            const t = along(seg[2]);
            if (t < -slack || t > 1 + slack)
                return seg;
            return ["L", a, b];
        }
        if (pointLineDistance(seg[2], a, b, eps) > eps ||
            pointLineDistance(seg[3], a, b, eps) > eps) {
            return seg;
        }
        const t1 = along(seg[2]);
        const t2 = along(seg[3]);
        if (t1 < -slack || t2 - t1 < -slack || t2 > 1 + slack)
            return seg;
        return ["L", a, b];
    };
})();
function normalizeArcSegment(seg) {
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
    }
    else {
        phi = ((normalizeArcRotationDegrees(phi) % 180) + 180) % 180;
    }
    return ["A", seg[1], rx, ry, phi, seg[5], seg[6], seg[7]];
}
const translateSegment = (() => {
    const offset = createVector();
    return function translateSegment(seg, dx, dy) {
        set(offset, dx, dy);
        return seg.map((value) => Array.isArray(value)
            ? add(createVector(), value, offset)
            : value);
    };
})();
// SVG omits an arc with equal endpoints. A closed Bezier can still enclose area.
function isPointSegment(seg) {
    const start = seg[1];
    if (!vectorsEqual(start, getEndPoint(seg)))
        return false;
    switch (seg[0]) {
        case "C":
            return vectorsEqual(start, seg[2]) && vectorsEqual(start, seg[3]);
        case "Q":
            return vectorsEqual(start, seg[2]);
        default:
            return true;
    }
}
function getStartPoint(seg) {
    return seg[1];
}
function getEndPoint(seg) {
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
function reversePathSegment(seg) {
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
const arcSegmentToCenter = (() => {
    const xy1Prime = createVector();
    const rotationMatrix = createMat2();
    const addend = createVector();
    const centerPrime = createVector(), radii = createVector(), startDirection = createVector(), endDirection = createVector();
    const xAxis = [1, 0];
    const cxy = createVector();
    return function arcSegmentToCenter([_A, xy1, rx, ry, phi, fA, fS, xy2,]) {
        if (!isFiniteVector(xy1) || !isFiniteVector(xy2)) {
            return null;
        }
        phi = normalizeArcRotationDegrees(phi);
        // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
        if (!isFiniteNumber(rx) ||
            !isFiniteNumber(ry) ||
            rx === 0 ||
            ry === 0) {
            return null;
        }
        // https://svgwg.org/svg2-draft/implnote.html#ArcConversionEndpointToCenter
        fromRotation$1(rotationMatrix, -deg2rad(phi));
        sub(xy1Prime, xy1, xy2);
        scale(xy1Prime, xy1Prime, 0.5);
        transformMat2(xy1Prime, xy1Prime, rotationMatrix);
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
        set(centerPrime, 0, 0);
        if (!Number.isFinite(lambda)) {
            if (xy1Prime[0] === 0 && xy1Prime[1] === 0)
                return null;
            // Form the corrected radii directly when squaring a tiny input
            // radius underflows or the squared correction factor overflows.
            const aspect = rx / ry;
            rx = Math.hypot(xy1Prime[0], xy1Prime[1] === 0 ? 0 : xy1Prime[1] * aspect);
            ry = Math.hypot(xy1Prime[1], xy1Prime[0] === 0 ? 0 : xy1Prime[0] / aspect);
        }
        else if (lambda > 1) {
            const lambdaSqrt = Math.sqrt(lambda);
            rx *= lambdaSqrt;
            ry *= lambdaSqrt;
        }
        else {
            const denom = rx2 * y1Prime2 + ry2 * x1Prime2;
            if (denom === 0)
                return null;
            const numer = rx2 * ry2 - rx2 * y1Prime2 - ry2 * x1Prime2;
            const sign = fA === fS ? -1 : 1;
            const multiplier = sign * Math.sqrt(Math.max(0, numer / denom));
            set(centerPrime, multiplier * ((rx * xy1Prime[1]) / ry), multiplier * ((-ry * xy1Prime[0]) / rx));
        }
        transpose(rotationMatrix, rotationMatrix);
        add(addend, xy1, xy2);
        scale(addend, addend, 0.5);
        transformMat2(cxy, centerPrime, rotationMatrix);
        add(cxy, cxy, addend);
        set(radii, rx, ry);
        sub(startDirection, xy1Prime, centerPrime);
        divide(startDirection, startDirection, radii);
        negate(endDirection, xy1Prime);
        sub(endDirection, endDirection, centerPrime);
        divide(endDirection, endDirection, radii);
        const theta1 = vectorAngle(xAxis, startDirection);
        let deltaTheta = vectorAngle(startDirection, endDirection);
        if (!fS && deltaTheta > 0) {
            deltaTheta -= TAU;
        }
        else if (fS && deltaTheta < 0) {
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
const arcSegmentFromCenter = (() => {
    const xy1 = createVector();
    const xy2 = createVector();
    const rotationMatrix = createMat2();
    return function arcSegmentFromCenter({ center, theta1, deltaTheta, rx, ry, phi, }) {
        // https://svgwg.org/svg2-draft/implnote.html#ArcConversionCenterToEndpoint
        // `phi` is in degrees, as everywhere else in a PathArcSegment, while
        // fromRotation takes radians. Rotating by phi directly puts the arc
        // somewhere else entirely — invisibly so at phi = 0, which is why only
        // rotated arcs were affected.
        fromRotation$1(rotationMatrix, deg2rad(phi));
        set(xy1, rx * Math.cos(theta1), ry * Math.sin(theta1));
        transformMat2(xy1, xy1, rotationMatrix);
        add(xy1, xy1, center);
        set(xy2, rx * Math.cos(theta1 + deltaTheta), ry * Math.sin(theta1 + deltaTheta));
        transformMat2(xy2, xy2, rotationMatrix);
        add(xy2, xy2, center);
        const fA = Math.abs(deltaTheta) > Math.PI;
        const fS = deltaTheta > 0;
        return ["A", [xy1[0], xy1[1]], rx, ry, phi, fA, fS, [xy2[0], xy2[1]]];
    };
})();
const samplePathSegmentAtInto = (() => {
    const p01 = createVector();
    const p12 = createVector();
    const p23 = createVector();
    const p012 = createVector();
    const p123 = createVector();
    const p = createVector();
    return function samplePathSegmentAtInto(seg, t, out) {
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
            lerp$1(p, seg[1], getEndPoint(seg), t);
            out[0] = p[0];
            out[1] = p[1];
            return out;
        }
        switch (seg[0]) {
            case "L":
                lerp$1(p, seg[1], seg[2], t);
                break;
            case "C":
                lerp$1(p01, seg[1], seg[2], t);
                lerp$1(p12, seg[2], seg[3], t);
                lerp$1(p23, seg[3], seg[4], t);
                lerp$1(p012, p01, p12, t);
                lerp$1(p123, p12, p23, t);
                lerp$1(p, p012, p123, t);
                break;
            case "Q":
                lerp$1(p01, seg[1], seg[2], t);
                lerp$1(p12, seg[2], seg[3], t);
                lerp$1(p, p01, p12, t);
                break;
            case "A": {
                const centerParametrization = arcSegmentToCenter(seg);
                if (!centerParametrization) {
                    // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
                    lerp$1(p, seg[1], seg[7], t);
                    break;
                }
                const { deltaTheta, phi, theta1, rx, ry, center } = centerParametrization;
                const theta = theta1 + t * deltaTheta;
                set(p, rx * Math.cos(theta), ry * Math.sin(theta));
                // SVG stores the ellipse rotation in degrees.
                rotate(p, p, [0, 0], deg2rad(phi));
                add(p, p, center);
                break;
            }
        }
        out[0] = p[0];
        out[1] = p[1];
        return out;
    };
})();
const samplePathSegmentAt = (() => {
    const out = createVector();
    return function samplePathSegmentAt(seg, t) {
        samplePathSegmentAtInto(seg, t, out);
        return [out[0], out[1]];
    };
})();
const pathSegmentTangentAtInto = (() => {
    const first = createVector(), second = createVector(), third = createVector();
    return function pathSegmentTangentAtInto(seg, t, out) {
        if (seg[0] === "L" ||
            (seg[0] === "A" && isNearlyLinearSegment(seg, 0))) {
            const start = seg[1];
            const end = getEndPoint(seg);
            sub(out, end, start);
            return out;
        }
        switch (seg[0]) {
            case "Q":
            case "C": {
                sub(first, seg[2], seg[1]);
                sub(second, seg[3], seg[2]);
                const u = 1 - t;
                if (seg[0] === "Q") {
                    scale(out, first, u);
                    scaleAndAdd(out, out, second, t);
                    scale(out, out, 2);
                }
                else {
                    sub(third, seg[4], seg[3]);
                    scale(out, first, u * u);
                    scaleAndAdd(out, out, second, 2 * u * t);
                    scaleAndAdd(out, out, third, t * t);
                    scale(out, out, 3);
                }
                return out;
            }
            case "A": {
                const centerParametrization = arcSegmentToCenter(normalizeArcSegment(seg));
                if (!centerParametrization) {
                    sub(out, seg[7], seg[1]);
                    return out;
                }
                const { deltaTheta, phi, theta1, rx, ry } = centerParametrization;
                const theta = theta1 + t * deltaTheta;
                const cosPhi = Math.cos(deg2rad(phi));
                const sinPhi = Math.sin(deg2rad(phi));
                const dx = -rx * Math.sin(theta) * deltaTheta;
                const dy = ry * Math.cos(theta) * deltaTheta;
                set(out, cosPhi * dx - sinPhi * dy, sinPhi * dx + cosPhi * dy);
                return out;
            }
        }
    };
})();
const arcSegmentToCubics = (() => {
    const fromUnit = createMat2d();
    const matrix = createMat2d();
    return function arcSegmentToCubics(arc, maxDeltaTheta = Math.PI / 2) {
        const centerParametrization = arcSegmentToCenter(normalizeArcSegment(arc));
        if (!centerParametrization) {
            // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
            // "If rx = 0 or ry = 0, then treat this as a straight line from (x1, y1) to (x2, y2) and stop."
            return [["L", arc[1], arc[7]]];
        }
        const { center, theta1, deltaTheta, rx, ry, phi } = centerParametrization;
        const count = Math.ceil(Math.abs(deltaTheta) / maxDeltaTheta);
        fromTranslation(fromUnit, center);
        rotate$1(fromUnit, fromUnit, deg2rad(phi));
        scale$1(fromUnit, fromUnit, [rx, ry]);
        // https://pomax.github.io/bezierinfo/#circles_cubic
        const cubics = [];
        const theta = deltaTheta / count;
        const k = (4 / 3) * Math.tan(theta / 4);
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        for (let i = 0; i < count; i++) {
            const start = [1, 0];
            const control1 = [1, k];
            const control2 = [
                cosTheta + k * sinTheta,
                sinTheta - k * cosTheta,
            ];
            const end = [cosTheta, sinTheta];
            fromRotation(matrix, theta1 + i * theta);
            mul(matrix, fromUnit, matrix);
            transformMat2d(start, start, matrix);
            transformMat2d(control1, control1, matrix);
            transformMat2d(control2, control2, matrix);
            transformMat2d(end, end, matrix);
            cubics.push(["C", start, control1, control2, end]);
        }
        return cubics;
    };
})();
function evalCubic1d(p0, p1, p2, p3, t) {
    const p01 = lerp(p0, p1, t);
    const p12 = lerp(p1, p2, t);
    const p23 = lerp(p2, p3, t);
    const p012 = lerp(p01, p12, t);
    const p123 = lerp(p12, p23, t);
    return lerp(p012, p123, t);
}
function cubicBoundingInterval(p0, p1, p2, p3) {
    let min = Math.min(p0, p3);
    let max = Math.max(p0, p3);
    function consider(t) {
        if (!(0 < t && t < 1))
            return;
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
        if (b !== 0)
            consider(-c / b);
        return [min, max];
    }
    const D = b * b - 4 * a * c;
    if (D < 0)
        return [min, max];
    /*
     Solved through `q` rather than by the schoolbook formula twice: taking
     both roots as (-b +- sqrt(D)) / 2a subtracts two nearly equal numbers for
     whichever sign opposes b, and loses most of that root's precision.
    */
    const q = -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(D));
    consider(q / a);
    if (q !== 0)
        consider(c / q);
    return [min, max];
}
function evalQuadratic1d(p0, p1, p2, t) {
    const p01 = lerp(p0, p1, t);
    const p12 = lerp(p1, p2, t);
    return lerp(p01, p12, t);
}
function quadraticBoundingInterval(p0, p1, p2) {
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
function sweepContainsAngle(target, theta1, theta2) {
    const lo = Math.min(theta1, theta2);
    const hi = Math.max(theta1, theta2);
    return target + TAU * Math.ceil((lo - target) / TAU) <= hi;
}
function pathSegmentBoundingBox(seg) {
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
            const [left, right] = cubicBoundingInterval(seg[1][0], seg[2][0], seg[3][0], seg[4][0]);
            const [top, bottom] = cubicBoundingInterval(seg[1][1], seg[2][1], seg[3][1], seg[4][1]);
            return { top, right, bottom, left };
        }
        case "Q": {
            const [left, right] = quadraticBoundingInterval(seg[1][0], seg[2][0], seg[3][0]);
            const [top, bottom] = quadraticBoundingInterval(seg[1][1], seg[2][1], seg[3][1]);
            return { top, right, bottom, left };
        }
        case "A": {
            const centerParametrization = arcSegmentToCenter(normalizeArcSegment(seg));
            if (!centerParametrization) {
                return extendBoundingBox(boundingBoxAroundPoint(seg[1], 0), seg[7]);
            }
            const { theta1, deltaTheta, phi, center, rx, ry } = centerParametrization;
            if (phi === 0 || rx === ry) {
                const theta2 = theta1 + deltaTheta;
                let boundingBox = extendBoundingBox(boundingBoxAroundPoint(seg[1], 0), seg[7]);
                // For a circle, a world-axis extremum at angle a occurs at parameter
                // angle a − phi. An axis-aligned ellipse has phi = 0. Include only
                // those extrema reached by the arc’s sweep.
                const offset = deg2rad(phi);
                const extremes = [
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
                return expandBoundingBox(boundingBox, 4 *
                    Number.EPSILON *
                    Math.max(Math.abs(boundingBox.left), Math.abs(boundingBox.right), Math.abs(boundingBox.top), Math.abs(boundingBox.bottom), rx, ry));
            }
            // Approximate the bounds of a rotated, noncircular ellipse with short cubic arcs.
            const cubics = arcSegmentToCubics(seg, Math.PI / 16);
            let boundingBox = null;
            for (const seg of cubics) {
                boundingBox = mergeBoundingBoxes(boundingBox, pathSegmentBoundingBox(seg));
            }
            return boundingBox ?? boundingBoxAroundPoint(seg[1], 0);
        }
    }
}
function splitLinearSegmentAt(seg, t) {
    const a = seg[1];
    const b = seg[2];
    const p = lerp$1(createVector(), a, b, t);
    return [
        ["L", a, p],
        ["L", p, b],
    ];
}
function splitCubicSegmentAt(seg, t) {
    // https://en.wikipedia.org/wiki/De_Casteljau%27s_algorithm
    const p0 = seg[1];
    const p1 = seg[2];
    const p2 = seg[3];
    const p3 = seg[4];
    const p01 = lerp$1(createVector(), p0, p1, t);
    const p12 = lerp$1(createVector(), p1, p2, t);
    const p23 = lerp$1(createVector(), p2, p3, t);
    const p012 = lerp$1(createVector(), p01, p12, t);
    const p123 = lerp$1(createVector(), p12, p23, t);
    const p = lerp$1(createVector(), p012, p123, t);
    return [
        ["C", p0, p01, p012, p],
        ["C", p, p123, p23, p3],
    ];
}
function splitQuadraticSegmentAt(seg, t) {
    // https://en.wikipedia.org/wiki/De_Casteljau%27s_algorithm
    const p0 = seg[1];
    const p1 = seg[2];
    const p2 = seg[3];
    const p01 = lerp$1(createVector(), p0, p1, t);
    const p12 = lerp$1(createVector(), p1, p2, t);
    const p = lerp$1(createVector(), p01, p12, t);
    return [
        ["Q", p0, p01, p],
        ["Q", p, p12, p2],
    ];
}
function splitArcSegmentAt(seg, t) {
    const centerParametrization = arcSegmentToCenter(normalizeArcSegment(seg));
    if (!centerParametrization) {
        // https://svgwg.org/svg2-draft/implnote.html#ArcCorrectionOutOfRangeRadii
        return splitLinearSegmentAt(["L", seg[1], seg[7]], t);
    }
    const midDeltaTheta = centerParametrization.deltaTheta * t;
    const pieces = [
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
function splitSegmentAt(seg, t) {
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

// A dimensionless parameter interval is not a geometric distance. Bound
// |P'| so discarding this much parameter cannot discard more than eps.point
// of curve. Bezier derivatives lie in the hull of their derivative controls;
// an ellipse's angular speed is bounded by its larger corrected radius.
function parameterTolerance(seg, eps) {
    let speed;
    if (seg[0] === "A") {
        const arc = arcSegmentToCenter(seg);
        speed = arc
            ? Math.abs(arc.deltaTheta) * Math.max(arc.rx, arc.ry)
            : vectorDistance(seg[7], seg[1]);
    }
    else {
        const points = seg.slice(1);
        speed =
            (points.length - 1) *
                Math.max(...points.slice(1).map((p, i) => vectorDistance(p, points[i])));
    }
    return Math.min(eps.param, eps.point / speed);
}

const bits = new DataView(new ArrayBuffer(8));
// Represent a finite double exactly as an integer times a power of two.
function dyadic(value) {
    if (!Number.isFinite(value))
        throw new Error("Non-finite orientation coordinate");
    bits.setFloat64(0, value);
    const hi = bits.getUint32(0), lo = bits.getUint32(4);
    const exponent = (hi >>> 20) & 2047;
    let significand = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
    if (exponent)
        significand |= 1n << 52n;
    if (hi >>> 31)
        significand = -significand;
    return [significand, exponent ? exponent - 1075 : -1074];
}
// Sign of (a - origin) x (b - origin). The fast determinant is accepted only
// outside its subtraction/product rounding envelope. Ambiguous signs, overflow
// and underflow fall back to exact arithmetic on the input doubles, so a tiny
// real angle is never classified as collinear by a scene-sized tolerance.
function orientation(origin, a, b) {
    const left = (a[0] - origin[0]) * (b[1] - origin[1]);
    const right = (a[1] - origin[1]) * (b[0] - origin[0]);
    const determinant = left - right;
    const error = 8 * Number.EPSILON * (Math.abs(left) + Math.abs(right));
    if (Number.isFinite(error) && error > 0 && Math.abs(determinant) > error)
        return Math.sign(determinant);
    const values = [...origin, ...a, ...b].map(dyadic);
    const exponent = Math.min(...values.map(([, e]) => e));
    const [ox, oy, ax, ay, bx, by] = values.map(([n, e]) => n << BigInt(e - exponent));
    const exact = (ax - ox) * (by - oy) - (ay - oy) * (bx - ox);
    return exact > 0n ? 1 : exact < 0n ? -1 : 0;
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
const pathCubicSegmentSelfIntersection = (() => {
    const d0 = createVector();
    const d1 = createVector();
    const d2 = createVector();
    const a = createVector();
    const b = createVector();
    const c = createVector();
    return function pathCubicSegmentSelfIntersection(seg) {
        // A noncollinear cubic has at most one pair of distinct parameters
        // meeting at an isolated crossing. Closure already supplies that pair.
        if (exactEquals(seg[1], seg[4])) {
            return orientation(seg[1], seg[2], seg[3]) === 0 ? null : [0, 1];
        }
        // P(t) = a*t^3 + b*t^2 + c*t + d. For distinct parameters t,u,
        // P(t)=P(u) gives a*((t+u)^2-tu) + b*(t+u) + c = 0.
        // Form coefficients from successive differences: translating the curve
        // must not turn endpoint closure into a tiny interior loop.
        sub(d0, seg[2], seg[1]);
        sub(d1, seg[3], seg[2]);
        sub(d2, seg[4], seg[3]);
        scaleAndAdd(a, d2, d1, -2);
        add(a, a, d0);
        sub(b, d1, d0);
        scale(b, b, 3);
        scale(c, d0, 3);
        const denominator = crossProduct(b, a);
        if (denominator === 0)
            return null;
        const sum = crossProduct(a, c) / denominator;
        const discriminant = -3 * sum * sum - (4 * crossProduct(b, c)) / denominator;
        if (!(discriminant >= 0))
            return null;
        const difference = Math.sqrt(discriminant);
        const t = (sum - difference) / 2, u = (sum + difference) / 2;
        return Number.isFinite(t) && Number.isFinite(u) && t >= 0 && u <= 1
            ? [t, u]
            : null;
    };
})();

const circularArcIntersection = (() => {
    const direction = createVector();
    const normal = createVector();
    const base = createVector();
    const first = createVector();
    const second = createVector();
    const radius = createVector();
    const offset = createVector();
    return function circularArcIntersection(a, b, eps) {
        if (a[0] !== "A" ||
            b[0] !== "A" ||
            Math.abs(a[2]) !== Math.abs(a[3]) ||
            Math.abs(b[2]) !== Math.abs(b[3]))
            return null;
        const ca = arcSegmentToCenter(a), cb = arcSegmentToCenter(b);
        if (!ca || !cb)
            return null;
        sub(direction, cb.center, ca.center);
        const d = Math.hypot(...direction);
        if (d === 0)
            return null;
        set(direction, direction[0] / d, direction[1] / d);
        set(normal, -direction[1], direction[0]);
        let points;
        const shared = [a[1], a[7]].find((p) => [b[1], b[7]].some((q) => p[0] === q[0] && p[1] === q[1]));
        if (shared) {
            // One root is known exactly from the SVG endpoints. Factor it out
            // rather than subtracting nearly equal squared radii at tangency.
            sub(radius, shared, ca.center);
            const step = -2 * dot(radius, normal);
            scaleAndAdd(second, shared, normal, step);
            points = [shared, second];
        }
        else {
            const sum = ca.rx + cb.rx, difference = ca.rx - cb.rx;
            if (d > sum || d < Math.abs(difference))
                return [];
            const along = (d + (difference * sum) / d) / 2;
            const h = Math.sqrt(Math.max(0, (sum - d) *
                (sum + d) *
                (d - difference) *
                (d + difference))) /
                (2 * d);
            scaleAndAdd(base, ca.center, direction, along);
            scaleAndAdd(first, base, normal, h);
            scaleAndAdd(second, base, normal, -h);
            points = [first, second];
        }
        const parameter = (seg, c, p) => {
            if (p[0] === seg[1][0] && p[1] === seg[1][1])
                return 0;
            if (p[0] === seg[7][0] && p[1] === seg[7][1])
                return 1;
            sub(radius, seg[1], c.center);
            sub(offset, p, c.center);
            let angle = Math.atan2(crossProduct(radius, offset), dot(radius, offset));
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
        const out = [];
        for (const p of points) {
            const s = parameter(a, ca, p), t = parameter(b, cb, p);
            if (s !== null &&
                t !== null &&
                !out.some(([u, v]) => u === s && v === t))
                out.push([s, t]);
        }
        return out;
    };
})();

/** Isolate roots between derivative extrema; no subdivision contact grouping. */
const lineBezierIntersection = (() => {
    const direction = createVector();
    const unit = createVector();
    const offset = createVector();
    return function lineBezierIntersection(line, curve, eps) {
        if (line[0] !== "L" || (curve[0] !== "C" && curve[0] !== "Q"))
            return null;
        sub(direction, line[2], line[1]);
        const length = Math.hypot(...direction);
        if (length === 0)
            return [];
        set(unit, direction[0] / length, direction[1] / length);
        const points = curve.slice(1);
        const values = points.map((p) => {
            if (exactEquals(p, line[1]) || exactEquals(p, line[2]))
                return 0;
            sub(offset, p, line[1]);
            return crossProduct(unit, offset);
        });
        const project = (p) => dot(unit, sub(offset, p, line[1])) / length;
        if (points.every((p) => orientation(line[1], line[2], p) === 0)) {
            const axis = Math.abs(direction[0]) >= Math.abs(direction[1]) ? 0 : 1;
            const controls = points.map((p) => (p[axis] - line[1][axis]) / (line[2][axis] - line[1][axis]));
            const hits = new Map();
            for (const t of [0, ...bezierExtrema(controls), 1]) {
                const s = project(samplePathSegmentAt(curve, t));
                if (s >= 0 && s <= 1)
                    hits.set(t, s);
            }
            for (const s of [0, 1])
                for (const t of scalarRoots(controls.map((v) => v - s)))
                    hits.set(t, s);
            return [...hits].sort(([a], [b]) => a - b).map(([t, s]) => [s, t]);
        }
        return scalarRoots(values).flatMap((t) => {
            const s = project(samplePathSegmentAt(curve, t));
            return s >= -eps.param && s <= 1 + eps.param
                ? [[Math.max(0, Math.min(1, s)), t]]
                : [];
        });
    };
})();
function scalarRoots(values) {
    const at = (t) => {
        const v = values.slice();
        for (let n = v.length - 1; n > 0; n--)
            for (let i = 0; i < n; i++)
                v[i] = (1 - t) * v[i] + t * v[i + 1];
        return v[0];
    };
    const cuts = [0, ...bezierExtrema(values), 1];
    const roots = new Set();
    const sameSign = (a, b) => a < 0 === b < 0;
    // The distance controls and degree-three De Casteljau evaluation use
    // fewer than 32 rounded operations along any dependency chain. Retain a
    // stationary contact whose residual cannot be distinguished from that
    // arithmetic error; a geometry-length tolerance would merge real roots.
    const roundoff = 32 * Number.EPSILON * Math.max(...values.map(Math.abs));
    for (let i = 0; i < cuts.length; i++) {
        const t = cuts[i], f = at(t);
        if (f === 0 ||
            (i > 0 &&
                i < cuts.length - 1 &&
                Math.abs(f) <= roundoff &&
                sameSign(at(cuts[i - 1]), f) &&
                sameSign(at(cuts[i + 1]), f)))
            roots.add(t);
    }
    for (let i = 1; i < cuts.length; i++) {
        let lo = cuts[i - 1], hi = cuts[i], flo = at(lo), fhi = at(hi);
        if (flo === 0 || fhi === 0 || sameSign(flo, fhi))
            continue;
        for (;;) {
            const mid = (lo + hi) / 2;
            if (mid === lo || mid === hi)
                break;
            const f = at(mid);
            if (f === 0) {
                lo = hi = mid;
                break;
            }
            if (sameSign(f, flo)) {
                lo = mid;
                flo = f;
            }
            else {
                hi = mid;
                fhi = f;
            }
        }
        roots.add(Math.abs(flo) <= Math.abs(fhi) ? lo : hi);
    }
    return [...roots].sort((a, b) => a - b);
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
const lineSegmentIntersection = (() => {
    const a = createVector();
    const b = createVector();
    const c = createVector();
    return function lineSegmentIntersection([p1, p2], [p3, p4], eps) {
        // https://en.wikipedia.org/wiki/Intersection_(geometry)#Two_line_segments
        sub(a, p2, p1);
        sub(b, p3, p4);
        sub(c, p3, p1);
        const denom = crossProduct(a, b);
        if (Math.abs(denom) <= eps.collinear)
            return null;
        const s = crossProduct(c, b) / denom;
        const t = crossProduct(a, c) / denom;
        if (-eps.param <= s &&
            s <= 1 + eps.param &&
            -eps.param <= t &&
            t <= 1 + eps.param) {
            return [s, t];
        }
        return null;
    };
})();
function lineSegmentsIntersect(seg1, seg2, eps) {
    return !!lineSegmentIntersection(seg1, seg2, eps);
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
const hasAtMostOneCrossing = (() => {
    const first = [createVector(), createVector(), createVector()];
    const second = [createVector(), createVector(), createVector()];
    function differences(seg, scratch) {
        const active = [];
        for (let i = 2; i < seg.length; i++) {
            const delta = scratch[i - 2];
            sub(delta, seg[i], seg[i - 1]);
            if (delta[0] !== 0 || delta[1] !== 0)
                active.push(delta);
        }
        return active;
    }
    return function hasAtMostOneCrossing(a, b) {
        const da = differences(a, first), db = differences(b, second);
        if (!da.length || !db.length)
            return false;
        const monotone = (d, axis) => d.every((v) => v[axis] > 0) || d.every((v) => v[axis] < 0);
        if (![0, 1].some((axis) => monotone(da, axis) && monotone(db, axis)))
            return false;
        // Bezier derivatives lie in the convex hull of these control differences.
        // A shared monotone coordinate makes both curves graphs. Disjoint slope
        // ranges make their difference monotone, so it has at most one zero.
        let sign = 0;
        for (const u of da)
            for (const v of db) {
                const p = u[0] * v[1], q = u[1] * v[0], cross = p - q;
                // Cover the short subtraction/product dependency chain; a determinant
                // indistinguishable from zero cannot certify separate tangent ranges.
                if (!Number.isFinite(cross) ||
                    Math.abs(cross) <=
                        8 * Number.EPSILON * (Math.abs(p) + Math.abs(q)) +
                            Number.MIN_VALUE)
                    return false;
                const next = Math.sign(cross);
                if (sign && sign !== next)
                    return false;
                sign = next;
            }
        return true;
    };
})();
function subdivideIntersectionSegment(intSeg) {
    const [seg0, seg1] = splitSegmentAt(intSeg.seg, 0.5);
    const midParam = (intSeg.startParam + intSeg.endParam) / 2;
    if (!(intSeg.startParam < midParam && midParam < intSeg.endParam))
        throw new Error("Intersection subdivision cannot advance its parameter interval");
    return [
        {
            seg: seg0,
            startParam: intSeg.startParam,
            endParam: midParam,
            boundingBox: pathSegmentBoundingBox(seg0),
        },
        {
            seg: seg1,
            startParam: midParam,
            endParam: intSeg.endParam,
            boundingBox: pathSegmentBoundingBox(seg1),
        },
    ];
}
function pathSegmentToLineSegment(seg) {
    return [seg[1], getEndPoint(seg)];
}
function intersectionSegmentsOverlap({ seg: seg0, boundingBox: boundingBox0 }, { seg: seg1, boundingBox: boundingBox1 }, eps) {
    if (seg0[0] === "L") {
        if (seg1[0] === "L") {
            return lineSegmentsIntersect([seg0[1], seg0[2]], [seg1[1], seg1[2]], eps);
        }
        else {
            return lineSegmentAABBIntersect([seg0[1], seg0[2]], boundingBox1);
        }
    }
    else {
        if (seg1[0] === "L") {
            return lineSegmentAABBIntersect([seg1[1], seg1[2]], boundingBox0);
        }
        else {
            return boundingBoxesOverlap(boundingBox0, boundingBox1);
        }
    }
}
function segmentsEqual(seg0, seg1, eps) {
    if (seg0[0] !== seg1[0])
        return false;
    if (seg0[0] === "A" && seg1[0] === "A") {
        // Rotation of a circular arc leaves its shape unchanged. Elliptical
        // arcs entering the graph have their radii and rotation normalized.
        return (vectorsEqual(seg0[1], seg1[1], eps) &&
            Math.abs(seg0[2] - seg1[2]) < eps &&
            Math.abs(seg0[3] - seg1[3]) < eps &&
            (Math.abs(seg0[2] - seg0[3]) < eps ||
                Math.abs(seg0[4] - seg1[4]) < eps) &&
            seg0[5] === seg1[5] &&
            seg0[6] === seg1[6] &&
            vectorsEqual(seg0[7], seg1[7], eps));
    }
    // Line and Bezier tuples contain only points after the segment type.
    for (let i = 1; i < seg0.length; i++) {
        if (!vectorsEqual(seg0[i], seg1[i], eps))
            return false;
    }
    return true;
}
const lineSegmentsCollinear = (() => {
    const direction = createVector();
    const offset = createVector();
    return function lineSegmentsCollinear(a, b, eps) {
        // Parallel directions alone do not establish collinearity; nor is a
        // normalized dot product exactly one for every truly parallel pair.
        // Bound the perpendicular displacement of both endpoints, symmetrically.
        const onLine = (line, points) => {
            sub(direction, line[1], line[0]);
            const length = Math.hypot(...direction);
            if (length === 0)
                return false;
            return points.every((p) => {
                sub(offset, p, line[0]);
                return (Math.abs(crossProduct(direction, offset)) <= eps * length);
            });
        };
        return onLine(a, b) && onLine(b, a);
    };
})();
function collinearLineSegmentIntersection(a, b) {
    // Project onto A's dominant coordinate, then intersect parameter intervals.
    // Reporting their endpoints once avoids duplicate rounded endpoint splits.
    const axis = Math.abs(a[1][0] - a[0][0]) >= Math.abs(a[1][1] - a[0][1]) ? 0 : 1;
    const delta = a[1][axis] - a[0][axis];
    if (delta === 0)
        return [];
    const s0 = (b[0][axis] - a[0][axis]) / delta;
    const s1 = (b[1][axis] - a[0][axis]) / delta;
    if (s0 === s1)
        return [];
    const lo = Math.max(0, Math.min(s0, s1)), hi = Math.min(1, Math.max(s0, s1));
    if (lo > hi)
        return [];
    const pair = (s) => [
        s,
        Math.max(0, Math.min(1, (s - s0) / (s1 - s0))),
    ];
    return lo === hi ? [pair(lo)] : [pair(lo), pair(hi)];
}
// Adjacent subdivision leaves can report the same shallow contact. Sample
// the distance between the curves along the parameter interval joining two
// reports. Separation inside that interval distinguishes nearby crossings.
const SEPARATION_SAMPLES = 8;
// Refine both curve parameters together. A correspondence constrained to a
// straight line in parameter space can miss a second, shallow crossing.
// This includes arcs: chord fractions are only initial parameter estimates,
// especially for a flat Bezier whose speed along the chord is not constant.
const refineRoot = (() => {
    const a = createVector();
    const b = createVector();
    const residual = createVector();
    return function refineRoot(seg0, seg1, initial) {
        let best = initial;
        const roundoff = 32 *
            Number.EPSILON *
            (segmentCoordinateScale(seg0) + segmentCoordinateScale(seg1));
        for (;;) {
            const p = samplePathSegmentAt(seg0, best.t0), q = samplePathSegmentAt(seg1, best.t1);
            pathSegmentTangentAtInto(seg0, best.t0, a);
            pathSegmentTangentAtInto(seg1, best.t1, b);
            const det = crossProduct(a, b);
            if (det === 0 || best.gap <= roundoff)
                return best;
            sub(residual, p, q);
            const dt0 = -crossProduct(residual, b) / det, dt1 = -crossProduct(residual, a) / det;
            if (!Number.isFinite(dt0) || !Number.isFinite(dt1))
                return best;
            let step = 1;
            for (;;) {
                const t0 = Math.max(0, Math.min(1, best.t0 + step * dt0));
                const t1 = Math.max(0, Math.min(1, best.t1 + step * dt1));
                if (t0 === best.t0 && t1 === best.t1)
                    return best;
                const p = samplePathSegmentAt(seg0, t0), q = samplePathSegmentAt(seg1, t1);
                const gap = vectorDistance(p, q);
                if (gap < best.gap) {
                    const improvement = best.gap - gap;
                    best = { t0, t1, gap };
                    if (improvement <= roundoff)
                        return best;
                    break;
                }
                step /= 2;
            }
        }
    };
})();
function segmentCoordinateScale(seg) {
    let scale = seg[0] === "A" ? Math.max(Math.abs(seg[2]), Math.abs(seg[3])) : 0;
    for (const p of seg)
        if (Array.isArray(p))
            scale = Math.max(scale, Math.abs(p[0]), Math.abs(p[1]));
    return scale;
}
const rootUncertainty = (() => {
    const a = createVector();
    const b = createVector();
    return function rootUncertainty(seg0, seg1, candidate) {
        // The polynomial rounding estimate excludes ellipse reconstruction and
        // trigonometry. For arcs, staysTogether compares sampled distances alone.
        if (seg0[0] === "A" || seg1[0] === "A")
            return [Infinity, Infinity];
        pathSegmentTangentAtInto(seg0, candidate.t0, a);
        pathSegmentTangentAtInto(seg1, candidate.t1, b);
        const determinant = Math.abs(crossProduct(a, b));
        if (determinant === 0)
            return [Infinity, Infinity];
        // Sampling and tangent evaluation each have a short arithmetic dependency
        // chain. Propagate their rounding envelope through the inverse Jacobian;
        // unlike a fixed angular threshold, this scales with the actual geometry.
        const error = candidate.gap +
            32 *
                Number.EPSILON *
                (segmentCoordinateScale(seg0) + segmentCoordinateScale(seg1));
        // Near a multiple root, the Newton correction underestimates parameter
        // error by its multiplicity. Bezout bounds that multiplicity by the
        // product of degrees (a conic for an ellipse, at most cubic for Beziers).
        const degree = (seg) => seg[0] === "C" ? 3 : seg[0] === "L" ? 1 : 2;
        const multiplicity = degree(seg0) * degree(seg1);
        return [
            (multiplicity * error * Math.hypot(...b)) / determinant,
            (multiplicity * error * Math.hypot(...a)) / determinant,
        ];
    };
})();
function staysTogether(seg0, seg1, a, b, eps) {
    const ua = rootUncertainty(seg0, seg1, a), ub = rootUncertainty(seg0, seg1, b);
    if (Math.abs(a.t0 - b.t0) > ua[0] + ub[0] + eps.param ||
        Math.abs(a.t1 - b.t1) > ua[1] + ub[1] + eps.param)
        return false;
    for (let k = 1; k < SEPARATION_SAMPLES; k++) {
        const s = k / SEPARATION_SAMPLES;
        const p = samplePathSegmentAt(seg0, lerp(a.t0, b.t0, s));
        const q = samplePathSegmentAt(seg1, lerp(a.t1, b.t1, s));
        if (vectorDistance(p, q) > eps.point)
            return false;
    }
    return true;
}
// For arcs on a common ellipse, intersect their angular intervals directly.
// An empty interval means the arcs are disjoint. Return null if this test
// cannot establish a common ellipse and subdivision must decide.
const TAU_ARC = 2 * Math.PI;
function coincidentArcIntersection(seg0, seg1, eps) {
    if (seg0[0] !== "A" || seg1[0] !== "A")
        return null;
    const c0 = arcSegmentToCenter(normalizeArcSegment(seg0));
    const c1 = arcSegmentToCenter(normalizeArcSegment(seg1));
    if (!c0 || !c1)
        return null;
    if (Math.abs(c0.center[0] - c1.center[0]) > eps.point ||
        Math.abs(c0.center[1] - c1.center[1]) > eps.point ||
        Math.abs(c0.rx - c1.rx) > eps.point ||
        Math.abs(c0.ry - c1.ry) > eps.point) {
        return null;
    }
    const biggest = Math.max(c0.rx, c0.ry);
    if (!(biggest > 0))
        return null;
    // Convert the point tolerance to an angle using the largest radius.
    const angleEps = eps.point / biggest;
    /*
     A circle looks the same however it is turned, an ellipse only after half a
     turn. The remaining way to spell one ellipse — radii swapped and a quarter
     turn applied — is left to the subdivision rather than guessed at.
    */
    if (Math.abs(c0.rx - c0.ry) > eps.point) {
        const turned = Math.abs((((c0.phi - c1.phi) % 180) + 180) % 180);
        if (Math.min(turned, 180 - turned) > (angleEps * 180) / Math.PI) {
            return null;
        }
    }
    if (Math.abs(c0.deltaTheta) < angleEps ||
        Math.abs(c1.deltaTheta) < angleEps) {
        return null;
    }
    // Arc parameters are relative to each ellipse’s rotated axes. Add the
    // axis rotation before comparing spans so equivalent circles and
    // half-turned ellipses use a common angular frame.
    const off0 = deg2rad(c0.phi);
    const off1 = deg2rad(c1.phi);
    // Each arc as an increasing interval of angle; direction is carried by
    // `deltaTheta` and put back when converting to a parameter.
    const span = (c, off) => {
        const a = c.theta1 + off;
        const b = c.theta1 + c.deltaTheta + off;
        return a <= b ? [a, b] : [b, a];
    };
    const [lo0, hi0] = span(c0, off0);
    const [lo1, hi1] = span(c1, off1);
    const paramAt = (c, off, theta) => {
        const t = (theta - off - c.theta1) / c.deltaTheta;
        return t < 0 ? 0 : t > 1 ? 1 : t;
    };
    /*
     Neither arc spans more than a full turn, so at most two whole-turn shifts
     of the second can meet the first, and the overlap is at most two intervals.
    */
    const out = [];
    const kFrom = Math.floor((lo0 - hi1) / TAU_ARC);
    const kTo = Math.ceil((hi0 - lo1) / TAU_ARC);
    for (let k = kFrom; k <= kTo; k++) {
        const shift = k * TAU_ARC;
        const from = Math.max(lo0, lo1 + shift);
        const to = Math.min(hi0, hi1 + shift);
        if (to < from - angleEps)
            continue;
        if (to - from <= angleEps) {
            // Meeting at a single angle: a contact, not an overlap.
            const mid = (from + to) / 2;
            out.push([paramAt(c0, off0, mid), paramAt(c1, off1, mid - shift)]);
            continue;
        }
        out.push([paramAt(c0, off0, from), paramAt(c1, off1, from - shift)]);
        out.push([paramAt(c0, off0, to), paramAt(c1, off1, to - shift)]);
    }
    return out;
}
/*
 Whether two pieces of curve are the same piece traversed opposite ways.

 Reversing allocates, and this sits in the subdivision's innermost loop, so the
 endpoints are checked first: they have to cross-match before it is worth
 building the reversed segment at all.
*/
function leavesCoincideReversed(seg0, seg1, eps) {
    if (seg0[0] !== seg1[0])
        return false;
    // `seg[1]` is the start point whatever the type. Read the endpoints in
    // place rather than through `pathSegmentToLineSegment`, which builds a
    // pair: this runs on every surviving leaf pair of every subdivision.
    if (!vectorsEqual(seg0[1], getEndPoint(seg1), eps.point) ||
        !vectorsEqual(getEndPoint(seg0), seg1[1], eps.point)) {
        return false;
    }
    return segmentsEqual(seg0, reversePathSegment(seg1), eps.point);
}
// For overlapping segments with a linear parameter correspondence, fit the
// map from the first and last reports. Intersect both parameter domains
// and sample the proposed overlap to verify the curves coincide. A short
// or poorly conditioned run falls back to a single contact.
const OVERLAP_VERIFY_SAMPLES = 16;
function overlapEnds(seg0, seg1, group, eps) {
    if (group.length < 2)
        return null;
    const first = group[0];
    const last = group[group.length - 1];
    const dt0 = last.t0 - first.t0;
    const dt1 = last.t1 - first.t1;
    if (Math.abs(dt0) < eps.param || Math.abs(dt1) < eps.param)
        return null;
    const slope = dt1 / dt0;
    if (!Number.isFinite(slope))
        return null;
    const t1At = (t0) => first.t1 + (t0 - first.t0) * slope;
    const t0At = (t1) => first.t0 + (t1 - first.t1) / slope;
    // Where the correspondence keeps both parameters inside their own segment.
    const bound0 = t0At(0);
    const bound1 = t0At(1);
    let lo = Math.max(0, Math.min(bound0, bound1));
    let hi = Math.min(1, Math.max(bound0, bound1));
    if (!(hi > lo))
        return null;
    const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
    // Land exactly on the ends rather than a hair inside them, so that
    // `splitAtIntersections` recognizes and drops a split it should not make.
    const snap = (t) => (t < eps.param ? 0 : t > 1 - eps.param ? 1 : t);
    lo = snap(lo);
    hi = snap(hi);
    const ends = [
        [lo, snap(clamp01(t1At(lo)))],
        [hi, snap(clamp01(t1At(hi)))],
    ];
    const a = samplePathSegmentAt(seg0, ends[0][0]);
    const b = samplePathSegmentAt(seg0, ends[1][0]);
    if (vectorDistance(a, b) <= eps.point)
        return null;
    for (let k = 0; k <= OVERLAP_VERIFY_SAMPLES; k++) {
        const s = k / OVERLAP_VERIFY_SAMPLES;
        const p = samplePathSegmentAt(seg0, lerp(ends[0][0], ends[1][0], s));
        const q = samplePathSegmentAt(seg1, lerp(ends[0][1], ends[1][1], s));
        if (vectorDistance(p, q) > eps.point)
            return null;
    }
    return ends;
}
// A shallow crossing can lie close to an exact shared endpoint. At the scale
// of the full control polygons their residuals can round to the same value.
// Recheck that cluster in coordinates measured from the join, on the short
// portions containing the reports. Both parameters then increase away from
// zero and the error bound reflects only the geometry being sampled.
function resolveEndpointCluster(seg0, seg1, group, eps) {
    if (seg0[0] === "A" || seg1[0] === "A")
        return null;
    const endpoint = group.find((c) => (c.t0 === 0 || c.t0 === 1) &&
        (c.t1 === 0 || c.t1 === 1) &&
        c.gap === 0);
    if (!endpoint)
        return null;
    const distance = (t, end) => (end === 0 ? t : 1 - t);
    let width0 = 0, width1 = 0;
    for (const c of group) {
        width0 = Math.max(width0, 2 * distance(c.t0, endpoint.t0));
        width1 = Math.max(width1, 2 * distance(c.t1, endpoint.t1));
    }
    if (!(width0 > 0 && width0 < 1 && width1 > 0 && width1 < 1))
        return null;
    const prefix = (seg, end, width) => {
        const oriented = end === 0 ? seg : reversePathSegment(seg);
        const [x, y] = oriented[1];
        return splitSegmentAt(translateSegment(oriented, -x, -y), width)[0];
    };
    const a = prefix(seg0, endpoint.t0, width0);
    const b = prefix(seg1, endpoint.t1, width1);
    const local = group.map((c) => {
        const t0 = distance(c.t0, endpoint.t0) / width0;
        const t1 = distance(c.t1, endpoint.t1) / width1;
        const gap = vectorDistance(samplePathSegmentAt(a, t0), samplePathSegmentAt(b, t1));
        return refineRoot(a, b, { t0, t1, gap });
    });
    const roundoff = 32 *
        Number.EPSILON *
        (segmentCoordinateScale(a) + segmentCoordinateScale(b));
    const localEps = {
        ...eps,
        point: Math.min(eps.point, roundoff),
        param: eps.param / Math.max(width0, width1),
    };
    const contacts = clusterCandidates(a, b, local, localEps).map((cluster) => {
        const [u, v] = refineContact(a, b, cluster);
        return [
            distance(u * width0, endpoint.t0),
            distance(v * width1, endpoint.t1),
        ];
    });
    return endpoint.t0 === 1 ? contacts.reverse() : contacts;
}
function clusterCandidates(seg0, seg1, candidates, eps) {
    const sorted = [...candidates].sort((a, b) => a.t0 - b.t0);
    const groups = [[sorted[0]]];
    for (let i = 1; i < sorted.length; i++) {
        const group = groups[groups.length - 1];
        const previous = group[group.length - 1];
        if (staysTogether(seg0, seg1, previous, sorted[i], eps)) {
            group.push(sorted[i]);
        }
        else {
            groups.push([sorted[i]]);
        }
    }
    return groups;
}
function groupCandidates(seg0, seg1, candidates, eps) {
    if (candidates.length <= 1) {
        return candidates.map((c) => [c.t0, c.t1]);
    }
    // Coincident edges can merge only when their segment representations
    // match. Input normalization gives straight traversals a common form.
    const sameType = seg0[0] === seg1[0];
    return clusterCandidates(seg0, seg1, candidates, eps).flatMap((group) => {
        const ends = sameType ? overlapEnds(seg0, seg1, group, eps) : null;
        if (ends)
            return ends;
        if (group.length > 1) {
            const contacts = resolveEndpointCluster(seg0, seg1, group, eps);
            if (contacts)
                return contacts;
        }
        return [refineContact(seg0, seg1, group)];
    });
}
// Approximate the contact by minimizing the gap along the parameter line
// between the outermost reports. Keep the best original report if the
// golden-section search cannot improve its residual.
const INV_GOLDEN = (Math.sqrt(5) - 1) / 2;
function refineContact(seg0, seg1, group) {
    let best = group[0];
    for (const c of group)
        if (c.gap < best.gap)
            best = c;
    if (group.length < 2)
        return [best.t0, best.t1];
    // The group is in order of t0, so its ends bracket the contact.
    const first = group[0];
    const last = group[group.length - 1];
    const at = (s) => {
        const t0 = lerp(first.t0, last.t0, s);
        const t1 = lerp(first.t1, last.t1, s);
        const p = samplePathSegmentAt(seg0, t0);
        const q = samplePathSegmentAt(seg1, t1);
        return { t0, t1, gap: vectorDistance(p, q) };
    };
    let lo = 0;
    let hi = 1;
    let c = hi - INV_GOLDEN * (hi - lo);
    let d = lo + INV_GOLDEN * (hi - lo);
    let fc = at(c);
    let fd = at(d);
    while (lo < c && c < d && d < hi) {
        if (fc.gap < fd.gap) {
            hi = d;
            d = c;
            fd = fc;
            c = hi - INV_GOLDEN * (hi - lo);
            fc = at(c);
        }
        else {
            lo = c;
            c = d;
            fc = fd;
            d = lo + INV_GOLDEN * (hi - lo);
            fd = at(d);
        }
    }
    const refined = fc.gap < fd.gap ? fc : fd;
    return refined.gap < best.gap
        ? [refined.t0, refined.t1]
        : [best.t0, best.t1];
}
const polynomialHullsOverlap = (() => {
    const direction = createVector();
    const offset = createVector();
    return function polynomialHullsOverlap(a, b) {
        const pa = a.slice(1), pb = b.slice(1);
        const origin = pa[0];
        // A shared endpoint already witnesses a hull intersection.
        for (const p of [pa[0], pa[pa.length - 1]])
            for (const q of [pb[0], pb[pb.length - 1]])
                if (p[0] === q[0] && p[1] === q[1])
                    return true;
        const roundoff = 32 *
            Number.EPSILON *
            (segmentCoordinateScale(a) + segmentCoordinateScale(b));
        // Any separating axis proves the convex control hulls disjoint. Testing
        // every control-polygon pair includes every hull edge without constructing
        // either hull; projection is relative to one point to avoid cancellation.
        for (const polygon of [pa, pb])
            for (let i = 0; i < polygon.length; i++)
                for (let j = i + 1; j < polygon.length; j++) {
                    sub(direction, polygon[j], polygon[i]);
                    const [dx, dy] = direction;
                    if (dx === 0 && dy === 0)
                        continue;
                    let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
                    for (const p of pa) {
                        sub(offset, p, origin);
                        const v = crossProduct(direction, offset);
                        minA = Math.min(minA, v);
                        maxA = Math.max(maxA, v);
                    }
                    for (const p of pb) {
                        sub(offset, p, origin);
                        const v = crossProduct(direction, offset);
                        minB = Math.min(minB, v);
                        maxB = Math.max(maxB, v);
                    }
                    const error = roundoff * Math.hypot(dx, dy);
                    if (maxA < minB - error || maxB < minA - error)
                        return false;
                }
        return true;
    };
})();
// When one coordinate is identical and strictly monotone in the parameter,
// a contact must occur at equal parameters after aligning the traversals.
// One-signed control differences in the other coordinate then rule out
// interior contacts by positivity of the Bernstein basis.
function separatedBezierContacts(a, b) {
    if ((a[0] !== "Q" && a[0] !== "C") || a[0] !== b[0])
        return null;
    const last = a.length - 1;
    for (const axis of [0, 1]) {
        const start = a[1][axis], end = getEndPoint(a)[axis];
        if (start === end)
            continue;
        const forward = b[1][axis] === start && getEndPoint(b)[axis] === end;
        if (!forward && (b[1][axis] !== end || getEndPoint(b)[axis] !== start))
            continue;
        const other = axis === 0 ? 1 : 0;
        const indexInB = (i) => (forward ? i : last + 1 - i);
        let previous = start, positive = false, negative = false;
        let matched = true;
        for (let i = 1; i <= last; i++) {
            const p = a[i], q = b[indexInB(i)];
            if (p[axis] !== q[axis] ||
                (start < end ? p[axis] < previous : p[axis] > previous)) {
                matched = false;
                break;
            }
            previous = p[axis];
            positive || (positive = p[other] > q[other]);
            negative || (negative = p[other] < q[other]);
        }
        if (!matched || positive === negative)
            continue;
        const contacts = [];
        if (a[1][other] === b[indexInB(1)][other])
            contacts.push([0, forward ? 0 : 1]);
        if (getEndPoint(a)[other] === b[indexInB(last)][other])
            contacts.push([1, forward ? 1 : 0]);
        return contacts;
    }
    return null;
}
function pathSegmentIntersection(a, b, eps) {
    const resolution = eps.point;
    if ([a, b].some((s) => s[0] === "L" && s[1][0] === s[2][0] && s[1][1] === s[2][1]))
        return [];
    // Prove separation before pair-local translation can round the controls.
    const separated = separatedBezierContacts(a, b);
    if (separated)
        return separated;
    // Intersections depend on relative coordinates. A distant unrelated path
    // must not enlarge the arithmetic envelope of this pair's tiny contacts.
    const p = a[1], q = b[1];
    const origin = p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]) ? p : q;
    a = translateSegment(a, -origin[0], -origin[1]);
    b = translateSegment(b, -origin[0], -origin[1]);
    // Nearby polynomial curves are not necessarily coincident. Bound that
    // comparison by evaluation error, independently of subdivision resolution.
    if (a[0] !== "A" && b[0] !== "A")
        eps = {
            ...eps,
            point: Math.min(eps.point, 32 *
                Number.EPSILON *
                (segmentCoordinateScale(a) + segmentCoordinateScale(b))),
        };
    // An endpoint can meet the other line within the input coincidence
    // tolerance without making the two supporting lines collinear. Using the
    // arithmetic overlap envelope for both decisions misses such contacts.
    const endpointEps = a[0] === "L" && b[0] === "L" ? { ...eps, point: resolution } : eps;
    eps = {
        ...eps,
        param: Math.min(parameterTolerance(a, endpointEps), parameterTolerance(b, endpointEps)),
    };
    // Give each unordered pair the same numerical solve regardless of which
    // operand the broad-phase traversal encounters first. This does not decide
    // correctness: the resulting arrangement still faces independent coverage
    // and area checks, but avoids two answers from rounding-dependent seeds.
    if (JSON.stringify(a) > JSON.stringify(b))
        return intersectOrdered(b, a, eps, resolution).map(([s, t]) => [t, s]);
    return intersectOrdered(a, b, eps, resolution);
}
function intersectOrdered(seg0, seg1, eps, resolution) {
    if (seg0[0] === "L" && seg1[0] === "L") {
        const segLine0 = [seg0[1], seg0[2]];
        const segLine1 = [seg1[1], seg1[2]];
        if (lineSegmentsCollinear(segLine0, segLine1, eps.point)) {
            return collinearLineSegmentIntersection(segLine0, segLine1);
        }
        const st = lineSegmentIntersection(segLine0, segLine1, eps);
        return st ? [st] : [];
    }
    const lineBezier = lineBezierIntersection(seg0, seg1, eps);
    if (lineBezier)
        return lineBezier;
    const reversedLineBezier = lineBezierIntersection(seg1, seg0, eps);
    if (reversedLineBezier)
        return reversedLineBezier.map(([a, b]) => [b, a]);
    const coincidentArcs = coincidentArcIntersection(seg0, seg1, eps);
    if (coincidentArcs)
        return coincidentArcs;
    const circularArcs = circularArcIntersection(seg0, seg1, eps);
    if (circularArcs)
        return circularArcs;
    // https://math.stackexchange.com/questions/20321/how-can-i-tell-when-two-cubic-b%C3%A9zier-curves-intersect
    const pairs = [
        [
            {
                seg: seg0,
                startParam: 0,
                endParam: 1,
                boundingBox: pathSegmentBoundingBox(seg0),
            },
            {
                seg: seg1,
                startParam: 0,
                endParam: 1,
                boundingBox: pathSegmentBoundingBox(seg1),
            },
        ],
    ];
    const polynomialPair = seg0[0] !== "A" && seg1[0] !== "A";
    const candidates = [];
    function pushCandidate(t0, t1) {
        const p = samplePathSegmentAt(seg0, t0);
        const q = samplePathSegmentAt(seg1, t1);
        candidates.push({
            t0,
            t1,
            gap: vectorDistance(p, q),
        });
    }
    // Connected segments provide exact endpoint roots. Seed them explicitly:
    // subdivision near a tangent can otherwise report only an approximate
    // nearby contact and introduce a spurious short edge.
    for (const t0 of [0, 1]) {
        const p = t0 ? getEndPoint(seg0) : seg0[1];
        for (const t1 of [0, 1]) {
            const q = t1 ? getEndPoint(seg1) : seg1[1];
            if (p[0] === q[0] && p[1] === q[1])
                pushCandidate(t0, t1);
        }
    }
    function pushLineSegmentIntersection(seg0, seg1) {
        const lineSegment0 = pathSegmentToLineSegment(seg0.seg);
        const lineSegment1 = pathSegmentToLineSegment(seg1.seg);
        const st = lineSegmentIntersection(lineSegment0, lineSegment1, eps);
        if (st) {
            pushCandidate(lerp(seg0.startParam, seg0.endParam, st[0]), lerp(seg1.startParam, seg1.endParam, st[1]));
        }
    }
    function isLinear(seg) {
        return (isNearlyLinearSegment(seg.seg, Math.min(NEARLY_LINEAR_EPS, eps.point / 4)) ||
            boundingBoxMaxExtent(seg.boundingBox) <= eps.linear ||
            seg.endParam - seg.startParam < eps.param);
    }
    function withinPointResolution(seg) {
        const box = seg.boundingBox;
        return (isNearlyLinearSegment(seg.seg, 0) ||
            Math.hypot(box.right - box.left, box.bottom - box.top) <=
                resolution ||
            seg.endParam - seg.startParam < eps.param);
    }
    // Depth first traversal keeps pending work proportional to subdivision
    // depth rather than the breadth of a coincident run. No pair is discarded.
    while (pairs.length) {
        const [seg0, seg1] = pairs.pop();
        if (segmentsEqual(seg0.seg, seg1.seg, eps.point)) {
            // The ends of a coincident leaf delimit a shared boundary.
            pushCandidate(seg0.startParam, seg1.startParam);
            pushCandidate(seg0.endParam, seg1.endParam);
            continue;
        }
        if (leavesCoincideReversed(seg0.seg, seg1.seg, eps)) {
            pushCandidate(seg0.startParam, seg1.endParam);
            pushCandidate(seg0.endParam, seg1.startParam);
            continue;
        }
        if (polynomialPair && !polynomialHullsOverlap(seg0.seg, seg1.seg))
            continue;
        let isLinear0 = isLinear(seg0);
        let isLinear1 = isLinear(seg1);
        if (polynomialPair &&
            isLinear0 &&
            isLinear1 &&
            !hasAtMostOneCrossing(seg0.seg, seg1.seg)) {
            // Flatness cannot rule out a shallow excursion with two crossings.
            // If their tangent ranges do not certify a single crossing, refine
            // until no two points in either remaining piece can be distinct
            // vertices at the configured geometric resolution.
            isLinear0 = withinPointResolution(seg0);
            isLinear1 = withinPointResolution(seg1);
        }
        if (isLinear0 && isLinear1) {
            pushLineSegmentIntersection(seg0, seg1);
            continue;
        }
        // Split the larger unresolved piece, or both on a tie. This lets a
        // subdivided curve meet an identical unsplit child on the next visit.
        let split0 = !isLinear0;
        let split1 = !isLinear1;
        if (split0 && split1) {
            const extent0 = boundingBoxMaxExtent(seg0.boundingBox);
            const extent1 = boundingBoxMaxExtent(seg1.boundingBox);
            if (extent0 < extent1)
                split0 = false;
            if (extent1 < extent0)
                split1 = false;
        }
        const parts0 = split0 ? subdivideIntersectionSegment(seg0) : [seg0];
        const parts1 = split1 ? subdivideIntersectionSegment(seg1) : [seg1];
        for (const a of parts0) {
            for (const b of parts1) {
                if (intersectionSegmentsOverlap(a, b, eps))
                    pairs.push([a, b]);
            }
        }
    }
    return groupCandidates(seg0, seg1, candidates.map((c) => refineRoot(seg0, seg1, c)), eps);
}

const binomial = [
    [1],
    [1, 1],
    [1, 2, 1],
    [1, 3, 3, 1],
    [1, 4, 6, 4, 1],
    [1, 5, 10, 10, 5, 1],
];
/** Contribution to the signed area integral, relative to a nearby origin. */
const segmentArea = (() => {
    const delta = createVector();
    return function segmentArea(segment, origin) {
        const seg = translateSegment(segment, -origin[0], -origin[1]);
        if (seg[0] === "A") {
            const start = seg[1], end = seg[7], arc = arcSegmentToCenter(seg);
            if (!arc)
                return crossProduct(start, end) / 2;
            const theta = arc.deltaTheta;
            let excess;
            if (Math.abs(theta) >= 1)
                excess = theta - Math.sin(theta);
            else {
                // theta - sin(theta) loses all digits for a very short arc.
                let term = (theta * theta * theta) / 6;
                excess = term;
                for (let degree = 5;; degree += 2) {
                    term *= (-theta * theta) / ((degree - 1) * degree);
                    const next = excess + term;
                    if (next === excess)
                        break;
                    excess = next;
                }
            }
            return (crossProduct(start, end) + arc.rx * arc.ry * excess) / 2;
        }
        // Integrate Bernstein products directly. For degree n, P' has degree
        // n-1 and integral(B_i^n B_j^(n-1)) = C(n,i) C(n-1,j) /
        // (2n C(2n-1,i+j)). P' contributes n and area contributes another 1/2.
        const points = seg.slice(1);
        const n = points.length - 1;
        let total = 0, correction = 0;
        for (let i = 0; i <= n; i++)
            for (let j = 0; j < n; j++) {
                sub(delta, points[j + 1], points[j]);
                const term = (crossProduct(points[i], delta) *
                    binomial[n][i] *
                    binomial[n - 1][j]) /
                    binomial[2 * n - 1][i + j] /
                    4;
                const adjusted = term - correction, next = total + adjusted;
                correction = next - total - adjusted;
                total = next;
            }
        return total;
    };
})();

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
function isNumber(val) {
    return typeof val === "number";
}
function isString(val) {
    return typeof val === "string";
}
function isBoolean(val) {
    return typeof val === "boolean";
}
function memoizeWeak(fn) {
    const cache = new WeakMap();
    return (obj, ...args) => {
        if (cache.has(obj)) {
            return cache.get(obj);
        }
        else {
            const val = fn(obj, ...args);
            cache.set(obj, val);
            return val;
        }
    };
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
function* map(iter, fn) {
    let i = 0;
    for (const val of iter) {
        yield fn(val, i++);
    }
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
const INTERSECTION_TREE_DEPTH = 8;
const POINT_TREE_DEPTH = 8;
var PathBooleanOperation;
(function (PathBooleanOperation) {
    PathBooleanOperation[PathBooleanOperation["Union"] = 0] = "Union";
    PathBooleanOperation[PathBooleanOperation["Difference"] = 1] = "Difference";
    PathBooleanOperation[PathBooleanOperation["Intersection"] = 2] = "Intersection";
    PathBooleanOperation[PathBooleanOperation["Exclusion"] = 3] = "Exclusion";
    PathBooleanOperation[PathBooleanOperation["Division"] = 4] = "Division";
    PathBooleanOperation[PathBooleanOperation["Fracture"] = 5] = "Fracture";
})(PathBooleanOperation || (PathBooleanOperation = {}));
var FillRule;
(function (FillRule) {
    FillRule[FillRule["NonZero"] = 0] = "NonZero";
    FillRule[FillRule["EvenOdd"] = 1] = "EvenOdd";
})(FillRule || (FillRule = {}));
function withEndpoints(seg, start, end) {
    const copy = seg.slice();
    copy[1] = start;
    copy[copy.length - 1] = end;
    return copy;
}
// Endpoint coincidence belongs to input normalization, before intersections.
// Snapping already-split edges can create new crossings without splitting them.
function normalizeInputEndpoints(edges, eps) {
    const radii = new Map();
    const radius = (p) => radii.get(p[0])?.get(p[1]) ?? eps.point;
    for (const { seg } of edges) {
        const a = getStartPoint(seg), b = getEndPoint(seg);
        const length = vectorDistance(a, b);
        // Retain deliberately short input edges; numerical copies of one
        // endpoint must not reduce the entire neighborhood to a zero radius.
        const localScale = Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(b[0]), Math.abs(b[1]));
        if (length <= 64 * Number.EPSILON * localScale)
            continue;
        for (const p of [a, b]) {
            let column = radii.get(p[0]);
            if (!column)
                radii.set(p[0], (column = new Map()));
            column.set(p[1], Math.min(radius(p), length / 2));
        }
    }
    let bounds = null;
    for (const { seg } of edges)
        for (const p of [getStartPoint(seg), getEndPoint(seg)])
            bounds = mergeBoundingBoxes(bounds, boundingBoxAroundPoint(p, eps.point));
    if (!bounds)
        return;
    const tree = new QuadTree(bounds, POINT_TREE_DEPTH);
    const representatives = new WeakMap();
    const order = (a, b) => a[0] - b[0] || a[1] - b[1];
    // Prefer original incoming endpoints when a path stores the same join
    // with slightly different coordinates on its two incident segments.
    const points = [
        ...edges.map(({ seg }) => getEndPoint(seg)).sort(order),
        ...edges.map(({ seg }) => getStartPoint(seg)).sort(order),
    ];
    for (const point of points) {
        let closest, distance = radius(point);
        for (const p of tree.find(boundingBoxAroundPoint(point, distance))) {
            const d = vectorDistance(point, p.point);
            if (d === 0 || d < Math.min(distance, p.radius)) {
                closest = p;
                distance = d;
            }
        }
        if (!closest) {
            closest = { point, radius: radius(point) };
            tree.insert(boundingBoxAroundPoint(point, 0), closest);
        }
        else
            closest.radius = Math.min(closest.radius, radius(point));
        representatives.set(point, closest.point);
    }
    for (const edge of edges) {
        edge.seg = withEndpoints(edge.seg, representatives.get(getStartPoint(edge.seg)), representatives.get(getEndPoint(edge.seg)));
    }
}
// A collinear Bezier can overshoot and retrace its chord. Split at its
// derivative extrema before representing each monotone traversal as a line;
// coincident-edge winding accumulation then cancels the retraced runs.
function splitLinearBeziers(edges) {
    const count = edges.length;
    for (let i = 0; i < count; i++) {
        const edge = edges[i], seg = edge.seg;
        if (seg[0] !== "C" && seg[0] !== "Q")
            continue;
        const start = getStartPoint(seg), end = getEndPoint(seg);
        if (vectorsEqual(start, end))
            continue;
        const points = seg.slice(1);
        if (!points.every((p) => orientation(start, end, p) === 0))
            continue;
        const axis = Math.abs(end[0] - start[0]) >= Math.abs(end[1] - start[1]) ? 0 : 1;
        const values = points.map((p) => p[axis] - start[axis]);
        const scale = Math.max(...values.map(Math.abs));
        const cuts = [...new Set(bezierExtrema(values.map((v) => v / scale)))];
        const vertices = [
            start,
            ...cuts.map((t) => samplePathSegmentAt(seg, t)),
            end,
        ];
        for (let j = 1; j < vertices.length; j++) {
            const child = {
                seg: ["L", vertices[j - 1], vertices[j]],
                input: edge.input,
            };
            if (j === 1)
                edges[i] = child;
            else
                edges.push(child);
        }
    }
}
function splitAtSelfIntersections(edges) {
    // A non-collinear cubic has at most one isolated self-intersection.
    // Its children cannot introduce another one. Rechecking appended children
    // rediscovered rounded endpoint contacts and grew the edge array forever.
    const originalCount = edges.length;
    for (let i = 0; i < originalCount; i++) {
        const edge = edges[i];
        if (edge.seg[0] !== "C")
            continue;
        const intersection = pathCubicSegmentSelfIntersection(edge.seg);
        if (!intersection)
            continue;
        let segment = edge.seg;
        let previous = 0;
        const children = [];
        for (const t of intersection) {
            if (t <= previous || t >= 1)
                continue;
            const [first, rest] = splitCubicSegmentAt(segment, (t - previous) / (1 - previous));
            children.push(first);
            segment = rest;
            previous = t;
        }
        if (!children.length)
            continue;
        children.push(segment);
        // Both parameter values describe one self-intersection. Keep one
        // shared endpoint instead of relying on a later proximity snap.
        const point = children[0][4];
        for (let j = 0; j < children.length - 1; j++) {
            children[j][4] = point;
            children[j + 1][1] = point;
        }
        edge.seg = children[0];
        for (const seg of children.slice(1))
            edges.push({ seg, input: edge.input });
    }
}
function eventRoot(event) {
    let root = event;
    while (root.parent)
        root = root.parent;
    while (event.parent) {
        const next = event.parent;
        event.parent = root;
        event = next;
    }
    return root;
}
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
// Prefer an input endpoint as the shared vertex. Coordinate order breaks ties
// independently of the order in which the incident edges were intersected.
function joinEvents(a, b) {
    a = eventRoot(a);
    b = eventRoot(b);
    if (a === b)
        return;
    if (a.rank < b.rank)
        [a, b] = [b, a];
    b.parent = a;
    if (a.rank === b.rank)
        a.rank++;
    if ((b.endpoint && !a.endpoint) ||
        (b.endpoint === a.endpoint && before(b.point, a.point))) {
        a.point = b.point;
        a.endpoint = b.endpoint;
    }
}
function splitAtIntersections(edges, eps) {
    // Broad-phase bounds cover the same endpoint tolerance as the narrow phase.
    const boxes = edges.map(({ seg }) => {
        const box = pathSegmentBoundingBox(seg);
        return expandBoundingBox(box, eps.point + eps.param * boundingBoxMaxExtent(box));
    });
    const totalBoundingBox = boxes.reduce(mergeBoundingBoxes, null);
    if (!totalBoundingBox)
        return [];
    const edgeTree = new QuadTree(totalBoundingBox, INTERSECTION_TREE_DEPTH);
    const endpointEvents = new Map();
    const endpoint = (point) => {
        const key = JSON.stringify(point);
        let event = endpointEvents.get(key);
        if (!event) {
            event = { point, endpoint: true, rank: 0 };
            endpointEvents.set(key, event);
        }
        return event;
    };
    const ends = edges.map(({ seg }) => [
        endpoint(getStartPoint(seg)),
        endpoint(getEndPoint(seg)),
    ]);
    const splitsPerEdge = edges.map(() => []);
    for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        const candidates = edgeTree.find(boxes[i]);
        for (const j of candidates) {
            const candidate = edges[j];
            const intersection = pathSegmentIntersection(edge.seg, candidate.seg, eps);
            const resolved = edge.seg[0] !== "A" && candidate.seg[0] !== "A";
            for (const [t0, t1] of intersection) {
                const p = samplePathSegmentAt(edge.seg, Math.max(0, Math.min(1, t0)));
                const q = samplePathSegmentAt(candidate.seg, Math.max(0, Math.min(1, t1)));
                const event = {
                    point: before(p, q) ? p : q,
                    endpoint: false,
                    rank: 0,
                };
                splitsPerEdge[i].push({ t: t0, resolved, event });
                splitsPerEdge[j].push({ t: t1, resolved, event });
            }
        }
        /*
         Insert the edge to the tree here, after checking intersections.
         That way, each pair is only tested once.
        */
        edgeTree.insert(boxes[i], i);
    }
    // Parameter reports inside the evaluation envelope do not locate distinct
    // vertices. Consolidate their shared events on every incident edge, rather
    // than independently discarding one half of an intersection.
    const splitEps = {
        ...eps,
        point: Math.min(eps.point, Math.max(Number.MIN_VALUE, 64 * Number.EPSILON * boundingBoxMaxExtent(totalBoundingBox))),
    };
    const pieces = [];
    for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        const splits = splitsPerEdge[i];
        if (!splits.length) {
            pieces.push({ edge, start: ends[i][0], end: ends[i][1] });
            continue;
        }
        // Numeric, not the default lexicographic sort: a parameter small
        // enough to stringify in exponential form ("1e-7") would otherwise
        // sort after "0.9" and the segment would be cut in the wrong order.
        splits.sort((a, b) => a.t - b.t || Number(b.resolved) - Number(a.resolved));
        let tmpSeg = edge.seg;
        // Arc contacts are resolved to a distance, not a fixed parameter
        // width. A parameter cap can leave two vertices inside one endpoint's
        // coincidence neighborhood and manufacture a tiny duplicate face.
        const contactParam = parameterTolerance(edge.seg, {
            ...eps,
            param: Infinity,
        });
        const preciseParam = parameterTolerance(edge.seg, splitEps);
        let prevT = 0, start = ends[i][0];
        for (const { t, resolved, event } of splits) {
            // Both kinds of consolidation preserve event identity, so every
            // incident edge agrees on the resulting vertex.
            const param = resolved ? preciseParam : contactParam;
            if (t >= 1 - param) {
                joinEvents(event, ends[i][1]);
                continue;
            }
            if (t <= prevT + param) {
                joinEvents(event, start);
                continue;
            }
            const tt = (t - prevT) / (1 - prevT);
            if (tt <= 0) {
                joinEvents(event, start);
                continue;
            }
            if (tt >= 1) {
                joinEvents(event, ends[i][1]);
                continue;
            }
            prevT = t;
            const [seg1, seg2] = splitSegmentAt(tmpSeg, tt);
            pieces.push({
                edge: {
                    seg: seg1,
                    input: edge.input,
                },
                start,
                end: event,
            });
            start = event;
            tmpSeg = seg2;
        }
        pieces.push({
            edge: {
                seg: tmpSeg,
                input: edge.input,
            },
            start,
            end: ends[i][1],
        });
    }
    return pieces.map(({ edge, start, end }) => {
        let seg = withEndpoints(edge.seg, eventRoot(start).point, eventRoot(end).point);
        // Subdivision can round a Bezier piece to an exact straight run. Give
        // it the same representation as an incident line before merging edges.
        // No tolerance is used: a narrow but nonzero region must survive.
        if (seg[0] === "C" || seg[0] === "Q") {
            const points = seg.slice(1);
            const a = points[0], b = points[points.length - 1];
            const axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
            const direction = Math.sign(b[axis] - a[axis]);
            if (direction &&
                points.every((p, i) => (p === a || p === b || orientation(a, b, p) === 0) &&
                    (!i ||
                        direction * (p[axis] - points[i - 1][axis]) >= 0)))
                seg = ["L", a, b];
        }
        return { ...edge, seg };
    });
}
function findVertices(edges, inputCount, eps) {
    // Splitting has already consolidated every shared event. A second spatial
    // snap would move unrelated endpoints together after their curves were
    // intersected, introducing crossings that the graph does not represent.
    // Only exact coordinate identity is pooled here.
    edges = edges
        .map((edge) => ({ edge, key: JSON.stringify(edge.seg) }))
        .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
        .map(({ edge }) => edge);
    const newVertices = [];
    const coordinates = new Map();
    function getVertex(point) {
        let column = coordinates.get(point[0]);
        if (!column)
            coordinates.set(point[0], (column = new Map()));
        let vertex = column.get(point[1]);
        if (!vertex) {
            vertex = { point, outgoingEdges: [] };
            column.set(point[1], vertex);
            newVertices.push(vertex);
        }
        return vertex;
    }
    // Parallel edges between the same vertices can follow different curves.
    const byEndpoints = new Map();
    const newEdges = edges.flatMap((edge) => {
        const startPoint = getStartPoint(edge.seg);
        const endPoint = getEndPoint(edge.seg);
        // Remove only exact point segments. A nontrivial Bezier with coincident
        // endpoints can enclose a region and must remain in the arrangement.
        if (isPointSegment(edge.seg))
            return [];
        const startVertex = getVertex(startPoint);
        const endVertex = getVertex(endPoint);
        // Share the exact endpoint object with every incident edge.
        const seg = withEndpoints(edge.seg, startVertex.point, endVertex.point);
        let byEnd = byEndpoints.get(startVertex);
        if (!byEnd)
            byEndpoints.set(startVertex, (byEnd = new Map()));
        let forward = byEnd.get(endVertex);
        if (!forward)
            byEnd.set(endVertex, (forward = []));
        let shared = forward.find((other) => segmentsEqual(other.seg, seg, eps.point));
        if (!shared) {
            const backward = byEndpoints.get(endVertex)?.get(startVertex);
            if (backward?.length) {
                const reversed = reversePathSegment(seg);
                shared =
                    backward.find((other) => segmentsEqual(other.seg, reversed, eps.point))?.twin ?? undefined;
            }
        }
        // Count each traversal in its own direction. Opposite traversals cancel.
        if (shared) {
            shared.windings[edge.input]++;
            shared.twin.windings[edge.input]--;
            return [];
        }
        const windings = new Array(inputCount).fill(0);
        const reverseWindings = windings.slice();
        windings[edge.input] = 1;
        reverseWindings[edge.input] = -1;
        const fwdEdge = {
            seg,
            incidentVertices: [startVertex, endVertex],
            directionFlag: false,
            windings,
            twin: null,
        };
        const bwdEdge = {
            seg,
            incidentVertices: [endVertex, startVertex],
            directionFlag: true,
            windings: reverseWindings,
            twin: fwdEdge,
        };
        fwdEdge.twin = bwdEdge;
        startVertex.outgoingEdges.push(fwdEdge);
        endVertex.outgoingEdges.push(bwdEdge);
        forward.push(fwdEdge);
        return [fwdEdge, bwdEdge];
    });
    const contributesToBoundary = (edge) => edge.windings.some((winding) => winding !== 0);
    const keptEdges = newEdges.filter(contributesToBoundary);
    for (const vertex of newVertices) {
        vertex.outgoingEdges = vertex.outgoingEdges.filter(contributesToBoundary);
    }
    return {
        edges: keptEdges,
        vertices: newVertices.filter((vertex) => vertex.outgoingEdges.length),
    };
}
function computeMinor({ vertices }) {
    const newEdges = [];
    const newVertices = [];
    const toMinorVertex = memoizeWeak((_majorVertex) => {
        const minorVertex = { outgoingEdges: [] };
        newVertices.push(minorVertex);
        return minorVertex;
    });
    const chainsByStart = new Map();
    const visited = new WeakSet();
    // A degree-two vertex can disappear only when traversal across it keeps
    // the same signed winding for every input. Segment storage direction is
    // independent: store every minor segment in its actual traversal direction.
    const isChainVertex = (vertex) => {
        if (vertex.outgoingEdges.length !== 2)
            return false;
        const [a, b] = vertex.outgoingEdges;
        return a.windings.every((w, i) => w === -b.windings[i]);
    };
    const orientedSegment = (edge) => edge.directionFlag ? reversePathSegment(edge.seg) : edge.seg;
    const nextEdge = (edge) => {
        const [a, b] = edge.incidentVertices[1].outgoingEdges;
        return a.twin === edge ? b : a;
    };
    for (const vertex of vertices) {
        if (isChainVertex(vertex))
            continue;
        const startVertex = toMinorVertex(vertex);
        for (const startEdge of vertex.outgoingEdges) {
            const segments = [];
            let edge = startEdge;
            for (;;) {
                segments.push(orientedSegment(edge));
                const end = edge.incidentVertices[1];
                if (!isChainVertex(end))
                    break;
                visited.add(end);
                edge = nextEdge(edge);
            }
            const endVertex = toMinorVertex(edge.incidentVertices[1]);
            const twin = chainsByStart.get(edge.twin) ?? null;
            const newEdge = {
                segments,
                incidentVertices: [startVertex, endVertex],
                windings: startEdge.windings,
                twin,
            };
            if (twin)
                twin.twin = newEdge;
            chainsByStart.set(startEdge, newEdge);
            startVertex.outgoingEdges.push(newEdge);
            newEdges.push(newEdge);
        }
    }
    const cycles = [];
    for (const vertex of vertices) {
        if (!isChainVertex(vertex) || visited.has(vertex))
            continue;
        let edge = vertex.outgoingEdges[0];
        const cycle = {
            segments: [],
            windings: edge.windings,
        };
        do {
            cycle.segments.push(orientedSegment(edge));
            visited.add(edge.incidentVertices[0]);
            edge = nextEdge(edge);
        } while (edge.incidentVertices[0] !== vertex);
        cycles.push(cycle);
    }
    return {
        edges: newEdges,
        vertices: newVertices,
        cycles,
    };
}
function removeDanglingEdges(graph, pathCount) {
    function walk(parentIndex) {
        const keptVertices = new WeakSet();
        const vertexToLevel = new WeakMap();
        function visit(vertex, incomingEdge, level) {
            if (vertexToLevel.has(vertex)) {
                return vertexToLevel.get(vertex);
            }
            const frame = (vertex, incomingEdge, level) => {
                vertexToLevel.set(vertex, level);
                return {
                    vertex,
                    incomingEdge,
                    level,
                    index: 0,
                    minLevel: Infinity,
                };
            };
            // Explicit DFS frames preserve the recursive return value and edge
            // order without making the call stack proportional to the drawing.
            const stack = [frame(vertex, incomingEdge, level)];
            for (;;) {
                const current = stack[stack.length - 1];
                if (current.index === current.vertex.outgoingEdges.length) {
                    if (current.minLevel <= current.level)
                        keptVertices.add(current.vertex);
                    stack.pop();
                    if (!stack.length)
                        return current.minLevel;
                    const parent = stack[stack.length - 1];
                    parent.minLevel = Math.min(parent.minLevel, current.minLevel);
                    continue;
                }
                const edge = current.vertex.outgoingEdges[current.index++];
                if (!edge.windings[parentIndex] ||
                    edge === current.incomingEdge)
                    continue;
                const next = edge.incidentVertices[1];
                const known = vertexToLevel.get(next);
                if (known !== undefined)
                    current.minLevel = Math.min(current.minLevel, known);
                else
                    stack.push(frame(next, edge.twin, current.level + 1));
            }
        }
        for (const edge of graph.edges) {
            if (edge.windings[parentIndex]) {
                visit(edge.incidentVertices[0], null, 0);
            }
        }
        return keptVertices;
    }
    const keptVerticesPerPath = [];
    for (let i = 0; i < pathCount; i++) {
        keptVerticesPerPath.push(walk(i));
    }
    function keepVertex(vertex) {
        return keptVerticesPerPath.some((kept) => kept.has(vertex));
    }
    function keepEdge(edge) {
        for (let i = 0; i < pathCount; i++) {
            if (edge.windings[i] &&
                keptVerticesPerPath[i].has(edge.incidentVertices[0]) &&
                keptVerticesPerPath[i].has(edge.incidentVertices[1])) {
                return true;
            }
        }
        return false;
    }
    graph.vertices = graph.vertices.filter(keepVertex);
    for (const vertex of graph.vertices) {
        vertex.outgoingEdges = vertex.outgoingEdges.filter(keepEdge);
    }
    graph.edges = graph.edges.filter(keepEdge);
}
/*
 Parametric speed |P'| where an edge meets its vertex. Used to convert a
 distance along the curve into a step in parameter space, so that edges whose
 segments are parametrized at different rates can be stepped by the same arc
 length.
*/
const getIncidenceSpeed = (() => {
    const tangent = createVector();
    return function getIncidenceSpeed({ segments }) {
        pathSegmentTangentAtInto(segments[0], 0, tangent);
        return Math.hypot(tangent[0], tangent[1]);
    };
})();
const getIncidenceAngle = (() => {
    const p0 = createVector();
    const pNext = createVector();
    const tangent = createVector();
    // Sample a tangent a short distance along each incident curve to measure
    // how its direction changes. Equal distances distinguish tangent circles
    // of different radii even when equal parameter steps turn by equal angles.
    return function getIncidenceAngle(edge, offsetDistance = 0) {
        const { segments } = edge;
        const seg = segments[0];
        let t0 = 0;
        if (offsetDistance > 0) {
            const speed = getIncidenceSpeed(edge);
            // Cap the step so a slow parametrization cannot walk out of the
            // segment and pick up an angle from somewhere else entirely.
            t0 = speed > 0 ? Math.min(1, offsetDistance / speed) : EPS.param;
        }
        // First attempt: analytical tangent
        pathSegmentTangentAtInto(seg, t0, tangent);
        if (tangent[0] !== 0 || tangent[1] !== 0) {
            return Math.atan2(tangent[1], tangent[0]);
        }
        // At a stationary Bezier endpoint, the first distinct control point
        // gives the first nonzero derivative's direction. A chord fallback
        // loses this direction entirely for a closed cubic.
        if (t0 === 0 && (seg[0] === "C" || seg[0] === "Q")) {
            const points = seg.slice(1);
            for (const point of points.slice(1)) {
                sub(tangent, point, points[0]);
                const [dx, dy] = tangent;
                if (dx !== 0 || dy !== 0)
                    return Math.atan2(dy, dx);
            }
        }
        samplePathSegmentAtInto(seg, t0, p0);
        let dt = EPS.param;
        for (;;) {
            const tNext = Math.min(1, t0 + dt);
            samplePathSegmentAtInto(seg, tNext, pNext);
            sub(tangent, pNext, p0);
            const [dx, dy] = tangent;
            if (dx !== 0 || dy !== 0)
                return Math.atan2(dy, dx);
            if (tNext === 1)
                return 0;
            dt *= 2;
        }
    };
})();
// Equal leading Bezier control points imply equal leading power coefficients.
// The first differing control point then determines which curve departs to
// the left. This also resolves third-order contacts that tangent sampling
// rounds to a tie. A purely tangential difference needs reparametrization;
// return zero so the caller can compare curvature at equal arc length.
const compareBezierDeparture = (() => {
    const tangent = createVector();
    const delta = createVector();
    return function compareBezierDeparture(a, b) {
        const sa = a.segments[0], sb = b.segments[0];
        if (sa[0] === "A" || sa[0] !== sb[0])
            return 0;
        const pa = sa.slice(1), pb = sb.slice(1);
        if (pa[0][0] !== pb[0][0] || pa[0][1] !== pb[0][1])
            return 0;
        zero(tangent);
        for (let i = 1; i < pa.length; i++) {
            if (!exactEquals(pa[i], pb[i])) {
                sub(delta, pa[i], pb[i]);
                return crossProduct(tangent, delta);
            }
            if (tangent[0] === 0 && tangent[1] === 0)
                sub(tangent, pa[i], pa[0]);
        }
        return 0;
    };
})();
const bezierCurvature = (() => {
    const d0 = createVector();
    const d1 = createVector();
    const v = createVector();
    const a = createVector();
    const j = createVector();
    return function bezierCurvature(edge) {
        const seg = edge.segments[0];
        if (seg[0] !== "C" && seg[0] !== "Q")
            return undefined;
        const p = seg.slice(1);
        const n = p.length - 1;
        sub(d0, p[1], p[0]);
        sub(d1, p[2], p[1]);
        scale(v, d0, n);
        sub(a, d1, d0);
        scale(a, a, n * (n - 1));
        if (n === 3) {
            sub(j, p[3], p[2]);
            scaleAndAdd(j, j, d1, -2);
            add(j, j, d0);
            scale(j, j, 6);
        }
        else
            zero(j);
        const speed = Math.hypot(...v), speed2 = speed * speed;
        if (speed === 0)
            return undefined;
        const va = crossProduct(v, a), dot$1 = dot(v, a);
        const curvature = va / (speed2 * speed);
        const derivative = (crossProduct(v, j) * speed2 - 3 * va * dot$1) /
            (speed2 * speed2 * speed2);
        // Propagate coordinate roundoff through the endpoint derivatives. This
        // separates equal curvature with unequal curvature derivative without
        // letting the last bits of a subdivided control point decide the order.
        const error = 64 * Number.EPSILON * Math.max(...p.flat().map(Math.abs));
        const acceleration = Math.hypot(...a), jerk = Math.hypot(...j);
        const curvatureError = (error * (1 + acceleration / speed)) / speed2;
        const derivativeError = (error *
            (1 +
                (acceleration + jerk) / speed +
                (acceleration * acceleration) / speed2)) /
            (speed2 * speed);
        return { curvature, derivative, curvatureError, derivativeError };
    };
})();
// Starting the cyclic order in an empty sector keeps nearly equal tangents
// together even when atan2 places them on opposite sides of its branch cut.
function angularCut(angles) {
    angles.sort((a, b) => a - b);
    let largestGap = -1, cut = 0;
    for (let i = 0; i < angles.length; i++) {
        const next = i + 1 < angles.length ? angles[i + 1] : angles[0] + TAU;
        if (next - angles[i] > largestGap) {
            largestGap = next - angles[i];
            cut = (angles[i] + next) / 2;
        }
    }
    return cut;
}
function compareDepartures(a, b) {
    const tolerance = Math.max(ANGLE_MIN_DIFF, Math.abs(a.turn), Math.abs(b.turn));
    const diff = a.angle - b.angle;
    // Use the determinant only to resolve an angular tie. Near a half
    // turn, rounding the wrapped angles can put their difference on the
    // other side of pi and reverse an otherwise unambiguous ordering.
    const sa = a.edge.segments[0], sb = b.edge.segments[0];
    if (sa[0] === "L" && sb[0] === "L" && Math.abs(diff) <= ANGLE_MIN_DIFF) {
        const turn = orientation(sa[1], sa[2], sb[2]);
        if (turn)
            return -turn;
        return diff;
    }
    if (Math.abs(diff) > tolerance)
        return diff;
    const exact = compareBezierDeparture(a.edge, b.edge);
    if (exact)
        return exact;
    const ca = a.curvature, cb = b.curvature;
    if (ca && cb) {
        const curvature = ca.curvature - cb.curvature;
        if (Math.abs(curvature) > ca.curvatureError + cb.curvatureError)
            return curvature;
        const derivative = ca.derivative - cb.derivative;
        if (Math.abs(derivative) > ca.derivativeError + cb.derivativeError)
            return derivative;
    }
    return a.turn - b.turn;
}
function sortOutgoingEdgesByAngle({ vertices }) {
    for (const vertex of vertices) {
        if (vertex.outgoingEdges.length > 2) {
            // Compare all tangents at the same distance from the vertex.
            // The slowest edge sets that distance so the parameter step stays local.
            let minSpeed = Infinity;
            for (const edge of vertex.outgoingEdges) {
                const speed = getIncidenceSpeed(edge);
                if (speed > 0)
                    minSpeed = Math.min(minSpeed, speed);
            }
            const tieBreakDistance = Number.isFinite(minSpeed)
                ? EPS.param * minSpeed
                : EPS.param;
            const departures = vertex.outgoingEdges.map((edge) => {
                const angle = getIncidenceAngle(edge);
                // Subtract the endpoint angle to cancel the angular error shared
                // by both samples when an intersection is only approximately located.
                const turn = normalizeAngle(getIncidenceAngle(edge, tieBreakDistance) - angle);
                return { edge, angle, turn, curvature: bezierCurvature(edge) };
            });
            const cut = angularCut(departures.map((d) => d.angle));
            for (const d of departures)
                d.angle = (((d.angle - cut) % TAU) + TAU) % TAU;
            vertex.outgoingEdges = departures
                .sort(compareDepartures)
                .map((d) => d.edge);
        }
        for (let i = 0; i < vertex.outgoingEdges.length; i++) {
            vertex.outgoingEdges[i].indexInVertex = i;
        }
    }
}
function normalizeAngle(angle) {
    const wrapped = (((angle + Math.PI) % TAU) + TAU) % TAU;
    return wrapped - Math.PI;
}
function getNextEdge(edge) {
    const { outgoingEdges } = edge.incidentVertices[1];
    const index = edge.twin?.indexInVertex;
    return outgoingEdges[(index + 1) % outgoingEdges.length];
}
function intervalCrossesPoint(a, b, p) {
    /*
     This deserves its own routine because of the following trick.
     We use different inequalities here to make sure we only count one of
     two intervals that meet precisely at p.
    */
    const dy1 = a >= p;
    const dy2 = b < p;
    return dy1 === dy2;
}
function lineSegmentIntersectsHorizontalRay(a, b, point) {
    if (!intervalCrossesPoint(a[1], b[1], point[1]))
        return false;
    const x = linMap(point[1], a[1], b[1], a[0], b[0]);
    return x >= point[0];
}
// The sign of the curve integral distinguishes the exterior face. A local
// origin and compensated summation preserve small areas at large offsets.
const faceSignedArea = memoizeWeak((face) => {
    const origin = getStartPoint(face.incidentEdges[0].segments[0]);
    let total = 0, correction = 0;
    for (const edge of face.incidentEdges)
        for (const seg of edge.segments) {
            const term = segmentArea(seg, origin) * (edge.directionFlag ? -1 : 1);
            const adjusted = term - correction, next = total + adjusted;
            correction = next - total - adjusted;
            total = next;
        }
    return total;
});
function computeDual({ edges, cycles }) {
    const newVertices = [];
    const minorToDualEdge = new WeakMap();
    for (const startEdge of edges) {
        if (minorToDualEdge.has(startEdge))
            continue;
        const face = {
            incidentEdges: [],
            flags: [],
        };
        let edge = startEdge;
        do {
            const twin = minorToDualEdge.get(edge.twin) ?? null;
            const newEdge = {
                segments: edge.segments,
                incidentVertex: face,
                directionFlag: false,
                windings: edge.windings,
                twin,
            };
            if (twin) {
                twin.twin = newEdge;
            }
            minorToDualEdge.set(edge, newEdge);
            face.incidentEdges.push(newEdge);
            edge = getNextEdge(edge);
        } while (edge !== startEdge);
        newVertices.push(face);
    }
    for (const cycle of cycles) {
        const innerFace = {
            incidentEdges: [],
            flags: [],
        };
        const innerHalfEdge = {
            segments: cycle.segments,
            incidentVertex: innerFace,
            directionFlag: false,
            windings: cycle.windings,
            twin: null,
        };
        const outerFace = {
            incidentEdges: [],
            flags: [],
        };
        const outerHalfEdge = {
            segments: [...cycle.segments].reverse(),
            incidentVertex: outerFace,
            directionFlag: true,
            windings: cycle.windings.map((w) => -w),
            twin: innerHalfEdge,
        };
        innerHalfEdge.twin = outerHalfEdge;
        innerFace.incidentEdges.push(innerHalfEdge);
        outerFace.incidentEdges.push(outerHalfEdge);
        newVertices.push(innerFace, outerFace);
    }
    // Inner faces come out negative under this tracing, the outer one positive.
    const isOuterFace = (face) => faceSignedArea(face) > 0;
    const components = [];
    const visitedVertices = new WeakSet();
    const visitedEdges = new WeakSet();
    for (const vertex of newVertices) {
        if (visitedVertices.has(vertex))
            continue;
        const componentVertices = [];
        const componentEdges = [];
        const enter = (vertex) => {
            if (!visitedVertices.has(vertex)) {
                componentVertices.push(vertex);
            }
            visitedVertices.add(vertex);
            return { vertex, index: 0 };
        };
        const stack = [enter(vertex)];
        while (stack.length) {
            const current = stack[stack.length - 1];
            if (current.index === current.vertex.incidentEdges.length) {
                stack.pop();
            }
            else {
                const edge = current.vertex.incidentEdges[current.index++];
                if (visitedEdges.has(edge)) {
                    continue;
                }
                const { twin } = edge;
                componentEdges.push(edge, twin);
                visitedEdges.add(edge);
                visitedEdges.add(twin);
                stack.push(enter(twin.incidentVertex));
            }
        }
        const outerFace = componentVertices.find(isOuterFace);
        components.push({
            vertices: componentVertices,
            edges: componentEdges,
            outerFace: outerFace,
        });
    }
    return components;
}
function boundingBoxIntersectsHorizontalRay(boundingBox, point) {
    return (intervalCrossesPoint(boundingBox.top, boundingBox.bottom, point[1]) &&
        boundingBox.right >= point[0]);
}
function pathSegmentHorizontalRayIntersectionCount(origSeg, point, eps, totalBoundingBox = pathSegmentBoundingBox(origSeg)) {
    if (!boundingBoxIntersectsHorizontalRay(totalBoundingBox, point))
        return 0;
    const param = parameterTolerance(origSeg, eps);
    const segments = [
        { boundingBox: totalBoundingBox, seg: origSeg, lo: 0, hi: 1 },
    ];
    let count = 0;
    while (segments.length) {
        const { boundingBox, seg, lo, hi } = segments.pop();
        if (isNearlyLinearSegment(seg) ||
            boundingBoxMaxExtent(boundingBox) < eps.linear ||
            hi - lo <= param) {
            if (lineSegmentIntersectsHorizontalRay(getStartPoint(seg), getEndPoint(seg), point))
                count++;
            continue;
        }
        const mid = (lo + hi) / 2;
        if (!(lo < mid && mid < hi))
            throw new Error("Ray subdivision cannot advance its parameter interval");
        const split = splitSegmentAt(seg, 0.5);
        for (let i = 0; i < 2; i++) {
            const box = pathSegmentBoundingBox(split[i]);
            if (boundingBoxIntersectsHorizontalRay(box, point)) {
                segments.push({
                    boundingBox: box,
                    seg: split[i],
                    lo: i ? mid : lo,
                    hi: i ? hi : mid,
                });
            }
        }
    }
    return count;
}
function getComponentBoundaryPoint(component) {
    // Different connected components have no intersections. A boundary vertex
    // therefore lies in exactly the same face of every other component as the
    // whole component does. No sampled polygon or representable interior of a
    // potentially tiny face is needed to establish containment.
    const face = component.outerFace;
    return getStartPoint(face.incidentEdges[0].segments[0]);
}
const getFaceIntersectionSegments = memoizeWeak((face) => face.incidentEdges.flatMap((edge) => edge.segments.map((seg) => ({
    seg,
    boundingBox: pathSegmentBoundingBox(seg),
}))));
const getFaceBoundingBox = memoizeWeak((face) => {
    let boundingBox = null;
    for (const { boundingBox: segBoundingBox } of getFaceIntersectionSegments(face)) {
        boundingBox = mergeBoundingBoxes(boundingBox, segBoundingBox);
    }
    return boundingBox;
});
const getComponentBoundingBox = memoizeWeak((component) => {
    let boundingBox = null;
    for (const face of component.vertices) {
        if (face === component.outerFace)
            continue;
        boundingBox = mergeBoundingBoxes(boundingBox, getFaceBoundingBox(face));
    }
    return boundingBox;
});
function boundingBoxContainsPoint(boundingBox, point, eps) {
    return (point[0] >= boundingBox.left - eps.point &&
        point[0] <= boundingBox.right + eps.point &&
        point[1] >= boundingBox.top - eps.point &&
        point[1] <= boundingBox.bottom + eps.point);
}
function boundingBoxArea({ top, right, bottom, left }) {
    return (right - left) * (bottom - top);
}
function findContainingFace(component, testedPoint, eps) {
    // A tangency contributes no parity change. A chord approximation near
    // a horizontal tangent can misclassify that contact as a crossing.
    for (const face of component.vertices) {
        if (face === component.outerFace)
            continue;
        if (!boundingBoxContainsPoint(getFaceBoundingBox(face), testedPoint, eps)) {
            continue;
        }
        let count = 0;
        for (const { seg, boundingBox } of getFaceIntersectionSegments(face)) {
            count += pathSegmentHorizontalRayIntersectionCount(seg, testedPoint, eps, boundingBox);
        }
        if (count % 2 === 1)
            return face;
    }
    return null;
}
function computeNestingTree(components, eps) {
    if (components.length === 0) {
        return [];
    }
    let totalBoundingBox = null;
    const info = components.map((component) => {
        const boundaryPoint = getComponentBoundaryPoint(component);
        const boundingBox = getComponentBoundingBox(component);
        totalBoundingBox = mergeBoundingBoxes(totalBoundingBox, boundingBox);
        return {
            tree: { component, outgoingEdges: new Map() },
            boundaryPoint,
            boundingBox,
            area: boundingBoxArea(boundingBox),
        };
    });
    const componentTree = new QuadTree(totalBoundingBox, POINT_TREE_DEPTH);
    for (const entry of info) {
        componentTree.insert(entry.boundingBox, entry);
    }
    const roots = [];
    for (const entry of info) {
        const point = entry.boundaryPoint;
        const queryBox = boundingBoxAroundPoint(point, eps.point);
        let best;
        for (const candidate of componentTree.find(queryBox)) {
            if (candidate === entry)
                continue;
            if (!boundingBoxContainsPoint(candidate.boundingBox, point, eps)) {
                continue;
            }
            // Require the parent’s bounds to enclose the entire child before
            // using a boundary vertex to identify the containing face.
            const a = candidate.boundingBox, b = entry.boundingBox;
            if (a.left > b.left + eps.point ||
                a.right < b.right - eps.point ||
                a.top > b.top + eps.point ||
                a.bottom < b.bottom - eps.point)
                continue;
            const face = findContainingFace(candidate.tree.component, point, eps);
            if (!face)
                continue;
            if (!best || candidate.area < best.parent.area)
                best = { parent: candidate, face };
        }
        if (!best) {
            roots.push(entry.tree);
            continue;
        }
        const children = best.parent.tree.outgoingEdges;
        const siblings = children.get(best.face);
        if (siblings)
            siblings.push(entry.tree);
        else
            children.set(best.face, [entry.tree]);
    }
    return roots;
}
function getFlag(count, fillRule) {
    switch (fillRule) {
        case FillRule.NonZero:
            return count !== 0;
        case FillRule.EvenOdd:
            return count % 2 !== 0;
    }
}
function flagFaces(nestingTrees, fillRules) {
    const stack = [];
    const visited = new WeakSet();
    for (let i = nestingTrees.length - 1; i >= 0; i--) {
        const tree = nestingTrees[i];
        stack.push({
            tree,
            face: tree.component.outerFace,
            counts: fillRules.map(() => 0),
        });
    }
    while (stack.length) {
        const { tree, face, counts } = stack.pop();
        if (visited.has(face))
            continue;
        visited.add(face);
        face.flags = counts.map((count, i) => getFlag(count, fillRules[i]));
        // LIFO scheduling preserves the original face-first depth-first walk:
        // adjacent faces are visited before nested components inherit counts.
        const children = tree.outgoingEdges.get(face) ?? [];
        for (let i = children.length - 1; i >= 0; i--) {
            const child = children[i];
            stack.push({
                tree: child,
                face: child.component.outerFace,
                counts,
            });
        }
        for (let i = face.incidentEdges.length - 1; i >= 0; i--) {
            const edge = face.incidentEdges[i];
            stack.push({
                tree,
                face: edge.twin.incidentVertex,
                counts: counts.map((count, i) => count + edge.windings[i]),
            });
        }
    }
}
function* walkNestingTrees(trees) {
    const stack = [trees[Symbol.iterator]()];
    while (stack.length) {
        const next = stack[stack.length - 1].next();
        if (next.done) {
            stack.pop();
            continue;
        }
        const tree = next.value;
        yield tree;
        // Iterator frames avoid recursion and keep component enumeration order.
        stack.push((function* () {
            for (const children of tree.outgoingEdges.values())
                yield* children;
        })());
    }
}
function* getSelectedFaces(nestingTrees, predicate) {
    for (const tree of walkNestingTrees(nestingTrees))
        for (const face of tree.component.vertices)
            if (predicate(face))
                yield face;
}
function* walkFaces(faces) {
    function isRemovedEdge(edge) {
        return (faces.has(edge.incidentVertex) ===
            faces.has(edge.twin.incidentVertex));
    }
    const edgeToNext = new WeakMap();
    for (const face of faces) {
        let prevEdge = face.incidentEdges[face.incidentEdges.length - 1];
        for (const edge of face.incidentEdges) {
            edgeToNext.set(prevEdge, edge);
            prevEdge = edge;
        }
    }
    const visitedEdges = new WeakSet();
    for (const face of faces) {
        for (const startEdge of face.incidentEdges) {
            if (isRemovedEdge(startEdge) || visitedEdges.has(startEdge)) {
                continue;
            }
            let edge = startEdge;
            do {
                if (edge.directionFlag) {
                    yield* map(edge.segments, reversePathSegment);
                }
                else {
                    yield* edge.segments;
                }
                visitedEdges.add(edge);
                edge = edgeToNext.get(edge);
                while (isRemovedEdge(edge)) {
                    edge = edgeToNext.get(edge.twin);
                }
            } while (edge !== startEdge);
        }
    }
}
function appendBoundary(path, face) {
    for (const edge of face.incidentEdges)
        for (const seg of edge.segments)
            path.push(edge.directionFlag ? reversePathSegment(seg) : seg);
}
/*
 Enumerates the selected inner faces (the atomic regions of the arrangement) in a
 stable order, returning each face's dual-graph vertex alongside its rendered
 `Path` (with holes poked from nested child components). Partition operations and the
 Shape Builder API (`getFaces`/`buildShape`) share this enumeration so a region's
 index reliably maps back to its face vertex.
*/
function enumerateFaces(nestingTrees, predicate, restore) {
    const faces = [];
    const paths = [];
    for (const tree of walkNestingTrees(nestingTrees)) {
        for (const face of tree.component.vertices) {
            if (!predicate(face) || face === tree.component.outerFace) {
                continue;
            }
            const path = [];
            appendBoundary(path, face);
            for (const subtree of tree.outgoingEdges.get(face) ?? []) {
                const { outerFace } = subtree.component;
                appendBoundary(path, outerFace);
            }
            const boundary = restore(path);
            if (boundary.length) {
                faces.push(face);
                paths.push(boundary);
            }
        }
    }
    return { faces, paths };
}
/*
 Adds the outer face of each nested child component whose parent face is already
 selected. `walkFaces` then traces those outer faces as holes, mirroring the
 hole-poking `enumerateFaces` perform per face — except here the
 selected regions are unioned, so a child whose own region is also selected has
 its boundary removed as an internal edge instead of becoming a hole.
*/
function addNestedOuterFaces(nestingTrees, selected) {
    for (const tree of walkNestingTrees(nestingTrees)) {
        for (const [parentFace, subtrees] of tree.outgoingEdges) {
            if (selected.has(parentFace)) {
                for (const subtree of subtrees) {
                    const { outerFace } = subtree.component;
                    selected.add(outerFace);
                }
            }
        }
    }
}
/*
 Operation predicates over the per-path inside/outside flags. The binary
 operations generalize to N paths by a left-fold ("first vs the rest"):
 Difference is the first path minus the union of the others, Exclusion is the
 XOR (odd number of paths), and Division dumps the faces of the first path.
*/
const operationPredicates = {
    [PathBooleanOperation.Union]: (flags) => flags.some(Boolean),
    [PathBooleanOperation.Difference]: (flags) => flags[0] && !flags.slice(1).some(Boolean),
    [PathBooleanOperation.Intersection]: (flags) => flags.every(Boolean),
    [PathBooleanOperation.Exclusion]: (flags) => flags.reduce((count, f) => count + (f ? 1 : 0), 0) % 2 === 1,
    [PathBooleanOperation.Division]: (flags) => flags[0],
    [PathBooleanOperation.Fracture]: (flags) => flags.some(Boolean),
};
function sameInput(a, b) {
    return (a.fillRule === b.fillRule &&
        a.path.length === b.path.length &&
        (a.path === b.path ||
            a.path.every((seg, i) => {
                const other = b.path[i];
                if (seg[0] !== "A" || other[0] !== "A")
                    return segmentsEqual(seg, other, 0);
                return (vectorsEqual(seg[1], other[1]) &&
                    seg[2] === other[2] &&
                    seg[3] === other[3] &&
                    seg[4] === other[4] &&
                    seg[5] === other[5] &&
                    seg[6] === other[6] &&
                    vectorsEqual(seg[7], other[7]));
            })));
}
function signedPathArea(path) {
    if (!path.length)
        return 0;
    const origin = getStartPoint(path[0]);
    let total = 0, correction = 0;
    for (const seg of path) {
        const adjusted = segmentArea(seg, origin) - correction;
        const next = total + adjusted;
        correction = next - total - adjusted;
        total = next;
    }
    return total;
}
/*
 Runs the boolean-operation pipeline up to and including face flagging for a set
 of N input paths in the constructor, then selects faces per operation in `get`.
 The expensive geometric work happens once; multiple `get` calls reuse it.
*/
class PathBoolean {
    restore(path) {
        const translated = path.map((seg) => translateSegment(seg, this.origin[0], this.origin[1]));
        // Restoring the origin can round distinct controls to one output point.
        // Remove only exact collapses; coincident endpoints alone do not make
        // a Bezier loop empty. SVG arcs with coincident endpoints are omitted.
        const restored = translated.filter((seg) => !isPointSegment(seg));
        if (this.origin[0] !== 0 || this.origin[1] !== 0) {
            // Adding the offset rounds coordinates to the output's precision.
            // For a very thin region that can reverse its signed area. Keep
            // the traversal convention without changing the rounded boundary
            // or the relative winding of its contours and holes.
            const before = Math.sign(signedPathArea(path)), after = Math.sign(signedPathArea(restored));
            if (before && after && before !== after)
                return restored.reverse().map(reversePathSegment);
        }
        return restored;
    }
    constructor(inputs) {
        this.origin = [0, 0];
        // An identical operand adds no boundaries. Restore its face flags
        // after constructing the arrangement so operation predicates still
        // see both input positions, including their multiplicity for XOR.
        const duplicateBinary = inputs.length === 2 && sameInput(inputs[0], inputs[1]);
        if (duplicateBinary)
            inputs = [inputs[0]];
        const pathCount = inputs.length;
        const unsplitEdges = inputs.flatMap(({ path }, i) => path.map((seg) => ({ seg, input: i })));
        /*
         Length-valued tolerances scale with how big the geometry is; see
         epsilonsForExtent. Measured before anything is split, so that every
         stage of a run shares one set of values.
        */
        let inputBoundingBox = null;
        for (const { seg } of unsplitEdges) {
            inputBoundingBox = mergeBoundingBoxes(inputBoundingBox, pathSegmentBoundingBox(seg));
        }
        // Keep arithmetic near the drawing. Choose the point of the bounding
        // box nearest the origin: an axis already spanning zero stays put.
        // This avoids subtracting large almost-equal area and curve terms for
        // tiny drawings located far away, without moving near-zero detail far.
        if (inputBoundingBox) {
            const nearest = (lo, hi) => lo > 0 ? lo : hi < 0 ? hi : 0;
            this.origin = [
                nearest(inputBoundingBox.left, inputBoundingBox.right),
                nearest(inputBoundingBox.top, inputBoundingBox.bottom),
            ];
            for (const edge of unsplitEdges)
                edge.seg = translateSegment(edge.seg, -this.origin[0], -this.origin[1]);
        }
        const extent = inputBoundingBox
            ? boundingBoxMaxExtent(inputBoundingBox)
            : 0;
        const eps = epsilonsForExtent(extent);
        // Normalize input joins before intersecting curves. Converting straight
        // traversals to lines lets coincident pieces share one graph edge.
        normalizeInputEndpoints(unsplitEdges, eps);
        for (const edge of unsplitEdges) {
            edge.seg = lineariseDegenerateSegment(edge.seg, eps.point);
        }
        splitLinearBeziers(unsplitEdges);
        splitAtSelfIntersections(unsplitEdges);
        const splitEdges = splitAtIntersections(unsplitEdges, eps);
        const majorGraph = findVertices(splitEdges, pathCount, eps);
        const minorGraph = computeMinor(majorGraph);
        removeDanglingEdges(minorGraph, pathCount);
        sortOutgoingEdgesByAngle(minorGraph);
        const dualGraphComponents = computeDual(minorGraph);
        const nestingTrees = computeNestingTree(dualGraphComponents, eps);
        flagFaces(nestingTrees, inputs.map(({ fillRule }) => fillRule));
        if (duplicateBinary) {
            for (const tree of walkNestingTrees(nestingTrees))
                for (const face of tree.component.vertices)
                    face.flags.push(face.flags[0]);
        }
        this.nestingTrees = nestingTrees;
    }
    get(op) {
        const predicate = (face) => operationPredicates[op](face.flags);
        switch (op) {
            case PathBooleanOperation.Division:
            case PathBooleanOperation.Fracture:
                return enumerateFaces(this.nestingTrees, predicate, (path) => this.restore(path)).paths;
            default: {
                const selectedFaces = new Set(getSelectedFaces(this.nestingTrees, predicate));
                return [this.restore([...walkFaces(selectedFaces)])];
            }
        }
    }
    /*
     The atomic regions of the arrangement — one `Path` per face covered by at
     least one input path (each path under its own fill rule), in the same order
     as the `Fracture` operation. The index of a region in this array is the
     handle passed to `buildShape`. Drives the Shape Builder use case: render
     these as selectable regions, then merge a chosen subset with `buildShape`.
    */
    getFaces() {
        return this.getRegions().paths;
    }
    /*
     Merges the regions at the given `getFaces` indices into a single shape,
     tracing the outline of their union (with holes where appropriate). Indices
     out of range are ignored. This is the Shape Builder "combine selection"
     operation.
    */
    buildShape(indices) {
        const { faces } = this.getRegions();
        const selected = new Set();
        for (const i of indices) {
            const face = faces[i];
            if (face)
                selected.add(face);
        }
        addNestedOuterFaces(this.nestingTrees, selected);
        return this.restore([...walkFaces(selected)]);
    }
    getRegions() {
        if (!this.regions) {
            this.regions = enumerateFaces(this.nestingTrees, (face) => face.flags.some(Boolean), (path) => this.restore(path));
        }
        return this.regions;
    }
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
function* toAbsoluteCommands(commands) {
    let lastPoint = [0, 0];
    const delta = createVector();
    function relativePoint(x, y) {
        const point = createVector();
        set(delta, x, y);
        add(point, lastPoint, delta);
        return point;
    }
    let firstPoint = lastPoint;
    for (const cmd of commands) {
        switch (cmd[0]) {
            case "M":
                yield cmd;
                lastPoint = firstPoint = cmd[1];
                break;
            case "L":
                yield cmd;
                lastPoint = cmd[1];
                break;
            case "C":
                yield cmd;
                lastPoint = cmd[3];
                break;
            case "S":
                yield cmd;
                lastPoint = cmd[2];
                break;
            case "Q":
                yield cmd;
                lastPoint = cmd[2];
                break;
            case "T":
                yield cmd;
                lastPoint = cmd[1];
                break;
            case "A":
                yield cmd;
                lastPoint = cmd[6];
                break;
            case "Z":
            case "z":
                lastPoint = firstPoint;
                yield ["Z"];
                break;
            case "H":
                lastPoint = [cmd[1], lastPoint[1]];
                yield ["L", lastPoint];
                break;
            case "V":
                lastPoint = [lastPoint[0], cmd[1]];
                yield ["L", lastPoint];
                break;
            case "m":
                lastPoint = firstPoint = relativePoint(cmd[1], cmd[2]);
                yield ["M", lastPoint];
                break;
            case "l":
                lastPoint = relativePoint(cmd[1], cmd[2]);
                yield ["L", lastPoint];
                break;
            case "h":
                lastPoint = [lastPoint[0] + cmd[1], lastPoint[1]];
                yield ["L", lastPoint];
                break;
            case "v":
                lastPoint = [lastPoint[0], lastPoint[1] + cmd[1]];
                yield ["L", lastPoint];
                break;
            case "c":
                yield [
                    "C",
                    relativePoint(cmd[1], cmd[2]),
                    relativePoint(cmd[3], cmd[4]),
                    (lastPoint = relativePoint(cmd[5], cmd[6])),
                ];
                break;
            case "s":
                yield [
                    "S",
                    relativePoint(cmd[1], cmd[2]),
                    (lastPoint = relativePoint(cmd[3], cmd[4])),
                ];
                break;
            case "q":
                yield [
                    "Q",
                    relativePoint(cmd[1], cmd[2]),
                    (lastPoint = relativePoint(cmd[3], cmd[4])),
                ];
                break;
            case "t":
                yield ["T", (lastPoint = relativePoint(cmd[1], cmd[2]))];
                break;
            case "a":
                yield [
                    "A",
                    cmd[1],
                    cmd[2],
                    cmd[3],
                    cmd[4],
                    cmd[5],
                    (lastPoint = relativePoint(cmd[6], cmd[7])),
                ];
                break;
        }
    }
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
function reflectControlPoint(point, controlPoint) {
    const reflected = createVector();
    scale(reflected, point, 2);
    sub(reflected, reflected, controlPoint);
    return reflected;
}
function* pathFromCommands(commands) {
    let firstPoint = null;
    let lastPoint = null;
    let lastControlPoint = null;
    let previousCommand = "";
    function badSequence() {
        throw new Error("Bad SVG path data sequence.");
    }
    for (const cmd of toAbsoluteCommands(commands)) {
        switch (cmd[0]) {
            case "M":
                lastPoint = firstPoint = cmd[1];
                lastControlPoint = null;
                break;
            case "L":
                if (!lastPoint)
                    badSequence();
                yield ["L", lastPoint, cmd[1]];
                lastPoint = cmd[1];
                lastControlPoint = null;
                break;
            case "C":
                if (!lastPoint)
                    badSequence();
                yield ["C", lastPoint, cmd[1], cmd[2], cmd[3]];
                lastPoint = cmd[3];
                lastControlPoint = cmd[2];
                break;
            case "S":
                if (!lastPoint)
                    badSequence();
                yield [
                    "C",
                    lastPoint,
                    previousCommand === "C" || previousCommand === "S"
                        ? reflectControlPoint(lastPoint, lastControlPoint)
                        : lastPoint,
                    cmd[1],
                    cmd[2],
                ];
                lastPoint = cmd[2];
                lastControlPoint = cmd[1];
                break;
            case "Q":
                if (!lastPoint)
                    badSequence();
                yield ["Q", lastPoint, cmd[1], cmd[2]];
                lastPoint = cmd[2];
                lastControlPoint = cmd[1];
                break;
            case "T":
                if (!lastPoint)
                    badSequence();
                lastControlPoint =
                    previousCommand === "Q" || previousCommand === "T"
                        ? reflectControlPoint(lastPoint, lastControlPoint)
                        : lastPoint;
                yield ["Q", lastPoint, lastControlPoint, cmd[1]];
                lastPoint = cmd[1];
                break;
            case "A":
                if (!lastPoint)
                    badSequence();
                yield [
                    "A",
                    lastPoint,
                    cmd[1],
                    cmd[2],
                    cmd[3],
                    cmd[4],
                    cmd[5],
                    cmd[6],
                ];
                lastPoint = cmd[6];
                lastControlPoint = null;
                break;
            case "Z":
            case "z":
                if (!lastPoint || !firstPoint)
                    badSequence();
                yield ["L", lastPoint, firstPoint];
                lastPoint = firstPoint;
                lastControlPoint = null;
                break;
        }
        previousCommand = cmd[0];
    }
}
function* pathToCommands(segments, eps = 1e-4) {
    let lastPoint = null;
    for (const seg of segments) {
        if (!lastPoint || !vectorsEqual(seg[1], lastPoint, eps)) {
            yield ["M", seg[1]];
        }
        switch (seg[0]) {
            case "L":
                yield ["L", (lastPoint = seg[2])];
                break;
            case "C":
                yield ["C", seg[2], seg[3], (lastPoint = seg[4])];
                break;
            case "Q":
                yield ["Q", seg[2], (lastPoint = seg[3])];
                break;
            case "A":
                yield [
                    "A",
                    seg[2],
                    seg[3],
                    seg[4],
                    seg[5],
                    seg[6],
                    (lastPoint = seg[7]),
                ];
                break;
        }
    }
}

/*
 * SPDX-FileCopyrightText: 2024 Adam Platkevič <rflashster@gmail.com>
 *
 * SPDX-License-Identifier: MIT
 */
const eof = Symbol();
function* commandsFromPathData(d) {
    const reFloat = /(-?\d*(?:\d\.|\.\d|\d)\d*(?:[eE][+\-]?\d+)?)/y;
    const reCmd = /([MLCSQTAZHVmlhvcsqtaz])/y;
    const reBool = /([01])/y;
    const reWS = /\s*,?\s*/y;
    let i = 0;
    function skipWS() {
        reWS.lastIndex = i;
        if (reWS.exec(d) !== null) {
            i = reWS.lastIndex;
        }
    }
    let lastCmd = "M";
    let lastIndexOfZ = -1;
    function getCmd() {
        skipWS();
        if (i > d.length - 1)
            return eof;
        reCmd.lastIndex = i;
        const match = reCmd.exec(d);
        // https://razrfalcon.github.io/notes-on-svg-parsing/path-data.html#implicit-sequential-moveto-commands
        if (!match) {
            switch (lastCmd) {
                case "M":
                    return "L";
                case "m":
                    return "l";
                case "Z":
                case "z":
                    if (i === lastIndexOfZ) {
                        throw new Error(`Invalid path data. Invalid syntax at index ${i}.`);
                    }
                    lastIndexOfZ = i;
                    return lastCmd;
                default:
                    return lastCmd;
            }
        }
        i = reCmd.lastIndex;
        return match[1];
    }
    function getFloat() {
        skipWS();
        reFloat.lastIndex = i;
        const match = reFloat.exec(d);
        if (!match) {
            throw new Error(`Invalid path data. Expected a number at index ${i}.`);
        }
        const value = Number(match[1]);
        if (!Number.isFinite(value)) {
            throw new Error(`Invalid path data. Expected a finite number at index ${i}.`);
        }
        i = reFloat.lastIndex;
        return value;
    }
    function getBool() {
        skipWS();
        reBool.lastIndex = i;
        const match = reBool.exec(d);
        if (!match) {
            throw new Error(`Invalid path data. Expected a flag at index ${i}.`);
        }
        i = reBool.lastIndex;
        return match[1] === "1";
    }
    while (true) {
        const cmd = getCmd();
        switch (cmd) {
            case "M":
                yield [(lastCmd = "M"), [getFloat(), getFloat()]];
                break;
            case "L":
                yield [(lastCmd = "L"), [getFloat(), getFloat()]];
                break;
            case "C":
                yield [
                    (lastCmd = "C"),
                    [getFloat(), getFloat()],
                    [getFloat(), getFloat()],
                    [getFloat(), getFloat()],
                ];
                break;
            case "S":
                yield [
                    (lastCmd = "S"),
                    [getFloat(), getFloat()],
                    [getFloat(), getFloat()],
                ];
                break;
            case "Q":
                yield [
                    (lastCmd = "Q"),
                    [getFloat(), getFloat()],
                    [getFloat(), getFloat()],
                ];
                break;
            case "T":
                yield [(lastCmd = "T"), [getFloat(), getFloat()]];
                break;
            case "A":
                yield [
                    (lastCmd = "A"),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                    getBool(),
                    getBool(),
                    [getFloat(), getFloat()],
                ];
                break;
            case "Z":
            case "z":
                yield [(lastCmd = "Z")];
                break;
            case "H":
                yield [(lastCmd = "H"), getFloat()];
                break;
            case "V":
                yield [(lastCmd = "V"), getFloat()];
                break;
            case "m":
                yield [(lastCmd = "m"), getFloat(), getFloat()];
                break;
            case "l":
                yield [(lastCmd = "l"), getFloat(), getFloat()];
                break;
            case "h":
                yield [(lastCmd = "h"), getFloat()];
                break;
            case "v":
                yield [(lastCmd = "v"), getFloat()];
                break;
            case "c":
                yield [
                    (lastCmd = "c"),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                ];
                break;
            case "s":
                yield [
                    (lastCmd = "s"),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                ];
                break;
            case "q":
                yield [
                    (lastCmd = "q"),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                ];
                break;
            case "t":
                yield [(lastCmd = "t"), getFloat(), getFloat()];
                break;
            case "a":
                yield [
                    (lastCmd = "a"),
                    getFloat(),
                    getFloat(),
                    getFloat(),
                    getBool(),
                    getBool(),
                    getFloat(),
                    getFloat(),
                ];
                break;
            case eof:
                return;
        }
    }
}
function pathFromPathData(d) {
    return [...pathFromCommands(commandsFromPathData(d))];
}
function pathToPathData(path, eps = 1e-4) {
    function mapParam(param) {
        if (isString(param))
            return param;
        if (isNumber(param))
            return param.toFixed(12);
        if (isBoolean(param))
            return param ? "1" : "0";
        return param.map((c) => c.toFixed(12)).join(",");
    }
    return [
        ...map(pathToCommands(path, eps), (cmd) => cmd.map(mapParam).join(" ")),
    ].join(" ");
}

export { FillRule, PathBoolean, PathBooleanOperation, arcSegmentToCubics, commandsFromPathData, pathCubicSegmentSelfIntersection, pathFromCommands, pathFromPathData, pathSegmentBoundingBox, pathSegmentIntersection, pathToCommands, pathToPathData, samplePathSegmentAt };
//# sourceMappingURL=path-bool.js.map
