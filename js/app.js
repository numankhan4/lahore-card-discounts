// Starts the app and switches between its pages. Each page is its own file, loaded when first opened.
import { $, CITY, loadBase, loadOffers, mine } from './core.js';
import { visit } from './track.js';

const pages = {
  eat: { el: 'eat', title: 'Where to eat today?', load: () => import('./eat.js') },
  perks: { el: 'perks', title: 'Get more from your cards', lead: 'Which card to use, what your points are worth, and the benefits to set up.', load: () => import('./perks.js') },
  better: { el: 'better', title: 'Is there a better card for you?', lead: `Compare your card with others for eating out in ${CITY.name}.`, load: () => import('./better.js') },
  cards: { el: 'mine', title: 'Which cards do you have?', lead: 'Tick your cards. The app then shows only your discounts.', load: () => import('./cards.js') }
};

$('city').textContent = CITY.name;
let turn = 0;
async function open() {
  let key = location.hash.slice(1);
  if (!pages[key]) key = 'eat';
  if (mine.ids === null) key = 'cards'; // first visit
  const p = pages[key], t = ++turn;
  for (const q of Object.values(pages)) $(q.el).hidden = q !== p;
  for (const a of document.querySelectorAll('nav a')) a.hash === '#' + key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  document.querySelector('nav').hidden = mine.ids === null;
  $('controls').hidden = key !== 'eat';
  $('title').textContent = p.title;
  $('lead').textContent = p.lead || '';
  $('lead').hidden = !p.lead;
  scrollTo(0, 0);
  visit(key);
  try {
    if (key === 'eat') await Promise.all(mine.active().map(loadOffers));
    const m = await p.load();
    if (t === turn) await m.open();
  } catch (e) { fail(e) }
}
function fail(e) {
  console.error(e);
  $('title').textContent = 'The discounts did not load';
  $('lead').hidden = false;
  $('lead').textContent = 'Check your internet, then open the app again.';
}

for (const id of ['pop', 'flt']) $(id).addEventListener('click', e => { if (e.target === $(id) || e.target.dataset.x === id) $(id).close() });
addEventListener('hashchange', open);
try { await loadBase(); mine.load(); await open() } catch (e) { fail(e) }
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
