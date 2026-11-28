(function attachConsentModule(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.KlusConsent = api.bootstrapBrowser(root, root.document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function consentFactory() {
  'use strict';

  const CONSENT_GRANTED = 'granted';
  const CONSENT_DENIED = 'denied';
  const STORAGE_KEY = 'heimwerkrechner_consent_v1';
  // heimwerkrechner.de: Analytics ist ausgeschaltet, bis eine eigene GA4-Datenstrom-ID für diese Domain existiert.
  // Solange dies false ist, erscheint kein Einwilligungsbanner, es wird keine Wahl gespeichert und kein Analytics geladen.
  // Zum Einschalten: dies auf true setzen UND GA4_MEASUREMENT_ID in analytics.js eintragen, Datenschutzerklärung
  // anpassen und die Cache-Version (Service Worker und ?v=-URLs) erhöhen.
  const ANALYTICS_AVAILABLE = true;

  function createConsentPayload(state) {
    return {
      analytics_storage: state === CONSENT_GRANTED ? CONSENT_GRANTED : CONSENT_DENIED,
      ad_storage: CONSENT_DENIED,
      ad_user_data: CONSENT_DENIED,
      ad_personalization: CONSENT_DENIED
    };
  }

  function isStoredChoice(value) {
    return value === CONSENT_GRANTED || value === CONSENT_DENIED;
  }

  function createConsentManager(dependencies) {
    const {
      readStored,
      writeStored,
      sendConsent,
      emitConsent,
      removeAnalyticsCookies,
      ui,
      analyticsAvailable = true
    } = dependencies;
    let choice = null;
    let initialized = false;

    const getState = () => choice === CONSENT_GRANTED ? CONSENT_GRANTED : CONSENT_DENIED;

    function safelyReadStored() {
      try {
        return readStored();
      } catch (_) {
        return null;
      }
    }

    function safelyWriteStored(value) {
      try {
        writeStored(value);
      } catch (_) {
        // The in-memory choice still applies for the current document.
      }
    }

    function initialize() {
      if (initialized) return getState();
      initialized = true;
      sendConsent('default', createConsentPayload(CONSENT_DENIED));
      if (!analyticsAvailable) {
        emitConsent(CONSENT_DENIED);
        return CONSENT_DENIED;
      }
      ui.ensureSettingsLinks();

      const stored = safelyReadStored();
      if (isStoredChoice(stored)) {
        choice = stored;
        sendConsent('update', createConsentPayload(choice));
      } else {
        ui.open(CONSENT_DENIED);
      }
      emitConsent(getState());
      return getState();
    }

    function accept() {
      if (!initialized) initialize();
      if (!analyticsAvailable) return CONSENT_DENIED;
      choice = CONSENT_GRANTED;
      safelyWriteStored(choice);
      sendConsent('update', createConsentPayload(choice));
      emitConsent(choice);
      ui.close();
      return choice;
    }

    function reject() {
      if (!initialized) initialize();
      choice = CONSENT_DENIED;
      safelyWriteStored(choice);
      sendConsent('update', createConsentPayload(choice));
      removeAnalyticsCookies();
      emitConsent(choice);
      ui.close();
      return choice;
    }

    function openSettings() {
      if (!initialized) initialize();
      if (!analyticsAvailable) return;
      ui.open(getState());
    }

    return { initialize, getState, accept, reject, openSettings };
  }

  function createBrowserUi(root, document) {
    let manager = null;
    let banner = null;
    let settingsOpener = null;

    function ensureStylesheet() {
      if (document.getElementById('krt-consent-styles')) return;
      const stylesheet = document.createElement('link');
      stylesheet.id = 'krt-consent-styles';
      stylesheet.rel = 'stylesheet';
      stylesheet.href = '/assets/css/consent.css?v=20261128-rc-3';
      document.head.appendChild(stylesheet);
    }

    function createChoiceButton(label, state) {
      const button = document.createElement('button');
      button.setAttribute('type', 'button');
      button.className = 'krt-consent-choice';
      button.dataset.consentChoice = state;
      button.textContent = label;
      button.addEventListener('click', () => {
        if (!manager) return;
        if (state === CONSENT_GRANTED) manager.accept();
        else manager.reject();
      });
      return button;
    }

    function ensureBanner() {
      if (banner) return banner;
      ensureStylesheet();
      banner = document.createElement('section');
      banner.id = 'krt-consent-banner';
      banner.className = 'krt-consent-banner';
      banner.setAttribute('role', 'dialog');
      banner.setAttribute('aria-modal', 'false');
      banner.setAttribute('aria-labelledby', 'krt-consent-title');
      banner.setAttribute('aria-describedby', 'krt-consent-description');
      banner.setAttribute('aria-live', 'polite');
      banner.hidden = true;

      const inner = document.createElement('div');
      inner.className = 'krt-consent-inner';
      const copy = document.createElement('div');
      copy.className = 'krt-consent-copy';
      const heading = document.createElement('div');
      heading.className = 'krt-consent-heading';
      const title = document.createElement('h2');
      title.id = 'krt-consent-title';
      title.textContent = 'Statistik-Cookies';
      const description = document.createElement('p');
      description.id = 'krt-consent-description';
      description.textContent = 'Mit deiner Zustimmung misst Google Analytics 4 Besuche und setzt Statistik-Cookies.';
      const links = document.createElement('p');
      links.className = 'krt-consent-links';
      const privacyLink = document.createElement('a');
      privacyLink.href = '/datenschutz/';
      privacyLink.textContent = 'Datenschutz';
      const imprintLink = document.createElement('a');
      imprintLink.href = '/impressum/';
      imprintLink.textContent = 'Impressum';
      links.append(privacyLink, imprintLink);
      heading.append(title, links);
      copy.append(heading, description);

      const actions = document.createElement('div');
      actions.className = 'krt-consent-actions';
      actions.append(
        createChoiceButton('Ablehnen', CONSENT_DENIED),
        createChoiceButton('Akzeptieren', CONSENT_GRANTED)
      );
      inner.append(copy, actions);
      banner.append(inner);
      // Vooraan in de pagina, zodat toetsenbord- en schermlezergebruikers de keuze als eerste bereiken.
      document.body.insertBefore(banner, document.body.firstChild);
      return banner;
    }

    function hasSettingsControl(footer) {
      if (typeof footer.querySelector === 'function') return Boolean(footer.querySelector('[data-cookie-settings]'));
      return Array.isArray(footer.children) && footer.children.some((child) => child && child.dataset && child.dataset.cookieSettings !== undefined);
    }

    function createSettingsButton() {
      const button = document.createElement('button');
      button.setAttribute('type', 'button');
      button.setAttribute('aria-haspopup', 'dialog');
      button.className = 'krt-consent-settings';
      button.dataset.cookieSettings = '';
      button.textContent = 'Cookie-Einstellungen';
      button.addEventListener('click', () => {
        if (!manager) return;
        settingsOpener = button;
        manager.openSettings();
        banner.querySelector('.krt-consent-choice').focus();
      });
      return button;
    }

    function ensureSettingsLinks() {
      ensureStylesheet();
      const footers = [...document.querySelectorAll('.site-footer .footer-bottom')];
      footers.forEach((footer) => {
        if (hasSettingsControl(footer)) return;
        footer.appendChild(createSettingsButton());
      });
      if (footers.length || document.getElementById('krt-consent-footer')) return;
      const fallback = document.createElement('footer');
      fallback.id = 'krt-consent-footer';
      fallback.className = 'krt-consent-footer';
      fallback.setAttribute('aria-label', 'Datenschutz-Einstellungen');
      fallback.appendChild(createSettingsButton());
      document.body.appendChild(fallback);
    }

    function open(state) {
      const node = ensureBanner();
      node.dataset.consentState = state;
      node.hidden = false;
    }

    function close() {
      if (banner) banner.hidden = true;
      if (settingsOpener) {
        settingsOpener.focus();
        settingsOpener = null;
      }
    }

    return {
      setManager(value) { manager = value; },
      ensureSettingsLinks,
      open,
      close
    };
  }

  function removeBrowserAnalyticsCookies(root, document) {
    const cookieNames = String(document.cookie || '')
      .split(';')
      .map((part) => part.trim().split('=')[0])
      .filter((name) => name === '_ga' || name.startsWith('_ga_'));
    const hostname = root.location && root.location.hostname ? root.location.hostname : '';
    const domains = hostname.endsWith('heimwerkrechner.de') ? ['', 'Domain=.heimwerkrechner.de; '] : [''];
    cookieNames.forEach((name) => {
      domains.forEach((domain) => {
        document.cookie = `${name}=; ${domain}Path=/; Max-Age=0; SameSite=Lax`;
      });
    });
  }

  function bootstrapBrowser(root, document) {
    root.dataLayer = root.dataLayer || [];
    root.gtag = root.gtag || function gtag() {
      root.dataLayer.push(arguments);
    };

    const ui = createBrowserUi(root, document);
    const manager = createConsentManager({
      readStored: () => root.localStorage.getItem(STORAGE_KEY),
      writeStored: (value) => root.localStorage.setItem(STORAGE_KEY, value),
      sendConsent: (command, payload) => root.gtag('consent', command, payload),
      emitConsent: (state) => root.dispatchEvent(new root.CustomEvent('klusrekentools:consent', {
        detail: { analytics: state }
      })),
      removeAnalyticsCookies: () => removeBrowserAnalyticsCookies(root, document),
      ui,
      analyticsAvailable: ANALYTICS_AVAILABLE
    });
    ui.setManager(manager);
    manager.initialize();
    return manager;
  }

  return {
    CONSENT_GRANTED,
    CONSENT_DENIED,
    STORAGE_KEY,
    ANALYTICS_AVAILABLE,
    createConsentPayload,
    createConsentManager,
    createBrowserUi,
    removeBrowserAnalyticsCookies,
    bootstrapBrowser
  };
});
