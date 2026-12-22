// Runs after each standalone lab has initialized. Never show a second toolbar inside an embed.
(function () {
  'use strict';
  var id = document.currentScript.dataset.study;
  if (window.self !== window.top || document.documentElement.classList.contains('kv-embed')) {
    if (new URLSearchParams(location.search).get('study') === '1') {
      // Keep the embedded lab from silently navigating away from its question.
      document.addEventListener('click', function (event) {
        var link = event.target.closest('a[href]');
        if (link && /^https?:$/.test(link.protocol) && (link.origin !== location.origin || link.pathname !== location.pathname)) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
      }, true);
      if (id === 'physica/projectile') {
        var title = document.querySelector('body > header');
        if (title) title.hidden = true;
      }
    }
    return;
  }
  var nav = document.querySelector('.kv-strip ul');
  if (!nav) return;
  var row = document.createElement('li'), a = document.createElement('a');
  var base = 'https://knovay.com/study/?lab=' + id + '&mode=learn';
  a.href = base;
  a.textContent = 'Study ↗';
  a.style.color = '#ffcf6b';
  a.setAttribute('aria-label','Study and compare this experiment');
  if (id === 'physica/projectile') {
    a.addEventListener('click', function () {
      if (typeof window.knovayLaunchState === 'function') a.href = base + '#left=' + window.knovayLaunchState();
    });
  }
  row.appendChild(a);
  nav.prepend(row);
})();
