(function attachConsentModule(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.KlusConsent = api.bootstrapBrowser(root, root.document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function consentFactory() {
  'use strict';

  const CONSENT_GRANTED = 'granted';
  const CONSENT_DENIED = 'denied';
  const STORAGE_KEY = 'klusrekentools_consent_v1';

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
      ui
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
      ui.open(getState());
    }

    return { initialize, getState, accept, reject, openSettings };
  }

  function createBrowserUi(root, document) {
    let manager = null;
    let banner = null;

    function ensureStylesheet() {
      if (document.getElementById('krt-consent-styles')) return;
      const stylesheet = document.createElement('link');
      stylesheet.id = 'krt-consent-styles';
      stylesheet.rel = 'stylesheet';
      stylesheet.href = '/assets/css/consent.css?v=20261130-rc-6';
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
      const label = document.createElement('span');
      label.className = 'krt-consent-label';
      label.textContent = 'Privacyvoorkeur';
      const title = document.createElement('h2');
      title.id = 'krt-consent-title';
      title.textContent = 'Help Klusrekentools verbeteren';
      const description = document.createElement('p');
      description.id = 'krt-consent-description';
      description.textContent = 'Met jouw toestemming meten we pagina- en functiegebruik met Google Analytics 4. Invoer uit calculators en projecten sturen we nooit mee.';
      const privacyLink = document.createElement('a');
      privacyLink.href = '/privacybeleid/';
      privacyLink.textContent = 'Lees het privacybeleid';
      copy.append(label, title, description, privacyLink);

      const actions = document.createElement('div');
      actions.className = 'krt-consent-actions';
      actions.append(
        createChoiceButton('Accepteren', CONSENT_GRANTED),
        createChoiceButton('Weigeren', CONSENT_DENIED)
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
      button.textContent = 'Cookie-instellingen';
      button.addEventListener('click', () => manager && manager.openSettings());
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
      fallback.setAttribute('aria-label', 'Privacy-instellingen');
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
    const domains = hostname.endsWith('klusrekentools.nl') ? ['', 'Domain=.klusrekentools.nl; '] : [''];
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
      ui
    });
    ui.setManager(manager);
    manager.initialize();
    return manager;
  }

  return {
    CONSENT_GRANTED,
    CONSENT_DENIED,
    STORAGE_KEY,
    createConsentPayload,
    createConsentManager,
    createBrowserUi,
    removeBrowserAnalyticsCookies,
    bootstrapBrowser
  };
});
