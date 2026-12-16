/* ============================================================
   MaFe OS — загрузчик
   ============================================================ */
(function (OS) {
  'use strict';

  function startShell() {
    document.getElementById('boot-screen').classList.add('hidden');
    document.getElementById('setup').classList.add('hidden');
    document.getElementById('os').classList.remove('hidden');
    OS.state.booted = true;
    OS.applyVisuals();
    OS.render();
    OS.input.init();
    OS.updateStatus();
    OS.toast('MaFe OS 1.0 · готово к работе');
  }

  OS.boot = { startShell: startShell };

  window.addEventListener('DOMContentLoaded', function () {
    var bar = document.querySelector('.boot-bar i');
    var tip = document.getElementById('boot-tip');
    var tips = ['Загрузка ядра…', 'Инициализация экрана (5 касаний)…', 'Опрос геймпада…', 'Запуск оболочки…'];
    var i = 0;
    var timer = setInterval(function () {
      i++;
      if (bar) bar.style.width = Math.min(100, i * 25) + '%';
      if (tip) tip.textContent = tips[Math.min(i, tips.length - 1)];
      if (i >= 4) {
        clearInterval(timer);
        setTimeout(function () {
          if (!OS.state.setupDone) OS.setup.start();
          else startShell();
        }, 260);
      }
    }, 190);
  });
})(window.MaFeOS);
