// Share only the appearance preference across pages on this origin.
{
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const storageKey = 'nepalipi-appearance';
  let preference = readPreference();

  function readPreference() {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved === 'ink' || saved === 'paper' ? saved : 'system';
    } catch {
      return 'system';
    }
  }

  function applyTheme() {
    root.dataset.theme = preference === 'system' ? (system.matches ? 'ink' : 'paper') : preference;
  }

  applyTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const appearance = document.querySelector('select.appearance');
    const themeColor = document.querySelector('meta[name="theme-color"]');

    function updateAppearance() {
      applyTheme();
      appearance.value = preference;
      themeColor.content = getComputedStyle(root).getPropertyValue('--page').trim();
    }

    appearance.addEventListener('change', () => {
      preference = appearance.value;
      try {
        if (preference === 'system') localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, preference);
      } catch {
        // The current page can still change its appearance when storage is disabled.
      }
      updateAppearance();
    });
    system.addEventListener('change', () => {
      if (preference === 'system') updateAppearance();
    });
    window.addEventListener('storage', event => {
      if (event.key === storageKey || event.key === null) {
        preference = readPreference();
        updateAppearance();
      }
    });
    updateAppearance();
    appearance.disabled = false;
  });
}
