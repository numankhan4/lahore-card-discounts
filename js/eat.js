// "Eat out": the list of places with the best of the person's own cards.
import { $, ALL, CITY, DAY, best, card, date, daysLeft, esc, km, link, mem, mine, offers, places, rs, saving, today, when } from './core.js';

const STEP = 30; // places drawn at a time, so a long list stays fast
const start = () => ({ card: '', day: today, bill: 0, fav: false, off: 0, q: '', area: '', type: '', rate: '0', sort: 'off', bf: false });
let s = start(), fav = new Set(mem.get('lahore-saved', [])), found = [], drawn = 0, ids = [];

// the phone's location: asked for only after a tap, kept in memory, never saved or sent anywhere
let here = null, hereAt = 0;
const far = d => d < 1 ? Math.max(100, Math.round(d * 10) * 100) + ' m' : d < 10 ? d.toFixed(1) + ' km' : Math.round(d) + ' km';
const dist = x => here && x.at ? km(here, x.at) : Infinity;
const say = t => { $('geo').textContent = t; $('geo').hidden = !t };
function locate() {
  const fail = t => { if (!here) s.sort = 'off'; draw(); say(t) };
  if (!navigator.geolocation) return fail('This browser cannot give your location. Choose an area in Filters instead.');
  if (!here) say('Finding your location...');
  navigator.geolocation.getCurrentPosition(g => {
    here = [g.coords.latitude, g.coords.longitude]; hereAt = Date.now(); draw();
    say(km(here, CITY.at) > 60 ? `You seem to be outside ${CITY.name}, so distances are long.` : '');
  }, e => fail(e.code === 1 ? 'Location is off for this app. Allow it in your phone settings, or choose an area in Filters.' : 'Your location could not be found. Try again, or choose an area in Filters.'),
  { timeout: 15000, maximumAge: 60000 });
}
const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const map = (p, b) => maps((b ? [p.name, b.address, b.name, CITY.name] : [p.name, p.address, CITY.name]).filter(Boolean).join(', '));
const photos = q => 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q);
const limit = o => o.cap ? 'up to ' + rs(o.cap) : 'no maximum listed';
const short = o => card(o.card).short;
const branches = p => p.branches || [];
const all = p => ids.map(id => offers(id).get(p.name)).filter(Boolean);
// day is '' (all days), one day ('6'), or ALL: only offers that work on all seven days
const live = (p, day) => all(p).filter(o => !o.over && (!day || o.days.includes(day))).sort(best(s.bill));
const fit = p => live(p, s.day).filter(o => (!s.card || o.card === s.card) && o.off >= s.off);
// opening time from Google Maps, like "8 AM"; p.open is one time for every day, or seven (Mon to Sun, "-" = closed)
const clock = t => { const [h, m] = t.split(':').map(Number); return h === 0 && m === 0 ? 'Open 24 hours' : `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}` };
const opens = (p, day) => { const t = Array.isArray(p.open) ? p.open[(day || today) - 1] : p.open; return !t ? '' : t === '-' ? 'Closed' : clock(t) };
const opensText = (p, day) => { const t = opens(p, day); return !t || t === 'Closed' || t === 'Open 24 hours' ? t : 'Opens ' + t };
// breakfast: opens by 9:30 AM on that day, or Google or reviews say it serves breakfast
const morning = p => p.bf && (!s.day || s.day === ALL || p.bf.includes(s.day));
const tel = p => 'tel:' + p.phone.replace(/[^\d+]/g, '');
const bfLine = p => {
  const d = s.day && s.day !== ALL ? s.day : today, t = opensText(p, d);
  return `<p class="bfl"><b>Breakfast</b>${t && t !== 'Closed' ? ', ' + esc(t[0].toLowerCase() + t.slice(1)) + (d === s.day ? '' : ' today') : ''}</p>`;
};
const call = p => p.phone ? `<a class="call" href="${tel(p)}">Call</a>` : '';
// a place with no number from Google Maps: search for it
const findNo = p => 'https://www.google.com/search?q=' + encodeURIComponent(`${p.name} ${CITY.name} phone number`);
const callLine = p => p.phone
  ? `<p class="cl"><a href="${tel(p)}">Call to confirm:&nbsp;<b>${esc(p.phone)}</b></a></p>`
  : `<p class="cl">${link(findNo(p), 'Find the phone number')}</p>`;
const callTop = p => p.phone
  ? `<a class="ctop" href="${tel(p)}">Call to confirm the discount<small>${esc(p.phone)}${p.phoneAt ? ', ' + esc(p.phoneAt) + ' branch' : ''}</small></a>`
  : `<a class="ctop alt" href="${esc(findNo(p))}" target="_blank" rel="noopener">Find the phone number<small>Not on Google Maps. Opens a search.</small></a>`;
const ending = o => { const n = o.end ? daysLeft(o.end) : 99; return n > 14 ? '' : n === 0 ? 'Ends today' : n === 1 ? 'Ends tomorrow' : 'Ends ' + date(o.end) };
const text = new Map(); // search text, built once per place
const haystack = p => text.get(p) ?? text.set(p, [p.name, p.address, p.food, p.dishes, ...branches(p).map(b => b.name + ' ' + b.address)].join(' ').toLowerCase()).get(p);
const order = {
  off: (a, b) => best(s.bill)(a.o, b.o) || (b.p.rating || 0) - (a.p.rating || 0),
  rate: (a, b) => (b.p.rating || 0) - (a.p.rating || 0) || (b.p.reviews || 0) - (a.p.reviews || 0),
  cap: (a, b) => (b.o.cap || 0) - (a.o.cap || 0) || b.o.off - a.o.off,
  near: (a, b) => (a.far === b.far ? 0 : a.far - b.far) || order.off(a, b),
  name: (a, b) => a.p.name.localeCompare(b.p.name)
};

// the branches that fit the chosen area or search, nearest first when the location is known
function shown(p) {
  const b = branches(p), q = s.q.trim().toLowerCase(), byBranch = q && ![p.name, p.food, p.dishes].join(' ').toLowerCase().includes(q);
  const hit = b.filter(x => (!s.area || x.area === s.area) && (!byBranch || (x.name + ' ' + x.address).toLowerCase().includes(q)));
  const list = hit.length ? hit : b;
  if (here) return [[...list].sort((x, y) => (dist(x) === dist(y) ? 0 : dist(x) - dist(y)))[0]];
  return (s.area || byBranch) && hit.length ? hit : [b[0]];
}
const away = p => Math.round((branches(p).length ? dist(shown(p)[0]) : dist(p)) * 10) / 10; // to 100 m, so one building counts as one spot
function where(p) {
  const b = branches(p);
  if (!b.length) return `<p class="mt">${esc(p.address || 'Location not confirmed')}</p>`;
  const show = shown(p), more = b.length - show.length;
  return `<p class="mt">${show.map(x => esc(x.name + ': ' + x.address)).join('<br>')}</p>` +
    (more > 0 ? `<p><button type="button" class="ln" data-n="${esc(p.name)}" data-b="1">+ ${more} more branch${more > 1 ? 'es' : ''} in ${CITY.name}</button></p>` : '');
}
function row({ p, o, far: d }) {
  const n = esc(p.name), rest = fit(p).slice(1), end = ending(o), saved = fav.has(p.name);
  return `<li><div class="pc">${o.off}%<small>${esc(short(o))}</small></div><div><h2><button type="button" data-n="${n}">${n}</button></h2>
<p>${p.rating ? `<b>★ ${p.rating.toFixed(1)}</b> <span class="mt">(${p.reviews.toLocaleString('en-US')})</span>` : '<span class="mt">No rating found</span>'} <span class="mt">${esc(p.food)}</span></p>
${s.bf ? bfLine(p) : ''}
${here ? `<p><b>${d < Infinity ? 'About ' + far(d) + ' away' : 'Distance not known'}</b></p>` : ''}
${s.bill ? `<p class="sv">Save ${rs(saving(o, s.bill))}, pay ${rs(s.bill - saving(o, s.bill))}</p>` : ''}
<p>${when(o.days)}, ${limit(o)}${o.note ? '. ' + esc(o.note) : ''}</p>
${end ? `<p class="nt">${end}</p>` : ''}
${/ask first|confirm/i.test(p.note) ? `<p class="nt">${esc(p.note)}</p>` : ''}
${rest.length ? `<p class="mt">Also ${rest.map(x => esc(short(x)) + ' ' + x.off + '%' + (s.bill ? ` (save ${rs(saving(x, s.bill))})` : '')).join(', ')}</p>` : ''}
${p.dishes ? `<p class="mt">${esc(p.dishes)}</p>` : ''}
${where(p)}
${callLine(p)}
<div class="act"><button type="button" data-n="${n}">${p.menu ? 'Details and prices' : 'Details'}</button><button type="button" class="bt sb" data-s="${n}" aria-pressed="${saved}">${saved ? 'Saved' : 'Save'}</button>${link(here && branches(p).length ? map(p, shown(p)[0]) : map(p), 'Map')}</div></div></li>`;
}
function more() {
  if (drawn >= found.length) return;
  $('list').insertAdjacentHTML('beforeend', found.slice(drawn, drawn + STEP).map(row).join(''));
  drawn += STEP;
}
function draw() {
  const press = (k, v) => document.querySelectorAll(`#controls [data-${k}], #flt [data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v)));
  press('c', s.card); press('d', s.day); press('o', s.off);
  $('near').setAttribute('aria-pressed', s.sort === 'near' && !!here);
  $('fav').setAttribute('aria-pressed', s.fav); $('bfb').setAttribute('aria-pressed', s.bf);
  for (const k of ['q', 'area', 'type', 'rate', 'sort']) if ($(k).value !== s[k]) $(k).value = s[k];
  const bill = s.bill ? s.bill.toLocaleString('en-US') : ''; if ($('bill').value !== bill) $('bill').value = bill;

  const q = s.q.trim().toLowerCase();
  found = places.map(p => ({ p, o: fit(p)[0] })).filter(({ p, o }) => o
    && (!s.fav || fav.has(p.name))
    && (!s.area || p.area === s.area || branches(p).some(b => b.area === s.area))
    && (!s.type || p.food === s.type)
    && (!s.bf || morning(p))
    && (p.rating || 0) >= +s.rate
    && (!q || haystack(p).includes(q))).map(x => ({ ...x, far: away(x.p) })).sort(order[s.sort]);
  drawn = 0; $('list').innerHTML = ''; more();

  const count = found.length + (found.length === 1 ? ' place' : ' places');
  $('n').textContent = count + (s.day === ALL ? ', every day' : s.day ? ', ' + DAY[s.day] : '');
  $('done').textContent = 'Show ' + count;
  const tags = [[s.bf, 'bf', 'Breakfast'], [s.off, 'off', s.off + '% or more'], [s.area, 'area', s.area], [s.type, 'type', s.type], [+s.rate, 'rate', 'Rated ' + s.rate + '+'], [s.q, 'q', `“${s.q}”`]].filter(x => x[0]);
  const nf = tags.filter(x => x[1] !== 'q').length;
  $('more').textContent = nf ? `Filters (${nf})` : 'Filters';
  $('on').innerHTML = tags.length ? tags.map(x => `<button type="button" data-u="${x[1]}" aria-label="Remove ${esc(x[2])}">${esc(x[2])} ✕</button>`).join('') + '<button type="button" id="clear">Clear all</button>' : '';

  const one = s.card || (ids.length === 1 ? ids[0] : ''), ended = one && [...offers(one).values()].every(o => o.over);
  $('none').hidden = $('foot').hidden = false;
  $('none').textContent = found.length ? '' : s.fav && !fav.size ? 'No saved places yet. Tap Save on any place to keep it here.'
    : ended ? `Every listed ${card(one).short} offer has passed its end date. The bank may have renewed them, so this list needs an update.`
    : `No places match. Try ${[s.day && 'All days', s.card && 'All my cards', nf && 'fewer filters', q && 'another word'].filter(Boolean).join(', ') || 'adding a card'}.`;
  $('none').hidden = found.length > 0;
}

const line = o => `<p class="ofr${o.over ? ' gone' : ''}"><b>${esc(short(o))}: ${o.off}% off</b>, ${when(o.days)}<br>${o.cap ? `Saves up to ${rs(o.cap)}, reached at a bill of ${rs(o.cap / o.off * 100)}` : 'No maximum listed'}.${s.bill && !o.over ? ` On ${rs(s.bill)} you save <b>${rs(saving(o, s.bill))}</b>.` : ''}${o.end ? ' ' + (o.over ? 'Ended ' : 'Listed until ') + date(o.end) + (o.over ? ', may be renewed.' : '.') : ''}${o.note ? ' ' + esc(o.note) : ''}</p>`;
function branchList(p) {
  const b = [...branches(p)].sort((x, y) => (y.area === s.area) - (x.area === s.area) || (dist(x) === dist(y) ? 0 : dist(x) - dist(y)));
  if (!b.length) return `<h3 id="brh">Branches</h3><p style="margin:0">Only the address below was checked. ${link(maps(p.name + ' branches ' + CITY.name), 'Search Google Maps')} for others.</p>`;
  return `<h3 id="brh">${b.length} branches in ${CITY.name}</h3><p class="mt" style="margin:0 0 4px">${esc(p.branchNote || 'The card lists do not say which branches take part, so ask the branch first.')}</p><ul class="br">${b.map(x => `<li><div><b>${esc(x.name)}</b>${x.rating ? ` <span class="mt">★ ${x.rating.toFixed(1)}</span>` : ''}<small>${dist(x) < Infinity ? `<b>About ${far(dist(x))} away</b>, ` : ''}${esc(x.address)}</small>${x.cards ? `<small class="cdx">${esc(x.cards)}</small>` : ''}</div>${link(map(p, x), 'Map')}</li>`).join('')}</ul><p class="mt">Branches from ${esc(p.branchSource)}.</p>`;
}
// phone and opening hours, both from Google Maps
function contact(p) {
  const week = Array.isArray(p.open) ? `<ul class="hrs">${[...ALL].map(d => `<li${d === today ? ' class="now"' : ''}><span>${DAY[d]}</span>${esc(opensText(p, d))}</li>`).join('')}</ul>` : p.open ? `<p style="margin:0">${esc(opensText(p))}, every day</p>` : '';
  const bf = p.bf ? `<p style="margin:8px 0 0"><b>Breakfast:</b> ${p.bf === ALL ? 'every day' : esc(when(p.bf))}${p.bfNote ? '. ' + esc(p.bfNote) : ', as it opens by 9:30 AM'}</p>` : '';
  if (!p.phone && !week && !bf) return '';
  return `<h3>Call and opening times</h3>`
    + (p.phone ? `<p style="margin:0"><a class="ph1" href="${tel(p)}"><b>${esc(p.phone)}</b></a>${p.phoneAt ? ` <span class="mt">(Google Maps number for the ${esc(p.phoneAt)} branch)</span>` : ''}</p>` : `<p class="mt" style="margin:0">No phone number found on Google Maps.</p>`)
    + week + bf + `<p class="mt">From Google Maps. Hours change on holidays and in Ramadan, so call to confirm.</p>`;
}
function show(name, jump) {
  const p = places.find(x => x.name === name), at = name + ' ' + CITY.name, saved = fav.has(name);
  const o = fit(p)[0] || live(p)[0] || all(p)[0], pay = x => x - saving(o, x);
  $('pn').textContent = name;
  $('ps').textContent = (p.rating ? `Rated ${p.rating.toFixed(1)}, ` : '') + p.food;
  const msg = `${name}, ${CITY.name}\n${o.off}% off with ${card(o.card).bank} ${card(o.card).name} (${when(o.days)}, ${limit(o)})${p.phone ? '\nPhone: ' + p.phone : ''}\n${map(p)}`;
  $('pb').innerHTML = callTop(p) + `<h3>Best card by day</h3><div class="wk">${[...ALL].map(d => { const x = live(p, d)[0]; return `<div class="${d === s.day ? 'now' : x ? '' : 'no'}">${DAY[d]}${x ? `<b>${x.off}%</b>${esc(card(x.card).tag)}` : '<b>None</b>'}</div>` }).join('')}</div>`
    + all(p).sort((a, b) => a.over - b.over || best(s.bill)(a, b)).map(line).join('')
    + contact(p)
    + branchList(p)
    + `<div class="ph" style="margin-top:16px">${link(photos(at + ' restaurant interior'), 'Photos of the place')}${link(photos(at + ' food'), 'Photos of the food')}</div>`
    + (p.dishes ? `<h3>Liked in reviews</h3><p class="mt" style="margin:0 0 8px">Tap a dish for photos.</p><div class="dish">${p.dishes.split(', ').map(d => link(photos(at + ' ' + d), esc(d[0].toUpperCase() + d.slice(1)))).join('')}</div>` : '')
    + (p.menu ? `<h3>Menu prices</h3><ul class="ds">${p.menu.items.map(([d, c, x]) => `<li>${link(photos(at + ' ' + d), esc(d))}<span class="rt"><s>${rs(c)}</s> <b>${rs(pay(c))}</b></span>${x ? `<small>${esc(x)}</small>` : ''}</li>`).join('')}</ul><p class="mt">The second price is after ${o.off}% off with ${esc(short(o))} (${when(o.days)}), before tax. Source: ${esc(p.menu.source)}.</p>`
      : `<h3>Menu prices</h3><p style="margin:0">No reliable prices found. ${link('https://www.google.com/search?q=' + encodeURIComponent(at + ' menu prices'), 'Search the menu')}</p>`)
    + (p.note ? `<p class="nt">${esc(p.note)}</p>` : '') + `<p class="mt">${esc(p.address || 'Location not confirmed')}</p>`
    + `<div class="go${p.phone ? ' four' : ''}">${call(p)}${link(map(p), 'Map')}${link('https://wa.me/?text=' + encodeURIComponent(msg), 'WhatsApp')}<button type="button" data-s="${esc(name)}" aria-pressed="${saved}">${saved ? 'Saved' : 'Save'}</button></div>`;
  $('pop').showModal();
  $('pop').scrollTop = jump ? Math.max(0, $('brh').offsetTop - 100) : 0;
}

const toList = () => { const y = $('eat').offsetTop; if (scrollY > y) scrollTo(0, y) };
function click(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.n) return show(d.n, d.b);
  if (d.x === 'flt') return toList();
  if (d.s) {
    fav.has(d.s) ? fav.delete(d.s) : fav.add(d.s); mem.set('lahore-saved', [...fav]);
    const on = fav.has(d.s);
    for (const x of document.querySelectorAll('[data-s]')) if (x.dataset.s === d.s) { x.textContent = on ? 'Saved' : 'Save'; x.setAttribute('aria-pressed', on) }
    if (s.fav) draw();
    return;
  }
  if (b.id === 'more') return $('flt').showModal();
  if ('c' in d) s.card = d.c; else if ('d' in d) s.day = d.d; else if ('o' in d) s.off = +d.o;
  else if (b.id === 'near') { say(''); s.sort = s.sort === 'near' && here ? 'off' : 'near'; if (s.sort === 'near') locate(); if (!here) return; draw(); return toList() }
  else if (b.id === 'bfb') s.bf = !s.bf;
  else if (b.id === 'fav') { s.fav = !s.fav; s.day = s.fav ? '' : today; draw(); return toList() }
  else if (d.u) s[d.u] = start()[d.u];
  else if (b.id === 'clear') s = { ...start(), card: s.card, day: s.day, bill: s.bill, fav: s.fav, sort: s.sort };
  else return;
  draw();
}

function setup() {
  const btn = (k, v, t) => `<button type="button" data-${k}="${v}">${t}</button>`;
  $('days').innerHTML = btn('d', '', 'All') + [...ALL].map(d => btn('d', d, DAY[d] + (d === today ? '<small>Today</small>' : ''))).join('') + btn('d', ALL, 'Only discounts that work every day');
  $('off').innerHTML = [0, 20, 25, 30, 40, 50].map(v => btn('o', v, v ? v + '%' + (v < 50 ? '+' : '') : 'Any')).join('');
  const fill = (id, first, values) => $(id).innerHTML = `<option value="">${first}</option>` + [...new Set(values)].filter(Boolean).sort((a, b) => (a === 'Other areas') - (b === 'Other areas') || a.localeCompare(b)).map(v => `<option>${esc(v)}</option>`).join('');
  fill('area', 'All areas', places.flatMap(p => [p.area, ...branches(p).map(b => b.area)]));
  fill('type', 'All types', places.map(p => p.food));
  for (const id of ['controls', 'eat', 'flt', 'pop']) $(id).addEventListener('click', click);
  $('bill').addEventListener('input', e => { s.bill = Math.min(+e.target.value.replace(/\D/g, '') || 0, 9999999); mem.set('lahore-bill', s.bill); draw() });
  let wait; $('q').addEventListener('input', e => { clearTimeout(wait); wait = setTimeout(() => { s.q = e.target.value; draw() }, 80) });
  for (const k of ['area', 'type', 'rate', 'sort']) $(k).addEventListener('input', e => { s[k] = e.target.value; if (k === 'sort') { say(''); if (s.sort === 'near') locate() } draw() });
  // coming back to the app later: the person has probably moved
  document.addEventListener('visibilitychange', () => { if (!document.hidden && s.sort === 'near' && here && Date.now() - hereAt > 180000) locate() });
  new IntersectionObserver(x => x[0].isIntersecting && more(), { rootMargin: '1200px' }).observe($('sent'));
}
let done = false;
export function open() {
  if (!done) { done = true; setup() }
  ids = mine.active();
  if (!ids.includes(s.card)) s.card = '';
  s.bill = mem.get('lahore-bill', 0);
  $('cardset').hidden = ids.length < 2;
  $('cards').innerHTML = `<button type="button" data-c="">${mine.ids?.length ? 'All my cards' : 'All cards'}</button>` + ids.map(id => `<button type="button" data-c="${id}">${esc(card(id).short)}</button>`).join('');
  draw();
}
