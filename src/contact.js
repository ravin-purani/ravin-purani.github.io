// Opens the contact form and sends the message without leaving the page.
// Without this file, "Say hello" is a plain email link.
const dialog = document.getElementById('hello');
const openButton = document.getElementById('hello-button');

if (typeof dialog?.showModal === 'function') {
  const form = dialog.querySelector('form');
  const send = form.querySelector('[type=submit]');
  const error = dialog.querySelector('.error');
  const sent = dialog.querySelector('.sent');
  const title = document.getElementById('hello-title');

  document.getElementById('hello-link').hidden = true;
  openButton.hidden = false;

  openButton.addEventListener('click', () => {
    if (sent.textContent) {
      sent.textContent = '';
      form.hidden = false;
    }
    dialog.showModal();
    form.elements.name.focus();
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (send.disabled) return;
    error.textContent = '';
    send.disabled = true;
    send.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error('not accepted');
      form.reset();
      form.hidden = true;
      sent.textContent = 'Thank you. Your message is on its way.';
      title.focus();
    } catch {
      error.textContent = 'Sorry, your message was not sent. Your text is still here, so please try again, or use the email address below.';
    } finally {
      send.disabled = false;
      send.textContent = 'Send message';
    }
  });
}
