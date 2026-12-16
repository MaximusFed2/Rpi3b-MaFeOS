/* ============================================================
   MaFe OS — подсистема ввода
   • до 5 одновременных касаний (Pointer Events)
   • жесты: 2 пальца — назад, 3 — B.Home, 4 — микро-меню, 5 — Main
   • геймпад (Gamepad API): L-стик / D-pad / A / B / X / Y / Home
   ============================================================ */
(function (OS) {
  'use strict';

  var MAX_TOUCH = 5;
  var active = new Map();      // pointerId -> точка
  var gesture = null;          // текущий жест
  var layer = null;

  /* ── Касания ─────────────────────────────────────────────── */
  function startGestureIfNeeded() {
    if (gesture) return;
    gesture = { t: Date.now(), max: 0, sx: 0, sy: 0, moved: 0 };
  }

  function center() {
    var x = 0, y = 0, n = 0;
    active.forEach(function (p) { x += p.x; y += p.y; n++; });
    return n ? { x: x / n, y: y / n } : { x: 0, y: 0 };
  }

  function onDown(e) {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    if (active.size >= MAX_TOUCH) return;
    startGestureIfNeeded();
    var dot = document.createElement('div');
    dot.className = 'touch-dot';
    dot.style.left = e.clientX + 'px';
    dot.style.top = e.clientY + 'px';
    dot.textContent = active.size + 1;
    layer.appendChild(dot);
    active.set(e.pointerId, {
      x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, dot: dot
    });
    gesture.max = Math.max(gesture.max, active.size);
    var c = center();
    gesture.sx = c.x; gesture.sy = c.y;
    OS.state.touchCount = active.size;
    OS.updateStatus();
  }

  function onMove(e) {
    var p = active.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    p.dot.style.left = e.clientX + 'px';
    p.dot.style.top = e.clientY + 'px';
    if (gesture) {
      var c = center();
      gesture.moved = Math.max(gesture.moved, Math.hypot(c.x - gesture.sx, c.y - gesture.sy));
    }
  }

  function onUp(e) {
    var p = active.get(e.pointerId);
    if (p) { p.dot.remove(); active.delete(e.pointerId); }
    OS.state.touchCount = active.size;
    OS.updateStatus();

    if (active.size === 0 && gesture && OS.state.settings.touchGestures) {
      var g = gesture;
      var quick = Date.now() - g.t < 500 && g.moved < 40;
      if (quick) {
        if (g.max === 3) OS.toggleVHome();
        else if (g.max === 4) OS.openMicroMenu();
        else if (g.max >= 5) OS.navigate('main');
      } else if (g.max === 2 && g.moved > 90) {
        OS.back();
      }
      gesture = null;
    } else if (active.size === 0) {
      gesture = null;
    }
  }

  function initTouch() {
    layer = document.getElementById('touch-layer');
    layer.style.display = OS.state.settings.showTouches ? '' : 'none';
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointermove', onMove, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      document.addEventListener(ev, onUp, { passive: true });
    });
  }

  /* ── Фокус (общий для геймпада и клавиатуры) ─────────────── */
  var focusables = [];
  var focusIndex = -1;

  function collectFocusables() {
    var sel = 'button, input, [data-action], .side-item, .icon-tile, .list-row, .card.clickable, .dock-item';
    focusables = Array.prototype.filter.call(document.querySelectorAll(sel), function (el) {
      return el.offsetParent !== null && !el.disabled &&
        !el.closest('.hidden') && !el.closest('#setup') && !el.closest('#touch-layer');
    });
    if (focusIndex >= focusables.length) focusIndex = -1;
  }

  function setFocus(index) {
    if (!focusables.length) collectFocusables();
    if (!focusables.length) return;
    if (focusIndex >= 0 && focusables[focusIndex]) focusables[focusIndex].classList.remove('focused');
    focusIndex = (index + focusables.length) % focusables.length;
    var el = focusables[focusIndex];
    el.classList.add('focused');
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function moveFocus(delta) {
    collectFocusables();
    if (!focusables.length) return;
    setFocus((focusIndex < 0 ? 0 : focusIndex) + delta);
  }

  OS.on('render', function () { focusIndex = -1; collectFocusables(); });
  OS.on('navigate', function () { focusIndex = -1; });

  /* ── Геймпад ─────────────────────────────────────────────── */
  var prevButtons = [];
  var stickTimer = 0;
  var BP = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, SELECT: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

  function clickFocused() {
    collectFocusables();
    if (focusIndex >= 0 && focusables[focusIndex]) {
      focusables[focusIndex].click();
    } else {
      var app = OS.apps[OS.state.currentApp];
      if (app && app.onGamepad) app.onGamepad('a');
    }
  }

  function handleButton(index) {
    var app = OS.apps[OS.state.currentApp];
    switch (index) {
      case BP.A: clickFocused(); break;
      case BP.B: OS.back(); break;
      case BP.X:
        if (app && app.onGamepad) app.onGamepad('x'); else OS.openMicroMenu();
        break;
      case BP.Y: OS.openMicroMenu(); break;
      case BP.START: OS.toggleVHome(); break;
      case BP.SELECT: OS.navigate('main'); break;
      case BP.UP:
        if (app && app.gamepadDpad && app.onGamepad) app.onGamepad('up'); else moveFocus(-1);
        break;
      case BP.DOWN:
        if (app && app.gamepadDpad && app.onGamepad) app.onGamepad('down'); else moveFocus(1);
        break;
      case BP.LEFT:
        if (app && app.onGamepad) app.onGamepad('left'); else moveFocus(-1);
        break;
      case BP.RIGHT:
        if (app && app.onGamepad) app.onGamepad('right'); else moveFocus(1);
        break;
      case BP.LB: moveFocus(-1); break;
      case BP.RB: moveFocus(1); break;
      default: break;
    }
  }

  function pollGamepad() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var pad = null;
    for (var i = 0; i < pads.length; i++) { if (pads[i]) { pad = pads[i]; break; } }
    if (!pad) {
      if (OS.state.gamepadName) { OS.state.gamepadName = null; OS.emit('gamepad', null); }
      requestAnimationFrame(pollGamepad);
      return;
    }
    if (OS.state.gamepadName !== pad.id) {
      OS.state.gamepadName = pad.id.split('(')[0].trim().slice(0, 18) || 'Gamepad';
      OS.emit('gamepad', pad);
    }
    pad.buttons.forEach(function (b, i) {
      if (b.pressed && !prevButtons[i]) handleButton(i);
    });
    prevButtons = pad.buttons.map(function (b) { return b.pressed; });

    // L-стик: перемещение по фокусу с задержкой повтора
    var ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    var dir = 0;
    if (Math.abs(ax) > 0.6) dir = ax > 0 ? 1 : -1;
    else if (Math.abs(ay) > 0.6) dir = ay > 0 ? 1 : -1;
    if (dir) {
      var now = performance.now();
      if (now - stickTimer > 230) { moveFocus(dir); stickTimer = now; }
    }
    requestAnimationFrame(pollGamepad);
  }

  /* ── Физическая клавиатура ───────────────────────────────── */
  function initKeyboard() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { OS.back(); e.preventDefault(); return; }
      if (e.key === 'F1') { OS.toggleVHome(); e.preventDefault(); return; }
      if (e.key === 'F2') { OS.openMicroMenu(); e.preventDefault(); return; }
      if (e.key === 'ArrowDown') { moveFocus(1); e.preventDefault(); }
      if (e.key === 'ArrowUp') { moveFocus(-1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { moveFocus(1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { moveFocus(-1); e.preventDefault(); }
    });
  }

  /* ── Клавиши виртуальной клавиатуры ──────────────────────── */
  document.addEventListener('click', function (e) {
    var k = e.target.closest('[data-key]');
    if (!k) return;
    OS.keyboard.type(k.dataset.key);
  });

  OS.input = {
    init: function () {
      initTouch();
      initKeyboard();
      requestAnimationFrame(pollGamepad);
      window.addEventListener('gamepadconnected', function () { OS.updateStatus(); });
      window.addEventListener('gamepaddisconnected', function () { OS.updateStatus(); });
    },
    moveFocus: moveFocus,
    clickFocused: clickFocused,
    MAX_TOUCH: MAX_TOUCH
  };
})(window.MaFeOS);
