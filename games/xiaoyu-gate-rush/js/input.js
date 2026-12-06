/**
 * 单手滑道 / 点触 / 拖拽 / 键盘统一输入控制器
 * 借鉴 OpenGame arcade-2d/kits/OneHandInput.js，针对 2 车道/3 车道切换优化。
 */

export class LaneInputController {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.getLaneCount = typeof options.getLaneCount === 'function' ? options.getLaneCount : () => 3;
    this.getCurrentLane = typeof options.getCurrentLane === 'function' ? options.getCurrentLane : () => 1;
    this.isActive = typeof options.isActive === 'function' ? options.isActive : () => true;
    this.onSetLane = typeof options.onSetLane === 'function' ? options.onSetLane : () => {};
    this.onStepLane = typeof options.onStepLane === 'function' ? options.onStepLane : () => {};
    this.onReplayAudio = typeof options.onReplayAudio === 'function' ? options.onReplayAudio : () => {};
    this.onTogglePause = typeof options.onTogglePause === 'function' ? options.onTogglePause : () => {};
    this.onFirstGesture = typeof options.onFirstGesture === 'function' ? options.onFirstGesture : () => {};

    this.pointerId = null;
    this.downX = 0;
    this.downY = 0;
    this.swiped = false;
    this.hasGesture = false;
    this.swipeThreshold = 26;

    this._onPointerDown = (e) => this._handleDown(e);
    this._onPointerMove = (e) => this._handleMove(e);
    this._onPointerUp = (e) => this._handleUp(e);
    this._onKeyDown = (e) => this._handleKey(e);

    canvas?.addEventListener('pointerdown', this._onPointerDown, { passive: false });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp, { passive: true });
    window.addEventListener('pointercancel', this._onPointerUp, { passive: true });
    window.addEventListener('keydown', this._onKeyDown);
  }

  _markGesture() {
    if (!this.hasGesture) {
      this.hasGesture = true;
    }
    this.onFirstGesture();
  }

  _canvasNormX(clientX) {
    const rect = this.canvas?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0.5;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }

  _handleDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    this._markGesture();
    if (!this.isActive()) return;
    e.preventDefault();
    if (this.pointerId !== null) return;
    this.pointerId = e.pointerId ?? 1;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.swiped = false;
  }

  _handleMove(e) {
    if (this.pointerId === null || (e.pointerId ?? 1) !== this.pointerId) return;
    if (!this.isActive()) return;
    const dx = e.clientX - this.downX;
    if (!this.swiped && Math.abs(dx) >= this.swipeThreshold) {
      this.swiped = true;
      this.onStepLane(dx > 0 ? 1 : -1);
      this.downX = e.clientX;
    }
  }

  _handleUp(e) {
    if (this.pointerId === null || (e.pointerId ?? 1) !== this.pointerId) return;
    const dx = e.clientX - this.downX;
    const dy = e.clientY - this.downY;
    const wasSwiped = this.swiped;
    this.pointerId = null;
    this.swiped = false;

    if (!this.isActive() || wasSwiped) return;
    if (Math.hypot(dx, dy) < 22) {
      // 直接点击左/中/右对应区域切道
      const nx = this._canvasNormX(e.clientX);
      const count = Math.max(2, this.getLaneCount());
      const lane = Math.min(count - 1, Math.max(0, Math.floor(nx * count)));
      this.onSetLane(lane);
    }
  }

  _handleKey(e) {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this._markGesture();
    const k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (this.isActive()) {
        e.preventDefault();
        this.onTogglePause();
      }
      return;
    }
    if (!this.isActive()) return;

    if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      e.preventDefault();
      this.onStepLane(-1);
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      e.preventDefault();
      this.onStepLane(1);
    } else if (k === '1' || k === '2' || k === '3') {
      e.preventDefault();
      const idx = Number(k) - 1;
      const count = this.getLaneCount();
      if (idx < count) this.onSetLane(idx);
    } else if (k === ' ') {
      e.preventDefault();
      this.onReplayAudio();
    }
  }

  destroy() {
    this.canvas?.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
  }
}
