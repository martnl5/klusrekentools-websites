(() => {
  const tabs = [...document.querySelectorAll('[data-app-tab]')];
  const panels = [...document.querySelectorAll('.app-panel-view')];
  if (!tabs.length || !panels.length) return;

  const activate = (name, updateHash = true) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.appTab === name;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => {
      panel.hidden = panel.id !== `panel-${name}`;
    });
    if (updateHash) history.replaceState(null, '', `#${name}`);
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', (event) => {
      event.preventDefault();
      activate(tab.dataset.appTab);
    });
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const offset = event.key === 'ArrowRight' ? 1 : -1;
      const next = tabs[(index + offset + tabs.length) % tabs.length];
      activate(next.dataset.appTab);
      next.focus();
    });
  });

  const requested = location.hash.slice(1);
  activate(tabs.some((tab) => tab.dataset.appTab === requested) ? requested : 'klusgereedschappen', false);

  const networkStatus = document.querySelector('[data-network-status]');
  if (networkStatus) {
    const renderNetwork = () => {
      networkStatus.textContent = navigator.onLine ? 'Online' : 'Offline · eerder bezochte tools blijven beschikbaar';
      networkStatus.dataset.online = String(navigator.onLine);
    };
    window.addEventListener('online', renderNetwork);
    window.addEventListener('offline', renderNetwork);
    renderNetwork();
  }
})();

