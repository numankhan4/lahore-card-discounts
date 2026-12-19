// "Perks": which card to use for what, what the points are worth, and the benefits to set up.
import { $, card, esc, link, loadPerks, mem, mine, perks, rs } from './core.js';

let s = { card: '', spend: 100000, done: [] };
const num = n => Math.round(n).toLocaleString('en-US');
const round = x => Math.round(x / 100) * 100;
const name = id => esc(card(id).short);
const debit = id => / Debit$/.test(card(id).name);
const call = n => n ? ` <a href="tel:${n}">Call the bank</a>` : '';

// what one year of spending on one card gives back; worth is null when the bank does not publish a value
function year(id, spend) {
  const p = perks(id), c = card(id), got = p.points ? Math.floor(spend * 12 / p.points.rs) : 0;
  const feeBySpend = !!p.feeSpend && spend * 12 >= p.feeSpend, feeByPoints = !!p.feePoints && got >= p.feePoints;
  const left = feeByPoints ? got - p.feePoints : got, v = p.points?.value;
  const worth = !p.points ? 0 : v || feeByPoints ? left * (v || 0) + (feeByPoints || feeBySpend ? c.fee : 0) : null;
  return { got, worth, feeBySpend, feeByPoints };
}
const row = (title, text) => `<li><b>${title}</b><span>${text}</span></li>`;

function plan() {
  const ids = mine.ids, all = ids.map(id => ({ id, ...year(id, s.spend) })), known = all.filter(x => x.worth).sort((a, b) => b.worth - a.worth);
  const top = known[0], p = top && perks(top.id), fly = ids.filter(id => perks(id).lounge), atm = ids.filter(debit), credit = ids.filter(id => !debit(id));
  const apr = ids.map(id => perks(id).apr).find(Boolean) || 0;
  let out = row('Eating out', '<a href="#eat">Open Eat out</a>. It picks your best card for the day.');
  if (top) out += row('All other shopping', `<strong>${name(top.id)}</strong>. ${rs(s.spend)} a month gives back about <strong>${rs(round(top.worth))} a year</strong>${top.feeBySpend || top.feeByPoints ? `, and that includes the ${rs(card(top.id).fee)} yearly fee` : ''}.`
    + (known.length > 1 ? ` <small>${known.slice(1).map(x => `${name(x.id)}: ${rs(round(x.worth))}`).join('. ')}.</small>` : '')
    + (p.feeSpend && !top.feeBySpend ? ` <small>If you already spend ${rs(Math.ceil(p.feeSpend / 12 / 100) * 100)} a month, put it all here: the ${rs(card(top.id).fee)} fee goes too. Do not buy extra things to get there.</small>` : ''));
  if (fly.length) out += row('At the airport', fly.map(id => `<strong>${name(id)}</strong>: ${esc(perks(id).lounge)}.`).join('<br>'));
  if (credit.length) out += row('Cash from an ATM', atm.length ? `<strong>${atm.map(name).join(' or ')}</strong>. A credit card charges interest on cash from the first day.` : 'Do not use a credit card. It charges interest on cash from the first day.')
    + row('Paying the card bill', `Pay the full amount, every month. ${apr ? `At ${apr}% a year, ${rs(100000)} left unpaid costs about ${rs(100000 * apr / 1200)} a month. That is more than any points give back.` : 'Interest costs more than any points give back.'}`);
  return out;
}
function points(id) {
  const p = perks(id), c = card(id), q = p.points;
  if (!q) return `<h2>Points</h2><p>The bank lists no points for this card. Its value is in the discounts and the benefits below.</p>`;
  const month = s.spend / q.rs, y = year(id, s.spend);
  let goal = '';
  if (p.feeSpend) {
    const part = Math.min(1, s.spend * 12 / p.feeSpend);
    goal = `<h3>Remove the ${rs(c.fee)} yearly fee</h3><div class="pb"><i style="width:${part * 100}%"></i></div><p>${part >= 1 ? `Done. You spend more than ${rs(p.feeSpend)} in 12 months, so there is no fee.` : `Spend ${rs(p.feeSpend)} in 12 months. At ${rs(s.spend)} a month you reach ${Math.round(part * 100)}% of it.`}</p>`;
  } else if (p.feePoints) {
    const months = Math.ceil(p.feePoints / month);
    goal = `<h3>Remove the ${rs(c.fee)} yearly fee</h3><div class="pb"><i style="width:${Math.min(1, y.got / p.feePoints) * 100}%"></i></div><p>It takes ${num(p.feePoints)} ${q.name}. At ${rs(s.spend)} a month you get there in ${months} month${months > 1 ? 's' : ''}.</p>`;
  }
  return `<h2>What you get back</h2>
<p class="why">${rs(s.spend)} a month gives <b>${num(month)} ${q.name}</b>${q.value ? `, worth about <b>${rs(month * q.value)}</b>` : ''}.</p>
<p>1 ${q.name.replace(/s$/, '')} for every ${rs(q.rs)}. ${esc(q.earns)} ${esc(q.expiry)}${q.value ? '' : ` The bank's page does not say what one is worth in rupees.`}</p>${q.note ? `<p class="nt">${esc(q.note)}</p>` : ''}
${goal}
<h2>Where to use your ${q.name}</h2>
<ul class="use">${p.use.map(u => `<li><div><b>${esc(u.what)}</b>${u.best ? ' <em>Best use</em>' : ''}<p>${esc(u.how)}${call(u.call)}</p></div><span>${u.points ? `${num(u.points)} = ${rs(c.fee)}` : u.worth ? `1,000 = ${u.upto ? 'up to ' : ''}${rs(u.worth * 1000)}` : 'Value not listed'}</span></li>`).join('')}</ul>`;
}
function detail(id) {
  const p = perks(id), n = p.todo.filter(t => s.done.includes(id + ':' + t.id)).length;
  return `${points(id)}
<h2>Set these up once</h2><p class="mt" id="count">${n} of ${p.todo.length} done. Tick each one when it is ready.</p>
<ul class="own todo">${p.todo.map(t => `<li><label><span>${esc(t.title)}<small>${esc(t.how)}</small></span><input type="checkbox" value="${id}:${t.id}"${s.done.includes(id + ':' + t.id) ? ' checked' : ''}></label>${t.call ? `<a href="tel:${t.call}">Call the bank</a>` : ''}</li>`).join('')}</ul>
${p.careful.length ? `<h2>Be careful</h2>${p.careful.map(x => `<p>${esc(x)}</p>`).join('')}` : ''}
<h2>Where this comes from</h2><p>Checked in December 2026: ${p.sources.map(u => link(u, new URL(u).hostname.replace(/^www\./, ''))).filter((x, i, a) => a.findIndex(y => y.split('>')[1] === x.split('>')[1]) === i).join(', ')}. Banks change these rules, so confirm before a big payment. Yearly fees are before tax. This is a guide, not financial advice.</p>`;
}
function draw() {
  $('plan').innerHTML = plan();
  $('one').innerHTML = detail(s.card);
  document.querySelectorAll('#perks [data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(s[b.dataset.k])));
}
export async function open() {
  if (!mine.ids?.length) {
    $('perks').innerHTML = '<p>First tick the cards you have. Then this page shows their benefits.</p><button type="button" class="big" id="pick2">Choose my cards</button>';
    $('pick2').onclick = () => location.hash = '#cards';
    return;
  }
  await Promise.all(mine.ids.map(loadPerks));
  s = { ...s, ...mem.get('lahore-perks', {}) };
  // start with the card that has the highest fee, since it has the most to earn back
  if (!mine.ids.includes(s.card)) s.card = [...mine.ids].sort((a, b) => card(b).fee - card(a).fee)[0];
  const btn = (k, v, t) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`;
  $('perks').innerHTML = `<label class="ask">I spend by card each month, Rs<input id="spend" type="text" inputmode="numeric" autocomplete="off" value="${num(s.spend)}"></label>
<div class="three">${[50000, 100000, 200000].map(v => btn('spend', v, rs(v))).join('')}</div>
<h2>Which card to use</h2><ul class="plan" id="plan"></ul>
${mine.ids.length > 1 ? `<h2>One card at a time</h2><div class="cd">${mine.ids.map(id => btn('card', id, name(id))).join('')}</div>` : `<h2>${esc(card(s.card).bank)} ${esc(card(s.card).name)}</h2>`}
<div id="one"></div>`;
  const save = () => mem.set('lahore-perks', s);
  $('spend').oninput = e => { const v = Math.min(+e.target.value.replace(/\D/g, '') || 0, 99999999); e.target.value = v ? num(v) : ''; if (v) { s.spend = v; save(); draw() } };
  $('perks').onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    s[b.dataset.k] = b.dataset.k === 'spend' ? +b.dataset.v : b.dataset.v; save();
    if (b.dataset.k === 'spend') $('spend').value = num(s.spend);
    draw();
  };
  $('perks').onchange = e => {
    if (e.target.type !== 'checkbox') return;
    s.done = e.target.checked ? [...s.done, e.target.value] : s.done.filter(x => x !== e.target.value); save();
    const t = perks(s.card).todo; $('count').textContent = `${t.filter(x => s.done.includes(s.card + ':' + x.id)).length} of ${t.length} done. Tick each one when it is ready.`;
  };
  draw();
}
