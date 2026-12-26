document.documentElement.classList.add('js');
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const store = {
  get() { try { const v = JSON.parse(localStorage.getItem('asr-quote')); return Array.isArray(v) ? v : []; } catch { return []; } },
  set(v) { try { localStorage.setItem('asr-quote', JSON.stringify(v)); } catch {} },
};
let picked = store.get();

const menu = $('.menu');
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
});

const matches = (text, query) => query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text.includes(w));

function render() {
  const n = picked.length;
  $('#count').hidden = !n;
  $('#count').textContent = n;
  document.querySelectorAll('.add').forEach((b) => {
    const on = picked.includes(b.dataset.test);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? 'Added' : 'Add to quote';
    b.setAttribute('aria-label', b.textContent + ': ' + b.dataset.test);
  });
  if ($('#tray')) {
    $('#tray').hidden = !n;
    $('#tray span').textContent = n + (n === 1 ? ' test selected' : ' tests selected');
  }
  if ($('#picked')) {
    $('#picked').hidden = !n;
    $('#picked ul').replaceChildren(...picked.map((t) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'Remove';
      b.setAttribute('aria-label', 'Remove ' + t);
      b.onclick = () => toggle(t);
      li.append(t, b);
      return li;
    }));
  }
}
function toggle(t) {
  picked = picked.includes(t) ? picked.filter((x) => x !== t) : [...picked, t];
  store.set(picked);
  render();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.add');
  if (b) toggle(b.dataset.test);
});

// Home: show matches as you type
const ask = $('#ask');
if (ask) {
  const rows = [...document.querySelectorAll('#answers li')];
  const show = () => {
    const hits = rows.filter((r) => matches(r.dataset.search, ask.value));
    rows.forEach((r) => { r.hidden = true; });
    hits.slice(0, 4).forEach((r) => { r.hidden = false; });
    $('#more').textContent = !hits.length ? 'No match. Send us the specification' : hits.length > 4 ? `See all ${hits.length} tests` : 'Browse every test';
    $('#more').href = !hits.length ? 'contact.html' : hits.length > 4 && ask.value ? 'tests.html?q=' + encodeURIComponent(ask.value) : 'tests.html';
  };
  ask.addEventListener('input', show);
  document.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => { ask.value = b.dataset.try; show(); }));
  show();
}

const filter = $('#filter');
if (filter) {
  const chips = [...document.querySelectorAll('.chips button')];
  let group = chips.some((c) => c.dataset.group === params.get('group')) ? params.get('group') : '';
  filter.value = params.get('q') || '';
  const apply = () => {
    let total = 0;
    document.querySelectorAll('.group').forEach((s) => {
      let shown = 0;
      s.querySelectorAll('li').forEach((li) => {
        const hit = (!group || s.dataset.group === group) && matches(li.dataset.search, filter.value);
        li.hidden = !hit;
        shown += hit;
      });
      s.hidden = !shown;
      total += shown;
    });
    chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.group === group));
    $('#empty').hidden = !!total;
    $('#status').textContent = total + (total === 1 ? ' test' : ' tests');
  };
  filter.addEventListener('input', apply);
  chips.forEach((c) => c.addEventListener('click', () => { group = c.dataset.group; apply(); }));
  apply();
}

const form = $('#quote');
if (form) {
  const course = params.get('course');
  if (course) form.details.value = 'NDT training: ' + course + '. Please send upcoming batch dates.';
  const compose = () => {
    const bad = [...form.querySelectorAll('input,textarea')].filter((f) => {
      const invalid = !f.checkValidity() || (f.required && !f.value.trim());
      f.setAttribute('aria-invalid', invalid);
      return invalid;
    });
    $('#error').textContent = bad.length ? 'Add your name, a valid email and a few details.' : '';
    if (bad.length) { bad[0].focus(); return null; }
    const d = Object.fromEntries(new FormData(form));
    const parts = [d.details.trim()];
    if (picked.length) parts.push('Tests:\n- ' + picked.join('\n- '));
    parts.push([d.name, d.company, d.email, d.phone].filter(Boolean).join('\n'));
    return parts.join('\n\n');
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = compose();
    if (body) location.href = 'mailto:' + form.dataset.email + '?subject=' + encodeURIComponent('Quote request') + '&body=' + encodeURIComponent(body);
  });
  $('#copy').addEventListener('click', async (e) => {
    const body = compose();
    if (!body) return;
    try { await navigator.clipboard.writeText(body); e.target.textContent = 'Copied'; }
    catch { $('#error').textContent = 'Copying is blocked in this browser. Use the email button or call us.'; }
  });
}
render();
