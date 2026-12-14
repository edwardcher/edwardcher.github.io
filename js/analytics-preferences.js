(() => {
  const key = 'umami.disabled';
  const status = document.getElementById('status');

  function render(saveFailed = false) {
    const reasons = [];
    let preference = 'Unknown';
    try {
      const disabled = Boolean(localStorage.getItem(key));
      preference = disabled ? 'Off' : 'On (default)';
      if (disabled) reasons.push('browser preference');
    } catch {
      reasons.push('storage unavailable');
    }
    if (navigator.globalPrivacyControl === true) reasons.push('GPC');
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1') reasons.push('DNT');
    if (location.protocol !== 'https:' || location.hostname !== 'edwardcher.online') reasons.push('outside production');
    if (window.top !== window.self) reasons.push('embedded page');

    const effective = reasons.length ? 'Off (' + reasons.join(', ') + ')' : 'Allowed on other pages';
    status.textContent = (saveFailed ? 'Could not save. ' : '') +
      'Preference: ' + preference + ' · Analytics: ' + effective;
  }

  for (const id of ['disable', 'enable']) {
    document.getElementById(id).onclick = () => {
      try {
        if (id === 'disable') localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
      } catch {
        render(true);
        return;
      }
      render();
    };
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) render();
  });
  window.addEventListener('pageshow', () => render());
  render();
})();
