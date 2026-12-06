// Questions shown in a box on the page itself, instead of alert() / confirm() / prompt().
// Some browsers block those popups (the browser pane in the Claude app, many in-app browsers on phones),
// and then buttons that use them silently do nothing.
//
//   await ask({ title, text, fields: [{ label, value, placeholder, inputmode, readonly }], ok, cancel, danger })
//     -> null if cancelled; true (no fields) or an array of the typed values
//   await confirmBox(text, opts) -> true / false
//   await tell(text, opts)       -> a message with one OK button

const el = (tag, text = '', cls = '') => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};

export function ask({ title = '', text = '', fields = [], ok = 'OK', cancel = 'Cancel', danger = false } = {}) {
  return new Promise((resolve) => {
    const d = el('dialog', '', 'dlg');
    const form = el('form');
    if (title) form.append(el('h3', title));
    for (const line of String(text).split('\n')) if (line.trim()) form.append(el('p', line));
    const inputs = fields.map((f) => {
      const label = el('label', f.label || '');
      const input = el('input');
      input.type = 'text';
      input.value = f.value ?? '';
      input.placeholder = f.placeholder || '';
      input.autocomplete = 'off';
      if (f.inputmode) input.inputMode = f.inputmode;
      if (f.readonly) { input.readOnly = true; input.spellcheck = false; input.className = 'dlg-readonly'; }
      // Enter = OK, also in a read-only box (browsers do not submit a form from one)
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); } });
      label.append(input);
      form.append(label);
      return input;
    });
    const row = el('div', '', 'dlg-buttons');
    if (cancel !== null) {
      const no = el('button', cancel, 'dlg-cancel');
      no.type = 'button';
      no.addEventListener('click', () => d.close());
      row.append(no);
    }
    const yes = el('button', ok, 'dlg-ok' + (danger ? ' danger' : ''));
    yes.type = 'submit';
    row.append(yes);
    form.append(row);
    d.append(form);
    document.body.append(d);

    let result = null;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      result = fields.length ? inputs.map((i) => i.value) : true;
      d.close();
    });
    d.addEventListener('close', () => { d.remove(); resolve(result); }); // Esc also closes = cancel
    d.showModal();
    if (inputs[0]) { inputs[0].focus(); inputs[0].select(); } else yes.focus();
  });
}

export const confirmBox = async (text, opts = {}) => (await ask({ text, ...opts })) === true;
export const tell = (text, opts = {}) => ask({ text, cancel: null, ...opts }).then(() => {});
