// 《小鱼岛守卫战 · Word Knight》双端输入层（纯 ESM，零依赖）
// 支持：键盘 WASD/方向键 + J/Space/K/Shift/E/Q/X/R/1-4 + 左半屏浮动虚拟摇杆 + 右侧触控按钮 + Playwright 虚拟注入

const JOYSTICK_MAX_RADIUS = 54;
const JOYSTICK_DEADZONE = 8;
const LEFT_HALF_RATIO = 0.55;

function isTextInputActive() {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function createInputManager(canvasEl, controlButtons = {}) {
  if (canvasEl && canvasEl.style) {
    canvasEl.style.touchAction = 'none';
  }

  // 键盘按下集合（支持 code 与小写 key 兼容）
  const keysDown = new Set();

  // 触控按钮状态（支持多点按住互不干扰）
  const buttonActivePointers = {
    fire: new Set(),
    roll: new Set(),
    build: new Set(),
    speak: new Set(),
  };

  // 边沿触发标记
  const edges = {
    rollPressed: false,
    skillPressed: false,
    buildPressed: false,
    speakPressed: false,
    altUpgradePressed: false,
    demolishPressed: false,
    quickBuildSlot: 0,
  };

  // 虚拟测试输入状态
  const virtualState = {
    moveX: 0,
    moveY: 0,
    firing: false,
  };

  // 左半屏浮动虚拟摇杆状态
  const joystick = {
    active: false,
    pointerId: null,
    ox: 0,
    oy: 0,
    kx: 0,
    ky: 0,
    vx: 0,
    vy: 0,
    radius: JOYSTICK_MAX_RADIUS,
  };

  const cleanupCallbacks = [];
  let controlCleanupCallbacks = [];

  function resetJoystick() {
    joystick.active = false;
    joystick.pointerId = null;
    joystick.vx = 0;
    joystick.vy = 0;
    joystick.kx = joystick.ox;
    joystick.ky = joystick.oy;
  }

  function updateJoystickFromClient(clientX, clientY) {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const dx = clientX - rect.left - joystick.ox;
    const dy = clientY - rect.top - joystick.oy;
    const dist = Math.hypot(dx, dy);

    if (dist > JOYSTICK_MAX_RADIUS) {
      const scale = JOYSTICK_MAX_RADIUS / dist;
      joystick.kx = joystick.ox + dx * scale;
      joystick.ky = joystick.oy + dy * scale;
    } else {
      joystick.kx = joystick.ox + dx;
      joystick.ky = joystick.oy + dy;
    }

    if (dist <= JOYSTICK_DEADZONE) {
      joystick.vx = 0;
      joystick.vy = 0;
    } else {
      const mag = Math.min(1, (dist - JOYSTICK_DEADZONE) / (JOYSTICK_MAX_RADIUS - JOYSTICK_DEADZONE));
      joystick.vx = (dx / dist) * mag;
      joystick.vy = (dy / dist) * mag;
    }
  }

  function onCanvasPointerDown(e) {
    if (!canvasEl) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (joystick.active) return;

    const rect = canvasEl.getBoundingClientRect();
    if (rect.width <= 0) return;

    // 左半屏区域触发浮动虚拟摇杆
    if (e.clientX <= rect.left + rect.width * LEFT_HALF_RATIO) {
      joystick.active = true;
      joystick.pointerId = e.pointerId;
      joystick.ox = e.clientX - rect.left;
      joystick.oy = e.clientY - rect.top;
      joystick.kx = joystick.ox;
      joystick.ky = joystick.oy;
      joystick.vx = 0;
      joystick.vy = 0;

      try {
        canvasEl.setPointerCapture?.(e.pointerId);
      } catch {
        // 合成事件可能不支持 pointer capture，静默忽略
      }
      e.preventDefault();
    }
  }

  function onWindowPointerMove(e) {
    if (!joystick.active || e.pointerId !== joystick.pointerId) return;
    updateJoystickFromClient(e.clientX, e.clientY);
  }

  function onWindowPointerEnd(e) {
    if (joystick.active && e.pointerId === joystick.pointerId) {
      resetJoystick();
    }
    // 清理可能滑出按钮后松开的触控指针
    for (const set of Object.values(buttonActivePointers)) {
      set.delete(e.pointerId);
    }
  }

  function onKeyDown(e) {
    if (isTextInputActive()) return;

    const code = e.code || '';
    const key = (e.key || '').toLowerCase();

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    const firstPress = !e.repeat && !keysDown.has(code);
    keysDown.add(code);
    if (key) keysDown.add(`key:${key}`);

    if (!firstPress) return;

    if (code === 'KeyK' || code === 'ShiftLeft' || code === 'ShiftRight' || key === 'k') {
      edges.rollPressed = true;
    } else if (code === 'KeyC' || key === 'c') {
      edges.skillPressed = true;
    } else if (code === 'KeyE' || key === 'e') {
      edges.buildPressed = true;
    } else if (code === 'KeyQ' || key === 'q') {
      edges.altUpgradePressed = true;
    } else if (code === 'KeyX' || key === 'x') {
      edges.demolishPressed = true;
    } else if (code === 'KeyR' || key === 'r') {
      edges.speakPressed = true;
    } else if (code === 'Digit1' || code === 'Numpad1' || key === '1') {
      edges.quickBuildSlot = 1;
    } else if (code === 'Digit2' || code === 'Numpad2' || key === '2') {
      edges.quickBuildSlot = 2;
    } else if (code === 'Digit3' || code === 'Numpad3' || key === '3') {
      edges.quickBuildSlot = 3;
    } else if (code === 'Digit4' || code === 'Numpad4' || key === '4') {
      edges.quickBuildSlot = 4;
    } else if (code === 'Digit5' || code === 'Numpad5' || key === '5') {
      edges.quickBuildSlot = 5;
    }
  }

  function onKeyUp(e) {
    const code = e.code || '';
    const key = (e.key || '').toLowerCase();
    keysDown.delete(code);
    if (key) keysDown.delete(`key:${key}`);
  }

  function clearAllInputs() {
    keysDown.clear();
    resetJoystick();
    for (const set of Object.values(buttonActivePointers)) {
      set.clear();
    }
  }

  function onVisibilityChange() {
    if (typeof document !== 'undefined' && document.hidden) clearAllInputs();
  }

  if (canvasEl && typeof canvasEl.addEventListener === 'function') {
    canvasEl.addEventListener('pointerdown', onCanvasPointerDown, { passive: false });
    cleanupCallbacks.push(() => canvasEl.removeEventListener('pointerdown', onCanvasPointerDown));
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', onWindowPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onWindowPointerEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp, { passive: true });
    window.addEventListener('blur', clearAllInputs);

    cleanupCallbacks.push(() => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAllInputs);
    });
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', onVisibilityChange);
    cleanupCallbacks.push(() => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }

  function bindHoldButton(el, actionKey) {
    if (!el || typeof el.addEventListener !== 'function') return;
    if (el.style) el.style.touchAction = 'none';

    const onDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      buttonActivePointers[actionKey].add(e.pointerId);
      el.classList?.add('is-pressed');
      try {
        el.setPointerCapture?.(e.pointerId);
      } catch {
        // 忽略合成事件异常
      }
    };
    const onUp = (e) => {
      e.stopPropagation();
      buttonActivePointers[actionKey].delete(e.pointerId);
      if (buttonActivePointers[actionKey].size === 0) {
        el.classList?.remove('is-pressed');
      }
    };

    el.addEventListener('pointerdown', onDown, { passive: false });
    el.addEventListener('pointerup', onUp, { passive: true });
    el.addEventListener('pointercancel', onUp, { passive: true });

    controlCleanupCallbacks.push(() => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    });
  }

  function bindEdgeButton(el, onTrigger) {
    if (!el || typeof el.addEventListener !== 'function') return;
    if (el.style) el.style.touchAction = 'none';

    const onDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.classList?.add('is-pressed');
      onTrigger();
    };
    const onUp = (e) => {
      e.stopPropagation();
      el.classList?.remove('is-pressed');
    };

    el.addEventListener('pointerdown', onDown, { passive: false });
    el.addEventListener('pointerup', onUp, { passive: true });
    el.addEventListener('pointercancel', onUp, { passive: true });

    controlCleanupCallbacks.push(() => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    });
  }

  function bindControls(map = {}) {
    controlCleanupCallbacks.forEach((fn) => fn());
    controlCleanupCallbacks = [];
    for (const set of Object.values(buttonActivePointers)) {
      set.clear();
    }

    const fireEl = map.fire || map.attack;
    const rollEl = map.roll || map.ult;
    const buildEl = map.build;
    const speakEl = map.speak;

    if (fireEl) bindHoldButton(fireEl, 'fire');
    if (rollEl) bindEdgeButton(rollEl, () => { edges.rollPressed = true; });
    if (buildEl) bindEdgeButton(buildEl, () => { edges.buildPressed = true; });
    if (speakEl) bindEdgeButton(speakEl, () => { edges.speakPressed = true; });
    if (map.skill) bindEdgeButton(map.skill, () => { edges.skillPressed = true; });
    if (map.altUpgrade) bindEdgeButton(map.altUpgrade, () => { edges.altUpgradePressed = true; });
    if (map.demolish) bindEdgeButton(map.demolish, () => { edges.demolishPressed = true; });
    if (map.slot1) bindEdgeButton(map.slot1, () => { edges.quickBuildSlot = 1; });
    if (map.slot2) bindEdgeButton(map.slot2, () => { edges.quickBuildSlot = 2; });
    if (map.slot3) bindEdgeButton(map.slot3, () => { edges.quickBuildSlot = 3; });
    if (map.slot4) bindEdgeButton(map.slot4, () => { edges.quickBuildSlot = 4; });
    if (map.slot5) bindEdgeButton(map.slot5, () => { edges.quickBuildSlot = 5; });
  }

  bindControls(controlButtons);

  function isDown(code, keyChar) {
    return keysDown.has(code) || (keyChar ? keysDown.has(`key:${keyChar}`) : false);
  }

  function setVirtualState(patch) {
    if (patch === null) {
      virtualState.moveX = 0;
      virtualState.moveY = 0;
      virtualState.firing = false;
      return;
    }
    if (!patch || typeof patch !== 'object') return;
    if (typeof patch.moveX === 'number' && Number.isFinite(patch.moveX)) {
      virtualState.moveX = Math.max(-1, Math.min(1, patch.moveX));
    }
    if (typeof patch.moveY === 'number' && Number.isFinite(patch.moveY)) {
      virtualState.moveY = Math.max(-1, Math.min(1, patch.moveY));
    }
    if (typeof patch.firing === 'boolean') {
      virtualState.firing = patch.firing;
    }
    if (patch.rollPressed) edges.rollPressed = true;
    if (patch.skillPressed) edges.skillPressed = true;
    if (patch.buildPressed) edges.buildPressed = true;
    if (patch.speakPressed) edges.speakPressed = true;
    if (patch.altUpgradePressed) edges.altUpgradePressed = true;
    if (patch.demolishPressed) edges.demolishPressed = true;
    if (
      patch.quickBuildSlot === 1 ||
      patch.quickBuildSlot === 2 ||
      patch.quickBuildSlot === 3 ||
      patch.quickBuildSlot === 4 ||
      patch.quickBuildSlot === 5
    ) {
      edges.quickBuildSlot = patch.quickBuildSlot;
    }
  }

  function getSnapshot(consumeEdges = true) {
    let kbX = 0;
    let kbY = 0;
    if (isDown('KeyA', 'a') || keysDown.has('ArrowLeft')) kbX -= 1;
    if (isDown('KeyD', 'd') || keysDown.has('ArrowRight')) kbX += 1;
    if (isDown('KeyW', 'w') || keysDown.has('ArrowUp')) kbY -= 1;
    if (isDown('KeyS', 's') || keysDown.has('ArrowDown')) kbY += 1;

    if (kbX !== 0 && kbY !== 0) {
      const inv = 1 / Math.SQRT2;
      kbX *= inv;
      kbY *= inv;
    }

    let moveX = kbX + joystick.vx + virtualState.moveX;
    let moveY = kbY + joystick.vy + virtualState.moveY;
    const len = Math.hypot(moveX, moveY);
    if (len > 1) {
      moveX /= len;
      moveY /= len;
    }

    const kbFiring = isDown('KeyJ', 'j') || keysDown.has('Space');
    const firing = kbFiring || buttonActivePointers.fire.size > 0 || virtualState.firing;

    const snapshot = {
      moveX,
      moveY,
      firing,
      rollPressed: edges.rollPressed,
      skillPressed: edges.skillPressed,
      buildPressed: edges.buildPressed,
      speakPressed: edges.speakPressed,
      altUpgradePressed: edges.altUpgradePressed,
      demolishPressed: edges.demolishPressed,
      quickBuildSlot: edges.quickBuildSlot,
    };

    if (consumeEdges) {
      edges.rollPressed = false;
      edges.skillPressed = false;
      edges.buildPressed = false;
      edges.speakPressed = false;
      edges.altUpgradePressed = false;
      edges.demolishPressed = false;
      edges.quickBuildSlot = 0;
    }

    return snapshot;
  }

  function getJoystickVisual() {
    return {
      active: joystick.active,
      ox: joystick.ox,
      oy: joystick.oy,
      kx: joystick.kx,
      ky: joystick.ky,
      radius: joystick.radius,
    };
  }

  function destroy() {
    clearAllInputs();
    controlCleanupCallbacks.forEach((fn) => fn());
    controlCleanupCallbacks = [];
    cleanupCallbacks.forEach((fn) => fn());
    cleanupCallbacks.length = 0;
  }

  return {
    bindControls,
    setVirtualState,
    getSnapshot,
    getJoystickVisual,
    destroy,
  };
}
