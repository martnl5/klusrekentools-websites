(() => {
  const path = window.location.pathname.replace(/index\.html$/, '');
  const calculatorPaths = new Set([
    '/pflastersteine-berechnen/',
    '/fliesen-berechnen/',
    '/laminat-berechnen/',
    '/wandfarbe-berechnen/',
    '/tapete-berechnen/',
    '/beton-berechnen/',
    '/mauerwerk-berechnen/',
    '/photovoltaik-berechnen/',
    '/stromspeicher-berechnen/',
    '/daemmung-berechnen/',
    '/waermepumpe-berechnen/'
  ]);
  const isProjectsPage = path.startsWith('/meine-projekte/');
  const isKlusPage = path.startsWith('/heimwerker-rechner')
    || path.startsWith('/pflastersteine-')
    || path.startsWith('/fliesen-')
    || path.startsWith('/laminat-')
    || path.startsWith('/wandfarbe-')
    || path.startsWith('/tapete-')
    || path.startsWith('/beton-')
    || path.startsWith('/mauerwerk-');
  const section = isProjectsPage
    ? null
    : path === '/' || path.startsWith('/nachhaltig-wohnen') || path.startsWith('/photovoltaik-') || path.startsWith('/stromspeicher-') || path.startsWith('/daemmung-') || path.startsWith('/waermepumpe-') || path.startsWith('/klimaanlage-') || path.startsWith('/wallbox-') || path.startsWith('/energie-sparen-')
    ? 'duurzaam'
    : path.startsWith('/digitale-wasserwaage')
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

  const tabs = document.querySelector('.platform-nav-row .product-tabs');
  if (tabs) {
    const labels = {
      'Nachhaltig Wohnen': 'Energie',
      'Heimwerker-Rechner': 'Rechner',
      'Digitale Wasserwaage': 'Wasserwaage'
    };
    const mobile = window.matchMedia('(max-width: 760px)');
    const links = Array.from(tabs.querySelectorAll('a'), link => [link, link.textContent.trim()]);
    const updateLabels = () => {
      for (const [link, full] of links) {
        if (labels[full]) link.textContent = mobile.matches ? labels[full] : full;
      }
    };
    updateLabels();
    mobile.addEventListener('change', updateLabels);

    const style = document.createElement('style');
    style.textContent = `
      .platform-topbar { flex-wrap: wrap; }
      .platform-nav-row .product-tabs { display: flex; flex-wrap: wrap; }
      .platform-nav-row .product-tabs a { flex: 1 1 0; min-width: min-content; overflow-wrap: normal; hyphens: none; }
      .platform-nav-row .projects-button { min-width: min-content; }
      @media (max-width: 760px) {
        .platform-topbar { align-items: center; gap: 6px; }
        .platform-topbar .brand { flex-wrap: wrap; column-gap: 5px; row-gap: 0; line-height: 1.15; }
        .platform-topbar .utility-primary { min-width: max-content; padding-inline: 7px; white-space: nowrap; }
        .platform-nav-row .projects-button span { line-height: 1.4; }
        .platform-nav-row { grid-template-columns: minmax(0, 1fr) auto; gap: 6px; }
        .platform-nav-row .projects-button { width: 48px; min-height: 58px; padding: 0; gap: 0; border-radius: 16px; }
        .platform-nav-row .product-tabs { gap: 2px; padding: 3px; border-radius: 16px; }
        .platform-nav-row .product-tabs a { min-width: max-content; min-height: 48px; padding: 8px 3px; border-radius: 12px; }
      }
    `;
    document.head.append(style);
  }


  const navRow = document.querySelector('.platform-nav-row');
  if (navRow && !navRow.querySelector('.projects-button')) {
    const projectsButton = document.createElement('a');
    projectsButton.className = 'projects-button';
    projectsButton.href = '/meine-projekte/';
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '◰';
    projectsButton.append(icon, document.createTextNode('Meine Projekte'));
    if (isProjectsPage) projectsButton.setAttribute('aria-current', 'page');
    navRow.appendChild(projectsButton);
  }

  if (calculatorPaths.has(path)) {
    const result = document.querySelector('.result-card, .result-panel');
    if (result && !result.querySelector('.project-result-link')) {
      const projectLink = document.createElement('a');
      projectLink.className = 'project-result-link';
      projectLink.href = '/meine-projekte/';
      projectLink.textContent = 'Zur Materialliste';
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
      node.textContent = 'HeimwerkRechner ist installiert.';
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

  // Offline-Speicher (Service Worker) erst einrichten, wenn jemand die Web-App ausdrücklich nutzt: auf /app/ oder
  // /webapp/, in der installierten App oder wenn bereits ein Service Worker aktiv ist (dann nur aktualisieren).
  // Hintergrund: § 25 TDDDG; normale Seitenbesuche legen so keinen Offline-Speicher an.
  const wantsOfflineApp = path.startsWith('/app/') || path.startsWith('/webapp/')
    || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
    || navigator.standalone === true;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const alreadyActive = Boolean(navigator.serviceWorker.controller);
    if (wantsOfflineApp || alreadyActive) {
      window.addEventListener('load', () => navigator.serviceWorker.register('/service-worker.js').catch(() => undefined));
    }
  }
})();
