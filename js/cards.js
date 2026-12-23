// "My cards": choose the cards you have. Also sharing and the source notes.
import { $, APP, CITY, cards, esc, mem, mine, rs } from './core.js';
import { isOff, ready, setOff } from './track.js';

const fee = c => c.fee ? rs(c.fee) + ' a year' : 'No yearly fee';
export function open() {
  const first = mine.ids === null, has = new Set(mine.ids || []);
  const banks = [...new Set(cards.map(c => c.bank))];
  const list = banks.map(b => `<h2>${esc(b)}</h2><ul class="own">${cards.filter(c => c.bank === b).map(c => `<li><label><span>${esc(c.name)}<small>${fee(c)}</small></span><input type="checkbox" value="${c.id}"${has.has(c.id) ? ' checked' : ''}></label></li>`).join('')}</ul>`).join('');
  // later visits: the button stays above the menu while the list is on screen
  $('mine').innerHTML = (first ? list + '<div class="dock"><button type="button" class="big" id="go">Show my discounts</button><p><button type="button" class="txt" id="skip">I have none of these. Show every card.</button></p></div>'
      : `<div>${list}<div class="dock up"><button type="button" class="big" id="see"></button></div></div>
<h2>Share this app</h2><p>Your friend picks their own cards. Your cards and saved places stay on this phone.</p><button type="button" class="big" id="share">Share with a friend</button>
${ready ? `<h2>Help improve ${APP}</h2><ul class="own"><li><label><span>Share how I use the app<small>It shows us what to fix. Never your name, cards, bills or searches.</small></span><input type="checkbox" id="count-me"${isOff() ? '' : ' checked'}></label></li></ul><details class="less plain"><summary>What is shared?</summary><p>The pages, places and buttons you open, with a random number for this phone. Umami, a counting service, also sees your type of phone and your rough area. Your exact location is never sent. Switch it off here at any time, and the app works the same.</p></details>` : ''}
<h2>Where this comes from</h2>
<p>Discounts: KonsaCard, KaunsaCard and Oraan, December 2026. Offers change and may not apply at every branch. Where a list gives no day, the offer is shown as every day.</p>
<p>Yearly fees and card rules: the same lists, for July to December 2026, before tax. Confirm them with the bank.</p>
<p>Places, ratings, liked dishes, phone numbers and opening times: Google Maps, December 2026. Branches: KonsaCard, Disco.pk or Google Maps. Menu prices: MenuPak, Foodies Pakistan and foodpanda.</p>
<p>Distances are straight lines to the building or block, so the road is longer. Your location stays on your phone.</p>
<p>${APP} does not belong to any bank, and it never asks for a card number.</p>`);
  const ticked = () => [...$('mine').querySelectorAll('input[value]:checked')].map(i => i.value);
  const label = () => { $('see').textContent = ticked().length ? 'Show my discounts' : 'Show every card' };
  if (first) $('go').disabled = true; else label();
  // first visit waits for the button; later every tick is saved at once
  $('mine').onchange = e => { if (e.target.id === 'count-me') return setOff(!e.target.checked); if (first) $('go').disabled = !ticked().length; else { mine.save(ticked()); label() } };
  const leave = ids => { mine.save(ids); location.hash === '#eat' ? dispatchEvent(new Event('hashchange')) : location.hash = '#eat' };
  if (first) { $('go').onclick = () => leave(ticked()); $('skip').onclick = () => leave([]) }
  else $('see').onclick = () => leave(ticked());
  if (!first) $('share').onclick = async () => {
    const url = location.origin + location.pathname, text = `${APP} shows which of your bank cards gives the best discount at ${CITY.name} restaurants:`;
    if (navigator.share) { try { await navigator.share({ title: APP, text, url }) } catch {} }
    else window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
  };
}
