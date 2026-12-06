const form = document.querySelector('#login');
const msg = document.querySelector('#msg');
const go = document.querySelector('#go');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.hidden = true;
  const password = document.querySelector('#password').value;
  if (!password) return;
  go.disabled = true;
  go.textContent = 'Signing in…';
  try {
    const r = await fetch(location.origin + '/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (r.ok) { location.href = '/admin/'; return; }
    msg.textContent = r.status === 429 ? 'Too many tries. Wait 15 minutes and try again.' : 'Wrong password.';
  } catch {
    msg.textContent = 'Could not reach the server.';
  }
  msg.hidden = false;
  go.disabled = false;
  go.textContent = 'Sign in';
  document.querySelector('#password').select();
});
