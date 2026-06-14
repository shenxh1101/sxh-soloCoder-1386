'use strict';

class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
    }

    copy(v) {
        this.x = v.x;
        this.y = v.y;
        this.z = v.z;
        return this;
    }

    clone() {
        return new Vector3(this.x, this.y, this.z);
    }

    add(v) {
        this.x += v.x;
        this.y += v.y;
        this.z += v.z;
        return this;
    }

    sub(v) {
        this.x -= v.x;
        this.y -= v.y;
        this.z -= v.z;
        return this;
    }

    multiplyScalar(s) {
        this.x *= s;
        this.y *= s;
        this.z *= s;
        return this;
    }

    divideScalar(s) {
        return this.multiplyScalar(1 / s);
    }

    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    cross(v) {
        const x = this.x, y = this.y, z = this.z;
        this.x = y * v.z - z * v.y;
        this.y = z * v.x - x * v.z;
        this.z = x * v.y - y * v.x;
        return this;
    }

    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }

    lengthSq() {
        return this.x * this.x + this.y * this.y + this.z * this.z;
    }

    normalize() {
        return this.divideScalar(this.length() || 1);
    }

    distanceTo(v) {
        return Math.sqrt(this.distanceToSquared(v));
    }

    distanceToSquared(v) {
        const dx = this.x - v.x;
        const dy = this.y - v.y;
        const dz = this.z - v.z;
        return dx * dx + dy * dy + dz * dz;
    }

    negate() {
        this.x = -this.x;
        this.y = -this.y;
        this.z = -this.z;
        return this;
    }

    lerp(v, t) {
        this.x += (v.x - this.x) * t;
        this.y += (v.y - this.y) * t;
        this.z += (v.z - this.z) * t;
        return this;
    }

    toArray() {
        return [this.x, this.y, this.z];
    }

    fromArray(arr) {
        this.x = arr[0];
        this.y = arr[1];
        this.z = arr[2];
        return this;
    }

    equals(v) {
        return this.x === v.x && this.y === v.y && this.z === v.z;
    }

    static addVectors(a, b) {
        return new Vector3(a.x + b.x, a.y + b.y, a.z + b.z);
    }

    static subVectors(a, b) {
        return new Vector3(a.x - b.x, a.y - b.y, a.z - b.z);
    }

    static crossVectors(a, b) {
        return new Vector3(
            a.y * b.z - a.z * b.y,
            a.z * b.x - a.x * b.z,
            a.x * b.y - a.y * b.x
        );
    }

    static dotVectors(a, b) {
        return a.x * b.x + a.y * b.y + a.z * b.z;
    }

    static lerpVectors(a, b, t) {
        return new Vector3(
            a.x + (b.x - a.x) * t,
            a.y + (b.y - a.y) * t,
            a.z + (b.z - a.z) * t
        );
    }
}

class Matrix4 {
    constructor() {
        this.elements = new Float32Array(16);
        this.identity();
    }

    identity() {
        const te = this.elements;
        te[0] = 1; te[4] = 0; te[8] = 0; te[12] = 0;
        te[1] = 0; te[5] = 1; te[9] = 0; te[13] = 0;
        te[2] = 0; te[6] = 0; te[10] = 1; te[14] = 0;
        te[3] = 0; te[7] = 0; te[11] = 0; te[15] = 1;
        return this;
    }

    set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
        const te = this.elements;
        te[0] = n11; te[4] = n12; te[8] = n13; te[12] = n14;
        te[1] = n21; te[5] = n22; te[9] = n23; te[13] = n24;
        te[2] = n31; te[6] = n32; te[10] = n33; te[14] = n34;
        te[3] = n41; te[7] = n42; te[11] = n43; te[15] = n44;
        return this;
    }

    copy(m) {
        const te = this.elements;
        const me = m.elements;
        for (let i = 0; i < 16; i++) {
            te[i] = me[i];
        }
        return this;
    }

    clone() {
        const m = new Matrix4();
        m.copy(this);
        return m;
    }

    multiply(m) {
        return this.multiplyMatrices(this, m);
    }

    premultiply(m) {
        return this.multiplyMatrices(m, this);
    }

    multiplyMatrices(a, b) {
        const ae = a.elements;
        const be = b.elements;
        const te = this.elements;

        const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
        const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
        const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
        const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];

        const b11 = be[0], b12 = be[4], b13 = be[8], b14 = be[12];
        const b21 = be[1], b22 = be[5], b23 = be[9], b24 = be[13];
        const b31 = be[2], b32 = be[6], b33 = be[10], b34 = be[14];
        const b41 = be[3], b42 = be[7], b43 = be[11], b44 = be[15];

        te[0] = a11 * b11 + a12 * b21 + a13 * b31 + a14 * b41;
        te[4] = a11 * b12 + a12 * b22 + a13 * b32 + a14 * b42;
        te[8] = a11 * b13 + a12 * b23 + a13 * b33 + a14 * b43;
        te[12] = a11 * b14 + a12 * b24 + a13 * b34 + a14 * b44;

        te[1] = a21 * b11 + a22 * b21 + a23 * b31 + a24 * b41;
        te[5] = a21 * b12 + a22 * b22 + a23 * b32 + a24 * b42;
        te[9] = a21 * b13 + a22 * b23 + a23 * b33 + a24 * b43;
        te[13] = a21 * b14 + a22 * b24 + a23 * b34 + a24 * b44;

        te[2] = a31 * b11 + a32 * b21 + a33 * b31 + a34 * b41;
        te[6] = a31 * b12 + a32 * b22 + a33 * b32 + a34 * b42;
        te[10] = a31 * b13 + a32 * b23 + a33 * b33 + a34 * b43;
        te[14] = a31 * b14 + a32 * b24 + a33 * b34 + a34 * b44;

        te[3] = a41 * b11 + a42 * b21 + a43 * b31 + a44 * b41;
        te[7] = a41 * b12 + a42 * b22 + a43 * b32 + a44 * b42;
        te[11] = a41 * b13 + a42 * b23 + a43 * b33 + a44 * b43;
        te[15] = a41 * b14 + a42 * b24 + a43 * b34 + a44 * b44;

        return this;
    }

    translate(x, y, z) {
        const m = new Matrix4();
        m.makeTranslation(x, y, z);
        return this.multiply(m);
    }

    makeTranslation(x, y, z) {
        this.set(
            1, 0, 0, x,
            0, 1, 0, y,
            0, 0, 1, z,
            0, 0, 0, 1
        );
        return this;
    }

    rotateX(angle) {
        const m = new Matrix4();
        m.makeRotationX(angle);
        return this.multiply(m);
    }

    makeRotationX(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        this.set(
            1, 0, 0, 0,
            0, c, -s, 0,
            0, s, c, 0,
            0, 0, 0, 1
        );
        return this;
    }

    rotateY(angle) {
        const m = new Matrix4();
        m.makeRotationY(angle);
        return this.multiply(m);
    }

    makeRotationY(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        this.set(
            c, 0, s, 0,
            0, 1, 0, 0,
            -s, 0, c, 0,
            0, 0, 0, 1
        );
        return this;
    }

    rotateZ(angle) {
        const m = new Matrix4();
        m.makeRotationZ(angle);
        return this.multiply(m);
    }

    makeRotationZ(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        this.set(
            c, -s, 0, 0,
            s, c, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        );
        return this;
    }

    scale(x, y, z) {
        const m = new Matrix4();
        m.makeScale(x, y, z);
        return this.multiply(m);
    }

    makeScale(x, y, z) {
        this.set(
            x, 0, 0, 0,
            0, y, 0, 0,
            0, 0, z, 0,
            0, 0, 0, 1
        );
        return this;
    }

    determinant() {
        const te = this.elements;
        const a11 = te[0], a12 = te[4], a13 = te[8], a14 = te[12];
        const a21 = te[1], a22 = te[5], a23 = te[9], a24 = te[13];
        const a31 = te[2], a32 = te[6], a33 = te[10], a34 = te[14];
        const a41 = te[3], a42 = te[7], a43 = te[11], a44 = te[15];

        return (
            a41 * (+a14 * a23 * a32 - a13 * a24 * a32 - a14 * a22 * a33 + a12 * a24 * a33 + a13 * a22 * a34 - a12 * a23 * a34) +
            a42 * (-a14 * a23 * a31 + a13 * a24 * a31 + a14 * a21 * a33 - a11 * a24 * a33 - a13 * a21 * a34 + a11 * a23 * a34) +
            a43 * (+a14 * a22 * a31 - a12 * a24 * a31 - a14 * a21 * a32 + a11 * a24 * a32 + a12 * a21 * a34 - a11 * a22 * a34) +
            a44 * (-a13 * a22 * a31 + a12 * a23 * a31 + a13 * a21 * a32 - a11 * a23 * a32 - a12 * a21 * a33 + a11 * a22 * a33)
        );
    }

    transpose() {
        const te = this.elements;
        let tmp;
        tmp = te[1]; te[1] = te[4]; te[4] = tmp;
        tmp = te[2]; te[2] = te[8]; te[8] = tmp;
        tmp = te[3]; te[3] = te[12]; te[12] = tmp;
        tmp = te[6]; te[6] = te[9]; te[9] = tmp;
        tmp = te[7]; te[7] = te[13]; te[13] = tmp;
        tmp = te[11]; te[11] = te[14]; te[14] = tmp;
        return this;
    }

    getInverse(m) {
        const me = m.elements;
        const te = this.elements;

        const a11 = me[0], a12 = me[4], a13 = me[8], a14 = me[12];
        const a21 = me[1], a22 = me[5], a23 = me[9], a24 = me[13];
        const a31 = me[2], a32 = me[6], a33 = me[10], a34 = me[14];
        const a41 = me[3], a42 = me[7], a43 = me[11], a44 = me[15];

        const det = m.determinant();
        if (det === 0) return this.identity();

        const detInv = 1 / det;

        te[0] = detInv * (a22 * (a33 * a44 - a34 * a43) - a23 * (a32 * a44 - a34 * a42) + a24 * (a32 * a43 - a33 * a42));
        te[4] = detInv * -(a12 * (a33 * a44 - a34 * a43) - a13 * (a32 * a44 - a34 * a42) + a14 * (a32 * a43 - a33 * a42));
        te[8] = detInv * (a12 * (a23 * a44 - a24 * a43) - a13 * (a22 * a44 - a24 * a42) + a14 * (a22 * a43 - a23 * a42));
        te[12] = detInv * -(a12 * (a23 * a34 - a24 * a33) - a13 * (a22 * a34 - a24 * a32) + a14 * (a22 * a33 - a23 * a32));

        te[1] = detInv * -(a21 * (a33 * a44 - a34 * a43) - a23 * (a31 * a44 - a34 * a41) + a24 * (a31 * a43 - a33 * a41));
        te[5] = detInv * (a11 * (a33 * a44 - a34 * a43) - a13 * (a31 * a44 - a34 * a41) + a14 * (a31 * a43 - a33 * a41));
        te[9] = detInv * -(a11 * (a23 * a44 - a24 * a43) - a13 * (a21 * a44 - a24 * a41) + a14 * (a21 * a43 - a23 * a41));
        te[13] = detInv * (a11 * (a23 * a34 - a24 * a33) - a13 * (a21 * a34 - a24 * a32) + a14 * (a21 * a33 - a23 * a31));

        te[2] = detInv * (a21 * (a32 * a44 - a34 * a42) - a22 * (a31 * a44 - a34 * a41) + a24 * (a31 * a42 - a32 * a41));
        te[6] = detInv * -(a11 * (a32 * a44 - a34 * a42) - a12 * (a31 * a44 - a34 * a41) + a14 * (a31 * a42 - a32 * a41));
        te[10] = detInv * (a11 * (a22 * a44 - a24 * a42) - a12 * (a21 * a44 - a24 * a41) + a14 * (a21 * a42 - a22 * a41));
        te[14] = detInv * -(a11 * (a22 * a34 - a24 * a32) - a12 * (a21 * a34 - a24 * a31) + a14 * (a21 * a32 - a22 * a31));

        te[3] = detInv * -(a21 * (a32 * a43 - a33 * a42) - a22 * (a31 * a43 - a33 * a41) + a23 * (a31 * a42 - a32 * a41));
        te[7] = detInv * (a11 * (a32 * a43 - a33 * a42) - a12 * (a31 * a43 - a33 * a41) + a13 * (a31 * a42 - a32 * a41));
        te[11] = detInv * -(a11 * (a22 * a43 - a23 * a42) - a12 * (a21 * a43 - a23 * a41) + a13 * (a21 * a42 - a22 * a41));
        te[15] = detInv * (a11 * (a22 * a33 - a23 * a32) - a12 * (a21 * a33 - a23 * a31) + a13 * (a21 * a32 - a22 * a31));

        return this;
    }

    makePerspective(fov, aspect, near, far) {
        const f = 1.0 / Math.tan(fov / 2);
        const nf = 1 / (near - far);
        this.set(
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (far + near) * nf, 2 * far * near * nf,
            0, 0, -1, 0
        );
        return this;
    }

    makeOrthographic(left, right, top, bottom, near, far) {
        const te = this.elements;
        const w = 1 / (right - left);
        const h = 1 / (top - bottom);
        const p = 1 / (far - near);

        const x = (right + left) * w;
        const y = (top + bottom) * h;
        const z = (far + near) * p;

        te[0] = 2 * w; te[4] = 0; te[8] = 0; te[12] = -x;
        te[1] = 0; te[5] = 2 * h; te[9] = 0; te[13] = -y;
        te[2] = 0; te[6] = 0; te[10] = -2 * p; te[14] = -z;
        te[3] = 0; te[7] = 0; te[11] = 0; te[15] = 1;

        return this;
    }

    lookAt(eye, target, up) {
        const te = this.elements;
        const z = Vector3.subVectors(eye, target).normalize();
        const x = Vector3.crossVectors(up, z).normalize();
        const y = Vector3.crossVectors(z, x).normalize();

        te[0] = x.x; te[4] = x.y; te[8] = x.z; te[12] = -x.dot(eye);
        te[1] = y.x; te[5] = y.y; te[9] = y.z; te[13] = -y.dot(eye);
        te[2] = z.x; te[6] = z.y; te[10] = z.z; te[14] = -z.dot(eye);
        te[3] = 0; te[7] = 0; te[11] = 0; te[15] = 1;

        return this;
    }

    transformPoint(v) {
        const e = this.elements;
        const x = v.x, y = v.y, z = v.z;
        const w = e[3] * x + e[7] * y + e[11] * z + e[15];
        return new Vector3(
            (e[0] * x + e[4] * y + e[8] * z + e[12]) / w,
            (e[1] * x + e[5] * y + e[9] * z + e[13]) / w,
            (e[2] * x + e[6] * y + e[10] * z + e[14]) / w
        );
    }

    transformVector(v) {
        const e = this.elements;
        const x = v.x, y = v.y, z = v.z;
        return new Vector3(
            e[0] * x + e[4] * y + e[8] * z,
            e[1] * x + e[5] * y + e[9] * z,
            e[2] * x + e[6] * y + e[10] * z
        );
    }

    getTranslation() {
        const e = this.elements;
        return new Vector3(e[12], e[13], e[14]);
    }

    getScale() {
        const e = this.elements;
        const sx = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
        const sy = Math.sqrt(e[4] * e[4] + e[5] * e[5] + e[6] * e[6]);
        const sz = Math.sqrt(e[8] * e[8] + e[9] * e[9] + e[10] * e[10]);
        return new Vector3(sx, sy, sz);
    }

    fromArray(arr) {
        const te = this.elements;
        for (let i = 0; i < 16; i++) {
            te[i] = arr[i];
        }
        return this;
    }

    toArray() {
        return Array.from(this.elements);
    }

    getRow(row) {
        const e = this.elements;
        return [e[row], e[row + 4], e[row + 8], e[row + 12]];
    }

    getCol(col) {
        const e = this.elements;
        const start = col * 4;
        return [e[start], e[start + 1], e[start + 2], e[start + 3]];
    }

    equals(m) {
        const ae = this.elements;
        const be = m.elements;
        for (let i = 0; i < 16; i++) {
            if (ae[i] !== be[i]) return false;
        }
        return true;
    }

    static multiplyArray(a, b) {
        const result = new Float32Array(16);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                let sum = 0;
                for (let k = 0; k < 4; k++) {
                    sum += a[i + k * 4] * b[k + j * 4];
                }
                result[i + j * 4] = sum;
            }
        }
        return result;
    }
}

const MathUtils = {
    DEG2RAD: Math.PI / 180,
    RAD2DEG: 180 / Math.PI,

    degToRad(deg) {
        return deg * this.DEG2RAD;
    },

    radToDeg(rad) {
        return rad * this.RAD2DEG;
    },

    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },

    lerp(a, b, t) {
        return a + (b - a) * t;
    },

    formatNumber(n, decimals = 4) {
        if (Math.abs(n) < 0.0001 && n !== 0) return n.toExponential(2);
        return Number(n.toFixed(decimals)).toString();
    }
};

window.Vector3 = Vector3;
window.Matrix4 = Matrix4;
window.MathUtils = MathUtils;
