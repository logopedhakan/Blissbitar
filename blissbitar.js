'use strict';
const $ = (id) => document.getElementById(id);
const store = {
  get: (k, d) => { try { return localStorage.getItem('blissbitar-' + k) ?? d; } catch (_) { return d; } },
  set: (k, v) => { try { localStorage.setItem('blissbitar-' + k, v); } catch (_) {} },
};

/* symbolerna: linjetjocklek i hundradels enheter och avstånd i enheter, som i Bildspel */
const PEN = 42, GAP = 6;
const numOf = (k, d, lo, hi) => { const v = parseFloat(store.get(k, '')); return v >= lo && v <= hi ? v : d; };
let pen = numOf('linje', PEN, 15, 100), symGap = numOf('avstand', GAP, 1, 24);

/* ---- rutorna (Håkans lista, 2026-12-22) ----
   show = formen som ritas, fams = familjerna rutan står för. Familj Y är delad:
   Y1–Y20 är siffror, Y21–Y25 är skiljetecken. */
const KEYS = [
  { show: 'A1', fams: 'A' }, { show: 'B1', fams: 'B' }, { show: 'C1', fams: 'C' }, { show: 'D1', fams: 'D' },
  { show: 'E1', fams: 'E' }, { show: 'F1', fams: 'F' }, { show: 'G2', fams: 'G' }, { show: 'H3', fams: 'HI' },
  { show: 'J1', fams: 'JK' }, { show: 'L1', fams: 'LM' }, { show: 'N1', fams: 'NO' }, { show: 'P1', fams: 'P' },
  { show: 'Q1', fams: 'Q' }, { show: 'R1', fams: 'R' }, { show: 'S1', fams: 'S' }, { show: 'T1', fams: 'T' },
  { show: 'U1', fams: 'U' }, { show: 'V1', fams: 'V' }, { show: 'W4', fams: 'W' },
  { text: '123', fams: '1', name: 'Siffror' }, { text: ',!?', fams: '!', name: 'Skiljetecken' }, { text: 'ABC', fams: 'Z', name: 'Bokstäver' },
];
const keyOfFam = new Map();
KEYS.forEach((k, i) => { for (const f of k.fams) keyOfFam.set(f, i); });
const keyOfElement = (e) => keyOfFam.get(e[0] === 'Y' ? (e[1] >= 21 ? '!' : '1') : e[0]);
const keyName = (k) => k.name || (k.fams.length > 1 ? 'Familj ' + k.fams[0] + ' och ' + k.fams[1] : 'Familj ' + k.fams);

/* ---- orden: varje symbol med mängden rutor den byggs av ---- */
const SV = BLISS_GLOSSES.sv;
const svName = (s) => (SV[s.id] || s.n || '').split(/,(?![^(]*\))/)[0].replace(/_/g, ' ').trim();
const WORDS = BLISS_DATA.filter(s => s.e && s.e.length)
  .map(s => {
    const keys = new Map();                      // ruta -> hur många former symbolen har därifrån
    for (const i of s.e.map(keyOfElement)) if (i !== undefined) keys.set(i, (keys.get(i) || 0) + 1);
    return { s, name: svName(s), keys };
  })
  // enklast först: minst antal delar, sedan bokstavsordning
  .sort((a, b) => a.s.e.length - b.s.e.length || a.name.localeCompare(b.name, 'sv'));

/* ---- tangentbordet ---- */
// index i KEYS, i den ordning de valdes. Samma ruta två gånger = två former ur familjen
const chosenKeys = [];
const keyBtns = [];
function toggleKey(i) {
  if (!chosenKeys.includes(i)) chosenKeys.push(i);
  else for (let k = chosenKeys.length - 1; k >= 0; k--) if (chosenKeys[k] === i) chosenKeys.splice(k, 1);
  update();
}
// ⌫ tar bort den senaste delen; utan valda delar tar den bort ordet före markören
const undo = () => { if (chosenKeys.length) { chosenKeys.pop(); update(); } else removeLastWord(); };
// +1: den senast valda delen en gång till (Håkan, 2026-12-22)
const onceMore = () => { if (chosenKeys.length) { chosenKeys.push(chosenKeys[chosenKeys.length - 1]); update(); } };
const clearAll = () => { if (chosenKeys.length) { chosenKeys.length = 0; update(); } };

function drawKey(k) {
  if (k.text) return '<span class="t">' + k.text + '</span>';
  return blissSVG({ e: [[k.show[0], +k.show.slice(1), 1, 0, 0, 0, 0, 0, '', 0, 4]] },
    // punkten (Q) ritas större än i verkligheten, annars syns den knappt i en ruta
    { unit: keyBtns[0].offsetWidth * (k.show === 'Q1' ? 0.25 : 0.09), strokeUnits: 0.55 * pen / PEN, color: 'currentColor' });
}
function drawKeys() { KEYS.forEach((k, i) => { keyBtns[i].innerHTML = drawKey(k); }); paintCounts(); }
function paintCounts() {
  KEYS.forEach((k, i) => {
    const n = chosenKeys.filter(x => x === i).length, b = keyBtns[i], old = b.querySelector('.n');
    if (old) old.remove();
    b.setAttribute('aria-pressed', String(n > 0));
    b.setAttribute('aria-label', keyName(k) + (n > 1 ? ', ' + n + ' stycken' : ''));
    if (n > 1) b.insertAdjacentHTML('beforeend', '<span class="n">' + n + '</span>');
  });
}
KEYS.forEach((k, i) => {
  const b = document.createElement('button');
  b.className = 'key'; b.title = keyName(k); b.setAttribute('aria-label', keyName(k));
  b.onclick = () => toggleKey(i);
  keyBtns.push(b); $('kb').appendChild(b);
});
function fnKey(text, name, run) {
  const b = document.createElement('button');
  b.className = 'key fn'; b.title = name; b.setAttribute('aria-label', name);
  b.innerHTML = '<span class="t">' + text + '</span>'; b.onclick = run;
  $('kb').appendChild(b); return b;
}
const bMore = fnKey('+1', 'Välj den senaste delen en gång till', onceMore);
const bUndo = fnKey('⌫', 'Ta bort den senaste delen, eller det senaste ordet', undo);
const bClear = $('bClear'); bClear.onclick = clearAll;

document.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.altKey || ev.metaKey || ev.repeat || $('dlg').open) return;
  if (ev.target.closest && ev.target.closest('textarea,input')) return;      // där skriver man vanlig text
  if (ev.key === 'Backspace') { ev.preventDefault(); undo(); return; }
  if (ev.key === 'Escape') { if (open >= 0) openWord(-1); else clearAll(); return; }
  if (ev.key === '+') { ev.preventDefault(); onceMore(); return; }
  if (ev.key.length !== 1 || ev.key === ' ') return;
  const c = ev.key.toUpperCase();
  const i = keyOfFam.get(/\d/.test(c) ? '1' : /[.,:;!?]/.test(c) ? '!' : c === 'Y' ? '1' : c);
  if (i !== undefined) { ev.preventDefault(); toggleKey(i); }
});

/* ---- vilka ord visas ---- */
// Alla valda gäller om man inte ändrar under ⚙ (Håkan, 2026-12-22)
let mode = store.get('urval', 'all');
if (!['all', 'only', 'any'].includes(mode)) mode = 'all';
for (const b of $('match').children) b.onclick = () => { mode = b.dataset.v; store.set('urval', mode); update(); };

function matches() {
  const sel = new Map();                         // ruta -> minst så många former
  for (const k of chosenKeys) sel.set(k, (sel.get(k) || 0) + 1);
  const need = [...sel], has = (w, [k, n]) => (w.keys.get(k) || 0) >= n;
  const test = {
    all: (w) => need.every(x => has(w, x)),
    only: (w) => [...w.keys.keys()].every(k => sel.has(k)) && need.every(x => x[1] < 2 || has(w, x)),
    any: (w) => need.some(x => has(w, x)),
  }[mode];
  return WORDS.filter(test);
}

const BATCH = 60;
let hits = [], shown = 0;
function update() { fillWords(); paintRoll(); }
function fillWords() {
  paintCounts();
  for (const b of $('match').children) b.setAttribute('aria-pressed', String(b.dataset.v === mode));
  const modeBtn = $('match').querySelector('[data-v=' + mode + ']');
  $('matchHelp').textContent = modeBtn.title + '.';
  bClear.disabled = bMore.disabled = !chosenKeys.length; bUndo.disabled = !chosenKeys.length && !state.text.trim();
  const box = $('words'); box.innerHTML = ''; box.scrollTop = 0; shown = 0; goal = null;
  if (open >= 0) openWord(-1);
  if (!chosenKeys.length) {
    hits = []; $('stats').textContent = '';
    box.innerHTML = '<p class="empty">Välj symboldelar på tangentbordet. Orden visas här. Klicka på ett ord så hamnar det i texten.</p>';
    return;
  }
  hits = matches();
  $('stats').innerHTML = '<b>' + hits.length + '</b> ord' + (mode === 'all' ? '' : ' · ' + modeBtn.textContent);
  if (!hits.length) { box.innerHTML = '<p class="empty">Inget ord passar. Ta bort en del med ⌫.</p>'; return; }
  showMore();
}
function showMore() {
  const box = $('words');
  for (const end = Math.min(hits.length, shown + BATCH); shown < end; shown++) {
    const w = hits[shown], b = document.createElement('button');
    b.className = 'word';
    b.innerHTML = blissSVG(w.s, { unit: 4, strokeUnits: pen / 100, color: 'currentColor' });
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = w.name;
    b.appendChild(nm);
    b.onclick = () => { insertWord(w); if ($('speakPick').checked) speak(w.name); };
    box.appendChild(b);
  }
}

/* ---- rulla orden två rader i taget (Håkan, 2026-12-22) ----
   Den översta raden hamnar alltid helt synlig. Fler ord ritas efter hand. */
let goal = null;                                 // dit en pågående rullning är på väg
const topNow = () => goal ?? $('words').scrollTop;
function rowTops() {
  const pad = parseFloat(getComputedStyle($('words')).paddingTop);
  return [...new Set([...$('words').querySelectorAll('.word')].map(b => b.offsetTop - pad))];
}
function roll(step) {
  const box = $('words');
  // rita fler ord innan de behövs, så att det alltid finns rader att rulla till
  while (shown < hits.length && box.scrollHeight < topNow() + 3 * box.clientHeight) showMore();
  const rows = rowTops(), max = box.scrollHeight - box.clientHeight;
  let at = rows.findLastIndex(y => y <= topNow() + 2);
  // står vi längst ner mitt i en rad räknas den som påbörjad när vi rullar uppåt
  if (step < 0 && rows[at] < topNow() - 2) at++;
  goal = Math.min(max, rows[Math.max(0, Math.min(rows.length - 1, at + step))]);
  box.scrollTo({ top: goal, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  paintRoll();
}
function paintRoll() {
  const box = $('words'), y = topNow();
  $('roll').hidden = !box.querySelector('.word');
  $('bUp').disabled = y <= 1;
  $('bDown').disabled = shown >= hits.length && y >= box.scrollHeight - box.clientHeight - 1;
}
$('bUp').onclick = () => roll(-2);
$('bDown').onclick = () => roll(2);
$('words').addEventListener('scrollend', () => { goal = null; paintRoll(); });
$('words').addEventListener('scroll', () => {     // mushjul och finger fungerar som förut
  const box = $('words');
  if (shown < hits.length && box.scrollTop + 2 * box.clientHeight > box.scrollHeight) showMore();
  paintRoll();
});
$('words').addEventListener('wheel', () => { goal = null; }, { passive: true });
$('words').addEventListener('touchstart', () => { goal = null; }, { passive: true });
/* ---- skrivytan (som i Bildspel): texten blir symboler med orden under ----
   BT (skriv/blisstext.js) tolkar texten med samma regler som Bildspel och Skriv. */
const state = { text: '', words: [] };
let open = -1;                                  // ordet vars val visas
const noLoop = (k, v) => (k === 'futureOf' ? undefined : v);
function save() { store.set('text', JSON.stringify({ text: state.text, words: state.words }, noLoop)); }
function textChanged() {
  BT.parse(state, $('txt'));
  if (open >= state.words.length) open = -1;
  renderSheet(); renderPick(); save();
  bUndo.disabled = !chosenKeys.length && !state.text.trim();
}
$('txt').addEventListener('input', () => { state.text = $('txt').value; $('msg').textContent = ''; textChanged(); });

/* ett ord från listan hamnar vid markören. "#id" är just den symbolen, ingen gissning */
function insertWord(w) {
  const t = $('txt'), a = t.selectionStart, b = t.selectionEnd;
  const before = state.text.slice(0, a), after = state.text.slice(b).replace(/^ /, '');
  const put = (before && !/\s$/.test(before) ? ' ' : '') + '#' + w.s.id + ' ';
  state.text = before + put + after;
  t.value = state.text; t.selectionStart = t.selectionEnd = before.length + put.length;
  $('msg').textContent = '';
  chosenKeys.length = 0;                        // redo för nästa ord
  textChanged(); update();
  const added = $('sheet').querySelector('[data-i="' + wordBeforeCaret() + '"]');
  if (added) added.scrollIntoView({ block: 'nearest' });
}
function wordBeforeCaret() {
  const at = $('txt').selectionStart;
  return state.words.reduce((i, w, k) => (!w.br && w.off != null && w.off < at ? k : i), -1);
}
function removeLastWord() {
  const i = wordBeforeCaret();
  if (i >= 0) removeWord(i);
}
function removeWord(i) {
  if (!BT.removeWord(state, i, $('txt'))) return;
  open = -1; textChanged(); update();
}

/* alla ord får samma höjd i rutan, så att de står på samma marklinje */
function renderSheet() {
  const box = $('sheet'); box.innerHTML = '';
  if (!state.words.length) { box.innerHTML = '<span class="hint">Här visas texten med blissymboler.</span>'; return; }
  const boxes = state.words.map(w => { const e = BT.wordEls(w); return e.length ? BT.svgBox(e) : null; });
  const used = boxes.filter(Boolean);
  const top = Math.min(400, ...used.map(b => b.vy)), bottom = Math.max(1235, ...used.map(b => b.vy + b.vh));
  const svgs = [];
  state.words.forEach((w, i) => {
    if (w.br) { const d = document.createElement('div'); d.className = 'br'; box.appendChild(d); return; }
    const b = document.createElement('button'), sb = boxes[i];
    b.className = 'w' + (w.fuzzy || (w.guess && w.asText) ? ' guess' : '') + (w.skip ? ' skip' : '') + (w.punct ? ' punct' : '');
    b.dataset.i = i; b.setAttribute('aria-pressed', String(i === open));
    b.title = w.skip ? 'Utelämnat – klicka för att ändra' : w.asText && w.ids.length ? 'Klicka för att välja symbol' : 'Klicka för att välja symbol eller böjning';
    if (sb) {
      const body = (sb.svg.match(/<\/style>([\s\S]*)<\/svg>/) || [, ''])[1];
      b.innerHTML = `<svg viewBox="${sb.vx} ${top} ${sb.vw} ${bottom - top}" stroke="currentColor" stroke-width="${pen}" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${body}</svg>`;
      svgs.push([b.firstChild, sb.vw, bottom - top]);
    }
    const cap = document.createElement('span'); cap.className = 'cap';
    cap.textContent = w.skip ? '(' + w.token + ')' : w.punct || w.asText ? '' : (w.label || w.token);
    if (w.punct || w.asText) b.setAttribute('aria-label', w.token);
    b.appendChild(cap);
    b.onclick = () => openWord(open === i ? -1 : i);
    b.onkeydown = (ev) => { if (ev.key === 'Delete') { ev.preventDefault(); removeWord(i); } };
    box.appendChild(b);
  });
  // så stora symboler som får plats; blir texten för lång skrollar ytan
  for (const unit of [9, 8, 7, 6, 5, 4.2, 3.5]) {
    for (const [el, w, h] of svgs) { el.setAttribute('width', w * unit / 100); el.setAttribute('height', h * unit / 100); }
    // luft mellan orden följer storleken; skiljetecken står närmare ordet före
    const air = unit * symGap, padx = Math.max(0, Math.min(6, air / 2 - 1));
    box.style.setProperty('--padx', padx + 'px');
    box.style.setProperty('--gap', Math.max(0, air - 2 * padx - 2) + 'px');
    if (box.scrollHeight <= box.clientHeight) break;
  }
  box.style.alignContent = box.scrollHeight > box.clientHeight ? 'flex-start' : '';
}
addEventListener('resize', () => { drawKeys(); renderSheet(); goal = null; paintRoll(); });

function openWord(i) {
  open = i;
  for (const b of $('sheet').querySelectorAll('.w')) b.setAttribute('aria-pressed', String(+b.dataset.i === open));
  renderPick();
}
function renderPick() {
  const w = state.words[open], on = !!w && !w.br;
  $('pick').hidden = !on; $('mid').hidden = on;
  if (!on) return;
  const redraw = () => { renderSheet(); save(); };
  BT.renderChooser($('chooser'), state, open, { change: () => { redraw(); renderPick(); }, label: redraw, remove: removeWord });
}
$('bDone').onclick = () => openWord(-1);

const nameOfId = (id) => { const s = BT.symById(id); return s ? svName(s) : ''; };
const plainText = () => state.text.replace(/#(\d+)/g, (m, id) => nameOfId(id) || m);
$('bNew').onclick = () => {
  if (!state.text) return;
  $('txt').focus(); $('txt').select();
  // genom textrutan, så att Ctrl+Z tar tillbaka texten
  if (!document.execCommand('delete')) { $('txt').value = ''; state.text = ''; textChanged(); }
  $('msg').textContent = 'Texten är borta. Ångra med Ctrl+Z.';
};
const canSpeak = 'speechSynthesis' in window;
if (canSpeak) speechSynthesis.getVoices();         // Chrome hämtar rösterna först när man frågar
$('bSpeak').hidden = !canSpeak; $('speakPick').closest('label').hidden = !canSpeak;
const svVoices = () => speechSynthesis.getVoices().filter(v => /^sv/i.test(v.lang));
function listVoices() {
  const sel = $('voice'), sv = svVoices(), want = store.get('rost', '');
  sel.innerHTML = '';
  sel.add(new Option('Automatiskt val', ''));
  for (const v of sv) sel.add(new Option(v.name.replace(/^Microsoft /, '').replace(/ - .*$/, ''), v.voiceURI));
  sel.value = sv.some(v => v.voiceURI === want) ? want : '';
  sel.disabled = !sv.length;
  $('voiceMsg').textContent = sv.length ? '' : 'Ingen svensk röst hittades på datorn.';
}
if (canSpeak) {
  listVoices(); speechSynthesis.addEventListener('voiceschanged', listVoices);
  $('voice').onchange = () => store.set('rost', $('voice').value);
  $('voiceTry').onclick = () => speak('Hej! Så här låter jag.');
} else $('voiceSet').hidden = true;
function speak(text) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'sv-SE'; u.rate = 0.9;
  const sv = svVoices(), want = store.get('rost', '');
  const v = sv.find(x => x.voiceURI === want) || sv.find(x => /natural|online/i.test(x.name)) || sv[0];
  if (v) u.voice = v; else $('msg').textContent = 'Ingen svensk röst hittades på datorn. Standardrösten läser.';
  speechSynthesis.speak(u);
  return u;
}
let readingAll = null;                           // hela texten läses just nu
$('bSpeak').onclick = () => {
  if (readingAll) { readingAll = null; speechSynthesis.cancel(); return; }
  const u = speak(plainText());
  if (!u || !u.text.trim()) return;
  readingAll = u;
  u.onend = u.onerror = () => { if (readingAll === u) readingAll = null; };
};

/* läs upp vid muspekaren (Håkan, 2026-12-23): ord i listan, i skrivytan och bland valen.
   En kort väntan, så att det inte pratar när musen bara far förbi. */
let hoverOn = canSpeak && store.get('peka', '0') === '1', hoverEl = null, hoverTimer = 0;
const paintHover = () => $('bHover').setAttribute('aria-pressed', String(hoverOn));
$('bHover').hidden = !canSpeak; paintHover();
$('bHover').onclick = () => {
  hoverOn = !hoverOn; store.set('peka', hoverOn ? '1' : '0'); paintHover();
  clearTimeout(hoverTimer);
  if (!hoverOn && !readingAll) speechSynthesis.cancel();
};
function hoverText(el) {
  if (el.matches('.w')) { const w = state.words[+el.dataset.i]; return w ? w.label || w.token : ''; }
  // utan svg: där ligger även formatmallar som text
  return [...el.querySelectorAll('span')].filter(s => !s.closest('svg') && !s.querySelector('svg')).map(s => s.textContent).join(' ') || el.innerText;
}
document.addEventListener('pointerover', (ev) => {
  if (ev.pointerType === 'touch') return;
  const el = ev.target.closest('#words .word, #sheet .w, #chooser .cand');
  if (el === hoverEl) return;
  hoverEl = el; clearTimeout(hoverTimer);
  if (!hoverOn || !el) return;
  hoverTimer = setTimeout(() => {
    const text = hoverText(el).trim();
    if (el.isConnected && !readingAll && /[\p{L}\p{N}]/u.test(text)) speak(text);
  }, 250);
});

/* en rad symboler som SVG, med valt avstånd och vald linjetjocklek. Ett långt ord
   under en smal symbol får ta plats, så att orden aldrig går in i varandra. */
const FS = 300, FONT = '"Atkinson Hyperlegible Next", Helvetica, Arial, sans-serif';
const ruler = document.createElement('canvas').getContext('2d');
function rowSVG(words, unit, labels) {
  const pad = 60, parts = [], texts = [];
  let x = 0, top = 300, bottom = 0;
  ruler.font = FS + 'px ' + FONT;
  for (const w of words) {
    const els = BT.wordEls(w); if (!els.length) continue;
    const b = BT.svgBox(els), body = (b.svg.match(/<\/style>([\s\S]*)<\/svg>/) || [, ''])[1];
    const cap = labels && !w.punct && !w.asText ? w.label || w.token : '';
    const width = Math.max(b.vw, cap ? ruler.measureText(cap).width : 0);
    if (parts.length) x += symGap * 100 * (w.punct ? 0.4 : 1);
    parts.push(`<g transform="translate(${(x + (width - b.vw) / 2 - b.vx).toFixed(1)} 0)">${body}</g>`);
    if (cap) texts.push([x + width / 2, cap]);
    x += width; top = Math.min(top, b.vy); bottom = Math.max(bottom, b.vy + b.vh);
  }
  if (!parts.length) return '';
  const textY = Math.max(bottom, 1600) + 400, vy = top - pad, vw = x + 2 * pad;
  const vh = (texts.length ? textY + FS * 0.3 : bottom) - vy + pad, k = unit / 100;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${(vw * k).toFixed(1)}" height="${(vh * k).toFixed(1)}" viewBox="${-pad} ${vy} ${vw} ${vh}" ` +
    `stroke="currentColor" stroke-width="${pen}" stroke-linecap="round" stroke-linejoin="round" fill="none" style="color:currentColor"><style>.bfill{fill:currentColor}</style>` +
    parts.join('') + texts.map(([tx, s]) => `<text x="${tx.toFixed(1)}" y="${textY}" text-anchor="middle" font-size="${FS}" font-family='${FONT}' stroke="none" class="bfill">${esc(s)}</text>`).join('') + '</svg>';
}

/* hela texten som PNG på vit botten, med samma rader som på skrivytan */
async function sheetPNG(labels) {
  const rows = []; let lastTop = null;
  for (const b of $('sheet').querySelectorAll('.w')) {
    const mid = b.offsetTop + b.offsetHeight;
    if (lastTop === null || Math.abs(mid - lastTop) > 8) rows.push([]);
    lastTop = mid;
    rows[rows.length - 1].push(state.words[+b.dataset.i]);
  }
  const imgs = [];
  for (const r of rows) {
    const svg = rowSVG(r, 16, labels);
    if (!svg) continue;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    imgs.push(img);
  }
  if (!imgs.length) throw new Error('tomt');
  const pad = 20, gap = 30, cv = document.createElement('canvas');
  cv.width = Math.ceil(Math.max(...imgs.map(i => i.width)) + 2 * pad);
  cv.height = Math.ceil(imgs.reduce((a, i) => a + i.height, 0) + gap * (imgs.length - 1) + 2 * pad);
  const cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
  let y = pad;
  for (const i of imgs) { cx.drawImage(i, pad, y); y += i.height + gap; }
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png'));
}
const EMPTY = 'Skriv något först.';
$('bImg').onclick = async () => {
  if (!state.text.trim()) { $('msg').textContent = EMPTY; return; }
  try {
    // bilden lämnas som ett löfte: då räknas klicket fortfarande när den är klar
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': sheetPNG($('imgWord').checked) })]);
    $('msg').textContent = 'Bilden är kopierad. Klistra in med Ctrl+V.';
  } catch (_) { $('msg').textContent = 'Det gick inte att kopiera bilden här.'; }
};
$('bTxt').onclick = async () => {
  if (!state.text.trim()) { $('msg').textContent = EMPTY; return; }
  try {
    await navigator.clipboard.writeText(plainText());
    $('msg').textContent = 'Texten är kopierad. Klistra in med Ctrl+V.';
  } catch (_) { $('msg').textContent = 'Det gick inte att kopiera texten här.'; }
};
/* ---- inställningar ---- */
$('speakPick').checked = store.get('las', '0') === '1';
$('speakPick').onchange = () => store.set('las', $('speakPick').checked ? '1' : '0');
$('imgWord').checked = store.get('bildord', '1') === '1';
$('imgWord').onchange = () => store.set('bildord', $('imgWord').checked ? '1' : '0');
const sample = { text: 'jag vill äta', words: [] };
const sampleTa = document.createElement('textarea'); sampleTa.value = sample.text;
function paintSample() {
  $('optGap').value = symGap; $('optPen').value = pen;
  if (!sample.words.length) BT.parse(sample, sampleTa);
  $('sample').innerHTML = rowSVG(sample.words, 3.2, true);
}
function setSymbols(g, p) {
  symGap = g; pen = p; store.set('avstand', String(g)); store.set('linje', String(p));
  paintSample(); renderSheet();
}
$('optGap').oninput = $('optPen').oninput = () => setSymbols(+$('optGap').value, +$('optPen').value);
const redrawAll = () => { drawKeys(); update(); };  // tangenterna och ordlistan, när reglaget släpps
$('optPen').onchange = redrawAll;
$('symReset').onclick = () => { setSymbols(GAP, PEN); redrawAll(); };
$('btnSet').onclick = () => { paintSample(); $('dlg').showModal(); $('dlg').scrollTop = 0; };
// ett klick utanför stänger, men inte när man släpper ett reglage där
let downOutside = false;
const outside = (ev) => { const r = $('dlg').getBoundingClientRect(); return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom; };
$('dlg').addEventListener('pointerdown', (ev) => { downOutside = outside(ev); });
$('dlg').onclick = (ev) => { if (downOutside && ev.target === $('dlg')) $('dlg').close(); };

/* ladda ner som app (Håkan, 2026-12-23). Webbläsaren säger till när det går;
   annars står det här hur man gör i stället. */
const WEBB = 'https://logopedhakan.github.io/Blissbitar/';
let appOffer = null, appDone = false;
function paintApp() {
  const m = $('appMsg'), ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  $('appRow').hidden = !appOffer;
  if (isApp) m.textContent = 'Blissbitar är igång som app.';
  else if (appDone) m.textContent = 'Klart. Blissbitar finns nu bland dina appar.';
  else if (appOffer) m.textContent = 'Blissbitar får en egen ikon och ett eget fönster, och fungerar även utan nät.';
  else if (location.protocol === 'file:') m.innerHTML = 'Det går från webbadressen: <a href="' + WEBB + '" target="_blank" rel="noopener">logopedhakan.github.io/Blissbitar</a>. Öppna den och gå till Inställningar där.';
  else if (ios) m.textContent = 'På iPad och iPhone: tryck på Dela och välj Lägg till på hemskärmen.';
  else m.textContent = 'Webbläsaren erbjuder inte det just nu. Appen kan redan vara nedladdad: leta efter Blissbitar bland dina appar. Annars går det i Edge och Chrome, från webbläsarens meny.';
}
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); appOffer = ev; paintApp(); });
addEventListener('appinstalled', () => { appOffer = null; appDone = true; paintApp(); });
$('bApp').onclick = async () => {
  const o = appOffer; if (!o) return;
  o.prompt();                                    // webbläsaren frågar själv om lov
  await o.userChoice.catch(() => {});
  appOffer = null; paintApp();
};
paintApp();
if ('serviceWorker' in navigator && location.protocol !== 'file:')
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });

/* 1 cm: webbläsaren räknar 96 punkter per tum, men få skärmar stämmer exakt.
   Användaren mäter linjen under ⚙ och rättar; värdet sparas för skärmen. */
const CSS_CM = 96 / 2.54;
let cm = parseFloat(store.get('cm', '')) || CSS_CM;

function setCm(v) {
  cm = Math.min(90, Math.max(20, v));
  document.documentElement.style.setProperty('--cm', cm + 'px');
  drawKeys();
}
const saveCm = (v) => { setCm(v); store.set('cm', String(cm)); };
$('cmLess').onclick = () => saveCm(cm - 0.4);     // 5 cm-linjen ändras ungefär en halv millimeter
$('cmMore').onclick = () => saveCm(cm + 0.4);
$('cmReset').onclick = () => saveCm(CSS_CM);
setCm(cm);
/* texten från förra gången */
try { Object.assign(state, JSON.parse(store.get('text', '{}'))); } catch (_) {}
$('txt').value = state.text;
textChanged();
update();
document.fonts.ready.then(renderSheet);
