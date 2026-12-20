// Counts visits and which buttons are used, for the owner's private Umami dashboard. Off while SITE is empty.
// Never send: cards, bill, monthly spending, search words, location or names. If that changes, change the text in js/cards.js too.
import { mem } from './core.js';

const SITE = ''; // Website ID from Umami. It is public by design, not a password.
const TO = 'https://gateway.umami.is/api/send';
export const ready = !!SITE && location.hostname === 'numankhan4.github.io';
export const isOff = () => mem.get('lahore-nocount', false) || navigator.doNotTrack === '1' || !!navigator.globalPrivacyControl;
export const setOff = v => mem.set('lahore-nocount', v);

let page = '/', from = document.referrer;
// a random number for this phone, so a person who comes back counts as one visitor
function visitor() {
  let id = mem.get('lahore-visitor', '');
  if (!id) mem.set('lahore-visitor', id = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''));
  return id;
}
function send(more) {
  if (!ready || isOff()) return;
  const payload = { website: SITE, hostname: location.hostname, url: page, referrer: from, title: document.title, language: navigator.language, screen: `${screen.width}x${screen.height}`, id: visitor(), ...more };
  fetch(TO, { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'event', payload }) }).catch(() => {});
}
export function visit(key) { page = '/' + key; send(); from = '' }
export const used = (name, data) => send({ name, ...(data && { data }) });

// one listener for the whole app, so the pages do not need to know about counting
document.addEventListener('click', e => {
  const b = e.target.closest('button, a'); if (!b) return;
  const d = b.dataset, url = b.href || '';
  if (d.n) used('Place opened', { place: d.n });
  else if (d.s) used('Save tapped', { place: d.s });
  else if (d.d === '1234567') used('Every day filter');
  else if (b.id === 'near') used('Near me');
  else if (b.id === 'more') used('Filters opened');
  else if (b.id === 'share') used('App shared');
  else if (b.id === 'go' || b.id === 'skip') used('First setup done');
  else if (url.startsWith('https://www.google.com/maps')) used('Map opened');
  else if (url.startsWith('https://wa.me/')) used('Place shared');
  else if (url.startsWith('tel:')) used('Bank called');
}, true);
