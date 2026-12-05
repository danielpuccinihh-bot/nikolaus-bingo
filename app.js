(() => {
  'use strict';

  const API = (window.API_URL || '').trim();
  const FIELDS = window.FIELDS;
  const FREE = window.FREE;
  const BYID = Object.fromEntries(FIELDS.concat([FREE]).map(f => [f.id, f]));
  const CENTER = 12;
  const POLL_MS = 15000;

  // Alle 12 Gewinnlinien: 5 Reihen, 5 Spalten, 2 Diagonalen
  const LINES = [];
  for (let i = 0; i < 5; i++) {
    LINES.push([0, 1, 2, 3, 4].map(j => i * 5 + j));
    LINES.push([0, 1, 2, 3, 4].map(j => j * 5 + i));
  }
  LINES.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).trim().replace(/\s+/g, ' ');
  const key = s => norm(s).toLowerCase();
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem(window.SEED + ':' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(window.SEED + ':' + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- Karte aus Namen ableiten ----------
  function hash(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return h >>> 0;
  }
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const cardCache = {};
  function cardFor(name) {
    const k = key(name);
    if (cardCache[k]) return cardCache[k];
    const r = rng(hash(k + '|' + window.SEED));
    const ids = FIELDS.map(f => f.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const card = ids.slice(0, 24);
    card.splice(CENTER, 0, FREE.id);
    return (cardCache[k] = card);
  }
  const winLines = marks => LINES.filter(l => l.every(p => marks.has(p)));

  // ---------- Zustand ----------
  let me = null;
  let marks = new Set([CENTER]);
  let remote = { players: {}, ticker: [], ok: null, at: 0 };

  function loadMe(name) {
    me = norm(name);
    store.set('nb_user', me);
    marks = new Set(store.get('nb_marks_' + key(me), []).concat([CENTER]));
  }
  const saveMarks = () => store.set('nb_marks_' + key(me), [...marks].sort((a, b) => a - b));

  // ---------- Senden mit Warteschlange ----------
  // Ausstehende Meldungen bleiben im Speicher, bis die Tabelle sie angenommen hat.
  let sending = false;
  function queue(item) {
    let out = store.get('nb_outbox', []);
    if (item.type === 'state') out = out.filter(o => !(o.type === 'state' && key(o.user) === key(item.user)));
    out.push(item);
    store.set('nb_outbox', out);
    flush();
  }
  async function flush() {
    if (!API || sending) return;
    sending = true;
    try {
      let out = store.get('nb_outbox', []);
      while (out.length) {
        const item = out[0];
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(item) });
        const j = await r.json();
        if (!j.ok) console.warn('Tabelle lehnt ab:', j);
        out = store.get('nb_outbox', []);
        out.shift();
        store.set('nb_outbox', out);
      }
    } catch (e) {
      console.warn('Senden fehlgeschlagen, später nochmal', e);
    } finally {
      sending = false;
    }
  }
  function pushState() {
    queue({ type: 'state', user: me, value: JSON.stringify({ m: [...marks].filter(p => p !== CENTER).sort((a, b) => a - b), l: winLines(marks).length }) });
  }

  // ---------- Empfangen ----------
  async function pull() {
    if (!API) return;
    try {
      const r = await fetch(API + (API.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || 'Fehler');
      digest(j.rows || []);
      remote.ok = true;
    } catch (e) {
      console.warn('Laden fehlgeschlagen', e);
      remote.ok = false;
    }
    remote.at = Date.now();
    renderBoard();
    flush();
  }

  // rows: [zeit, typ, person, wert]
  function digest(rows) {
    rows = rows.filter(r => r[0] >= (window.RESET_AFTER || 0)).sort((a, b) => a[0] - b[0]);
    const players = {};
    const ticker = [];
    const bingos = [];
    for (const [t, type, user, value] of rows) {
      const k = key(user);
      if (!k) continue;
      const p = players[k] || (players[k] = { name: norm(user), marks: new Set([CENTER]), lines: 0, last: 0 });
      p.name = norm(user);
      p.last = t;
      if (type === 'state') {
        let v; try { v = JSON.parse(value); } catch { continue; }
        const next = new Set((v.m || []).filter(n => n >= 0 && n < 25).concat([CENTER]));
        const card = cardFor(user);
        for (const pos of next) if (!p.marks.has(pos)) {
          const f = BYID[card[pos]];
          if (f) ticker.push({ t, html: `<b>${esc(p.name)}</b>: ${f.e} ${esc(f.t)}` });
        }
        p.marks = next;
        p.lines = winLines(next).length;
      } else if (type === 'bingo') {
        const n = parseInt(value, 10) || 1;
        const id = k + '#' + n;
        // Gleiche Linienzahl nur einmal melden (z. B. abgehakt, zurück, wieder abgehakt)
        if (!bingos.some(b => b.id === id)) {
          bingos.push({ id, t, user: p.name, n });
          ticker.push({ t, bingo: true, html: `🔔 <b>${esc(p.name)}</b> hat Bingo${n > 1 ? ' Nr. ' + n : ''}! Alle anderen trinken.` });
        }
      }
    }
    remote.players = players;
    remote.ticker = ticker.reverse().slice(0, 40);

    // Neue Bingos der anderen anzeigen
    let seen = store.get('nb_seen', null);
    const firstLoad = seen === null;
    seen = new Set(seen || []);
    const fresh = bingos.filter(b => !seen.has(b.id));
    fresh.forEach(b => seen.add(b.id));
    store.set('nb_seen', [...seen]);
    if (!firstLoad) {
      const others = fresh.filter(b => key(b.user) !== key(me));
      if (others.length) {
        const names = [...new Set(others.map(b => b.user))];
        const line = pick(window.DRINK_LINES).replace('{name}', names.join(' & '));
        showAlert('🔔', 'BINGO!', esc(line), 'Prost! 🍷');
        if (currentView !== 'board') $('badge').hidden = false;
      }
    }
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---------- Darstellung ----------
  function renderCard(highlight = []) {
    const card = cardFor(me);
    $('card').innerHTML = card.map((id, pos) => {
      const f = BYID[id];
      const cls = ['cell'];
      if (pos === CENTER) cls.push('free');
      else if (marks.has(pos)) cls.push('on');
      if (highlight.includes(pos)) cls.push('win');
      return `<button class="${cls.join(' ')}" data-pos="${pos}" aria-pressed="${marks.has(pos)}" aria-label="${esc(f.t)}"><span class="e">${f.e}</span><span class="t">${esc(f.t)}</span></button>`;
    }).join('');
    $('my-score').textContent = winLines(marks).length;
  }

  function renderBoard() {
    const sync = $('sync');
    if (!API) {
      sync.textContent = 'Offline-Modus: Es ist keine Tabelle verbunden, darum siehst du nur dich.';
    } else if (remote.ok === false) {
      sync.textContent = '⚠️ Kein Netz zur Tabelle. Deine Kreuze werden nachgereicht.';
    } else if (remote.at) {
      const pending = store.get('nb_outbox', []).length;
      sync.textContent = 'Stand ' + clock(remote.at) + (pending ? ` · ${pending} Meldung(en) noch unterwegs` : ' · aktualisiert sich alle 15 s');
    } else {
      sync.textContent = 'Lade …';
    }

    // eigene Karte immer mit lokalem Stand einrechnen
    const players = { ...remote.players };
    players[key(me)] = { ...(players[key(me)] || {}), name: me, marks, lines: winLines(marks).length };

    const list = Object.values(players).sort((a, b) => b.lines - a.lines || b.marks.size - a.marks.size || a.name.localeCompare(b.name));
    const medals = ['🥇', '🥈', '🥉'];
    $('board').innerHTML = list.map((p, i) => `
      <li class="${key(p.name) === key(me) ? 'mine' : ''}">
        <span class="rank">${p.lines ? (medals[i] || i + 1) : '·'}</span>
        <span><div class="name">${esc(p.name)}</div><div class="sub">${p.marks.size - 1} von 24 Feldern</div></span>
        <span class="lines">${p.lines} 🔔</span>
        <span class="mini">${Array.from({ length: 25 }, (_, n) => `<i class="${n === CENTER ? 'free' : p.marks.has(n) ? 'on' : ''}"></i>`).join('')}</span>
      </li>`).join('');

    $('ticker').innerHTML = remote.ticker.length
      ? remote.ticker.map(e => `<li class="${e.bingo ? 'bingo' : ''}"><time>${clock(e.t)}</time><span>${e.html}</span></li>`).join('')
      : `<li class="empty">${API ? 'Noch nichts passiert. Lauft los!' : 'Ticker gibt es nur mit verbundener Tabelle.'}</li>`;
  }
  const clock = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

  function showAlert(emoji, title, html, btn) {
    $('alert-emoji').textContent = emoji;
    $('alert-title').textContent = title;
    $('alert-text').innerHTML = html;
    $('alert-ok').textContent = btn;
    $('alert').hidden = false;
    confetti();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
  }

  function confetti() {
    const box = $('confetti');
    const colors = ['#c8102e', '#f4c542', '#ffffff', '#1f7a4d'];
    box.innerHTML = Array.from({ length: 70 }, () =>
      `<i style="left:${Math.random() * 100}%;background:${pick(colors)};animation-delay:${Math.random() * .6}s;animation-duration:${1.8 + Math.random() * 1.4}s"></i>`).join('');
    setTimeout(() => { box.innerHTML = ''; }, 3600);
  }

  function snow() {
    $('snow').innerHTML = Array.from({ length: 28 }, () =>
      `<i style="left:${Math.random() * 100}%;font-size:${6 + Math.random() * 10}px;animation-duration:${8 + Math.random() * 12}s;animation-delay:-${Math.random() * 20}s">❄</i>`).join('');
  }

  // ---------- Aktionen ----------
  function toggle(pos) {
    if (pos === CENTER) return;
    const before = winLines(marks);
    const f = BYID[cardFor(me)[pos]];
    if (marks.has(pos)) {
      marks.delete(pos);
      $('last').innerHTML = `Zurückgenommen: ${f.e} ${esc(f.t)}`;
    } else {
      marks.add(pos);
      $('last').innerHTML = `${f.e} <b>${esc(f.t)}</b>`;
    }
    saveMarks();
    const after = winLines(marks);
    const newLines = after.filter(l => !before.includes(l));
    renderCard(newLines.flat());
    pushState();

    // Bingo nur melden, wenn es eine neue Höchstzahl an Linien ist
    const best = store.get('nb_best_' + key(me), 0);
    if (newLines.length && after.length > best) {
      store.set('nb_best_' + key(me), after.length);
      queue({ type: 'bingo', user: me, value: String(after.length) });
      const full = marks.size === 25;
      showAlert(full ? '🎅' : '🔔', full ? 'VOLLE KARTE!' : 'BINGO!',
        full ? 'Unglaublich. Alle anderen trinken, und du bist schon jetzt Nikolaus des Jahres.'
             : `${after.length > 1 ? 'Bingo Nr. ' + after.length + '! ' : ''}Ruf es laut: <b>Alle anderen trinken einen Schluck!</b> Du nicht. 😇`,
        'Weiterspielen');
    }
    renderBoard();
  }

  let currentView = 'card';
  function show(view) {
    currentView = view;
    document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== 'view-' + view; });
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    if (view === 'board') { $('badge').hidden = true; renderBoard(); pull(); }
    window.scrollTo(0, 0);
  }

  function start() {
    $('login').hidden = true;
    $('game').hidden = false;
    $('me-name').textContent = me;
    renderCard();
    renderBoard();
    pushState();
    pull();
  }

  // ---------- Start ----------
  snow();
  $('card').addEventListener('click', e => {
    const b = e.target.closest('.cell');
    if (b) toggle(+b.dataset.pos);
  });
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) show(b.dataset.view);
  });
  $('alert-ok').addEventListener('click', () => { $('alert').hidden = true; });
  $('switch').addEventListener('click', e => {
    e.preventDefault();
    if (!confirm('Namen wechseln? Die Karte hängt am Namen, du bekommst dann eine andere.')) return;
    localStorage.removeItem(window.SEED + ':nb_user');
    location.href = location.pathname;
  });
  $('login-form').addEventListener('submit', e => {
    e.preventDefault();
    const n = norm($('name').value);
    if (!n) return;
    loadMe(n);
    start();
  });

  const fromUrl = new URLSearchParams(location.search).get('ich');
  const saved = fromUrl || store.get('nb_user', '');
  if (saved) { loadMe(saved); start(); }
  else { $('login').hidden = false; $('name').focus(); }

  setInterval(() => { if (!document.hidden) pull(); }, POLL_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  window.addEventListener('online', () => { flush(); pull(); });
})();
