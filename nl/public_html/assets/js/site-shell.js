(() => {
  const path = window.location.pathname.replace(/index\.html$/, '');
  const calculatorPaths = new Set([
    '/klinkers-per-m2-berekenen/',
    '/tegels-berekenen/',
    '/laminaat-berekenen/',
    '/verf-berekenen/',
    '/beton-berekenen/',
    '/metselwerk-berekenen/',
    '/zonnepanelen-berekenen/',
    '/thuisbatterij-berekenen/',
    '/isolatie-berekenen/',
    '/warmtepomp-berekenen/'
  ]);
  const isProjectsPage = path.startsWith('/mijn-klussen/');
  const isKlusPage = path.startsWith('/digitale-klusgereedschappen')
    || path.startsWith('/klinkers-')
    || path.startsWith('/tegels-')
    || path.startsWith('/laminaat-')
    || path.startsWith('/verf-')
    || path.startsWith('/beton-')
    || path.startsWith('/metselwerk-');
  const section = isProjectsPage
    ? null
    : path === '/' || path.startsWith('/duurzaam-wonen') || path.startsWith('/zonnepanelen-') || path.startsWith('/thuisbatterij-') || path.startsWith('/salderen-') || path.startsWith('/isolatie-') || path.startsWith('/warmtepomp-') || path.startsWith('/airco-') || path.startsWith('/laadpaal-') || path.startsWith('/energiebesparing-')
    ? 'duurzaam'
    : path.startsWith('/digitale-waterpas')
      ? 'waterpas'
      : isKlusPage
        ? 'klus'
        : null;

  document.querySelectorAll('.product-tabs [data-section]').forEach((link) => {
    if (link.dataset.section === section) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('is-active');
      link.removeAttribute('aria-current');
    }
  });

  // Compact menu on mobile. Preserve the original anchors and app tab state.
  const tabs = document.querySelector('.platform-header .product-tabs');
  if (tabs && !tabs.querySelector('.nav-short')) {
    const labels = {
      '/duurzaam-wonen/': 'Duurzaam', '#duurzaam': 'Duurzaam',
      '/digitale-klusgereedschappen/': 'Klustools', '#klusgereedschappen': 'Klustools',
      '/digitale-waterpas/': 'Waterpas', '#waterpas': 'Waterpas'
    };
    const style = document.createElement('style');
    style.textContent = `
    .product-tabs .nav-short { display: none; }
    @media (max-width: 760px) {
      .product-tabs .nav-full { display: none; }
      .product-tabs .nav-short { display: inline; }
      .platform-topbar { flex-wrap: wrap; align-items: center; gap: 6px; }
      .platform-topbar .brand { flex-wrap: wrap; column-gap: 5px; row-gap: 0; line-height: 1.15; }
      .platform-topbar .utility-primary { padding-inline: 7px; white-space: nowrap; }
      .platform-nav-row { grid-template-columns: minmax(0, 1fr) 48px; gap: 6px; }
      .platform-nav-row .projects-button { width: 48px; min-height: 58px; padding: 0; gap: 0; border-radius: 16px; }
      .product-tabs { display: flex; flex-wrap: wrap; gap: 2px; padding: 3px; border-radius: 16px; }
      .product-tabs a { flex: 1 1 0; min-width: max-content; min-height: 48px; padding: 8px 3px; border-radius: 12px; hyphens: none; }
    }
  `;
    document.head.append(style);
    tabs.querySelectorAll('a').forEach(link => {
      const label = labels[link.getAttribute('href')] || (link.textContent.includes('Duurzaam') ? 'Duurzaam' : '');
      if (!label) return;
      const full = document.createElement('span');
      full.className = 'nav-full';
      full.append(...link.childNodes);
      const short = document.createElement('span');
      short.className = 'nav-short';
      short.textContent = label;
      link.append(full, short);
    });
  }

  const navRow = document.querySelector('.platform-nav-row');
  if (navRow && !navRow.querySelector('.projects-button')) {
    const projectsButton = document.createElement('a');
    projectsButton.className = 'projects-button';
    projectsButton.href = '/mijn-klussen/';
    projectsButton.setAttribute('aria-label', 'Mijn materiaallijst');
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '◰';
    projectsButton.append(icon, document.createTextNode('Materiaallijst'));
    if (isProjectsPage) projectsButton.setAttribute('aria-current', 'page');
    navRow.appendChild(projectsButton);
  }

  if (calculatorPaths.has(path)) {
    const result = document.querySelector('.result-card, .result-panel');
    if (result && !result.querySelector('.project-result-link')) {
      const projectLink = document.createElement('a');
      projectLink.className = 'project-result-link';
      projectLink.href = '/mijn-klussen/';
      projectLink.textContent = 'Naar je materiaallijst';
      result.appendChild(projectLink);
    }
  }

  const skipLink = document.querySelector('.skip-link');
  if (skipLink && !document.getElementById('main')) {
    const target = document.querySelector('main, .calc-hero, .page-header, .hero');
    if (target) target.id = 'main';
  }

  let deferredPrompt = null;
  const installButtons = [...document.querySelectorAll('[data-install-button]')];
  const updateInstallButtons = (available) => {
    installButtons.forEach((button) => {
      button.hidden = !available;
    });
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    updateInstallButtons(true);
  });

  installButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      updateInstallButtons(false);
    });
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    updateInstallButtons(false);
    document.querySelectorAll('[data-install-status]').forEach((node) => {
      node.textContent = 'Klusrekentools is geïnstalleerd.';
    });
  });

  const agent = navigator.userAgent || '';
  const platform = /iPad|iPhone|iPod/.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    ? 'ios'
    : /Android/i.test(agent)
      ? 'android'
      : 'desktop';
  document.documentElement.dataset.platform = platform;
  document.querySelectorAll('[data-platform-tip]').forEach((node) => {
    node.hidden = node.dataset.platformTip !== platform;
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/service-worker.js').catch(() => undefined));
  }
})();
