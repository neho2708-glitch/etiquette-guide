/* Etiquette guide — app logic.
   Content lives in data/guide.json (exported from the source document).
   Views are routed on the URL hash: #home, #<topic>, #<topic>-<card>, #saved. */
'use strict';
(() => {
  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const tpl = document.createElement('template');
  const plain = html => { tpl.innerHTML = html; return tpl.content.textContent.replace(/\s+/g, ' ').trim(); };
  /* one-to-one character mapping, so match positions stay valid for highlighting */
  const norm = s => s.toLowerCase().replace(/[״“”]/g, '"').replace(/[׳‘’]/g, "'");
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const plural = (n, one, many) => n === 1 ? one : `${n} ${many}`;

  const I = {
    candles: '<path d="M22 58V30h8v28M34 58V30h8v28M26 24c-3-4 0-8 0-10 3 3 4 6 0 10zM38 24c-3-4 0-8 0-10 3 3 4 6 0 10zM16 58h32"/>',
    plate: '<circle cx="32" cy="34" r="16"/><circle cx="32" cy="34" r="9"/><path d="M8 18v10a3 3 0 006 0V18M11 28v26M56 18c-4 4-4 14 0 16v20"/>',
    bowl: '<path d="M10 34h44c0 12-10 20-22 20S10 46 10 34zM24 54h16M28 30L50 8M36 31L56 14"/>',
    cup: '<path d="M14 28h30v14a12 12 0 01-12 12h-6a12 12 0 01-12-12zM44 32h4a6 6 0 010 12h-5M22 20c-2-3 2-5 0-8M30 20c-2-3 2-5 0-8M38 20c-2-3 2-5 0-8"/>',
    clock: '<circle cx="32" cy="34" r="20"/><path d="M32 22v12l8 6M26 8h12M32 8v6"/>',
    globe: '<circle cx="32" cy="32" r="22"/><path d="M10 32h44M32 10c8 8 8 36 0 44M32 10c-8 8-8 36 0 44"/>',
    hand: '<path d="M22 54c-6-4-10-10-10-18V24a4 4 0 018 0v8V14a4 4 0 018 0v16V10a4 4 0 018 0v20V16a4 4 0 018 0v22c0 10-6 18-16 18z"/>',
    chat: '<path d="M10 14h44v28H26l-12 10V42h-4z"/><path d="M22 26h20M22 33h12"/>',
    coin: '<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="16" stroke-dasharray="3 3"/><path d="M24 40l16-16M25 25h.01M39 39h.01"/>',
    key: '<path d="M14 18h36v30H14z"/><path d="M22 28l6 6 14-14"/>'
  };
  const UI = {
    star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor"/>',
    starO: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3" fill="none" stroke="currentColor" stroke-width="2"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3.5-3.5a4 4 0 00-5.7-5.7L12 6.3M14 10a4 4 0 00-5.7 0l-3.5 3.5a4 4 0 005.7 5.7l1.5-1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M20 20l-4.6-4.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    offline: '<path d="M4 9a12 12 0 0116 0M7 12.5a7.5 7.5 0 0110 0M10 16a3 3 0 014 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="19" r="1.3" fill="currentColor"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
  };
  const ico = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  const ui = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${UI[k]}</svg>`;

  /* topics in navbar order */
  const TOPICS = [
    { id: 'judaism', label: 'יהדות', icon: 'candles', c: '#1d3fbf', sub: 'שבת, ברכות, כבוד', kind: 'part', part: 0, lead: 'עקרונות, דיבור, כבוד, שולחן, בית כנסת, חגים ואירועי חיים.' },
    { id: 'west', label: 'המערב', icon: 'plate', c: '#d7263d', sub: 'שולחן, אירוח, עבודה', kind: 'part', part: 1, lead: 'היכרות, שולחן, אירוח, טלפון ועבודה, מרחב ציבורי, לבוש ורגישות.' },
    { id: 'practice', label: 'תרגול', icon: 'chat', c: '#0b7a75', sub: 'מה אומרים ומתי', kind: 'practice' },
    { id: 'asia', label: 'אסיה', icon: 'bowl', c: '#c2410c', sub: 'יפן עד וייטנאם', kind: 'region', reg: 0 },
    { id: 'mideast', label: 'המזרח התיכון ואפריקה', nav: 'מזה״ת ואפריקה', icon: 'cup', c: '#0e7490', sub: 'אירוח ויד ימין', kind: 'region', reg: 1 },
    { id: 'europe', label: 'אירופה', icon: 'clock', c: '#4338ca', sub: 'דייקנות ופנייה', kind: 'region', reg: 2 },
    { id: 'americas', label: 'אמריקה ואוקיאניה', nav: 'אמריקה', icon: 'globe', c: '#be185d', sub: 'ישירות וטיפים', kind: 'region', reg: 3 },
    { id: 'gestures', label: 'מחוות', unit: 'מחוות', icon: 'hand', c: '#7c3aed', sub: 'שפת גוף בעולם', kind: 'region', reg: 4 },
    { id: 'tips', label: 'טיפים', unit: 'מדינות', icon: 'coin', c: '#0f766e', sub: 'טבלה ומחשבון', kind: 'tips', reg: 5 },
    { id: 'rules', label: 'כללי אצבע', icon: 'key', c: '#475569', sub: 'כשלא בטוחים', kind: 'rules' }
  ];
  const byId = Object.fromEntries(TOPICS.map(t => [t.id, t]));
  const SITE = 'מדריך נימוסים';

  /* ---------- model: data → topics, cards, searchable items ---------- */
  let M = null;
  function build(D) {
    const C = D.parts[2].sections, items = [], byKey = {};
    const add = (t, card, key, html, savable) => { const it = { key, topic: t, card, html, text: plain(html), savable }; items.push(it); if (key) byKey[key] = it; };
    const index = (t, card) => card.blocks.forEach((b, bi) => {
      if (b.t === 'list') b.items.forEach((h, ii) => add(t, card, `${card.id}.${bi}.${ii}`, h, true));
      if (b.t === 'table') b.rows.slice(1).forEach(r => add(t, card, null, r.map((c, i) => i ? c : `<b>${c}</b>`).join(' · '), false));
    });
    TOPICS.forEach(t => {
      Object.assign(t, { title: t.label, intro: [], cards: [], tables: [], sources: [] });
      if (t.kind === 'part') {
        t.title = D.parts[t.part].title.split('–').pop().trim();
        t.intro = [t.lead];
        t.cards = D.parts[t.part].sections.map((s, si) => ({ id: `${t.id}-${si + 1}`, title: s.title, blocks: s.blocks }));
      } else if (t.kind === 'region' || t.kind === 'tips') {
        const s = C[t.reg]; let cur = null, ps = 0;
        t.title = s.title;
        s.blocks.forEach(b => {
          if (b.t === 'p') { (t.kind === 'tips' && ps++ > 0 ? t.sources : t.intro).push(b.h); }
          else if (b.t === 'table') t.tables.push(b.rows);
          else if (b.t === 'sub') { cur = { id: `${t.id}-${t.cards.length + 1}`, title: b.h, blocks: [] }; t.cards.push(cur); }
          else if (b.t === 'list') {
            if (cur) { cur.blocks.push(b); cur = null; }
            else b.items.forEach(h => { const m = h.match(/^<b>([^<]+?)<\/b>\s*([\s\S]*)$/); t.cards.push({ id: `${t.id}-${t.cards.length + 1}`, title: m ? m[1].replace(/:\s*$/, '') : '', blocks: [{ t: 'list', items: [m ? m[2].replace(/^:\s*/, '') : h] }] }); });
          }
        });
        if (t.tables.length) { const card = { id: t.id, title: t.title, blocks: t.tables.map(rows => ({ t: 'table', rows })) }; index(t, card); }
      } else if (t.kind === 'rules') {
        const R = D.parts[3]; t.title = R.title;
        t.cards = [{ id: 'rules-1', title: R.title, blocks: R.sections[0].blocks }];
      } else if (t.kind === 'practice') {
        t.title = 'תרגול: מה אומרים?';
        t.intro = ['סבבים של עשר שאלות מתוך טבלת הברכות. אפשר לענות גם במקשים 1–4.'];
      }
      t.cards.forEach(card => index(t, card));
      t.count = items.filter(i => i.topic === t).length;
    });
    const greet = byId.judaism.cards.find(c => c.blocks.some(b => b.t === 'table'));
    const tipsRows = byId.tips.tables[0].slice(1).map(r => r.map(plain));
    return { title: D.title, intro: D.intro, items, byKey, greet, greetRows: greet.blocks.find(b => b.t === 'table').rows.slice(1).map(r => r.map(plain)).filter(r => r[1]), tipsRows };
  }

  /* ---------- rendering pieces ---------- */
  let saved = new Set(store.get('etq-saved-v2', []));
  const saveSaved = () => { store.set('etq-saved-v2', [...saved]); $('#savedN').textContent = saved.size; };

  const li = (key, html) => {
    const s = saved.has(key);
    return `<li data-key="${key}" class="${s ? 'saved' : ''}"><div>${html}</div><div class="acts"><button class="ib save" data-save="${key}" aria-pressed="${s}" aria-label="${s ? 'הסרה מהשמורים' : 'שמירת הכלל'}">${ui(s ? 'star' : 'starO')}</button><button class="ib" data-copy="${key}" aria-label="העתקת הכלל">${ui('copy')}</button></div></li>`;
  };
  const table = (rows, cap = '') => `<div class="tbl"><table class="stack">${cap ? `<caption>${cap}</caption>` : ''}<thead><tr>${rows[0].map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map((c, i) => `<td data-l="${esc(plain(rows[0][i] || ''))}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const blocks = card => card.blocks.map((b, bi) => b.t === 'p' ? `<p>${b.h}</p>` : b.t === 'sub' ? `<h3>${b.h}</h3>` : b.t === 'list' ? `<ul class="rl">${b.items.map((h, ii) => li(`${card.id}.${bi}.${ii}`, h)).join('')}</ul>` : table(b.rows)).join('');
  const cardCount = card => card.blocks.reduce((n, b) => n + (b.t === 'list' ? b.items.length : b.t === 'table' ? b.rows.length - 1 : 0), 0);
  const card = c => {
    const span = c.blocks.some(b => b.t === 'table');
    return `<article class="card${span ? ' span' : ''}" id="${c.id}" aria-labelledby="${c.id}-h"><header><h2 id="${c.id}-h">${c.title}</h2><span class="cnt">${plural(cardCount(c), 'כלל אחד', 'כללים')}</span><button class="ib" data-link="${c.id}" aria-label="העתקת קישור לנושא ${esc(plain(c.title))}">${ui('link')}</button></header>${blocks(c)}</article>`;
  };
  const head = t => `<div class="band vh">${ico(t.icon, 'bg')}<div class="wrap"><div><h1 tabindex="-1">${t.title}</h1>${t.intro.map(p => `<p>${p}</p>`).join('')}</div>${t.count ? `<span class="n">${t.count} ${t.unit || 'כללים'}</span>` : ''}</div></div>`;
  const pager = t => {
    const i = TOPICS.indexOf(t), p = TOPICS[i - 1], n = TOPICS[i + 1];
    return `<nav class="pager" aria-label="מעבר בין נושאים">${p ? `<a href="#${p.id}" rel="prev"><small>→ הנושא הקודם</small><b>${p.label}</b></a>` : `<a href="#home"><small>→ חזרה</small><b>לדף הראשי</b></a>`}${n ? `<a href="#${n.id}" rel="next"><small>הנושא הבא ←</small><b>${n.label}</b></a>` : `<a href="#home"><small>חזרה ←</small><b>לדף הראשי</b></a>`}</nav>`;
  };

  /* ---------- views ---------- */
  function viewHome() {
    const last = byId[store.get('etq-last')];
    const stamps = TOPICS.map((t, i) => `<a class="stamp" href="#${t.id}" style="--tc:${t.c};--rot:${[-4, 3, -2, 4, -3, 2, -4, 3, -2, 4][i]}deg;--i:${i}">${ico(t.icon)}<span>${t.label}<small>${t.sub}</small></span></a>`).join('');
    return `<div class="view" data-v="home"><section class="band hero" aria-labelledby="home-h"><div class="wrap">
      <h1 id="home-h" tabindex="-1">${M.title}</h1><p class="lead">${M.intro}</p>
      <div class="cta">${last ? `<a class="btn" href="#${last.id}">להמשיך ב${esc(last.label)} ←</a>` : `<a class="btn" href="#judaism">להתחיל לקרוא ←</a>`}<a class="btn alt" href="#practice">לבחון את עצמכם</a><a class="btn alt" href="#tips">מחשבון טיפ</a></div>
      <nav class="stamps" aria-label="כל הנושאים">${stamps}</nav></div></section>
      <section class="band today" aria-label="כלל היום ושימוש באתר"><div class="wrap"><div class="rod" id="rod"></div>
      <div class="how"><h2>מה אפשר לעשות כאן</h2>
        <div>${ui('search')}<p><b>חיפוש בכל המדריך</b>מקלידים מילה כמו ״נעליים״ או ״יפן״, או לוחצים על המקש /.</p></div>
        <div>${ui('starO')}<p><b>שמירת כללים</b>הכוכב ליד כל כלל שומר אותו בעמוד ״שמורים״, במכשיר הזה.</p></div>
        <div>${ui('offline')}<p><b>עובד גם בלי אינטרנט</b>אחרי הביקור הראשון המדריך זמין גם בטיסה ובחו״ל.</p></div>
      </div></div></section></div>`;
  }
  function ruleOfDay(random) {
    const pool = M.items.filter(i => i.savable && i.text.length > 40);
    const d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
    const it = random ? pool[Math.floor(Math.random() * pool.length)] : pool[(seed * 2654435761 >>> 0) % pool.length];
    const el = $('#rod'); if (!el) return;
    el.style.setProperty('--tc', it.topic.c);
    el.innerHTML = `<h2>${random ? 'כלל אקראי' : 'כלל היום'}</h2><a class="from" href="#${it.card.id}" data-focus="${it.key}">${esc(it.topic.label)} · ${esc(plain(it.card.title))}</a><p class="txt">${it.html}</p>
      <div class="cta"><button class="btn alt" id="rodNext" type="button">כלל אחר</button><button class="btn alt" data-save="${it.key}" type="button" aria-pressed="${saved.has(it.key)}">${saved.has(it.key) ? 'נשמר ★' : 'שמירה ☆'}</button></div>`;
  }

  function viewTopic(t) {
    let body = '';
    if (t.cards.length > 3) body += `<div class="sub"><nav class="chips" aria-label="בנושא הזה">${t.cards.map(c => `<a href="#${c.id}">${plain(c.title)}</a>`).join('')}</nav></div>`;
    let inner = '';
    if (t.kind === 'practice') {
      inner = `<div class="grid2"><section class="quiz" id="quiz" aria-live="polite"></section><aside class="side"><h2>מאיפה השאלות?</h2><p class="intro">כל השאלות לקוחות מהטבלה ״${esc(plain(M.greet.title))}״ בנושא יהדות, כולל מה עונים.</p><a class="btn alt" href="#${M.greet.id}">לטבלה המלאה ←</a><p class="intro" style="margin-top:16px" id="best"></p></aside></div>`;
    } else if (t.kind === 'tips') {
      inner = `${t.intro.length ? '' : ''}<div class="grid2"><section class="panel" aria-labelledby="calc-h"><h2 id="calc-h">מחשבון טיפ לפי מדינה</h2>
        <div class="fields"><div class="field"><label for="tc">מדינה</label><select id="tc">${M.tipsRows.map((r, i) => `<option value="${i}">${esc(r[0])}</option>`).join('')}</select></div>
        <div class="field"><label for="tb">סכום החשבון</label><input id="tb" type="number" inputmode="decimal" min="0" step="any" value="120"></div>
        <div class="field"><label for="tp">סועדים</label><input id="tp" type="number" inputmode="numeric" min="1" max="50" step="1" value="1"></div></div>
        <div class="res" aria-live="polite"><div class="big" id="tr"></div><div class="tot" id="tt"></div><div class="nt" id="tn"></div></div></section>
        <div>${table(t.tables[0], 'טיפים במסעדה לפי מדינה')}</div></div>${t.sources.map(p => `<p class="src">${p}</p>`).join('')}`;
    } else if (t.kind === 'rules') {
      inner = `<ul class="rules">${t.cards[0].blocks[0].items.map((h, ii) => { const k = `rules-1.0.${ii}`; const s = saved.has(k); return `<li data-key="${k}" class="${s ? 'saved' : ''}">${h}<div class="acts"><button class="ib save" data-save="${k}" aria-pressed="${s}" aria-label="${s ? 'הסרה מהשמורים' : 'שמירת הכלל'}" style="color:${s ? 'var(--red)' : ''}">${ui(s ? 'star' : 'starO')}</button><button class="ib" data-copy="${k}" aria-label="העתקת הכלל">${ui('copy')}</button></div></li>`; }).join('')}</ul>`;
    } else {
      inner = t.tables.map(r => table(r)).join('') + (t.cards.length ? `<div class="cols">${t.cards.map(card).join('')}</div>` : '');
    }
    return `<div class="view" data-v="${t.id}" style="--tc:${t.c}">${head(t)}${body}<div class="band"><div class="wrap">${inner}${pager(t)}</div></div></div>`;
  }

  function hitList(list, q) {
    const groups = TOPICS.map(t => ({ t, its: list.filter(i => i.topic === t) })).filter(g => g.its.length);
    return groups.map(g => `<section class="group" style="--tc:${g.t.c}"><h2>${g.t.label} <small style="font:600 14px var(--text);color:var(--soft)">(${g.its.length})</small></h2>${g.its.map(i => `<div class="hit"><div><small>${plain(i.card.title)}</small><div class="ht">${i.html}</div></div><div style="display:flex;align-items:center">${i.savable ? `<button class="ib" data-save="${i.key}" aria-pressed="${saved.has(i.key)}" aria-label="${saved.has(i.key) ? 'הסרה מהשמורים' : 'שמירת הכלל'}" style="color:${saved.has(i.key) ? 'var(--red)' : ''}">${ui(saved.has(i.key) ? 'star' : 'starO')}</button>` : ''}<a class="go" href="#${i.card.id}" ${i.key ? `data-focus="${i.key}"` : ''}>פתיחה ←</a></div></div>`).join('')}</section>`).join('');
  }
  function viewSearch(q) {
    const n = norm(q.trim()), list = M.items.filter(i => norm(i.text).includes(n) || norm(plain(i.card.title)).includes(n));
    return `<div class="view" data-v="search"><div class="band"><div class="wrap"><div class="rhead"><div><h1 tabindex="-1">תוצאות חיפוש</h1><p>${list.length ? `${list.length} תוצאות עבור ״${esc(q.trim())}״` : ''}</p></div></div>
      ${list.length ? hitList(list, n) : `<div class="empty">${ui('search')}לא נמצא דבר עבור ״${esc(q.trim())}״.<br>נסו מילה קצרה יותר, שם של מדינה או נושא.</div>`}</div></div></div>`;
  }
  function viewSaved() {
    const list = M.items.filter(i => i.key && saved.has(i.key));
    return `<div class="view" data-v="saved"><div class="band"><div class="wrap"><div class="rhead"><div><h1 tabindex="-1">הכללים השמורים שלי</h1><p>${list.length ? `${plural(list.length, 'כלל אחד', 'כללים')} שמורים במכשיר הזה` : 'נשמרים במכשיר הזה בלבד'}</p></div>
      ${list.length ? `<div class="cta" style="margin:0"><button class="btn alt" id="copyAll" type="button">${ui('copy')}העתקת הכול</button><button class="btn alt" id="clearAll" type="button">${ui('trash')}ניקוי</button></div>` : ''}</div>
      ${list.length ? hitList(list) : `<div class="empty">${ui('starO')}עוד לא שמרתם כללים.<br>לחצו על הכוכב ליד כלל כדי לשמור אותו כאן.</div>`}</div></div></div>`;
  }

  /* ---------- routing ---------- */
  let pendingFocus = null, firstRoute = true;
  function parseHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h || h === 'home') return { v: 'home' };
    if (h === 'saved') return { v: 'saved' };
    if (byId[h]) return { v: h };
    const m = h.match(/^([a-z]+)-\d+$/);
    if (m && byId[m[1]]) return { v: m[1], target: h };
    return { v: 'home' };
  }
  function show(html, label, current) {
    const main = $('#main');
    main.innerHTML = html;
    document.title = label ? `${label} · ${SITE}` : `${SITE}: יהדות, המערב והעולם`;
    $$('#nav a').forEach(a => { if (a.dataset.v === current) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current'); });
    const sv = $('#savedBtn'); if (current === 'saved') sv.setAttribute('aria-current', 'page'); else sv.removeAttribute('aria-current');
  }
  function route() {
    const { v, target } = parseHash();
    if ($('#q').value) { $('#q').value = ''; syncSearchUI(); }
    if (v === 'home') { show(viewHome(), '', 'home'); ruleOfDay(false); }
    else if (v === 'saved') show(viewSaved(), 'שמורים', 'saved');
    else {
      const t = byId[v];
      show(viewTopic(t), t.label, v);
      store.set('etq-last', v);
      if (t.kind === 'practice') quiz.start();
      if (t.kind === 'tips') calc.init();
    }
    const el = target && document.getElementById(target);
    const f = pendingFocus && $(`[data-key="${CSS.escape(pendingFocus)}"]`);
    if (f) { f.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); f.classList.add('flash'); }
    else if (el) el.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
    if (!firstRoute) { const h1 = $('#main h1'); if (h1) h1.focus({ preventScroll: true }); }
    pendingFocus = null; firstRoute = false;
  }

  /* ---------- search ---------- */
  let searchTimer = 0, preSearchHash = null;
  function syncSearchUI() { const has = !!$('#q').value; $('#qClr').classList.toggle('hide', !has); $('#qKbd').classList.toggle('hide', has); }
  function runSearch() {
    const q = $('#q').value; syncSearchUI();
    if (q.trim().length < 2) { if (preSearchHash !== null && !q.trim()) { preSearchHash = null; route(); } return; }
    if (preSearchHash === null) preSearchHash = location.hash;
    show(viewSearch(q), `חיפוש: ${q.trim()}`, null);
    $$('#main .ht').forEach(el => markIn(el, norm(q.trim())));
    window.scrollTo(0, 0);
    announce(`${$$('#main .hit').length} תוצאות`);
  }
  function markIn(el, q) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), hits = [];
    while (w.nextNode()) if (norm(w.currentNode.nodeValue).includes(q)) hits.push(w.currentNode);
    hits.forEach(n => {
      let node = n, i;
      while (node && (i = norm(node.nodeValue).indexOf(q)) > -1) {
        const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + q.length);
        const m = document.createElement('mark'); r.surroundContents(m); node = m.nextSibling && m.nextSibling.nodeType === 3 ? m.nextSibling : null;
      }
    });
  }

  /* ---------- quiz ---------- */
  const short = t => t.split(/ \(|, ולא| \/ /)[0].trim();
  const quiz = {
    s: null,
    start() {
      const rows = M.greetRows, replies = rows.filter(r => r[2]);
      const qs = shuffle(rows).slice(0, 7).map(r => ({ r, reply: false })).concat(shuffle(replies).slice(0, 3).map(r => ({ r, reply: true })));
      this.s = { qs: shuffle(qs), i: 0, right: 0, misses: [], done: false };
      this.ask();
      const best = store.get('etq-best', null); const b = $('#best'); if (b) b.textContent = best != null ? `השיא שלכם: ${best} מתוך 10.` : '';
    },
    ask() {
      const s = this.s, q = s.qs[s.i], rows = M.greetRows;
      const ans = short(q.reply ? q.r[2] : q.r[1]);
      const pool = [...new Set(rows.map(x => short(q.reply ? (x[2] || x[1]) : x[1])))].filter(o => o && o !== ans);
      q.ans = ans; q.opts = shuffle([ans, ...shuffle(pool).slice(0, 3)]); q.locked = false;
      $('#quiz').innerHTML = `<div class="qtop"><span>שאלה ${s.i + 1} מתוך ${s.qs.length}</span><span>${s.right} נכונות</span></div><div class="qbar"><i style="width:${s.i / s.qs.length * 100}%"></i></div>
        <div class="qlbl">${q.reply ? `אמרו לכם ${esc(short(q.r[1]))}. מה עונים?` : 'מה אומרים במצב הזה?'}</div><div class="qq">${esc(q.reply ? short(q.r[1]) : q.r[0])}</div>
        <div class="opts" role="group" aria-label="תשובות">${q.opts.map((o, i) => `<button type="button" data-opt="${i}"><kbd>${i + 1}</kbd>${esc(o)}</button>`).join('')}</div>
        <div class="qfoot"><div class="exp" id="exp"></div><button class="qbtn hide" id="qNext" type="button">${s.i + 1 < s.qs.length ? 'השאלה הבאה' : 'לסיכום'}</button></div>`;
    },
    answer(i) {
      const s = this.s, q = s.qs[s.i]; if (!q || q.locked) return; q.locked = true;
      const good = q.opts[i] === q.ans;
      $$('#quiz .opts button').forEach((b, j) => { b.disabled = true; if (q.opts[j] === q.ans) b.classList.add('ok'); if (j === i && !good) b.classList.add('no'); });
      if (good) s.right++; else s.misses.push(q);
      $('#exp').textContent = `${good ? 'נכון!' : 'לא בדיוק.'} ${q.r[0]}: ${q.r[1]}${q.r[2] ? `. עונים: ${q.r[2]}` : ''}`;
      const n = $('#qNext'); n.classList.remove('hide'); n.focus();
    },
    next() {
      const s = this.s; s.i++;
      if (s.i < s.qs.length) { this.ask(); return; }
      const best = Math.max(store.get('etq-best', 0), s.right); store.set('etq-best', best);
      $('#quiz').innerHTML = `<div class="qend"><h2>${s.right === 10 ? 'מושלם!' : s.right >= 7 ? 'יפה מאוד!' : 'סבב טוב לתרגול'}</h2><div class="big">${s.right}/10</div><p>השיא שלכם: ${best} מתוך 10.</p>
        ${s.misses.length ? `<p style="margin-top:14px"><b>כדאי לחזור על:</b></p><ul>${s.misses.map(q => `<li>${esc(q.r[0])}: ${esc(q.r[1])}${q.r[2] ? `, ועונים ${esc(q.r[2])}` : ''}</li>`).join('')}</ul>` : ''}
        <div class="qfoot"><button class="qbtn" id="qAgain" type="button">סבב חדש</button></div></div>`;
      const b = $('#best'); if (b) b.textContent = `השיא שלכם: ${best} מתוך 10.`;
      $('#qAgain').focus();
    }
  };

  /* ---------- tip calculator ---------- */
  const calc = {
    parse(t) {
      const s = t.replace(/\(.*?\)/g, '');
      if (/כלול/.test(s)) return { k: 'inc' };
      if (/^לא/.test(s.trim())) return { k: 'none' };
      const n = (s.match(/\d+(\.\d+)?/g) || []).map(Number);
      if (!n.length) return /עיגול/.test(s) ? { k: 'round' } : { k: 'none' };
      return { k: 'pct', lo: n[0], hi: n[1] ?? n[0] };
    },
    fmt: v => (Math.round(v * 100) / 100).toLocaleString('he-IL', { maximumFractionDigits: 2 }),
    init() {
      const s = store.get('etq-tip', null);
      if (s && M.tipsRows[s.c]) { $('#tc').value = s.c; $('#tb').value = s.b; $('#tp').value = s.p || 1; }
      else $('#tc').value = String(Math.max(0, M.tipsRows.findIndex(r => r[0].startsWith('ארה'))));
      this.run();
    },
    run() {
      const row = M.tipsRows[+$('#tc').value]; if (!row) return;
      const bill = Math.max(0, parseFloat($('#tb').value) || 0), ppl = Math.min(50, Math.max(1, parseInt($('#tp').value, 10) || 1)), p = this.parse(row[1]), f = this.fmt;
      let big = '0', tot = row[1];
      const per = v => ppl > 1 ? ` · לכל סועד: ${f(v / ppl)}` : '';
      if (p.k === 'pct') {
        const a = bill * p.lo / 100, b = bill * p.hi / 100, same = p.lo === p.hi;
        big = same ? f(a) : `${f(a)}–${f(b)}`;
        tot = `סך הכול ${same ? f(bill + a) : `${f(bill + a)}–${f(bill + b)}`}${ppl > 1 ? ` · לכל סועד: ${same ? f((bill + a) / ppl) : `${f((bill + a) / ppl)}–${f((bill + b) / ppl)}`}` : ''}`;
      } else if (p.k === 'round') { const r = Math.ceil((bill + 1) / 10) * 10; big = f(r - bill); tot = `מעגלים ל־${f(r)}${per(r)}`; }
      else if (p.k === 'inc') tot = `${row[1]}: אין צורך להוסיף${per(bill)}`;
      else tot = `${row[1]}${per(bill)}`;
      $('#tr').textContent = big; $('#tt').textContent = tot; $('#tn').textContent = row[2] ? `${row[0]}: ${row[2]}` : '';
      store.set('etq-tip', { c: $('#tc').value, b: $('#tb').value, p: ppl });
    }
  };

  /* ---------- small UI services ---------- */
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
  function announce(msg) { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = msg; }, 50); }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove();
      toast(ok ? msg : 'ההעתקה לא נתמכת בדפדפן הזה');
    }
  }
  function toggleSave(key) {
    const it = M.byKey[key]; if (!it) return;
    const on = !saved.has(key); on ? saved.add(key) : saved.delete(key); saveSaved();
    $$(`[data-save="${CSS.escape(key)}"]`).forEach(b => {
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'הסרה מהשמורים' : 'שמירת הכלל');
      if (b.classList.contains('ib')) { b.innerHTML = ui(on ? 'star' : 'starO'); b.style.color = on ? 'var(--red)' : ''; } else b.textContent = on ? 'נשמר ★' : 'שמירה ☆';
    });
    $$(`li[data-key="${CSS.escape(key)}"]`).forEach(l => l.classList.toggle('saved', on));
    toast(on ? 'הכלל נשמר' : 'הכלל הוסר מהשמורים');
  }

  /* ---------- events ---------- */
  function bind() {
    window.addEventListener('hashchange', route);
    $('#q').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 160); });
    $('#q').addEventListener('keydown', e => { if (e.key === 'Escape') { $('#q').value = ''; runSearch(); $('#q').blur(); } if (e.key === 'Enter') { e.preventDefault(); const a = $('#main .hit .go'); if (a) a.focus(); } });
    $('#qClr').addEventListener('click', () => { $('#q').value = ''; runSearch(); $('#q').focus(); });
    $('#search').addEventListener('submit', e => e.preventDefault());
    document.addEventListener('keydown', e => {
      const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
      if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); return; }
      if (!typing && $('#quiz') && /^[1-4]$/.test(e.key)) { const b = $(`#quiz [data-opt="${+e.key - 1}"]`); if (b && !b.disabled) b.click(); }
    });
    document.addEventListener('click', e => {
      const t = e.target.closest('button, a'); if (!t) return;
      if (t.dataset.save) { toggleSave(t.dataset.save); if ($('[data-v="saved"]') && !saved.has(t.dataset.save)) { const y = scrollY; show(viewSaved(), 'שמורים', 'saved'); scrollTo(0, y); } return; }
      if (t.dataset.copy) { const it = M.byKey[t.dataset.copy]; copy(`${it.text}\n(${it.topic.label} · ${plain(it.card.title)})`, 'הכלל הועתק'); return; }
      if (t.dataset.link) { copy(`${location.origin}${location.pathname}#${t.dataset.link}`, 'הקישור הועתק'); return; }
      if (t.dataset.focus) { pendingFocus = t.dataset.focus; if (location.hash === t.getAttribute('href')) { e.preventDefault(); route(); } return; }
      if (t.dataset.opt) { quiz.answer(+t.dataset.opt); return; }
      if (t.id === 'qNext') { quiz.next(); return; }
      if (t.id === 'qAgain') { quiz.start(); return; }
      if (t.id === 'rodNext') { ruleOfDay(true); return; }
      if (t.id === 'copyAll') { copy(M.items.filter(i => i.key && saved.has(i.key)).map(i => `• ${i.text} (${i.topic.label})`).join('\n'), 'כל השמורים הועתקו'); return; }
      if (t.id === 'clearAll') {
        if (t.dataset.armed) { saved.clear(); saveSaved(); show(viewSaved(), 'שמורים', 'saved'); toast('השמורים נוקו'); }
        else { t.dataset.armed = '1'; t.innerHTML = `${ui('trash')}ללחוץ שוב כדי לנקות`; setTimeout(() => { if (t.isConnected) { delete t.dataset.armed; t.innerHTML = `${ui('trash')}ניקוי`; } }, 4000); }
      }
    });
    document.addEventListener('input', e => { if (/^(tc|tb|tp)$/.test(e.target.id)) calc.run(); });
    document.addEventListener('change', e => { if (e.target.id === 'tc') calc.run(); });
    const top = $('#totop');
    window.addEventListener('scroll', () => top.classList.toggle('on', scrollY > 900), { passive: true });
    top.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); $('#main h1')?.focus({ preventScroll: true }); });
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hh', `${$('.top').offsetHeight}px`));
    ro.observe($('.top'));
  }

  /* ---------- offline support (GitHub Pages only; sandboxed previews skip it) ---------- */
  function registerSW() {
    let framed = true; try { framed = window.self !== window.top; } catch (e) { framed = true; }
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:' || framed) return;
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  /* ---------- boot ---------- */
  function boot(D) {
    M = build(D);
    $('#nav').innerHTML = `<a href="#home" data-v="home" style="--tc:#1d3fbf">ראשי</a>` + TOPICS.map(t => `<a href="#${t.id}" data-v="${t.id}" style="--tc:${t.c}"><i aria-hidden="true"></i>${t.nav || t.label}</a>`).join('');
    $('#savedN').textContent = saved.size;
    bind(); route(); registerSW();
  }
  function load() {
    $('#main').innerHTML = '<p class="loading">טוען את המדריך…</p>';
    fetch('data/guide.json', { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(boot)
      .catch(() => { $('#main').innerHTML = '<div class="error"><p>לא הצלחנו לטעון את המדריך. בדקו את החיבור ונסו שוב.</p><button class="btn" type="button" id="retry">לנסות שוב</button></div>'; $('#retry').addEventListener('click', load); });
  }
  load();
})();
