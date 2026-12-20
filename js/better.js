// "Better card": compares one of your cards with the cards you do not have.
import { $, CITY, ALL, card, cards, esc, loadOffers, mem, mine, offers, rs, saving } from './core.js';

let s = { from: '', extra: 10000, meals: 4, bill: 10000 };
const fee = c => c.fee ? rs(c.fee) : 'Free';

// what a card is worth for eating out, from its current offers
function worth(id) {
  const live = [...offers(id)].filter(([, o]) => !o.over), n = live.length;
  const each = n ? live.reduce((t, [, o]) => t + saving(o, s.bill), 0) / n : 0;
  return { n, names: live.map(x => x[0]), daily: live.filter(([, o]) => o.days === ALL).length, each, year: each * s.meals * 12 - card(id).fee };
}
function option(c, mineNow, covered) {
  const a = worth(s.from), b = worth(c.id), from = card(s.from), extra = b.names.filter(n => !covered.has(n)).length, gain = b.year - a.year;
  const cell = (better, x) => `<td${better ? ' class="up"' : ''}>${x}</td>`;
  const tr = (name, x, y, up) => `<tr><th scope="row">${name}</th>${cell(up < 0, x)}${cell(up > 0, y)}</tr>`;
  const round = x => Math.round(x / 100) * 100;
  return `<section class="opt"><h3>${esc(c.bank)} ${esc(c.name)}</h3>
${mineNow.some(m => m.bank === c.bank) ? `<p class="mt">You already have a ${esc(c.bank)} card.</p>` : ''}
<p class="why">${gain > 500 ? `Could save you about ${rs(round(gain))} more a year than ${esc(from.short)}.` : gain < -500 ? `Saves about ${rs(round(-gain))} less a year than ${esc(from.short)}.` : `Saves about the same as ${esc(from.short)}.`}${extra ? ` Adds ${extra} place${extra > 1 ? 's' : ''} your cards do not cover.` : ''}</p>
<table class="cmp"><thead><tr><th></th><th scope="col">Now: ${esc(from.short)}</th><th scope="col">${esc(c.short)}</th></tr></thead><tbody>
${tr('Places in ' + CITY.name, a.n, b.n, b.n - a.n)}
${tr('Places with a discount every day', a.daily, b.daily, b.daily - a.daily)}
${tr(`Usual saving on ${rs(s.bill)}`, rs(round(a.each)), rs(round(b.each)), round(b.each) - round(a.each))}
${tr('Yearly fee', fee(from), fee(c), from.fee - c.fee)}
${tr('What the bank asks for', esc(from.needs), esc(c.needs), 0)}
${from.extra || c.extra ? tr('Also listed', esc(from.extra || 'Not checked'), esc(c.extra || 'Not checked'), 0) : ''}
</tbody></table>
${c.waiver ? `<p>${esc(c.waiver)}</p>` : ''}${c.note ? `<p class="nt">${esc(c.note)}</p>` : ''}</section>`;
}
function draw() {
  const own = mine.ids.map(card), from = card(s.from), covered = new Set(own.flatMap(c => worth(c.id).names));
  const btn = (k, v, t) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(s[k]) === String(v)}">${t}</button>`;
  const others = cards.filter(c => !mine.ids.includes(c.id) && worth(c.id).n).sort((a, b) => worth(b.id).year - worth(a.id).year);
  // only cards that would save more are suggested; the rest are folded away
  const now = worth(s.from).year, fits = others.filter(c => c.fee <= from.fee + s.extra), gains = fits.filter(c => worth(c.id).year - now > 500);
  const same = gains.filter(c => c.fee <= from.fee), up = gains.filter(c => c.fee > from.fee), less = fits.filter(c => !gains.includes(c));
  const group = (title, list) => `<h2>${title}</h2>` + list.map(c => option(c, own, covered)).join('');
  $('better').innerHTML = `${own.length > 1 ? `<fieldset><legend>Compare with my card</legend><div class="cd">${own.map(c => btn('from', c.id, esc(c.short))).join('')}</div></fieldset>` : ''}
<fieldset><legend>I eat out each month</legend><div class="three">${btn('meals', 2, '2 times')}${btn('meals', 4, '4 times')}${btn('meals', 8, '8 times')}</div></fieldset>
<fieldset><legend>My usual bill</legend><div class="three">${btn('bill', 5000, 'Rs 5,000')}${btn('bill', 10000, 'Rs 10,000')}${btn('bill', 20000, 'Rs 20,000')}</div></fieldset>
<fieldset><legend>I can pay a higher yearly fee</legend><div class="three">${btn('extra', 0, 'No')}${btn('extra', 10000, 'Up to Rs 10,000 more')}${btn('extra', 1000000, 'Any fee')}</div></fieldset>
${worth(s.from).n ? (gains.length ? '' : `<h2>Keep your ${esc(from.short)}</h2><p>No other card in this app would save you more with these choices.${worth(s.from).daily < worth(s.from).n / 2 ? ` But most of its discounts work only on certain days: ${worth(s.from).daily} of ${worth(s.from).n} places have one every day.` : ''}</p>`)
  + (same.length ? group('Better, for the same yearly fee or less', same) : '') + (up.length ? group('Better, for a higher yearly fee', up) : '')
  + (less.length ? `<details class="less"><summary>See ${less.length} card${less.length > 1 ? 's' : ''} that would save you less</summary>${less.map(c => option(c, own, covered)).join('')}</details>` : '')
  : `<p class="nt">The listed ${esc(from.short)} offers have ended, so there is nothing to compare yet.</p>`}
<h2>How this is worked out</h2>
<p>The yearly figure assumes every meal is at a place on the card's list, on a day when the discount works. It takes the usual saving, times your meals, minus the yearly fee before tax. Your real saving will be lower if you eat elsewhere.</p>
<p>It covers restaurant discounts only, not points, fuel, loans or other charges. On a credit card, interest on an unpaid bill can cost more than these discounts save. This is a comparison, not financial advice. Ask the bank for its current fee and rules before you apply.</p>`;
}
export async function open() {
  if (!mine.ids?.length) {
    $('better').innerHTML = '<p>First tick the cards you have. Then this page can compare them.</p><button type="button" class="big" id="pick">Choose my cards</button>';
    $('pick').onclick = () => location.hash = '#cards';
    return;
  }
  await Promise.all(cards.map(c => loadOffers(c.id)));
  s = { ...s, ...mem.get('lahore-better', {}) };
  // start with the card that costs the most, since that is the one to question first
  if (!mine.ids.includes(s.from)) s.from = mine.ids.map(card).sort((a, b) => b.fee - a.fee)[0].id;
  $('better').onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const { k, v } = b.dataset, y = scrollY; s[k] = k === 'from' ? v : +v; mem.set('lahore-better', s); draw(); scrollTo(0, y);
    $('better').querySelector(`[data-k="${k}"][data-v="${v}"]`).focus({ preventScroll: true });
  };
  draw();
}
