(() => {
  const form = document.querySelector('#reservation-form');
  if (!form) return;

  const status = document.querySelector('#reservation-status');
  const button = form.querySelector('button[type="submit"]');
  let reference = '';
  let fingerprint = '';
  let busy = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (busy || !form.reportValidity()) return;

    const fields = Object.fromEntries(new FormData(form));
    const currentFingerprint = JSON.stringify(fields);
    if (!reference || fingerprint !== currentFingerprint) {
      reference = crypto.randomUUID();
      fingerprint = currentFingerprint;
    }

    busy = true;
    button.disabled = true;
    status.textContent = 'Registrando tu solicitud…';
    try {
      const response = await fetch('/api/reservas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, referencia: reference }),
        signal: AbortSignal.timeout(45000),
      });
      const result = await response.json();
      status.textContent = result.message || result.error || 'No pudimos verificar la solicitud.';
      if (response.ok && result.saved) {
        status.textContent += ' Referencia: ' + result.reference;
        form.reset();
        form.elements.hora.setCustomValidity('');
        reference = '';
      } else if (response.status === 409) {
        reference = '';
      }
    } catch {
      status.textContent = 'No pudimos verificar el envío. Reintenta con los mismos datos.';
    } finally {
      busy = false;
      button.disabled = false;
    }
  }, { capture: true });
})();
