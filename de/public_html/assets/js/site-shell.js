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
