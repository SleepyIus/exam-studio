// Apply the saved appearance before styles paint. Theme changes never rebuild the app.
(() => {
  const key = 'exam-studio-theme';
  const colors = {native: '#123c36', ati: '#164f78'};
  function apply(value) {
    const theme = Object.hasOwn(colors, value) ? value : 'native';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[theme]);
    const picker = document.getElementById('theme-select');
    if (picker) picker.value = theme;
    return theme;
  }
  try { apply(localStorage.getItem(key)); } catch { apply('native'); }
  document.addEventListener('change', event => {
    if (event.target.id !== 'theme-select') return;
    const theme = apply(event.target.value);
    let persisted = true;
    try { localStorage.setItem(key, theme); } catch { persisted = false; }
    document.dispatchEvent(new CustomEvent('exam-theme-change', {detail: {theme, persisted}}));
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      try { apply(localStorage.getItem(key)); } catch { /* Retain the current appearance. */ }
    }
  });
})();
