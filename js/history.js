'use strict';

class HistoryManager {
    constructor(maxSteps = 50) {
        this.undoStack = [];
        this.redoStack = [];
        this.maxSteps = maxSteps;
    }

    push(matrix, description) {
        this.undoStack.push({
            matrix: matrix.clone(),
            description: description
        });

        if (this.undoStack.length > this.maxSteps) {
            this.undoStack.shift();
        }

        this.redoStack = [];
    }

    canUndo() {
        return this.undoStack.length > 1;
    }

    canRedo() {
        return this.redoStack.length > 0;
    }

    undo() {
        if (!this.canUndo()) return null;

        const current = this.undoStack.pop();
        this.redoStack.push(current);

        const prev = this.undoStack[this.undoStack.length - 1];
        return prev ? prev.matrix.clone() : null;
    }

    redo() {
        if (!this.canRedo()) return null;

        const next = this.redoStack.pop();
        this.undoStack.push(next);

        return next.matrix.clone();
    }

    getCurrent() {
        if (this.undoStack.length === 0) return null;
        return this.undoStack[this.undoStack.length - 1].matrix.clone();
    }

    getCurrentDescription() {
        if (this.undoStack.length === 0) return '';
        return this.undoStack[this.undoStack.length - 1].description;
    }

    reset(matrix) {
        this.undoStack = [{
            matrix: matrix.clone(),
            description: '初始状态'
        }];
        this.redoStack = [];
    }

    getUndoDescriptions() {
        return this.undoStack.map(item => item.description);
    }

    getHistoryCount() {
        return this.undoStack.length;
    }
}

class StepDemonstration {
    constructor() {
        this.steps = [];
        this.currentStep = -1;
        this.isActive = false;
        this.initialMatrix = new Matrix4();
        this.onStepChange = null;
    }

    setInitialMatrix(matrix) {
        this.initialMatrix = matrix.clone();
    }

    addStep(type, params, description) {
        this.steps.push({
            type,
            params,
            description
        });
    }

    addTranslationStep(tx, ty, tz, description = '') {
        this.addStep('translate', { tx, ty, tz },
            description || `平移 (${tx}, ${ty}, ${tz})`);
    }

    addRotationXStep(angle, description = '') {
        const deg = MathUtils.radToDeg(angle).toFixed(1);
        this.addStep('rotateX', { angle },
            description || `绕X轴旋转 ${deg}°`);
    }

    addRotationYStep(angle, description = '') {
        const deg = MathUtils.radToDeg(angle).toFixed(1);
        this.addStep('rotateY', { angle },
            description || `绕Y轴旋转 ${deg}°`);
    }

    addRotationZStep(angle, description = '') {
        const deg = MathUtils.radToDeg(angle).toFixed(1);
        this.addStep('rotateZ', { angle },
            description || `绕Z轴旋转 ${deg}°`);
    }

    addScaleStep(sx, sy, sz, description = '') {
        this.addStep('scale', { sx, sy, sz },
            description || `缩放 (${sx}, ${sy}, ${sz})`);
    }

    addMatrixStep(matrix, description = '') {
        this.addStep('matrix', { matrix: matrix.clone() },
            description || '应用矩阵');
    }

    getStepMatrix(stepIndex) {
        const matrix = this.initialMatrix.clone();

        for (let i = 0; i <= stepIndex && i < this.steps.length; i++) {
            const step = this.steps[i];
            this._applyStep(matrix, step);
        }

        return matrix;
    }

    getStepTransformMatrix(stepIndex) {
        if (stepIndex < 0 || stepIndex >= this.steps.length) {
            return new Matrix4();
        }

        const step = this.steps[stepIndex];
        const matrix = new Matrix4();
        this._applyStep(matrix, step);
        return matrix;
    }

    _applyStep(matrix, step) {
        switch (step.type) {
            case 'translate':
                matrix.translate(step.params.tx, step.params.ty, step.params.tz);
                break;
            case 'rotateX':
                matrix.rotateX(step.params.angle);
                break;
            case 'rotateY':
                matrix.rotateY(step.params.angle);
                break;
            case 'rotateZ':
                matrix.rotateZ(step.params.angle);
                break;
            case 'scale':
                matrix.scale(step.params.sx, step.params.sy, step.params.sz);
                break;
            case 'matrix':
                matrix.multiply(step.params.matrix);
                break;
        }
    }

    start() {
        this.isActive = true;
        this.currentStep = -1;
        this._notifyChange();
    }

    stop() {
        this.isActive = false;
        this.currentStep = this.steps.length - 1;
        this._notifyChange();
    }

    nextStep() {
        if (this.currentStep < this.steps.length - 1) {
            this.currentStep++;
            this._notifyChange();
            return true;
        }
        return false;
    }

    prevStep() {
        if (this.currentStep >= 0) {
            this.currentStep--;
            this._notifyChange();
            return true;
        }
        return false;
    }

    goToStep(index) {
        if (index >= -1 && index < this.steps.length) {
            this.currentStep = index;
            this._notifyChange();
        }
    }

    reset() {
        this.currentStep = -1;
        this._notifyChange();
    }

    goToEnd() {
        this.currentStep = this.steps.length - 1;
        this._notifyChange();
    }

    getCurrentMatrix() {
        if (this.currentStep < 0) {
            return this.initialMatrix.clone();
        }
        return this.getStepMatrix(this.currentStep);
    }

    getCurrentDescription() {
        if (this.currentStep < 0) {
            return '初始状态';
        }
        return this.steps[this.currentStep].description;
    }

    getStepCount() {
        return this.steps.length;
    }

    clearSteps() {
        this.steps = [];
        this.currentStep = -1;
        this._notifyChange();
    }

    removeStep(index) {
        if (index >= 0 && index < this.steps.length) {
            this.steps.splice(index, 1);
            if (this.currentStep >= this.steps.length) {
                this.currentStep = this.steps.length - 1;
            }
            this._notifyChange();
        }
    }

    _notifyChange() {
        if (this.onStepChange) {
            this.onStepChange({
                step: this.currentStep,
                total: this.steps.length,
                matrix: this.getCurrentMatrix(),
                description: this.getCurrentDescription()
            });
        }
    }

    loadPreset(presetName) {
        this.clearSteps();

        switch (presetName) {
            case 'rotate_then_translate':
                this.addRotationYStep(Math.PI / 4, '第1步：绕Y轴旋转45°');
                this.addTranslationStep(3, 0, 0, '第2步：沿X轴平移3个单位');
                break;
            case 'translate_then_rotate':
                this.addTranslationStep(3, 0, 0, '第1步：沿X轴平移3个单位');
                this.addRotationYStep(Math.PI / 4, '第2步：绕Y轴旋转45°');
                break;
            case 'scale_rotate_translate':
                this.addScaleStep(0.5, 2, 0.5, '第1步：缩放 (0.5, 2, 0.5)');
                this.addRotationXStep(Math.PI / 6, '第2步：绕X轴旋转30°');
                this.addRotationZStep(Math.PI / 4, '第3步：绕Z轴旋转45°');
                this.addTranslationStep(0, 1, 2, '第4步：平移 (0, 1, 2)');
                break;
            case 'shear':
                const shearMatrix = new Matrix4();
                shearMatrix.set(
                    1, 0.5, 0, 0,
                    0, 1, 0, 0,
                    0, 0, 1, 0,
                    0, 0, 0, 1
                );
                this.addMatrixStep(shearMatrix, '错切变换');
                break;
            default:
                break;
        }
    }
}

window.HistoryManager = HistoryManager;
window.StepDemonstration = StepDemonstration;
