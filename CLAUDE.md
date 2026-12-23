# Perkistan

Phone-first web app for choosing where to spend by bank-card discount. Named "Lahore card discounts" (repo `lahore-card-discounts`) until 20 December 2026. The data covers restaurants in Lahore only, so page text must not promise other cities or shops yet. Live: https://numankhan4.github.io/perkistan/
Pushing to `main` deploys through GitHub Pages in 1 to 2 minutes. There is no build step and no library.

## Workflow for any change
1. Make the change. Page text stays in simple English, short, and understandable to someone who has never seen the app.
2. Run `python3 check.py && python3 test.py`, then look at `/tmp/app-1.png` to `/tmp/app-9.png`.
3. Commit, push to `main`, then confirm the live page shows the change.

## Files
- `index.html`: the shell. `css/app.css`: all styles.
- `js/app.js` switches pages and loads each page's file only when opened. `js/core.js`: data loading, saving on the phone, shared helpers. Pages: `js/eat.js` (Eat out), `js/perks.js` (Perks), `js/better.js` (Better card), `js/cards.js` (My cards).
- `sw.js`: opens the app without internet. Online it always asks for the newest file first, so no version number needs changing.
- `check.py`: data check. `test.py`: phone-size browser test.
- Load nothing from other websites. The only thing sent out is the visit count (see Counting visits).

## Why it stays fast
Each card's offers are a separate file, and the app downloads only the files of the cards the person ticked. The Better card page alone downloads the rest. The list is drawn 30 places at a time. Keep both habits when adding features.

## Data
- `data/cards.json`, one card per line: id, bank, name, short (button text), tag (under the percent), fee (Rs a year before tax, 0 = free), feeNote, waiver, needs (what the bank asks for), extra, note.
- `data/offers/<card id>.json`: `source`, optional `end` for the whole list, `offers`: place name -> [percent, days, cap, note, end date]. Days are a string, 1 = Monday to 7 = Sunday. Cap 0 = no maximum listed. Offers past their end date hide themselves.
- `data/places.json`, one place per line: name, food, area, address, rating, reviews, dishes, note, branches, branchSource, branchNote, menu, at. `at` is [latitude, longitude] from Google Maps, to the building or block; for a chain it sits on each branch instead. A place without it goes to the end of "Near me". Place names must match the offers files exactly.
- Contact and breakfast (from Google Maps, 23 December 2026): `phone` (as Google shows it; for a chain it is the number on its first branch's listing, named in `phoneAt`), `open` (opening time, "HH:MM" 24-hour; one string for every day or seven, Monday first, "-" = closed, "0:00" = open 24 hours), `bf` (days, same format as offers, when the place serves breakfast: it opens by 9:30 AM that day, or with no hours listed, Google types it as a breakfast place or reviews describe breakfast, explained in `bfNote`). Sweet and chocolate shops get no `bf` even if they open early. Never invent a number: a place whose Google match was doubtful has no `phone`.

- `data/perks/<card id>.json`: `sources`; `points` (null if none): name, rs (rupees spent for one point), value (rupees one point is worth, null if the bank does not publish it), expiry, earns, note; `feeSpend` (12-month spend that removes the fee) or `feePoints` (points that remove it); `apr`; `use` (ways to use points, `worth` in rupees each); `lounge`; `todo` (benefits to set up; never change an `id`, because ticks are saved by it); `careful`.

The name and city live in `js/core.js` (`APP`, `CITY`), and the name also in `index.html` and `manifest.webmanifest`. The saved keys on people's phones start with `lahore-`: never rename them, or everyone loses their cards and saved places.

## Add a card
1. Add one line to `data/cards.json`.
2. Add `data/offers/<card id>.json`.
3. Add `data/perks/<card id>.json` (copy a similar card and replace every fact).
4. Add places that are new to `data/places.json` (rating, address and `at` from Google Maps).
No code change is needed. Use a list for that exact card: bank-wide lists often name only the best card per place, which leaves lower cards incomplete.

## Cards (exact tier matters)
- Alfalah is Premier Visa Signature **Debit** (not Infinite, not Platinum).
- BOP is Mastercard **World Credit**.
- Standard Chartered Mastercard **Platinum Credit** and **World Credit** are separate cards; never mix their rates.
- Allied: Visa **Infinite Debit** and Visa **Platinum Credit**. HBL: Visa **Infinite Credit**.

## Near me
The button in `js/eat.js` asks for the phone's location only after a tap, keeps it in memory, and never saves or sends it. Distances are straight lines, so always say "about". A chain counts by its nearest branch that fits the chosen area.

## Perks page
"Which card to use" ranks the person's own cards by what a year of their spending gives back: points at the published value, plus the yearly fee when the target is reached. Cards with no published point value are left out of the ranking. Keep the advice to pay the full bill and not to spend more to reach a target. Use the bank's own pages for these facts; if a page does not open in WebFetch (BOP, HBL), use the cloud browser. Check every perks file again in January and July together with the fees.

## Counting visits
`js/track.js` sends page visits and button taps to Umami Cloud. It is on since 20 December 2026 (empty `SITE` turns it off) and never runs on localhost. The numbers are only in the owner's Umami login: never build an admin page in this app, because every file here is public, and never put a password or API key in the repo. The Website ID is public by design. Never send cards, bill, spending, search words or location, and keep the text under "Help improve Perkistan" in `js/cards.js` true, short and easy to read. It stays a free choice: never hide it, word it as required, or make it hard to understand.

## Better card page
Estimate only: usual saving per meal with the chosen bill, times meals a month, minus the yearly fee. The method is in `js/better.js` and explained on the page. Only cards that save more are suggested; the rest are folded away. Never present it as financial advice, and keep the bank's requirement visible beside every card.

## Sources
- Alfalah: https://konsacard.pk/banks/bank-alfalah/bank-alfalah-premier-visa-signature-debit-card/
- BOP: https://konsacard.pk/banks/bank-of-punjab/credit-card-discounts/ ; keep a place only where the World card is named. End dates and a second check: https://kaunsacardpk.com/bank/bop/lahore
- SC Platinum: https://www.oraan.com/blog/bank-discounts/scb/mastercard-platinum-credit ; second check: https://cardwise.pk/banks/standard-chartered/sc-mastercard-platinum-credit-card
- SC World: https://www.oraan.com/blog/bank-discounts/scb/mastercard-world-credit
- Allied: https://konsacard.pk/banks/allied-bank/debit-card-discounts/ and https://konsacard.pk/banks/allied-bank/credit-card-discounts/
- HBL: https://konsacard.pk/banks/habib-bank-limited/credit-card-discounts/
- Fees and requirements (change each January and July): https://konsacard.pk/card-fees/credit-cards/ and each bank's page on konsacard.pk
- Perks: the `sources` in each `data/perks` file
- Branches: https://konsacard.pk/restaurants/<name>/ , otherwise Google Maps. Cross-check for one place: https://takhfif.app/place/<name>

## Rules
- Phone numbers and hours are from Google Maps: refresh them with the place's rating. The page tells people to call to confirm.
- Never invent a discount, day, cap, branch, fee or rating. If two lists disagree, keep the better supported one and say so in the note.
- A city listing does not prove that every branch takes part. Say "ask the branch first" unless a source names the branch.
- A page that fails to load, or shows only part of its list, is not evidence that an offer ended. Keep the old data.
- This repo is public: no names, emails, card numbers or account details in any file or commit.
- Update the source dates in `js/cards.js` when data is refreshed.

## Known doubts (December 2026)
- Cafe Zouk: lists disagree on the BOP day (Tuesday or Sunday).
- Dumpukht and Bukhara: another list gives Alfalah 45%, max Rs 5,000.
- Burger O'Clock: BOP 40% ended 14 December; another list gives a Rs 2,500 maximum for Alfalah.
- Alfalah Premier Visa Signature Debit: the Orbit rate (1.6 per Rs 400) is published for the Visa Signature and Islamic Premier cards, not for this exact card.
- SC lounges: the bank says unlimited, one guide says 6 (Platinum) and 12 (World) visits a year. BOP World: number of free visits is not published.
- HBL Visa Infinite Credit: rupee value of a point not found; new charges listed from January 2027. Allied Platinum Credit's requirement is not published.
- Some places have no Google Maps match, so they have no address or position. One Kababjees Bakers branch (Band Road) also has no position.
