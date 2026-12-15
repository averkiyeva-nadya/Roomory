'use strict';

(() => {
  const key = 'roomory.theme';
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(night) {
    root.dataset.theme = night ? 'night' : 'day';
    themeColor.content = night ? '#111820' : '#faf8f4';
  }

  let savedTheme;
  try { savedTheme = localStorage.getItem(key); } catch { /* Use the day theme when storage is disabled. */ }
  applyTheme(savedTheme === 'night');

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('#theme-toggle');

    function render() {
      const night = root.dataset.theme === 'night';
      toggle.setAttribute('aria-pressed', String(night));
      toggle.title = night ? 'Включить дневную тему' : 'Включить ночную тему';
    }

    toggle.addEventListener('click', () => {
      applyTheme(root.dataset.theme !== 'night');
      render();
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* Keep the choice for this tab. */ }
    });
    window.addEventListener('storage', event => {
      if (event.key !== key) return;
      applyTheme(event.newValue === 'night');
      render();
    });
    render();
  });
})();
