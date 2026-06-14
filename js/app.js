'use strict';

class App {
    constructor() {
        this.canvas = null;
        this.renderer = null;
        this.scene = null;
        this.modelMatrix = null;
        this.history = null;
        this.stepDemo = null;
        this.ui = null;
        this.selectedModel = 'all';
        
        this.cameraAngleX = 0.5;
        this.cameraAngleY = 0.8;
        this.cameraDistance = 12;
        this.cameraTarget = new Vector3(0, 0, 0);
        this.cameraPanX = 0;
        this.cameraPanY = 0;

        this._matrixDirty = true;
        this._animationId = null;
    }

    init() {
        this.canvas = document.getElementById('main-canvas');
        this.resizeCanvas();

        this.renderer = new Renderer(this.canvas);
        this.scene = new Scene();
        this.modelMatrix = new Matrix4();
        this.history = new HistoryManager();
        this.stepDemo = new StepDemonstration();
        this.ui = new UIController(this);

        this.history.reset(this.modelMatrix);
        this.stepDemo.setInitialMatrix(new Matrix4());
        this.stepDemo.loadPreset('rotate_then_translate');

        this.initScene();
        this.ui.init();

        this.stepDemo.onStepChange = (data) => {
            if (this.stepDemo.isActive) {
                this.modelMatrix = data.matrix.clone();
                this._matrixDirty = true;
                this.ui.updateStepUI(data);
                this.updateMatrixInputs();
                this.updateVertexDisplay();
            }
        };

        window.addEventListener('resize', () => this.resizeCanvas());

        this.updateUI();
        this.startAnimation();
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        
        if (this.renderer) {
            this.renderer.setSize(this.canvas.width, this.canvas.height);
            this._matrixDirty = true;
        }
    }

    initScene() {
        const cube = createCube(1);
        const cubeMatrix = new Matrix4().makeTranslation(-2, 0, 0);

        const sphere = createSphere(0.7, 16, 12);
        const sphereMatrix = new Matrix4().makeTranslation(2, 0, 0);

        const cone = createCone(0.7, 1.4, 24);
        const coneMatrix = new Matrix4().makeTranslation(0, 0, 0);

        this.scene.addMesh(cube, cubeMatrix, { name: 'cube' });
        this.scene.addMesh(sphere, sphereMatrix, { name: 'sphere' });
        this.scene.addMesh(cone, coneMatrix, { name: 'cone' });

        this.scene.grid = createGrid(10, 10);
        this.scene.axes = createAxes(2);

        this.updateCameraPosition();
    }

    updateCameraPosition() {
        const x = this.cameraTarget.x + this.cameraPanX + 
                  Math.sin(this.cameraAngleX) * Math.cos(this.cameraAngleY) * this.cameraDistance;
        const y = this.cameraTarget.y + this.cameraPanY + 
                  Math.sin(this.cameraAngleY) * this.cameraDistance;
        const z = this.cameraTarget.z + 
                  Math.cos(this.cameraAngleX) * Math.cos(this.cameraAngleY) * this.cameraDistance;

        this.renderer.setCameraPosition(x, y, z);
        this.renderer.setCameraTarget(this.cameraTarget.x + this.cameraPanX, 
                                       this.cameraTarget.y + this.cameraPanY, 
                                       this.cameraTarget.z);
    }

    rotateCamera(dx, dy) {
        this.cameraAngleX -= dx * 0.01;
        this.cameraAngleY += dy * 0.01;
        this.cameraAngleY = MathUtils.clamp(this.cameraAngleY, -Math.PI / 2 + 0.1, Math.PI / 2 - 0.1);
        this.updateCameraPosition();
    }

    panCamera(dx, dy) {
        const panSpeed = 0.01 * this.cameraDistance / 10;
        const right = new Vector3(
            Math.cos(this.cameraAngleX),
            0,
            -Math.sin(this.cameraAngleX)
        );
        const up = new Vector3(0, 1, 0);
        
        this.cameraPanX -= right.x * dx * panSpeed;
        this.cameraPanY += dy * panSpeed;
        
        this.updateCameraPosition();
    }

    zoomCamera(factor) {
        this.cameraDistance *= factor;
        this.cameraDistance = MathUtils.clamp(this.cameraDistance, 3, 30);
        
        document.getElementById('distance-slider').value = this.cameraDistance;
        document.getElementById('distance-value').textContent = this.cameraDistance.toFixed(1);
        
        this.updateCameraPosition();
    }

    setCameraDistance(distance) {
        this.cameraDistance = distance;
        this.updateCameraPosition();
    }

    setFOV(fov) {
        this.renderer.setFOV(fov);
    }

    setProjection(type) {
        this.renderer.setOrthographic(type === 'orthographic');
    }

    setViewPreset(view) {
        switch (view) {
            case 'front':
                this.cameraAngleX = 0;
                this.cameraAngleY = 0;
                break;
            case 'side':
                this.cameraAngleX = Math.PI / 2;
                this.cameraAngleY = 0;
                break;
            case 'top':
                this.cameraAngleX = 0;
                this.cameraAngleY = Math.PI / 2 - 0.01;
                break;
            case 'iso':
                this.cameraAngleX = Math.PI / 4;
                this.cameraAngleY = Math.PI / 6;
                break;
        }
        this.updateCameraPosition();
    }

    setMatrixElement(row, col, value) {
        this.modelMatrix.elements[row + col * 4] = value;
        this._matrixDirty = true;
        
        this.history.push(this.modelMatrix, '编辑矩阵元素');
        this.updateUI();
    }

    applyTranslation(tx, ty, tz) {
        this.modelMatrix.translate(tx, ty, tz);
        this._matrixDirty = true;
        this.history.push(this.modelMatrix, `平移 (${tx}, ${ty}, ${tz})`);
        this.updateUI();
    }

    applyRotationX(angle) {
        this.modelMatrix.rotateX(angle);
        this._matrixDirty = true;
        const deg = MathUtils.radToDeg(angle).toFixed(1);
        this.history.push(this.modelMatrix, `绕X轴旋转 ${deg}°`);
        this.updateUI();
    }

    applyRotationY(angle) {
        this.modelMatrix.rotateY(angle);
        this._matrixDirty = true;
        const deg = MathUtils.radToDeg(angle).toFixed(1);
        this.history.push(this.modelMatrix, `绕Y轴旋转 ${deg}°`);
        this.updateUI();
    }

    applyRotationZ(angle) {
        this.modelMatrix.rotateZ(angle);
        this._matrixDirty = true;
        const deg = MathUtils.radToDeg(angle).toFixed(1);
        this.history.push(this.modelMatrix, `绕Z轴旋转 ${deg}°`);
        this.updateUI();
    }

    applyScale(sx, sy, sz) {
        this.modelMatrix.scale(sx, sy, sz);
        this._matrixDirty = true;
        this.history.push(this.modelMatrix, `缩放 (${sx}, ${sy}, ${sz})`);
        this.updateUI();
    }

    reset() {
        this.modelMatrix.identity();
        this._matrixDirty = true;
        this.history.reset(this.modelMatrix);
        this.cameraPanX = 0;
        this.cameraPanY = 0;
        this.updateCameraPosition();
        this.updateUI();
    }

    undo() {
        if (this.history.canUndo()) {
            const matrix = this.history.undo();
            if (matrix) {
                this.modelMatrix = matrix;
                this._matrixDirty = true;
                this.updateUI();
            }
        }
    }

    redo() {
        if (this.history.canRedo()) {
            const matrix = this.history.redo();
            if (matrix) {
                this.modelMatrix = matrix;
                this._matrixDirty = true;
                this.updateUI();
            }
        }
    }

    goToHistoryState(index) {
        while (this.history.getHistoryCount() - 1 > index) {
            this.history.undo();
        }
        while (this.history.getHistoryCount() - 1 < index) {
            this.history.redo();
        }
        const matrix = this.history.getCurrent();
        if (matrix) {
            this.modelMatrix = matrix;
            this._matrixDirty = true;
            this.updateUI();
        }
    }

    loadStepPreset(preset) {
        this.stepDemo.setInitialMatrix(new Matrix4());
        this.stepDemo.clearSteps();
        this.stepDemo.loadPreset(preset);
        this.stepDemo.start();
        this.updateUI();
    }

    addCurrentAsStep() {
        const transformMatrix = new Matrix4();
        const invInitial = new Matrix4().getInverse(this.stepDemo.initialMatrix);
        transformMatrix.multiplyMatrices(this.modelMatrix, invInitial);
        
        this.stepDemo.addMatrixStep(transformMatrix, `步骤 ${this.stepDemo.getStepCount() + 1}`);
        this.stepDemo.goToEnd();
        this.ui.showToast('已添加步骤');
    }

    setSelectedModel(model) {
        this.selectedModel = model;
        this._matrixDirty = true;
    }

    getSelectedVertices() {
        const vertices = [];
        
        if (this.selectedModel === 'all') {
            for (const mesh of this.scene.meshes) {
                const transformed = mesh.geometry.vertices.map(v => 
                    this.modelMatrix.clone().multiply(mesh.matrix).transformPoint(v)
                );
                vertices.push(...transformed);
            }
        } else {
            const mesh = this.scene.meshes.find(m => m.options && m.options.name === this.selectedModel);
            if (mesh) {
                const worldMatrix = this.modelMatrix.clone().multiply(mesh.matrix);
                mesh.geometry.computeTransformedVertices(worldMatrix);
                return mesh.geometry.transformedVertices;
            }
        }
        
        return vertices;
    }

    exportJSON() {
        const data = {
            version: '1.0',
            matrix: this.modelMatrix.toArray(),
            camera: {
                angleX: this.cameraAngleX,
                angleY: this.cameraAngleY,
                distance: this.cameraDistance,
                target: this.cameraTarget.toArray(),
                panX: this.cameraPanX,
                panY: this.cameraPanY,
                fov: MathUtils.radToDeg(this.renderer.camera.fov),
                orthographic: this.renderer.camera.orthographic,
                orthoSize: this.renderer.camera.orthoSize
            },
            timestamp: new Date().toISOString()
        };
        
        const json = JSON.stringify(data, null, 2);
        this.ui.showModal('导出 JSON 矩阵', json);
    }

    exportOpenGL() {
        const m = this.modelMatrix.elements;
        const glMatrix = [
            m[0], m[4], m[8], m[12],
            m[1], m[5], m[9], m[13],
            m[2], m[6], m[10], m[14]
        ];
        
        let code = '// OpenGL 3x4 模型矩阵 (列主序)\n';
        code += '// 适用于 glLoadMatrixf / glMultMatrixf 或 shader uniform\n\n';
        code += 'const GLfloat modelMatrix[12] = {\n';
        code += `    ${glMatrix[0].toFixed(6)}f, ${glMatrix[1].toFixed(6)}f, ${glMatrix[2].toFixed(6)}f, ${glMatrix[3].toFixed(6)}f,\n`;
        code += `    ${glMatrix[4].toFixed(6)}f, ${glMatrix[5].toFixed(6)}f, ${glMatrix[6].toFixed(6)}f, ${glMatrix[7].toFixed(6)}f,\n`;
        code += `    ${glMatrix[8].toFixed(6)}f, ${glMatrix[9].toFixed(6)}f, ${glMatrix[10].toFixed(6)}f, ${glMatrix[11].toFixed(6)}f\n`;
        code += '};\n';
        
        this.ui.showModal('导出 OpenGL 3x4 矩阵', code);
    }

    importJSON(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.matrix && data.matrix.length === 16) {
                    const prevMatrix = this.modelMatrix.clone();
                    
                    this.modelMatrix.fromArray(data.matrix);
                    this._matrixDirty = true;
                    
                    if (data.camera) {
                        if (data.camera.angleX !== undefined) this.cameraAngleX = data.camera.angleX;
                        if (data.camera.angleY !== undefined) this.cameraAngleY = data.camera.angleY;
                        if (data.camera.distance !== undefined) {
                            this.cameraDistance = data.camera.distance;
                            document.getElementById('distance-slider').value = this.cameraDistance;
                            document.getElementById('distance-value').textContent = this.cameraDistance.toFixed(1);
                        }
                        if (data.camera.target) this.cameraTarget.fromArray(data.camera.target);
                        if (data.camera.panX !== undefined) this.cameraPanX = data.camera.panX;
                        if (data.camera.panY !== undefined) this.cameraPanY = data.camera.panY;
                        if (data.camera.fov !== undefined) {
                            const fovDeg = data.camera.fov;
                            this.setFOV(fovDeg);
                            document.getElementById('fov-slider').value = fovDeg;
                            document.getElementById('fov-value').textContent = fovDeg + '°';
                        }
                        if (data.camera.orthographic !== undefined) {
                            const isOrtho = data.camera.orthographic;
                            this.setProjection(isOrtho ? 'orthographic' : 'perspective');
                            document.querySelectorAll('.toggle-btn').forEach(b => {
                                b.classList.toggle('active', 
                                    (isOrtho && b.dataset.projection === 'orthographic') ||
                                    (!isOrtho && b.dataset.projection === 'perspective')
                                );
                            });
                            document.getElementById('projection-badge').textContent = 
                                isOrtho ? '正交投影' : '透视投影';
                        }
                        if (data.camera.orthoSize !== undefined) {
                            this.renderer.setOrthoSize(data.camera.orthoSize);
                        }
                        this._matrixDirty = true;
                        this.updateCameraPosition();
                    }
                    
                    this.history.push(this.modelMatrix, '从文件导入');
                    
                    this.updateUI();
                    this.ui.showToast('矩阵和相机导入成功', 'success');
                } else {
                    this.ui.showToast('无效的矩阵数据', 'error');
                }
            } catch (err) {
                this.ui.showToast('文件解析失败: ' + err.message, 'error');
            }
        };
        reader.readAsText(file);
    }

    updateMatrixInputs() {
        this.ui.updateMatrixInputs(this.modelMatrix);
    }

    updateVertexDisplay() {
        const vertices = this.getSelectedVertices();
        this.ui.updateVertexList(vertices);
    }

    updateUI() {
        this.ui.updateMatrixInputs(this.modelMatrix);
        this.ui.updateUndoRedoButtons(this.history.canUndo(), this.history.canRedo());
        this.ui.updateHistoryList(
            this.history.getUndoDescriptions(), 
            this.history.getHistoryCount() - 1
        );

        const vertices = this.getSelectedVertices();
        this.ui.updateVertexList(vertices);
    }

    render() {
        for (const mesh of this.scene.meshes) {
            const worldMatrix = this.modelMatrix.clone().multiply(mesh.matrix);
            mesh.geometry.computeTransformedVertices(worldMatrix);
        }

        this.renderer.render(this.scene);

        if (this._matrixDirty) {
            this._matrixDirty = false;
            this.updateUI();
        }
    }

    startAnimation() {
        const animate = () => {
            this.render();
            this._animationId = requestAnimationFrame(animate);
        };
        animate();
    }

    stopAnimation() {
        if (this._animationId) {
            cancelAnimationFrame(this._animationId);
            this._animationId = null;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
    window.app.init();
});
