'use strict';

class Geometry {
    constructor() {
        this.vertices = [];
        this.faces = [];
        this.faceColors = [];
        this.vertexColors = [];
        this.transformedVertices = [];
        this.name = '';
    }

    computeTransformedVertices(matrix) {
        this.transformedVertices = this.vertices.map(v => matrix.transformPoint(v));
        return this.transformedVertices;
    }

    getFaceNormal(faceIndex) {
        const face = this.faces[faceIndex];
        const v0 = this.transformedVertices[face[0]];
        const v1 = this.transformedVertices[face[1]];
        const v2 = this.transformedVertices[face[2]];
        const edge1 = Vector3.subVectors(v1, v0);
        const edge2 = Vector3.subVectors(v2, v0);
        return Vector3.crossVectors(edge1, edge2).normalize();
    }

    getFaceCenter(faceIndex) {
        const face = this.faces[faceIndex];
        const center = new Vector3();
        for (let i = 0; i < face.length; i++) {
            center.add(this.transformedVertices[face[i]]);
        }
        return center.divideScalar(face.length);
    }

    clone() {
        const g = new Geometry();
        g.vertices = this.vertices.map(v => v.clone());
        g.faces = this.faces.map(f => [...f]);
        g.faceColors = [...this.faceColors];
        g.name = this.name;
        return g;
    }
}

function createCube(size = 1) {
    const geo = new Geometry();
    geo.name = '立方体';
    const s = size / 2;

    geo.vertices = [
        new Vector3(-s, -s, s),
        new Vector3(s, -s, s),
        new Vector3(s, s, s),
        new Vector3(-s, s, s),
        new Vector3(-s, -s, -s),
        new Vector3(s, -s, -s),
        new Vector3(s, s, -s),
        new Vector3(-s, s, -s),
    ];

    geo.faces = [
        [0, 1, 2, 3],
        [5, 4, 7, 6],
        [4, 0, 3, 7],
        [1, 5, 6, 2],
        [3, 2, 6, 7],
        [4, 5, 1, 0],
    ];

    geo.faceColors = [
        '#00d4ff',
        '#ff6b6b',
        '#4ecdc4',
        '#ffe66d',
        '#a78bfa',
        '#f472b6',
    ];

    return geo;
}

function createSphere(radius = 0.8, segments = 16, rings = 12) {
    const geo = new Geometry();
    geo.name = '球体';

    for (let y = 0; y <= rings; y++) {
        const phi = (y / rings) * Math.PI;
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);

        for (let x = 0; x <= segments; x++) {
            const theta = (x / segments) * Math.PI * 2;
            const sinTheta = Math.sin(theta);
            const cosTheta = Math.cos(theta);

            const vx = radius * sinPhi * cosTheta;
            const vy = radius * cosPhi;
            const vz = radius * sinPhi * sinTheta;

            geo.vertices.push(new Vector3(vx, vy, vz));
        }
    }

    for (let y = 0; y < rings; y++) {
        for (let x = 0; x < segments; x++) {
            const i = y * (segments + 1) + x;
            const i1 = i + 1;
            const i2 = i + segments + 1;
            const i3 = i2 + 1;

            geo.faces.push([i, i2, i3, i1]);

            const hue = (x / segments) * 360;
            const lightness = 50 + (y / rings - 0.5) * 30;
            geo.faceColors.push(`hsl(${hue}, 70%, ${lightness}%)`);
        }
    }

    return geo;
}

function createCone(radius = 0.8, height = 1.6, segments = 24) {
    const geo = new Geometry();
    geo.name = '圆锥体';

    const halfHeight = height / 2;
    geo.vertices.push(new Vector3(0, halfHeight, 0));

    for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        const x = radius * Math.cos(angle);
        const z = radius * Math.sin(angle);
        geo.vertices.push(new Vector3(x, -halfHeight, z));
    }

    for (let i = 1; i <= segments; i++) {
        geo.faces.push([0, i, i + 1]);
        const hue = (i / segments) * 360;
        geo.faceColors.push(`hsl(${hue}, 65%, 55%)`);
    }

    const bottomFace = [];
    for (let i = segments; i >= 1; i--) {
        bottomFace.push(i);
    }
    geo.faces.push(bottomFace);
    geo.faceColors.push('#8b5cf6');

    return geo;
}

function createGrid(size = 10, divisions = 10) {
    const geo = new Geometry();
    geo.name = '网格';

    const step = size / divisions;
    const half = size / 2;

    for (let i = 0; i <= divisions; i++) {
        const pos = -half + i * step;
        geo.vertices.push(new Vector3(pos, 0, -half));
        geo.vertices.push(new Vector3(pos, 0, half));
        geo.vertices.push(new Vector3(-half, 0, pos));
        geo.vertices.push(new Vector3(half, 0, pos));
    }

    for (let i = 0; i < geo.vertices.length / 2; i++) {
        geo.faces.push([i * 2, i * 2 + 1]);
        geo.faceColors.push('rgba(0, 212, 255, 0.2)');
    }

    return geo;
}

function createAxes(size = 1.5) {
    const geo = new Geometry();
    geo.name = '坐标轴';

    geo.vertices.push(new Vector3(0, 0, 0));
    geo.vertices.push(new Vector3(size, 0, 0));
    geo.vertices.push(new Vector3(0, 0, 0));
    geo.vertices.push(new Vector3(0, size, 0));
    geo.vertices.push(new Vector3(0, 0, 0));
    geo.vertices.push(new Vector3(0, 0, size));

    geo.faces.push([0, 1]);
    geo.faceColors.push('#ef4444');
    geo.faces.push([2, 3]);
    geo.faceColors.push('#22c55e');
    geo.faces.push([4, 5]);
    geo.faceColors.push('#3b82f6');

    return geo;
}

window.Geometry = Geometry;
window.createCube = createCube;
window.createSphere = createSphere;
window.createCone = createCone;
window.createGrid = createGrid;
window.createAxes = createAxes;
