'use strict';

class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;

        this.projectionMatrix = new Matrix4();
        this.viewMatrix = new Matrix4();
        this.viewProjectionMatrix = new Matrix4();

        this.camera = {
            position: new Vector3(5, 5, 8),
            target: new Vector3(0, 0, 0),
            up: new Vector3(0, 1, 0),
            fov: MathUtils.degToRad(60),
            near: 0.1,
            far: 100,
            orthographic: false,
            orthoSize: 8
        };

        this.light = {
            direction: new Vector3(0.5, 1, 0.8).normalize(),
            ambient: 0.3,
            diffuse: 0.7
        };

        this._vpMatrixDirty = true;
    }

    setSize(width, height) {
        this.width = width;
        this.height = height;
        this.canvas.width = width;
        this.canvas.height = height;
        this._vpMatrixDirty = true;
    }

    setCameraPosition(x, y, z) {
        this.camera.position.set(x, y, z);
        this._vpMatrixDirty = true;
    }

    setCameraTarget(x, y, z) {
        this.camera.target.set(x, y, z);
        this._vpMatrixDirty = true;
    }

    setFOV(degrees) {
        this.camera.fov = MathUtils.degToRad(degrees);
        this._vpMatrixDirty = true;
    }

    setOrthographic(enabled) {
        this.camera.orthographic = enabled;
        this._vpMatrixDirty = true;
    }

    setOrthoSize(size) {
        this.camera.orthoSize = size;
        this._vpMatrixDirty = true;
    }

    updateViewProjection() {
        const aspect = this.width / this.height;

        if (this.camera.orthographic) {
            const halfSize = this.camera.orthoSize / 2;
            this.projectionMatrix.makeOrthographic(
                -halfSize * aspect, halfSize * aspect,
                halfSize, -halfSize,
                this.camera.near, this.camera.far
            );
        } else {
            this.projectionMatrix.makePerspective(
                this.camera.fov, aspect,
                this.camera.near, this.camera.far
            );
        }

        this.viewMatrix.lookAt(this.camera.position, this.camera.target, this.camera.up);
        this.viewProjectionMatrix = this.projectionMatrix.clone().multiply(this.viewMatrix);
        this._vpMatrixDirty = false;
    }

    getViewProjectionMatrix() {
        if (this._vpMatrixDirty) {
            this.updateViewProjection();
        }
        return this.viewProjectionMatrix;
    }

    projectPoint(point) {
        const v = this.getViewProjectionMatrix().transformPoint(point);
        return {
            x: (v.x + 1) * 0.5 * this.width,
            y: (1 - v.y) * 0.5 * this.height,
            z: v.z
        };
    }

    projectVertices(vertices) {
        const mvp = this.getViewProjectionMatrix();
        return vertices.map(v => {
            const p = mvp.transformPoint(v);
            return {
                x: (p.x + 1) * 0.5 * this.width,
                y: (1 - p.y) * 0.5 * this.height,
                z: p.z,
                visible: p.z >= -1 && p.z <= 1
            };
        });
    }

    clear() {
        const ctx = this.ctx;
        const gradient = ctx.createRadialGradient(
            this.width / 2, this.height / 2, 0,
            this.width / 2, this.height / 2, this.width * 0.7
        );
        gradient.addColorStop(0, '#0f172a');
        gradient.addColorStop(1, '#020617');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);
    }

    drawGrid(grid) {
        const ctx = this.ctx;
        const projected = this.projectVertices(grid.transformedVertices);

        ctx.lineWidth = 1;

        for (let i = 0; i < grid.faces.length; i++) {
            const face = grid.faces[i];
            const p0 = projected[face[0]];
            const p1 = projected[face[1]];

            if (!p0.visible || !p1.visible) continue;

            ctx.beginPath();
            ctx.strokeStyle = grid.faceColors[i];
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
        }
    }

    drawAxes(axes) {
        const ctx = this.ctx;
        const projected = this.projectVertices(axes.transformedVertices);

        ctx.lineWidth = 2;

        for (let i = 0; i < axes.faces.length; i++) {
            const face = axes.faces[i];
            const p0 = projected[face[0]];
            const p1 = projected[face[1]];

            ctx.beginPath();
            ctx.strokeStyle = axes.faceColors[i];
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            const arrowSize = 8;
            const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
            ctx.beginPath();
            ctx.fillStyle = axes.faceColors[i];
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(
                p1.x - arrowSize * Math.cos(angle - Math.PI / 6),
                p1.y - arrowSize * Math.sin(angle - Math.PI / 6)
            );
            ctx.lineTo(
                p1.x - arrowSize * Math.cos(angle + Math.PI / 6),
                p1.y - arrowSize * Math.sin(angle + Math.PI / 6)
            );
            ctx.closePath();
            ctx.fill();
        }

        const labels = ['X', 'Y', 'Z'];
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < 3; i++) {
            const p = projected[i * 2 + 1];
            ctx.fillStyle = axes.faceColors[i];
            ctx.fillText(labels[i], p.x + 12, p.y - 8);
        }
    }

    computeLighting(normal, baseColor) {
        const ndotl = Math.max(0, normal.dot(this.light.direction));
        const intensity = this.light.ambient + this.light.diffuse * ndotl;

        let r, g, b;
        if (baseColor.startsWith('#')) {
            r = parseInt(baseColor.slice(1, 3), 16);
            g = parseInt(baseColor.slice(3, 5), 16);
            b = parseInt(baseColor.slice(5, 7), 16);
        } else if (baseColor.startsWith('rgb')) {
            const match = baseColor.match(/\d+/g);
            r = parseInt(match[0]);
            g = parseInt(match[1]);
            b = parseInt(match[2]);
        } else if (baseColor.startsWith('hsl')) {
            return `hsla(${baseColor.slice(4, -1).split(',')[0]}, ${baseColor.split(',')[1]}, ${parseFloat(baseColor.split(',')[2]) * intensity}%, 0.9)`;
        } else {
            return baseColor;
        }

        r = Math.min(255, Math.floor(r * intensity));
        g = Math.min(255, Math.floor(g * intensity));
        b = Math.min(255, Math.floor(b * intensity));

        return `rgb(${r}, ${g}, ${b})`;
    }

    drawMesh(geometry, modelMatrix, options = {}) {
        const ctx = this.ctx;
        const { wireframe = false, showVertices = false } = options;

        geometry.computeTransformedVertices(modelMatrix);
        const projected = this.projectVertices(geometry.transformedVertices);

        const facesWithDepth = [];
        const normals = [];

        for (let i = 0; i < geometry.faces.length; i++) {
            const face = geometry.faces[i];
            if (face.length < 3) continue;

            const v0 = geometry.transformedVertices[face[0]];
            const v1 = geometry.transformedVertices[face[1]];
            const v2 = geometry.transformedVertices[face[2]];
            const edge1 = Vector3.subVectors(v1, v0);
            const edge2 = Vector3.subVectors(v2, v0);
            const normal = Vector3.crossVectors(edge1, edge2).normalize();

            const center = new Vector3();
            for (let j = 0; j < face.length; j++) {
                center.add(geometry.transformedVertices[face[j]]);
            }
            center.divideScalar(face.length);

            const viewDir = Vector3.subVectors(this.camera.position, center).normalize();
            const dot = normal.dot(viewDir);

            if (dot <= 0 && !wireframe) continue;

            let avgZ = 0;
            let allVisible = true;
            for (let j = 0; j < face.length; j++) {
                avgZ += projected[face[j]].z;
                if (!projected[face[j]].visible) allVisible = false;
            }
            avgZ /= face.length;

            facesWithDepth.push({
                index: i,
                depth: avgZ,
                normal: normal,
                visible: allVisible
            });
        }

        facesWithDepth.sort((a, b) => a.depth - b.depth);

        for (const faceData of facesWithDepth) {
            const i = faceData.index;
            const face = geometry.faces[i];
            const normal = faceData.normal;

            if (wireframe) {
                ctx.beginPath();
                ctx.strokeStyle = geometry.faceColors[i] || '#00d4ff';
                ctx.lineWidth = 1.5;
                for (let j = 0; j < face.length; j++) {
                    const p = projected[face[j]];
                    if (j === 0) ctx.moveTo(p.x, p.y);
                    else ctx.lineTo(p.x, p.y);
                }
                ctx.closePath();
                ctx.stroke();
            } else {
                const color = this.computeLighting(normal, geometry.faceColors[i] || '#00d4ff');

                ctx.beginPath();
                ctx.fillStyle = color;
                for (let j = 0; j < face.length; j++) {
                    const p = projected[face[j]];
                    if (j === 0) ctx.moveTo(p.x, p.y);
                    else ctx.lineTo(p.x, p.y);
                }
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }

        if (showVertices) {
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < projected.length; i++) {
                const p = projected[i];
                if (!p.visible) continue;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    drawLines(geometry, color = '#00d4ff') {
        const ctx = this.ctx;
        const projected = this.projectVertices(geometry.transformedVertices);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;

        for (let i = 0; i < geometry.faces.length; i++) {
            const face = geometry.faces[i];
            ctx.beginPath();
            for (let j = 0; j < face.length; j++) {
                const p = projected[face[j]];
                if (j === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();
        }
    }

    render(scene, worldMatrix = null) {
        this.clear();

        if (scene.grid) {
            scene.grid.computeTransformedVertices(new Matrix4());
            this.drawGrid(scene.grid);
        }

        if (scene.axes) {
            scene.axes.computeTransformedVertices(new Matrix4());
            this.drawAxes(scene.axes);
        }

        for (const mesh of scene.meshes) {
            const matrix = worldMatrix
                ? worldMatrix.clone().multiply(mesh.matrix)
                : mesh.matrix;
            this.drawMesh(mesh.geometry, matrix, mesh.options);
        }
    }
}

class Scene {
    constructor() {
        this.meshes = [];
        this.grid = null;
        this.axes = null;
    }

    addMesh(geometry, matrix, options = {}) {
        this.meshes.push({ geometry, matrix, options });
    }

    removeMesh(index) {
        this.meshes.splice(index, 1);
    }

    clearMeshes() {
        this.meshes = [];
    }
}

window.Renderer = Renderer;
window.Scene = Scene;
