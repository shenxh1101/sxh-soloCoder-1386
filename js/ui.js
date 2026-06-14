'use strict';

class UIController {
    constructor(app) {
        this.app = app;
        this.toastTimer = null;
        this.autoPlayTimer = null;
        this.isPlaying = false;
    }

    init() {
        this.initMatrixEditor();
        this.initTransformControls();
        this.initStepDemo();
        this.initCameraControls();
        this.initToolbar();
        this.initModal();
        this.initModelSelector();
        this.initCanvasInteraction();
    }

    initMatrixEditor() {
        const inputs = document.querySelectorAll('.matrix-input');
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                const row = parseInt(input.dataset.row);
                const col = parseInt(input.dataset.col);
                const value = parseFloat(input.value) || 0;
                this.app.setMatrixElement(row, col, value);
            });

            input.addEventListener('focus', () => {
                input.select();
            });
        });
    }

    updateMatrixInputs(matrix) {
        const inputs = document.querySelectorAll('.matrix-input');
        inputs.forEach(input => {
            const row = parseInt(input.dataset.row);
            const col = parseInt(input.dataset.col);
            const value = matrix.elements[row + col * 4];
            input.value = MathUtils.formatNumber(value, 4);
        });

        const det = matrix.determinant();
        document.getElementById('determinant-value').textContent = MathUtils.formatNumber(det, 4);
        
        const volumeChange = Math.abs(det);
        const volumeEl = document.getElementById('volume-change');
        volumeEl.textContent = volumeChange.toFixed(3) + 'x';
        
        if (Math.abs(volumeChange - 1) < 0.001) {
            volumeEl.style.color = 'var(--text-secondary)';
        } else if (volumeChange > 1) {
            volumeEl.style.color = 'var(--accent-green)';
        } else {
            volumeEl.style.color = 'var(--accent-red)';
        }
    }

    initTransformControls() {
        document.getElementById('btn-apply-translate').addEventListener('click', () => {
            const tx = parseFloat(document.getElementById('translate-x').value) || 0;
            const ty = parseFloat(document.getElementById('translate-y').value) || 0;
            const tz = parseFloat(document.getElementById('translate-z').value) || 0;
            this.app.applyTranslation(tx, ty, tz);
            this.showToast(`应用平移 (${tx}, ${ty}, ${tz})`);
        });

        document.getElementById('btn-apply-rotate-x').addEventListener('click', () => {
            const angle = parseFloat(document.getElementById('rotate-x').value) || 0;
            this.app.applyRotationX(MathUtils.degToRad(angle));
            this.showToast(`绕X轴旋转 ${angle}°`);
        });

        document.getElementById('btn-apply-rotate-y').addEventListener('click', () => {
            const angle = parseFloat(document.getElementById('rotate-y').value) || 0;
            this.app.applyRotationY(MathUtils.degToRad(angle));
            this.showToast(`绕Y轴旋转 ${angle}°`);
        });

        document.getElementById('btn-apply-rotate-z').addEventListener('click', () => {
            const angle = parseFloat(document.getElementById('rotate-z').value) || 0;
            this.app.applyRotationZ(MathUtils.degToRad(angle));
            this.showToast(`绕Z轴旋转 ${angle}°`);
        });

        document.getElementById('btn-apply-scale').addEventListener('click', () => {
            const sx = parseFloat(document.getElementById('scale-x').value) || 1;
            const sy = parseFloat(document.getElementById('scale-y').value) || 1;
            const sz = parseFloat(document.getElementById('scale-z').value) || 1;
            this.app.applyScale(sx, sy, sz);
            this.showToast(`应用缩放 (${sx}, ${sy}, ${sz})`);
        });
    }

    initStepDemo() {
        document.getElementById('btn-step-start').addEventListener('click', () => {
            this.app.stepDemo.goToStep(-1);
            this.isPlaying = false;
            this.updatePlayButton();
            this.stopAutoPlay();
        });

        document.getElementById('btn-step-prev').addEventListener('click', () => {
            this.app.stepDemo.prevStep();
            this.isPlaying = false;
            this.updatePlayButton();
            this.stopAutoPlay();
        });

        document.getElementById('btn-step-play').addEventListener('click', () => {
            this.toggleAutoPlay();
        });

        document.getElementById('btn-step-next').addEventListener('click', () => {
            this.app.stepDemo.nextStep();
            this.isPlaying = false;
            this.updatePlayButton();
            this.stopAutoPlay();
        });

        document.getElementById('btn-step-end').addEventListener('click', () => {
            this.app.stepDemo.goToEnd();
            this.isPlaying = false;
            this.updatePlayButton();
            this.stopAutoPlay();
        });

        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const preset = btn.dataset.preset;
                this.app.loadStepPreset(preset);
                this.showToast(`加载演示预设: ${btn.textContent}`);
                setTimeout(() => this.updateTimelineSteps(), 50);
            });
        });

        document.getElementById('btn-add-step').addEventListener('click', () => {
            this.app.addCurrentAsStep();
            this.showToast('已添加当前变换为步骤');
            setTimeout(() => this.updateTimelineSteps(), 50);
        });

        this.initTimelineDrag();
        setTimeout(() => this.updateTimelineSteps(), 100);

        this.initCompareMode();
    }

    initCompareMode() {
        const toggle = document.getElementById('compare-mode-toggle');
        toggle.addEventListener('change', (e) => {
            const enabled = e.target.checked;
            document.getElementById('compare-panel').style.display = enabled ? 'block' : 'none';
            this.app.setCompareMode(enabled);
        });
    }

    updateComparePanel(data) {
        const panel = document.getElementById('compare-panel');
        if (!data) {
            panel.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 20px;">请先加载演示预设并选择步骤</div>';
            return;
        }

        this.updateCompareMatrix('compare-matrix-prev', data.prevMatrix);
        this.updateCompareMatrix('compare-matrix-curr', data.currMatrix);
        this.updateCompareDiffMatrix('compare-matrix-diff', data.diffMatrix);

        const vertexContainer = document.getElementById('vertex-compare');
        let html = `
            <div class="vertex-compare-row header">
                <span class="vertex-idx">#</span>
                <span>上一步 (x,y,z)</span>
                <span>当前步 (x,y,z)</span>
                <span style="text-align: right;">Δ</span>
            </div>
        `;
        for (const v of data.vertexDiffs) {
            const diffClass = v.changed ? 'changed' : 'unchanged';
            const diffText = v.changed 
                ? `(${v.diff.x >= 0 ? '+' : ''}${v.diff.x.toFixed(2)}, ${v.diff.y >= 0 ? '+' : ''}${v.diff.y.toFixed(2)}, ${v.diff.z >= 0 ? '+' : ''}${v.diff.z.toFixed(2)})`
                : '—';
            html += `
                <div class="vertex-compare-row">
                    <span class="vertex-idx">${v.index}</span>
                    <span class="vertex-prev">(${v.prev.x.toFixed(2)}, ${v.prev.y.toFixed(2)}, ${v.prev.z.toFixed(2)})</span>
                    <span class="vertex-curr">(${v.curr.x.toFixed(2)}, ${v.curr.y.toFixed(2)}, ${v.curr.z.toFixed(2)})</span>
                    <span class="vertex-diff ${diffClass}">${diffText}</span>
                </div>
            `;
        }
        vertexContainer.innerHTML = html;
    }

    updateCompareMatrix(containerId, matrix) {
        const container = document.getElementById(containerId);
        let html = '';
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                const value = matrix.elements[row + col * 4];
                html += `<div>${value.toFixed(2)}</div>`;
            }
        }
        container.innerHTML = html;
    }

    updateCompareDiffMatrix(containerId, matrix) {
        const container = document.getElementById(containerId);
        let html = '';
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                const value = matrix.elements[row + col * 4];
                let className = 'diff-zero';
                if (Math.abs(value) > 0.001) {
                    className = value > 0 ? 'diff-positive' : 'diff-negative';
                }
                const sign = value > 0.001 ? '+' : '';
                html += `<div class="${className}">${sign}${value.toFixed(2)}</div>`;
            }
        }
        container.innerHTML = html;
    }

    initTimelineDrag() {
        const track = document.getElementById('timeline-track');
        const thumb = document.getElementById('timeline-thumb');
        let isDragging = false;

        const getStepFromPosition = (clientX) => {
            const rect = track.getBoundingClientRect();
            const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
            const ratio = x / rect.width;
            const totalSteps = this.app.stepDemo.getStepCount();
            if (totalSteps <= 0) return -1;
            const step = Math.round(ratio * (totalSteps - 1));
            return step - 1;
        };

        const updateFromDrag = (clientX) => {
            const stepIndex = getStepFromPosition(clientX);
            if (stepIndex >= -1 && stepIndex < this.app.stepDemo.getStepCount()) {
                this.app.stepDemo.goToStep(stepIndex);
            }
        };

        track.addEventListener('mousedown', (e) => {
            if (e.target === thumb) {
                isDragging = true;
                thumb.classList.add('dragging');
            } else {
                updateFromDrag(e.clientX);
            }
            this.isPlaying = false;
            this.updatePlayButton();
            this.stopAutoPlay();
        });

        document.addEventListener('mousemove', (e) => {
            if (isDragging) {
                updateFromDrag(e.clientX);
            }
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                thumb.classList.remove('dragging');
            }
        });
    }

    updateTimelineSteps() {
        const totalSteps = this.app.stepDemo.getStepCount();
        const container = document.getElementById('timeline-steps');
        container.innerHTML = '';

        for (let i = 0; i < totalSteps; i++) {
            const dot = document.createElement('div');
            dot.className = 'timeline-step-dot';
            dot.dataset.step = i + 1;
            dot.addEventListener('click', () => {
                this.app.stepDemo.goToStep(i);
                this.isPlaying = false;
                this.updatePlayButton();
                this.stopAutoPlay();
            });
            container.appendChild(dot);
        }

        this.updateTimelineProgress();
    }

    updateTimelineProgress() {
        const currentStep = this.app.stepDemo.currentStep;
        const totalSteps = this.app.stepDemo.getStepCount();
        const progress = document.getElementById('timeline-progress');
        const thumb = document.getElementById('timeline-thumb');
        const dots = document.querySelectorAll('.timeline-step-dot');

        let percent = 0;
        if (totalSteps > 0) {
            percent = ((currentStep + 1) / totalSteps) * 100;
        }
        percent = Math.max(0, Math.min(100, percent));

        progress.style.width = percent + '%';
        thumb.style.left = percent + '%';

        dots.forEach((dot, i) => {
            dot.classList.toggle('completed', i <= currentStep);
            dot.classList.toggle('current', i === currentStep);
        });
    }

    toggleAutoPlay() {
        this.isPlaying = !this.isPlaying;
        this.updatePlayButton();
        
        if (this.isPlaying) {
            if (this.app.stepDemo.currentStep >= this.app.stepDemo.getStepCount() - 1) {
                this.app.stepDemo.goToStep(-1);
            }
            this.startAutoPlay();
        } else {
            this.stopAutoPlay();
        }
    }

    startAutoPlay() {
        this.stopAutoPlay();
        this.autoPlayTimer = setInterval(() => {
            if (!this.app.stepDemo.nextStep()) {
                this.isPlaying = false;
                this.updatePlayButton();
                this.stopAutoPlay();
            }
        }, 1500);
    }

    stopAutoPlay() {
        if (this.autoPlayTimer) {
            clearInterval(this.autoPlayTimer);
            this.autoPlayTimer = null;
        }
    }

    updatePlayButton() {
        const icon = document.getElementById('play-icon');
        if (this.isPlaying) {
            icon.innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
        } else {
            icon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"/>';
        }
    }

    updateStepUI(stepData) {
        document.getElementById('step-current').textContent = stepData.step + 1;
        document.getElementById('step-total').textContent = stepData.total;
        document.getElementById('step-description').textContent = stepData.description;

        document.getElementById('btn-step-prev').disabled = stepData.step < 0;
        document.getElementById('btn-step-start').disabled = stepData.step < 0;
        document.getElementById('btn-step-next').disabled = stepData.step >= stepData.total - 1;
        document.getElementById('btn-step-end').disabled = stepData.step >= stepData.total - 1;

        this.updateTimelineProgress();
    }

    initCameraControls() {
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const projection = btn.dataset.projection;
                this.app.setProjection(projection);
            });
        });

        const fovSlider = document.getElementById('fov-slider');
        fovSlider.addEventListener('input', () => {
            const fov = parseInt(fovSlider.value);
            this.app.setFOV(fov);
        });

        const distanceSlider = document.getElementById('distance-slider');
        distanceSlider.addEventListener('input', () => {
            const dist = parseFloat(distanceSlider.value);
            this.app.setCameraDistance(dist);
        });

        document.querySelectorAll('.view-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const view = btn.dataset.view;
                this.app.setViewPreset(view);
            });
        });
    }

    initToolbar() {
        document.getElementById('btn-undo').addEventListener('click', () => {
            this.app.undo();
        });

        document.getElementById('btn-redo').addEventListener('click', () => {
            this.app.redo();
        });

        document.getElementById('btn-reset').addEventListener('click', () => {
            this.app.reset();
            this.showToast('矩阵已重置');
        });

        document.getElementById('btn-export-json').addEventListener('click', () => {
            this.app.exportJSON();
        });

        document.getElementById('btn-export-gl').addEventListener('click', () => {
            this.app.exportOpenGL();
        });

        document.getElementById('btn-import').addEventListener('click', () => {
            document.getElementById('file-input').click();
        });

        document.getElementById('file-input').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.app.importJSON(file);
            }
            e.target.value = '';
        });

        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'z') {
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.app.redo();
                    } else {
                        this.app.undo();
                    }
                } else if (e.key === 'y') {
                    e.preventDefault();
                    this.app.redo();
                }
            }
        });
    }

    updateUndoRedoButtons(canUndo, canRedo) {
        document.getElementById('btn-undo').disabled = !canUndo;
        document.getElementById('btn-redo').disabled = !canRedo;
    }

    initModal() {
        document.getElementById('modal-close').addEventListener('click', () => {
            this.hideModal();
        });

        document.querySelector('.modal-overlay').addEventListener('click', () => {
            this.hideModal();
        });

        document.getElementById('btn-copy').addEventListener('click', () => {
            const text = document.getElementById('export-textarea').value;
            navigator.clipboard.writeText(text).then(() => {
                this.showToast('已复制到剪贴板', 'success');
            });
        });

        document.getElementById('btn-download').addEventListener('click', () => {
            const text = document.getElementById('export-textarea').value;
            const title = document.getElementById('modal-title').textContent;
            const filename = title.includes('JSON') ? 'matrix.json' : 'matrix.txt';
            
            const blob = new Blob([text], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
            
            this.showToast('文件已下载', 'success');
        });
    }

    showModal(title, content) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('export-textarea').value = content;
        document.getElementById('export-modal').style.display = 'flex';
    }

    hideModal() {
        document.getElementById('export-modal').style.display = 'none';
    }

    initModelSelector() {
        document.querySelectorAll('.model-option').forEach(option => {
            option.addEventListener('click', () => {
                document.querySelectorAll('.model-option').forEach(o => o.classList.remove('active'));
                option.classList.add('active');
                const value = option.querySelector('input').value;
                this.app.setSelectedModel(value);
            });
        });
    }

    updateVertexList(vertices) {
        const list = document.getElementById('vertex-list');
        document.getElementById('vertex-count').textContent = vertices.length;

        if (vertices.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <polyline points="16 18 22 12 16 6"/>
                        <polyline points="8 6 2 12 8 18"/>
                    </svg>
                    <p>选择模型查看顶点</p>
                </div>
            `;
            return;
        }

        const maxShow = 50;
        let html = '';
        
        const showVertices = vertices.slice(0, maxShow);
        
        showVertices.forEach((v, i) => {
            html += `
                <div class="vertex-item">
                    <span class="vertex-index">v${i}</span>
                    <span class="vertex-coord">
                        <span class="x">${v.x.toFixed(2)}</span>
                        <span class="y">${v.y.toFixed(2)}</span>
                        <span class="z">${v.z.toFixed(2)}</span>
                    </span>
                </div>
            `;
        });

        if (vertices.length > maxShow) {
            html += `
                <div class="vertex-item" style="justify-content: center; color: var(--text-muted);">
                    ... 还有 ${vertices.length - maxShow} 个顶点
                </div>
            `;
        }

        list.innerHTML = html;
    }

    updateHistoryList(historyDescriptions, currentIndex) {
        const list = document.getElementById('history-list');
        let html = '';

        historyDescriptions.forEach((desc, i) => {
            const isCurrent = i === currentIndex;
            html += `
                <div class="history-item ${isCurrent ? 'current' : ''}" data-index="${i}">
                    <span class="history-index">${i + 1}</span>
                    <span class="history-desc">${desc}</span>
                </div>
            `;
        });

        list.innerHTML = html;

        list.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.dataset.index);
                this.app.goToHistoryState(index);
            });
        });
    }

    initCanvasInteraction() {
        const canvas = document.getElementById('main-canvas');
        let isDragging = false;
        let isRightDrag = false;
        let lastX = 0;
        let lastY = 0;

        canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            isRightDrag = e.button === 2;
            lastX = e.clientX;
            lastY = e.clientY;
        });

        canvas.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;

            if (isRightDrag) {
                this.app.panCamera(dx, dy);
            } else {
                this.app.rotateCamera(dx, dy);
            }

            lastX = e.clientX;
            lastY = e.clientY;
        });

        canvas.addEventListener('mouseup', () => {
            isDragging = false;
            isRightDrag = false;
        });

        canvas.addEventListener('mouseleave', () => {
            isDragging = false;
            isRightDrag = false;
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 1.1 : 0.9;
            this.app.zoomCamera(delta);
        });

        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }

    showToast(message, type = '') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast show ' + type;

        if (this.toastTimer) {
            clearTimeout(this.toastTimer);
        }

        this.toastTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 2500);
    }
}

window.UIController = UIController;
