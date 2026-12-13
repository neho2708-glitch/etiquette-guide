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
  const mi = (name, cls = '') => `<span class="mi ${cls}" aria-hidden="true">${name}</span>`;
  let framed = true; try { framed = window.self !== window.top; } catch (e) { framed = true; }

  /* topics in navbar order; icons are Material Symbols names */
  const TOPICS = [
    { id: 'judaism', label: 'יהדות', icon: 'synagogue', c: '#0b57d0', sub: 'שבת, ברכות, כבוד', kind: 'part', part: 0, lead: 'עקרונות, דיבור, כבוד, שולחן, בית כנסת, חגים ואירועי חיים.' },
    { id: 'west', label: 'המערב', icon: 'restaurant', c: '#d93025', sub: 'שולחן, אירוח, עבודה', kind: 'part', part: 1, lead: 'היכרות, שולחן, אירוח, טלפון ועבודה, מרחב ציבורי, לבוש ורגישות.' },
    { id: 'practice', label: 'תרגול', icon: 'quiz', c: '#00897b', sub: 'מה אומרים ומתי', kind: 'practice' },
    { id: 'asia', label: 'אסיה', icon: 'ramen_dining', c: '#e8710a', sub: '31 מדינות ב־4 אזורים', kind: 'region',
      lead: 'היבשת הגדולה בעולם, בארבעה אזורים: מזרח אסיה, דרום אסיה, דרום־מזרח אסיה ומרכז אסיה. בוחרים אזור מהרשימה או גוללים.',
      groups: [{ reg: 0, icon: 'ramen_dining' }, { reg: 1, icon: 'temple_hindu' }, { reg: 2, icon: 'temple_buddhist' }, { reg: 3, icon: 'landscape' }] },
    { id: 'mideast', label: 'המזרח התיכון וצפון אפריקה', nav: 'מזה״ת וצפון אפריקה', icon: 'coffee', c: '#007b83', sub: '21 מדינות', kind: 'region', reg: 4 },
    { id: 'africa', label: 'אפריקה', icon: 'wb_sunny', c: '#bf360c', sub: '48 מדינות מדרום לסהרה', kind: 'region', reg: 5 },
    { id: 'europe', label: 'אירופה', icon: 'schedule', c: '#5b5fc7', sub: '48 מדינות', kind: 'region', reg: 6 },
    { id: 'americas', label: 'צפון ומרכז אמריקה והקריביים', nav: 'צפון ומרכז אמריקה', icon: 'travel_explore', c: '#b3267e', sub: '23 מדינות', kind: 'region', reg: 7 },
    { id: 'southamerica', label: 'דרום אמריקה', icon: 'hiking', c: '#6d4c41', sub: '12 מדינות', kind: 'region', reg: 8 },
    { id: 'oceania', label: 'אוקיאניה', icon: 'sailing', c: '#0277bd', sub: '14 מדינות', kind: 'region', reg: 9 },
    { id: 'gestures', label: 'מחוות', unit: 'מחוות', icon: 'waving_hand', c: '#8430ce', sub: 'שפת גוף בעולם', kind: 'region', reg: 10 },
    { id: 'tips', label: 'טיפים', unit: 'מדינות', icon: 'payments', c: '#188038', sub: 'טבלה ומחשבון', kind: 'tips', reg: 11 },
    { id: 'rules', label: 'כללי אצבע', icon: 'lightbulb', c: '#5f6368', sub: 'כשלא בטוחים', kind: 'rules' }
  ];
  const byId = Object.fromEntries(TOPICS.map(t => [t.id, t]));
  const SITE = 'מדריך נימוסים';
  const SUGGEST = ['נעליים', 'שבת', 'יפן', 'מתנה', 'טיפ', 'לחיצת יד'];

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
        // A topic with several regions (t.groups) shows each one as a category on the same page.
        let ps = 0;
        if (t.groups) t.intro = [t.lead];
        (t.groups || [{ reg: t.reg }]).forEach((g, gi) => {
          const s = C[g.reg]; let cur = null;
          const push = c => { t.cards.push(c); if (t.groups) g.cards.push(c); };
          if (t.groups) Object.assign(g, { id: `${t.id}-g${gi + 1}`, title: s.title, intro: [], cards: [] });
          else t.title = s.title;
          s.blocks.forEach(b => {
            if (b.t === 'p') { (t.kind === 'tips' && ps++ > 0 ? t.sources : t.groups ? g.intro : t.intro).push(b.h); }
            else if (b.t === 'table') t.tables.push(b.rows);
            else if (b.t === 'sub') { cur = { id: `${t.id}-${t.cards.length + 1}`, title: b.h, blocks: [] }; push(cur); }
            else if (b.t === 'list') {
              if (cur) { cur.blocks.push(b); cur = null; }
              else b.items.forEach(h => { const m = h.match(/^<b>([^<]+?)<\/b>\s*([\s\S]*)$/); push({ id: `${t.id}-${t.cards.length + 1}`, title: m ? m[1].replace(/:\s*$/, '') : '', blocks: [{ t: 'list', items: [m ? m[2].replace(/^:\s*/, '') : h] }] }); });
            }
          });
        });
        if (t.tables.length) index(t, { id: t.id, title: t.title, blocks: t.tables.map(rows => ({ t: 'table', rows })) });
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
    return {
      title: D.title, intro: D.intro, items, byKey, greet,
      greetRows: greet.blocks.find(b => b.t === 'table').rows.slice(1).map(r => r.map(plain)).filter(r => r[1]),
      tipsRows: byId.tips.tables[0].slice(1).map(r => r.map(plain))
    };
  }

  /* ---------- rendering pieces ---------- */
  let saved = new Set(store.get('etq-saved-v2', []));
  const syncBadge = () => { const b = $('#savedN'); b.textContent = saved.size || ''; b.dataset.n = saved.size; $('#savedBtn').setAttribute('aria-label', `כללים שמורים (${saved.size})`); };

  const saveBtn = key => { const s = saved.has(key); return `<button class="icb st" type="button" data-save="${key}" aria-pressed="${s}" aria-label="${s ? 'הסרה מהשמורים' : 'שמירת הכלל'}">${mi('star')}</button>`; };
  const copyBtn = key => `<button class="icb st" type="button" data-copy="${key}" aria-label="העתקת הכלל">${mi('content_copy')}</button>`;
  const li = (key, html) => `<li data-key="${key}" class="${saved.has(key) ? 'saved' : ''}"><div>${html}</div><div class="acts">${saveBtn(key)}${copyBtn(key)}</div></li>`;
  const table = (rows, cap = '') => `<div class="tbl"><table class="stack">${cap ? `<caption>${cap}</caption>` : ''}<thead><tr>${rows[0].map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map((c, i) => `<td data-l="${esc(plain(rows[0][i] || ''))}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const blocks = card => card.blocks.map((b, bi) => b.t === 'p' ? `<p>${b.h}</p>` : b.t === 'sub' ? `<h3>${b.h}</h3>` : b.t === 'list' ? `<ul class="ml">${b.items.map((h, ii) => li(`${card.id}.${bi}.${ii}`, h)).join('')}</ul>` : table(b.rows)).join('');
  const cardCount = card => card.blocks.reduce((n, b) => n + (b.t === 'list' ? b.items.length : b.t === 'table' ? b.rows.length - 1 : 0), 0);
  const card = c => `<article class="card${c.blocks.some(b => b.t === 'table') ? ' span' : ''}" id="${c.id}" aria-labelledby="${c.id}-h"><header><h2 class="t-lg" id="${c.id}-h">${c.title}</h2><span class="small">${plural(cardCount(c), 'כלל אחד', 'כללים')}</span><button class="icb st" type="button" data-link="${c.id}" aria-label="העתקת קישור אל ${esc(plain(c.title))}">${mi('link')}</button></header>${blocks(c)}</article>`;
  const ticon = (t, cls = '') => `<span class="ticon ${cls}" style="--tc:${t.c}">${mi(t.icon)}</span>`;
  const thead = t => `<div class="thead"><nav class="crumbs" aria-label="מיקום"><a href="#home">ראשי</a>${mi('chevron_left')}<span>${t.label}</span></nav>${ticon(t)}<div><h1 class="h-lg" tabindex="-1">${t.title}</h1>${t.intro.map(p => `<p>${p}</p>`).join('')}</div>${t.count ? `<div class="meta"><span class="count">${mi('auto_stories')}${t.count} ${t.unit || 'כללים'}</span><span class="count">${mi('schedule')}${readMins(t)} דק׳ קריאה</span></div>` : ''}</div>`;
  const readMins = t => Math.max(1, Math.round(M.items.filter(i => i.topic === t).reduce((n, i) => n + i.text.split(/\s+/).length, 0) / 180));
  const pager = t => {
    const i = TOPICS.indexOf(t), p = TOPICS[i - 1], n = TOPICS[i + 1];
    const a = (x, dir) => `<a class="st ${dir === 'next' ? 'nx' : ''}" href="#${x ? x.id : 'home'}" rel="${dir}">${dir === 'prev' ? mi('chevron_right') : ''}<span><span class="small">${dir === 'prev' ? 'הקודם' : 'הבא'}</span><span class="t-md">${x ? x.label : 'דף ראשי'}</span></span>${dir === 'next' ? mi('chevron_left') : ''}</a>`;
    return `<nav class="pager" aria-label="מעבר בין נושאים">${a(p, 'prev')}${a(n, 'next')}</nav>`;
  };

  /* ---------- views ---------- */
  function viewHome() {
    const last = byId[store.get('etq-last')];
    return `<div class="view wrap" data-v="home">
      <section class="hero" aria-labelledby="home-h">
        <h1 class="display" id="home-h" tabindex="-1">${M.title}</h1>
        <p class="sup">${M.intro}</p>
        <form class="sbar" id="hsearch" role="search"><label for="hq" class="sr">חיפוש בכל המדריך</label>${mi('search', 'lead')}<input id="hq" type="search" placeholder="מה רציתם לדעת? למשל: נעליים ביפן" autocomplete="off" enterkeyhint="search"></form>
        <div class="suggest" aria-label="חיפושים נפוצים">${SUGGEST.map(s => `<button class="chip st" type="button" data-suggest="${esc(s)}">${mi('search')}${esc(s)}</button>`).join('')}</div>
        <div class="cta">${last ? `<a class="btn filled lg st" href="#${last.id}">${mi('history')}להמשיך ב${esc(last.label)}</a>` : `<a class="btn filled lg st" href="#judaism">${mi('auto_stories')}להתחיל לקרוא</a>`}<a class="btn tonal lg st" href="#practice">${mi('quiz')}תרגול ברכות</a></div>
      </section>
      <section class="section" aria-labelledby="topics-h"><div class="sec-head"><h2 class="h-sm" id="topics-h">כל הנושאים</h2><span class="small">${M.items.length} כללים ושורות ב־${TOPICS.length} נושאים</span></div>
        <div class="topics">${TOPICS.map(t => `<a class="tcard st" href="#${t.id}" style="--tc:${t.c}">${ticon(t)}<span><span class="t-md">${t.label}</span><span class="small">${t.sub}</span></span>${mi('chevron_left', 'go')}</a>`).join('')}</div></section>
      <section class="section duo" aria-label="כלל היום וכלים">
        <div class="rod" id="rod"></div>
        <div class="tools">
          <a class="tool st" href="#tips" style="--tc:${byId.tips.c}">${ticon(byId.tips)}<span><span class="t-md">מחשבון טיפ</span><span class="small">כמה משאירים ב־${M.tipsRows.length} מדינות, כולל חלוקה בין סועדים</span></span>${mi('chevron_left')}</a>
          <a class="tool st" href="#practice" style="--tc:${byId.practice.c}">${ticon(byId.practice)}<span><span class="t-md">תרגול: מה אומרים?</span><span class="small">סבב של 10 שאלות על ברכות וביטויים</span></span>${mi('chevron_left')}</a>
          <a class="tool st" href="#gestures" style="--tc:${byId.gestures.c}">${ticon(byId.gestures)}<span><span class="t-md">מחוות שכדאי להכיר</span><span class="small">מה שתמים בבית ומעליב במקום אחר</span></span>${mi('chevron_left')}</a>
        </div>
      </section>
      <section class="section feats" aria-label="מה אפשר לעשות באתר">
        <div class="feat">${mi('keyboard')}<span class="t-md">חיפוש מהיר</span><p>לוחצים על / מכל מקום באתר ומקלידים מילה.</p></div>
        <div class="feat">${mi('star')}<span class="t-md">שמירת כללים</span><p>הכוכב שומר כלל בעמוד ״שמורים״, במכשיר הזה בלבד.</p></div>
        <div class="feat">${mi('wifi_off')}<span class="t-md">עובד בלי אינטרנט</span><p>אחרי הביקור הראשון המדריך זמין גם בטיסה ובחו״ל.</p></div>
      </section></div>`;
  }
  function ruleOfDay(random) {
    const pool = M.items.filter(i => i.savable && i.text.length > 40);
    const d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
    const it = random ? pool[Math.floor(Math.random() * pool.length)] : pool[(seed * 2654435761 >>> 0) % pool.length];
    const el = $('#rod'); if (!el) return;
    el.style.setProperty('--tc', it.topic.c);
    const s = saved.has(it.key);
    el.innerHTML = `<div class="over">${mi(random ? 'shuffle' : 'today')}${random ? 'כלל אקראי' : 'כלל היום'}</div><p class="q">${it.html}</p><a class="from" href="#${it.card.id}" data-focus="${it.key}">${esc(it.topic.label)} · ${esc(plain(it.card.title))} ←</a>
      <div class="row"><button class="btn tonal st" type="button" id="rodNext">${mi('shuffle')}כלל אחר</button><button class="btn tonal st" type="button" data-save="${it.key}" aria-pressed="${s}">${mi('star', s ? 'fill' : '')}${s ? 'נשמר' : 'שמירה'}</button></div>`;
  }

  function viewTopic(t) {
    let inner = '';
    const chipRow = (list, label) => `<div class="row" role="navigation" aria-label="${label}">${list.map(c => `<a class="chip st" href="#${c.id}">${plain(c.title)}</a>`).join('')}</div>`;
    const chips = t.groups ? `<div class="filters">${chipRow(t.groups, 'אזורים בעמוד הזה')}</div>`
      : t.cards.length > 3 ? `<div class="filters">${chipRow(t.cards, 'בנושא הזה')}</div>` : '';
    if (t.kind === 'practice') {
      const best = store.get('etq-best', null);
      inner = `<div class="split"><section class="quiz" id="quiz" aria-live="polite"></section><aside class="aside">
        <div class="stat"><span class="small">השיא שלכם</span><div class="num" id="best">${best != null ? `${best}/10` : '—'}</div></div>
        <div class="stat"><span class="t-md">מאיפה השאלות?</span><p class="small" style="margin:6px 0 12px">מהטבלה ״${esc(plain(M.greet.title))}״ בנושא יהדות, כולל מה עונים.</p><a class="btn outlined st" href="#${M.greet.id}">לטבלה המלאה</a></div></aside></div>`;
    } else if (t.kind === 'tips') {
      inner = `<div class="split"><section class="calc" aria-labelledby="calc-h"><h2 class="t-lg" id="calc-h">מחשבון טיפ לפי מדינה</h2>
        <div class="fields"><div class="tf wide"><label for="tc">מדינה</label><select id="tc">${M.tipsRows.map((r, i) => `<option value="${i}">${esc(r[0])}</option>`).join('')}</select></div>
          <div class="tf"><label for="tb">סכום החשבון</label><input id="tb" type="number" inputmode="decimal" min="0" step="any" value="120"></div>
          <div class="tf"><label for="tp">סועדים</label><div class="stepper"><button class="icb st" type="button" data-step="-1" aria-label="פחות סועדים">${mi('remove')}</button><input id="tp" type="number" inputmode="numeric" min="1" max="50" step="1" value="1"><button class="icb st" type="button" data-step="1" aria-label="יותר סועדים">${mi('add')}</button></div></div></div>
        <div class="result" aria-live="polite"><span class="small" style="color:inherit;opacity:.85">טיפ מומלץ</span><div class="big" id="tr"></div><dl id="td"></dl><p class="nt" id="tn"></p></div></section>
        <div>${table(t.tables[0], 'טיפים במסעדה לפי מדינה')}</div></div>${t.sources.map(p => `<p class="note">${p}</p>`).join('')}`;
    } else if (t.kind === 'rules') {
      inner = `<ul class="rules">${t.cards[0].blocks[0].items.map((h, ii) => { const k = `rules-1.0.${ii}`; return `<li data-key="${k}" class="${saved.has(k) ? 'saved' : ''}">${h}<div class="acts">${saveBtn(k)}${copyBtn(k)}</div></li>`; }).join('')}</ul>`;
    } else if (t.groups) {
      inner = t.groups.map(g => `<section class="subregion" id="${g.id}" aria-labelledby="${g.id}-h">
        <div class="sr-head">${ticon({ c: t.c, icon: g.icon })}<div><h2 class="h-sm" id="${g.id}-h" tabindex="-1">${g.title}</h2>${g.intro.map(p => `<p>${p}</p>`).join('')}</div></div>
        <div class="sr-chips">${chipRow(g.cards, `מדינות ב${g.title}`)}</div>
        <div class="cols">${g.cards.map(card).join('')}</div></section>`).join('');
    } else {
      inner = t.tables.map(r => `<div style="margin-bottom:16px">${table(r)}</div>`).join('') + (t.cards.length ? `<div class="cols">${t.cards.map(card).join('')}</div>` : '');
    }
    return `<div class="view" data-v="${t.id}" style="--tc:${t.c}"><div class="wrap">${thead(t)}${chips}${inner}${pager(t)}</div></div>`;
  }

  function hitList(list) {
    return TOPICS.map(t => ({ t, its: list.filter(i => i.topic === t) })).filter(g => g.its.length).map(g => `<section class="group" style="--tc:${g.t.c}"><h2 class="t-md">${ticon(g.t)}${g.t.label}<span class="small" style="margin-inline-start:auto">${g.its.length}</span></h2>${g.its.map(i => `<div class="hit"><div><span class="small">${plain(i.card.title)}</span><div class="ht">${i.html}</div></div><div class="end">${i.savable ? saveBtn(i.key) : ''}<a class="icb st" href="#${i.card.id}" ${i.key ? `data-focus="${i.key}"` : ''} aria-label="פתיחה בנושא ${esc(g.t.label)}">${mi('chevron_left')}</a></div></div>`).join('')}</section>`).join('');
  }
  function viewSearch(q) {
    const n = norm(q.trim()), list = M.items.filter(i => norm(i.text).includes(n) || norm(plain(i.card.title)).includes(n));
    return `<div class="view wrap" data-v="search"><div class="phead"><div><h1 class="h-lg" tabindex="-1">תוצאות חיפוש</h1><p>${list.length ? `${list.length} תוצאות עבור ״${esc(q.trim())}״` : ''}</p></div></div>
      ${list.length ? hitList(list) : `<div class="empty">${mi('search')}<p class="t-md">לא נמצא דבר עבור ״${esc(q.trim())}״</p><p>נסו מילה קצרה יותר, שם של מדינה או נושא.</p></div>`}</div>`;
  }
  function viewSaved() {
    const list = M.items.filter(i => i.key && saved.has(i.key));
    return `<div class="view wrap" data-v="saved"><div class="phead"><div><h1 class="h-lg" tabindex="-1">הכללים השמורים שלי</h1><p>${list.length ? `${plural(list.length, 'כלל אחד', 'כללים')}, שמורים במכשיר הזה` : 'נשמרים במכשיר הזה בלבד'}</p></div>
      ${list.length ? `<div class="row"><button class="btn tonal st" id="copyAll" type="button">${mi('content_copy')}העתקת הכול</button><button class="btn outlined st" id="clearAll" type="button">${mi('delete')}ניקוי</button></div>` : ''}</div>
      ${list.length ? hitList(list) : `<div class="empty">${mi('star')}<p class="t-md">עוד אין כללים שמורים</p><p>לחצו על הכוכב ליד כלל כדי לשמור אותו כאן.</p><a class="btn filled st" href="#judaism" style="margin-top:16px">${mi('auto_stories')}לעיון במדריך</a></div>`}</div>`;
  }

  /* ---------- routing ---------- */
  let pendingFocus = null, firstRoute = true;
  function parseHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h || h === 'home') return { v: 'home' };
    if (h === 'saved') return { v: 'saved' };
    if (byId[h]) return { v: h };
    // The Asian regions were separate pages until they joined the Asia page; old links land on their category.
    const OLD = { southasia: 'asia-g2', seasia: 'asia-g3', centralasia: 'asia-g4' };
    const o = h.match(/^([a-z]+)(-\d+)?$/);
    if (o && OLD[o[1]]) return { v: 'asia', target: OLD[o[1]] };
    const m = h.match(/^([a-z]+)-g?\d+$/);
    if (m && byId[m[1]]) return { v: m[1], target: h };
    return { v: 'home' };
  }
  /* Flags beside country and continent names (js/flags.js). Topic and card titles
     everywhere; inside a page only on the regional topics, so Jewish and Western
     content is left as it is. */
  const PLACES = ['asia', 'mideast', 'africa', 'europe', 'americas', 'southamerica', 'oceania', 'gestures', 'tips'];
  function flagify(root) {
    if (!window.Flags) return;
    const regional = PLACES.map(id => `[data-v="${id}"]`).join(',');
    const P = PLACES.map(id => byId[id]);
    $$('.tcard', root).forEach(a => { if (P.some(t => a.hash === `#${t.id}`)) Flags.add($('.t-md', a)); });
    $$('.group', root).forEach(g => { if (P.some(t => g.style.getPropertyValue('--tc') === t.c)) Flags.add($('h2', g), $('h2 > span.small', g)); });
    $$('.hit .small', root).forEach(el => Flags.add(el));
    $$(regional, root).forEach(v => {
      Flags.add($('.thead h1', v));
      $$('.card h2, .chip, .subregion h2', v).forEach(el => Flags.add(el));
      // On phones a table cell is a two-column grid, so flags and text share one wrapper.
      $$('td[data-l="מדינה"], td[data-l="איפה היא עלולה להעליב"]', v).forEach(td => { const w = document.createElement('span'); w.append(...td.childNodes); td.append(w); Flags.add(w); });
      $$('ul.ml li > div > b:first-child', v).forEach(b => { if (!b.previousSibling || !b.previousSibling.textContent.trim()) Flags.add(b.parentNode, b, b); });
    });
  }
  /* Thin bar under the app bar: how far down a topic page the reader is. */
  function readProgress() {
    const rb = $('#readbar'); if (!rb) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const topic = !!$('#main .thead');
    rb.classList.toggle('off', !topic || max < 200);
    rb.style.setProperty('--read', topic && max > 0 ? Math.min(1, scrollY / max).toFixed(3) : 0);
  }
  function show(html, label, current) {
    $('#main').innerHTML = html;
    flagify($('#main'));
    document.title = label ? `${label} · ${SITE}` : `${SITE}: יהדות, המערב והעולם`;
    $$('#nav a').forEach(a => { if (a.dataset.v === current) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current'); });
    const sv = $('#savedBtn'); if (current === 'saved') sv.setAttribute('aria-current', 'page'); else sv.removeAttribute('aria-current');
  }
  function route() {
    const { v, target } = parseHash();
    if ($('#q').value) { $('#q').value = ''; syncSearchUI(); }
    preSearch = null;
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
    else if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('hl'); setTimeout(() => el.classList.remove('hl'), 1800); }
    else window.scrollTo(0, 0);
    if (!firstRoute) { const h1 = $('#main h1'); if (h1) h1.focus({ preventScroll: true }); }
    pendingFocus = null; firstRoute = false;
    readProgress();
  }

  /* ---------- search ---------- */
  let searchTimer = 0, preSearch = null;
  function syncSearchUI() { const has = !!$('#q').value; $('#qClr').classList.toggle('hide', !has); $('#qKbd').classList.toggle('hide', has); }
  function runSearch() {
    const q = $('#q').value; syncSearchUI();
    if (q.trim().length < 2) { if (preSearch !== null && !q.trim()) { preSearch = null; route(); } return; }
    if (preSearch === null) preSearch = location.hash;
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
      this.s = { qs: shuffle(qs), i: 0, right: 0, misses: [] };
      this.ask();
    },
    ask() {
      const s = this.s, q = s.qs[s.i], rows = M.greetRows;
      const ans = short(q.reply ? q.r[2] : q.r[1]);
      const pool = [...new Set(rows.map(x => short(q.reply ? (x[2] || x[1]) : x[1])))].filter(o => o && o !== ans);
      q.ans = ans; q.opts = shuffle([ans, ...shuffle(pool).slice(0, 3)]); q.locked = false;
      $('#quiz').innerHTML = `<div class="qtop"><span class="lbl">שאלה ${s.i + 1} מתוך ${s.qs.length}</span><span class="count" style="--tc:${byId.practice.c}">${mi('check')}${s.right}</span></div>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${s.qs.length}" aria-valuenow="${s.i}" aria-label="התקדמות"><i style="width:${s.i / s.qs.length * 100}%"></i></div>
        <p class="small">${q.reply ? `אמרו לכם ${esc(short(q.r[1]))}. מה עונים?` : 'מה אומרים במצב הזה?'}</p><h2 class="h-lg qq">${esc(q.reply ? short(q.r[1]) : q.r[0])}</h2>
        <div class="opts" role="group" aria-label="תשובות">${q.opts.map((o, i) => `<button class="opt st" type="button" data-opt="${i}"><span class="k">${i + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
        <div class="qfoot"><p class="exp" id="exp"></p><button class="btn filled st hide" id="qNext" type="button">${s.i + 1 < s.qs.length ? 'השאלה הבאה' : 'לסיכום'}</button></div>`;
    },
    answer(i) {
      const s = this.s, q = s.qs[s.i]; if (!q || q.locked) return; q.locked = true;
      const good = q.opts[i] === q.ans;
      $$('#quiz .opt').forEach((b, j) => {
        b.disabled = true;
        if (q.opts[j] === q.ans) { b.classList.add('ok'); b.insertAdjacentHTML('beforeend', mi('check')); }
        else if (j === i) { b.classList.add('no'); b.insertAdjacentHTML('beforeend', mi('close')); }
      });
      if (good) s.right++; else s.misses.push(q);
      $('#exp').textContent = `${good ? 'נכון!' : 'לא בדיוק.'} ${q.r[0]}: ${q.r[1]}${q.r[2] ? `. עונים: ${q.r[2]}` : ''}`;
      const n = $('#qNext'); n.classList.remove('hide'); n.focus();
    },
    next() {
      const s = this.s; s.i++;
      if (s.i < s.qs.length) { this.ask(); return; }
      const best = Math.max(store.get('etq-best', 0), s.right); store.set('etq-best', best);
      $('#quiz').innerHTML = `<div class="qend">${mi('emoji_events')}<h2 class="h-sm">${s.right === 10 ? 'מושלם!' : s.right >= 7 ? 'יפה מאוד!' : 'סבב טוב לתרגול'}</h2><div class="score">${s.right}/10</div><p class="small">השיא שלכם: ${best} מתוך 10</p>
        ${s.misses.length ? `<ul>${s.misses.map(q => `<li>${esc(q.r[0])}: ${esc(q.r[1])}${q.r[2] ? `, ועונים ${esc(q.r[2])}` : ''}</li>`).join('')}</ul>` : ''}
        <div class="row"><button class="btn filled st" id="qAgain" type="button">${mi('refresh')}סבב חדש</button></div></div>`;
      const b = $('#best'); if (b) b.textContent = `${best}/10`;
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
      const range = (a, b) => a === b ? f(a) : `${f(a)}–${f(b)}`;
      let big = '0', rows = [['במסעדה', row[1]]];
      if (p.k === 'pct') {
        const a = bill * p.lo / 100, b = bill * p.hi / 100;
        big = range(a, b);
        rows = [['נהוג', row[1].replace(/\s*\(.*?\)/g, '')], ['סך הכול', range(bill + a, bill + b)]];
        if (ppl > 1) rows.push(['לכל סועד', range((bill + a) / ppl, (bill + b) / ppl)]);
      } else if (p.k === 'round') {
        const r = Math.ceil((bill + 1) / 10) * 10; big = f(r - bill);
        rows = [['נהוג', row[1]], ['מעגלים ל־', f(r)]];
        if (ppl > 1) rows.push(['לכל סועד', f(r / ppl)]);
      } else {
        rows = [['נהוג', p.k === 'inc' ? `${row[1]}: אין צורך להוסיף` : row[1]]];
        if (ppl > 1) rows.push(['לכל סועד', f(bill / ppl)]);
      }
      $('#tr').textContent = big;
      $('#td').innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
      $('#tn').textContent = row[2] ? `${row[0]}: ${row[2]}` : '';
      store.set('etq-tip', { c: $('#tc').value, b: $('#tb').value, p: ppl });
    }
  };

  /* ---------- small UI services ---------- */
  let snackT = 0, snackAct = null;
  function snack(msg, action, fn) {
    const s = $('#snack'), a = $('#snackA');
    $('#snackT').textContent = msg; snackAct = fn || null;
    a.classList.toggle('hide', !action); a.textContent = action || '';
    s.classList.add('on'); clearTimeout(snackT); snackT = setTimeout(() => s.classList.remove('on'), action ? 5000 : 2600);
  }
  function announce(msg) { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = msg; }, 50); }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); snack(msg); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove();
      snack(ok ? msg : 'ההעתקה לא נתמכת בדפדפן הזה');
    }
  }
  function setSaved(key, on) {
    on ? saved.add(key) : saved.delete(key); store.set('etq-saved-v2', [...saved]); syncBadge();
    $$(`[data-save="${CSS.escape(key)}"]`).forEach(b => {
      b.setAttribute('aria-pressed', on);
      if (b.classList.contains('icb')) b.setAttribute('aria-label', on ? 'הסרה מהשמורים' : 'שמירת הכלל');
      else b.innerHTML = `${mi('star', on ? 'fill' : '')}${on ? 'נשמר' : 'שמירה'}`;
    });
    $$(`li[data-key="${CSS.escape(key)}"]`).forEach(l => l.classList.toggle('saved', on));
    if ($('[data-v="saved"]')) { const y = scrollY; show(viewSaved(), 'שמורים', 'saved'); scrollTo(0, y); }
  }
  function toggleSave(key) {
    if (!M.byKey[key]) return;
    const on = !saved.has(key); setSaved(key, on);
    snack(on ? 'הכלל נשמר' : 'הכלל הוסר מהשמורים', 'ביטול', () => setSaved(key, !on));
  }
  function ripple(e) {
    const t = e.target.closest('.st'); if (!t || reduced() || t.disabled) return;
    const r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('span');
    s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    t.appendChild(s); s.addEventListener('animationend', () => s.remove());
  }

  /* ---------- theme ---------- */
  function applyTheme(mode) {
    if (mode === 'light' || mode === 'dark') document.documentElement.dataset.theme = mode; else delete document.documentElement.dataset.theme;
    $('#themeBtn .mi').textContent = mode === 'light' ? 'light_mode' : mode === 'dark' ? 'dark_mode' : 'brightness_auto';
    $$('#themeMenu [data-theme-set]').forEach(b => b.setAttribute('aria-checked', b.dataset.themeSet === mode));
  }
  function themeMenu(open) { $('#themeMenu').classList.toggle('hide', !open); $('#themeBtn').setAttribute('aria-expanded', open); if (open) $('#themeMenu [aria-checked=true]').focus(); }

  /* ---------- events ---------- */
  function bind() {
    window.addEventListener('hashchange', route);
    $('#q').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 160); });
    $('#q').addEventListener('keydown', e => { if (e.key === 'Escape') { $('#q').value = ''; runSearch(); $('#q').blur(); } });
    $('#qClr').addEventListener('click', () => { $('#q').value = ''; runSearch(); $('#q').focus(); });
    document.addEventListener('submit', e => { e.preventDefault(); const a = $('#main .hit a'); if (a) a.focus(); });
    document.addEventListener('input', e => {
      if (e.target.id === 'hq') { $('#q').value = e.target.value; clearTimeout(searchTimer); searchTimer = setTimeout(() => { runSearch(); $('#q').focus(); }, 300); }
      if (/^(tc|tb|tp)$/.test(e.target.id)) calc.run();
    });
    document.addEventListener('change', e => { if (e.target.id === 'tc') calc.run(); });
    document.addEventListener('pointerdown', ripple);
    document.addEventListener('keydown', e => {
      const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
      if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); return; }
      if (e.key === 'Escape' && !$('#themeMenu').classList.contains('hide')) { themeMenu(false); $('#themeBtn').focus(); return; }
      if (!typing && $('#quiz') && /^[1-4]$/.test(e.key)) { const b = $(`#quiz [data-opt="${+e.key - 1}"]`); if (b && !b.disabled) b.click(); }
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('#themeMenu, #themeBtn')) themeMenu(false);
      const t = e.target.closest('button, a'); if (!t) return;
      if (t.id === 'themeBtn') { themeMenu($('#themeMenu').classList.contains('hide')); return; }
      if (t.dataset.themeSet) { store.set('etq-theme', t.dataset.themeSet); applyTheme(t.dataset.themeSet); themeMenu(false); $('#themeBtn').focus(); return; }
      if (t.id === 'snackA') { $('#snack').classList.remove('on'); if (snackAct) snackAct(); snackAct = null; return; }
      if (t.dataset.save) { toggleSave(t.dataset.save); return; }
      if (t.dataset.copy) { const it = M.byKey[t.dataset.copy]; copy(`${it.text}\n(${it.topic.label} · ${plain(it.card.title)})`, 'הכלל הועתק'); return; }
      if (t.dataset.link) { copy(`${location.origin}${location.pathname}#${t.dataset.link}`, 'הקישור הועתק'); return; }
      if (t.dataset.suggest) { $('#q').value = t.dataset.suggest; runSearch(); return; }
      if (t.dataset.focus) { pendingFocus = t.dataset.focus; if (location.hash === t.getAttribute('href')) { e.preventDefault(); route(); } return; }
      if (t.dataset.opt) { quiz.answer(+t.dataset.opt); return; }
      if (t.dataset.step) { const i = $('#tp'); i.value = Math.min(50, Math.max(1, (parseInt(i.value, 10) || 1) + +t.dataset.step)); calc.run(); return; }
      if (t.id === 'qNext') { quiz.next(); return; }
      if (t.id === 'qAgain') { quiz.start(); return; }
      if (t.id === 'rodNext') { ruleOfDay(true); return; }
      if (t.id === 'copyAll') { copy(M.items.filter(i => i.key && saved.has(i.key)).map(i => `• ${i.text} (${i.topic.label})`).join('\n'), 'כל השמורים הועתקו'); return; }
      if (t.id === 'clearAll') {
        const prev = [...saved]; saved.clear(); store.set('etq-saved-v2', []); syncBadge(); show(viewSaved(), 'שמורים', 'saved');
        snack('השמורים נוקו', 'ביטול', () => { saved = new Set(prev); store.set('etq-saved-v2', prev); syncBadge(); show(viewSaved(), 'שמורים', 'saved'); });
      }
    });
    const fab = $('#fab'), bar = $('#bar');
    window.addEventListener('scroll', () => { fab.classList.toggle('on', scrollY > 900); bar.classList.toggle('lift', scrollY > 4); readProgress(); }, { passive: true });
    fab.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); $('#main h1')?.focus({ preventScroll: true }); });
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hh', `${bar.offsetHeight}px`));
    ro.observe(bar);
  }

  /* ---------- offline support (GitHub Pages only; embedded previews skip it) ---------- */
  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:' || framed) return;
    // When a new version of the site takes over, reload once so the visitor sees it at once.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  }

  /* ---------- boot ---------- */
  function boot(D) {
    M = build(D);
    $('#nav').innerHTML = `<a href="#home" data-v="home">${mi('home')}ראשי</a>` + TOPICS.map(t => `<a href="#${t.id}" data-v="${t.id}">${mi(t.icon)}${t.nav || t.label}</a>`).join('');
    if (framed) $('#themeBtn').parentElement.classList.add('hide'); else applyTheme(store.get('etq-theme', 'system'));
    syncBadge(); bind(); route(); registerSW();
  }
  function load() {
    $('#main').innerHTML = `<div class="state">${mi('auto_stories')}טוען את המדריך…</div>`;
    fetch('data/guide.json', { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(boot)
      .catch(() => { $('#main').innerHTML = `<div class="state">${mi('error')}<p>לא הצלחנו לטעון את המדריך. בדקו את החיבור ונסו שוב.</p><button class="btn filled st" type="button" id="retry">${mi('refresh')}לנסות שוב</button></div>`; $('#retry').addEventListener('click', load); });
  }
  load();
})();
