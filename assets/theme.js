'use strict';

const RoomoryTheme = (() => {
  const key = 'roomory.theme';
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(night) {
    root.dataset.theme = night ? 'night' : 'day';
    themeColor.content = night ? '#0e182b' : '#526339';
  }

  function renderIllustration(image) {
    const illustration = image.dataset.illustration;
    if(illustration==='welcome'){const source=root.dataset.theme==='night'?'assets/roomory-welcome-matched-night.png':'assets/roomory-welcome-matched.png';if(image.getAttribute('src')!==source)image.src=source;return;}
    const dayExtension = illustration === 'gazebo' ? '.jpg' : '.png';
    const suffix = root.dataset.theme === 'night' ? '-night.jpg' : dayExtension;
    const source = `assets/hobbit-${illustration}${suffix}`;
    if (image.getAttribute('src') !== source) image.src = source;
  }

  let savedTheme;
  try { savedTheme = localStorage.getItem(key); } catch { /* Use the day theme when storage is disabled. */ }
  applyTheme(savedTheme === 'night');

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('#theme-toggle');
    const icon = toggle.querySelector('span');

    function render() {
      const night = root.dataset.theme === 'night';
      toggle.setAttribute('aria-pressed', String(night));
      toggle.title = night ? 'Включить дневную тему' : 'Включить ночную тему';
      icon.textContent = night ? '☼' : '☾';
      document.querySelectorAll('img[data-illustration]').forEach(renderIllustration);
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

  return { renderIllustration };
})();
