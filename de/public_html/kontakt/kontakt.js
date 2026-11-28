(() => {
  'use strict';
  const form = document.getElementById('kontakt-form');
  if (!form || !window.fetch) return;
  const status = document.getElementById('kontakt-status');
  const button = form.querySelector('button[type="submit"]');
  let busy = false;

  const show = (text, ok) => {
    status.textContent = text;
    status.className = 'kontakt-status ' + (ok ? 'is-ok' : 'is-error');
    status.hidden = false;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    busy = true;
    button.disabled = true;
    status.hidden = true;
    const data = {
      name: form.elements.name.value,
      email: form.elements.email.value,
      message: form.elements.message.value,
      website: form.elements.website.value
    };
    try {
      const response = await fetch('/kontakt/senden.php', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.success === true) {
        form.reset();
        form.hidden = true;
        show(result.message || 'Danke! Deine Nachricht wurde gesendet.', true);
        status.focus();
        return;
      }
      show(result.message || 'Die Nachricht konnte nicht gesendet werden. Bitte schreib an info@heimwerkrechner.de.', false);
    } catch (_) {
      show('Die Nachricht konnte nicht gesendet werden. Bitte schreib an info@heimwerkrechner.de.', false);
    } finally {
      busy = false;
      button.disabled = false;
    }
  });
})();
