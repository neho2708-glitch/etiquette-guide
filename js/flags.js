/* Small inline flags drawn as SVG (emoji flags do not show on Windows).
   Simplified for display at about 20px wide. window.Flags.add(el) puts the
   flags for the place names in el's text at the start of el. */
(() => {
  'use strict';
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const h3 = (a, b, c) => r(0, 0, 30, 20, b) + r(0, 0, 30, 6.67, a) + r(0, 13.33, 30, 6.67, c);
  const v3 = (a, b, c) => r(0, 0, 30, 20, b) + r(0, 0, 10, 20, a) + r(20, 0, 10, 20, c);
  const star = (cx, cy, R, c, n = 5, rot = -90, k = 0.4) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (rot + i * 180 / n) * Math.PI / 180, d = i % 2 ? R * k : R;
      p.push(`${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`);
    }
    return `<polygon points="${p.join(' ')}" fill="${c}"/>`;
  };
  const circ = (cx, cy, rr, c, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${c}"${extra}/>`;
  const nordic = (bg, cross, x, w, y, h, inner = '') => r(0, 0, 30, 20, bg) + r(x, 0, w, 20, cross) + r(0, y, 30, h, cross) + inner;
  const union = `${r(0, 0, 30, 20, '#012169')}<path d="M0,0L30,20M30,0L0,20" stroke="#fff" stroke-width="4"/><path d="M0,0L30,20M30,0L0,20" stroke="#c8102e" stroke-width="1.3"/><path d="M15,0V20M0,10H30" stroke="#fff" stroke-width="6.6"/><path d="M15,0V20M0,10H30" stroke="#c8102e" stroke-width="4"/>`;
  const stripes = (n, a, b) => { let s = r(0, 0, 30, 20, b); for (let i = 0; i < n; i += 2) s += r(0, i * 20 / n, 30, 20 / n, a); return s; };

  const F = {
    jp: r(0, 0, 30, 20, '#fff') + circ(15, 10, 6, '#bc002d'),
    cn: r(0, 0, 30, 20, '#ee1c25') + star(5, 5, 3, '#ffde00') + star(10, 2, 1, '#ffde00', 5, -60) + star(12, 4, 1, '#ffde00', 5, -80) + star(12, 7, 1, '#ffde00', 5, -100) + star(10, 9, 1, '#ffde00', 5, -120),
    kr: r(0, 0, 30, 20, '#fff') + `<g transform="translate(15 10) rotate(33.7)"><path d="M-5 0A5 5 0 0 1 5 0Z" fill="#cd2e3a"/><path d="M-5 0A5 5 0 0 0 5 0Z" fill="#0047a0"/>${circ(-2.5, 0, 2.5, '#cd2e3a')}${circ(2.5, 0, 2.5, '#0047a0')}${[-10.6, -9.4, -8.2, 7.9, 9.1, 10.3].map(x => r(x, -2.2, 0.7, 4.4, '#000')).join('')}</g><g transform="translate(15 10) rotate(-33.7)">${[-10.6, -9.4, -8.2, 7.9, 9.1, 10.3].map(x => r(x, -2.2, 0.7, 4.4, '#000')).join('')}</g>`,
    in: h3('#ff9933', '#fff', '#138808') + circ(15, 10, 2.2, 'none', ' stroke="#000080" stroke-width=".8"'),
    th: r(0, 0, 30, 20, '#a51931') + r(0, 3.33, 30, 13.34, '#f4f5f8') + r(0, 6.67, 30, 6.66, '#2d2a4a'),
    vn: r(0, 0, 30, 20, '#da251d') + star(15, 10, 6, '#ffff00'),
    id: r(0, 0, 30, 20, '#fff') + r(0, 0, 30, 10, '#ce1126'),
    ph: r(0, 0, 30, 10, '#0038a8') + r(0, 10, 30, 10, '#ce1126') + '<polygon points="0,0 17.3,10 0,20" fill="#fff"/>' + circ(5.5, 10, 2, '#fcd116'),
    my: stripes(14, '#cc0001', '#fff') + r(0, 0, 15, 11.43, '#010066') + circ(5.8, 5.7, 3.6, '#fc0') + circ(7, 5.7, 3, '#010066') + star(11.2, 5.7, 2.2, '#fc0', 14, -90, 0.5),
    la: r(0, 0, 30, 20, '#ce1126') + r(0, 5, 30, 10, '#002868') + circ(15, 10, 4, '#fff'),
    kh: r(0, 0, 30, 20, '#032ea1') + r(0, 5, 30, 10, '#e00025') + '<path d="M10 13.2H20V12.2H18.1V10.2L17.5 9L16.9 10.2V12.2H15.8V9L15 7.4L14.2 9V12.2H13.1V10.2L12.5 9L11.9 10.2V12.2H10Z" fill="#fff"/>',
    sa: r(0, 0, 30, 20, '#006c35') + r(8, 5.2, 14, 1, '#fff') + r(9.5, 7.4, 11, 1, '#fff') + r(11, 9.6, 8, 1, '#fff') + r(8, 13, 13, 0.7, '#fff') + r(20.2, 12.2, 0.8, 2.3, '#fff'),
    ae: h3('#00732f', '#fff', '#000') + r(0, 0, 7.5, 20, '#ff0000'),
    jo: h3('#000', '#fff', '#007a3d') + '<polygon points="0,0 15,10 0,20" fill="#ce1126"/>' + star(5, 10, 1.6, '#fff', 7),
    eg: h3('#ce1126', '#fff', '#000') + '<path d="M15 7.4L16.6 8.8L16.2 11.6H13.8L13.4 8.8Z" fill="#c09300"/>',
    ma: r(0, 0, 30, 20, '#c1272d') + '<polygon points="15,4.6 18.2,14.4 9.9,8.3 20.1,8.3 11.8,14.4" fill="none" stroke="#006233" stroke-width=".9" stroke-linejoin="round"/>',
    za: r(0, 0, 30, 10, '#de3831') + r(0, 10, 30, 10, '#002395') + '<path d="M0,0L13,10L0,20M13,10H30" fill="none" stroke="#fff" stroke-width="6.6"/><path d="M0,0L13,10L0,20M13,10H30" fill="none" stroke="#007a4d" stroke-width="4"/><polygon points="0,2.6 9.6,10 0,17.4" fill="#ffb612"/><polygon points="0,4.4 7.3,10 0,15.6" fill="#000"/>',
    ir: h3('#239f40', '#fff', '#da0000') + circ(15, 10, 1.5, '#da0000'),
    iq: h3('#ce1126', '#fff', '#000') + r(10.5, 8.6, 2, 2.6, '#007a3d') + r(14, 8.6, 2, 2.6, '#007a3d') + r(17.5, 8.6, 2, 2.6, '#007a3d'),
    af: v3('#000', '#d32011', '#007a36') + circ(15, 10, 2.6, 'none', ' stroke="#fff" stroke-width=".8"'),
    tr: r(0, 0, 30, 20, '#e30a17') + circ(11, 10, 5, '#fff') + circ(12.25, 10, 4, '#e30a17') + star(16.6, 10, 2.4, '#fff', 5, 180),
    il: r(0, 0, 30, 20, '#fff') + r(0, 2, 30, 3, '#0038b8') + r(0, 15, 30, 3, '#0038b8') + '<path d="M15 6.2L18.3 11.9H11.7ZM15 13.8L11.7 8.1H18.3Z" fill="none" stroke="#0038b8" stroke-width=".8"/>',
    gb: union,
    ie: v3('#169b62', '#fff', '#ff883e'),
    fr: v3('#0055a4', '#fff', '#ef4135'),
    de: h3('#000', '#dd0000', '#ffce00'),
    it: v3('#009246', '#fff', '#ce2b37'),
    es: r(0, 0, 30, 20, '#aa151b') + r(0, 5, 30, 10, '#f1bf00') + r(7.5, 8, 2.4, 3.6, '#aa151b'),
    pt: r(0, 0, 30, 20, '#ff0000') + r(0, 0, 12, 20, '#006600') + circ(12, 10, 3.6, '#ffcc00') + r(10.6, 8.4, 2.8, 3.4, '#fff') + r(11.1, 8.9, 1.8, 2.4, '#ff0000'),
    nl: h3('#ae1c28', '#fff', '#21468b'),
    se: nordic('#006aa7', '#fecc00', 9.4, 3.8, 8, 4),
    no: nordic('#ba0c2f', '#fff', 8.2, 5.4, 7.5, 5, r(9.5, 0, 2.8, 20, '#00205b') + r(0, 8.75, 30, 2.5, '#00205b')),
    dk: nordic('#c8102e', '#fff', 9.5, 3, 8.5, 3),
    fi: nordic('#fff', '#003580', 8.3, 5, 7.3, 5.4),
    ru: h3('#fff', '#0039a6', '#d52b1e'),
    hu: h3('#ce2939', '#fff', '#477050'),
    gr: stripes(9, '#0d5eaf', '#fff') + r(0, 0, 11.1, 11.1, '#0d5eaf') + r(4.45, 0, 2.2, 11.1, '#fff') + r(0, 4.45, 11.1, 2.2, '#fff'),
    pl: r(0, 0, 30, 20, '#dc143c') + r(0, 0, 30, 10, '#fff'),
    bg: h3('#fff', '#00966e', '#d62612'),
    us: stripes(13, '#b22234', '#fff') + r(0, 0, 12, 10.77, '#3c3b6e') + [0, 1, 2, 3, 4].map(j => [0, 1, 2, 3, 4, 5].map(i => circ(1 + i * 2, 1.2 + j * 2.1, 0.45, '#fff')).join('')).join(''),
    ca: r(0, 0, 30, 20, '#fff') + r(0, 0, 7.5, 20, '#d80621') + r(22.5, 0, 7.5, 20, '#d80621') +'<path d="M15 4L16 6L17.2 5.4L16.7 8.4L18.3 6.8L18.7 7.8L20.3 7.5L19.8 9.1L20.6 9.5L17.8 11.8L18.1 12.8L15.5 12.5L15.5 16L14.5 16L14.5 12.5L11.9 12.8L12.2 11.8L9.4 9.5L10.2 9.1L9.7 7.5L11.3 7.8L11.7 6.8L13.3 8.4L12.8 5.4L14 6Z" fill="#d80621"/>',
    et: h3('#078930', '#fcdd09', '#da121a') + circ(15, 10, 4, '#0f47af') + star(15, 10, 2.8, 'none').replace('fill="none"', 'fill="none" stroke="#fcdd09" stroke-width=".6"'),
    uy: stripes(9, '#fff', '#0038a8') + r(0, 0, 13.3, 11.1, '#fff') + circ(6.6, 5.5, 2.6, '#fcd116'),
    mx: v3('#006847', '#fff', '#ce1126') + circ(15, 10, 2.2, '#8c5a2b'),
    br: r(0, 0, 30, 20, '#009c3b') + '<polygon points="3,10 15,2.2 27,10 15,17.8" fill="#ffdf00"/>' + circ(15, 10, 4.6, '#002776') + '<path d="M10.5 9.1Q15 7.7 19.5 10.9" fill="none" stroke="#fff" stroke-width=".8"/>',
    ar: h3('#74acdf', '#fff', '#74acdf') + circ(15, 10, 2, '#f6b40e'),
    au: r(0, 0, 30, 20, '#012169') + `<g transform="scale(.5)">${union}</g>` + star(7.5, 15, 2.6, '#fff', 7) + star(22.5, 16.5, 1.2, '#fff', 7) + star(19, 8.5, 1.2, '#fff', 7) + star(22.5, 3.5, 1.2, '#fff', 7) + star(26, 7.5, 1.2, '#fff', 7) + star(24.3, 10.6, 0.7, '#fff'),
    nz: r(0, 0, 30, 20, '#012169') + `<g transform="scale(.5)">${union}</g>` + [[22.5, 16], [19.5, 8.5], [22.5, 4.2], [25.6, 7.8]].map(([x, y]) => star(x, y, 1.6, '#fff') + star(x, y, 1.05, '#c8102e')).join(''),
    eu: r(0, 0, 30, 20, '#003399') + Array.from({ length: 12 }, (_, i) => star(15 + 6 * Math.cos(i * Math.PI / 6), 10 + 6 * Math.sin(i * Math.PI / 6), 1, '#ffcc00')).join(''),
    afr: r(0, 0, 30, 20, '#078930') + circ(15, 10, 6.4, '#fcdd09') + circ(15, 10, 5.3, '#fff') + '<path d="M12.6 6.4L16.8 6.2L18.6 8.6L17.4 9.6L16.9 12.6L15.6 14.4L14.8 13.2L14.3 10.6L12 10.2L11.6 8.2Z" fill="#078930"/>',
    arab: r(0, 0, 30, 20, '#007a3d') + circ(15, 10, 5, 'none', ' stroke="#fff" stroke-width=".9" stroke-dasharray="1.4 .7"') + circ(15, 10, 3, '#fff') + circ(16, 9.4, 2.6, '#007a3d')
  };

  const NAMES = {
    'יפן': ['jp'], 'סין': ['cn'], 'קוריאה הדרומית': ['kr'], 'קוריאה': ['kr'], 'הודו': ['in'],
    'דרום־מזרח אסיה': ['th', 'vn', 'id'], 'דרום-מזרח אסיה': ['th', 'vn', 'id'], 'אסיה': ['jp', 'cn', 'in'],
    'תאילנד': ['th'], 'וייטנאם': ['vn'], 'הפיליפינים': ['ph'], 'אינדונזיה': ['id'], 'מלזיה': ['my'], 'לאוס': ['la'], 'קמבודיה': ['kh'],
    'המזרח התיכון': ['sa', 'ae', 'jo'], 'העולם הערבי': ['arab'], 'איחוד האמירויות': ['ae'],
    'אפריקה': ['afr'], 'חלקים מאפריקה': ['afr'], 'דרום אפריקה': ['za'], 'מצרים': ['eg'], 'מרוקו': ['ma'],
    'איראן': ['ir'], 'עיראק': ['iq'], 'אפגניסטן': ['af'], 'אתיופיה': ['et'], 'טורקיה': ['tr'], 'ישראל': ['il'],
    'אירופה': ['eu'], 'מזרח אירופה': [], 'בריטניה': ['gb'], 'אירלנד': ['ie'], 'צרפת': ['fr'], 'גרמניה': ['de'], 'איטליה': ['it'],
    'ספרד': ['es'], 'פורטוגל': ['pt'], 'הולנד': ['nl'], 'סקנדינביה': ['se', 'no', 'dk'], 'שוודיה': ['se'], 'פינלנד': ['fi'],
    'רוסיה': ['ru'], 'הונגריה': ['hu'], 'יוון': ['gr'], 'פולין': ['pl'], 'בולגריה': ['bg'],
    'ארצות הברית': ['us'], 'ארה״ב': ['us'], 'ארה"ב': ['us'], 'קנדה': ['ca'], 'אמריקה הלטינית': ['mx', 'br', 'ar'], 'אמריקה': ['us', 'br'],
    'מקסיקו': ['mx'], 'ברזיל': ['br'], 'ארגנטינה': ['ar'], 'אורוגוואי': ['uy'], 'אוסטרליה': ['au'], 'ניו זילנד': ['nz'], 'אוקיאניה': ['au', 'nz']
  };
  const HE = 'א-ת';
  const RULES = Object.keys(NAMES).sort((a, b) => b.length - a.length)
    .map(n => ({ codes: NAMES[n], re: new RegExp(`(^|[^${HE}])(ו?)${n}(?![${HE}])`, 'g') }));

  function codes(text) {
    const taken = [], found = [];
    for (const { codes, re } of RULES) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        const s = m.index + m[1].length, e = m.index + m[0].length;
        if (taken.some(([a, b]) => s < b && e > a)) continue;
        taken.push([s, e]);
        codes.forEach(c => found.push([s, c]));
      }
    }
    return [...new Set(found.sort((a, b) => a[0] - b[0]).map(f => f[1]))].slice(0, 4);
  }
  const svg = c => `<svg class="flag" viewBox="0 0 30 20" preserveAspectRatio="none" focusable="false">${F[c]}</svg>`;
  function add(el, before = null, from = el) {
    if (!el || el.dataset.flagged) return;
    el.dataset.flagged = '1';
    const cs = codes(from.textContent).filter(c => F[c]);
    if (!cs.length) return;
    const span = document.createElement('span');
    span.className = 'flags';
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = cs.map(svg).join('');
    if (before) before.before(span); else el.prepend(span);
  }
  window.Flags = { add, codes, svg };
})();
