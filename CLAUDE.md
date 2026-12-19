# Lahore card discounts

Phone-first page for choosing a Lahore restaurant by bank-card discount. Live: https://numankhan4.github.io/lahore-card-discounts/
Pushing to `main` deploys through GitHub Pages in 1 to 2 minutes. There is no build step.

## Workflow for any change
1. Edit `index.html`. Page text stays in simple English.
2. Run `python3 test.py` and look at `/tmp/app.png`.
3. Commit, push to `main`, then confirm the live page shows the change.

## Files
- `index.html`: the whole app (styles, data, script, built-in font). Load nothing from other websites.
- `icon.png`: iPhone Home Screen icon. `test.py`: phone-size browser test.

## Cards (exact tier matters)
- A: Bank Alfalah Premier Visa Signature **Debit** (not Infinite, not Platinum)
- B: Bank of Punjab Mastercard **World Credit**
- S: Standard Chartered Mastercard **Platinum Credit** (the World card gets more; never use its rates)

## Data in index.html
Days are a string, 1 = Monday to 7 = Sunday; `X` = every day. Cap 0 = no maximum listed. Rating 0 = none found.
- `rows`: every place: name, Alfalah %, days, cap, area, address, food type, Google rating, review count, dishes liked in reviews, note. Alfalah % is 0 when only another card has an offer.
- `BOP`: name -> [%, days, cap, note]. `BEND`: name -> end date.
- `SC`: name -> [%, days, cap, note, own end date]. `SEND`: end date of the whole SC list.
- `BR`: branches of chains: source, then [area, branch, address, rating, card detail]. `WHY`: what is known about which branches take part.
- `P`: menu prices with their source.
Names must match exactly across these. The page logs "no row" if not, and `test.py` fails. Offers past their end date hide themselves.

## Sources
- Alfalah: https://konsacard.pk/banks/bank-alfalah/bank-alfalah-premier-visa-signature-debit-card/ (the bank's debit-card list names only the best card per place, so use this card page)
- BOP: https://konsacard.pk/banks/bank-of-punjab/credit-card-discounts/ ; keep a place only where the World card is named. End dates and a second check: https://kaunsacardpk.com/bank/bop/lahore
- SC: https://www.oraan.com/blog/bank-discounts/scb/mastercard-platinum-credit ; second check: https://cardwise.pk/banks/standard-chartered/sc-mastercard-platinum-credit-card
- Branches: https://konsacard.pk/restaurants/<name>/ , otherwise Google Maps. Cross-check for one place: https://takhfif.app/place/<name>

## Rules
- Never invent a discount, day, cap, branch or rating. If two lists disagree, keep the better supported one and say so in the note.
- A city listing does not prove that every branch takes part. Say "ask the branch first" unless a source names the branch.
- A page that fails to load, or shows only part of its list, is not evidence that an offer ended. Keep the old data.
- This repo is public: no names, emails, card numbers or account details in any file or commit.
- Update the source dates in the footer when data is refreshed.

## Known doubts (December 2026)
- Cafe Zouk: lists disagree on the BOP day (Tuesday or Sunday).
- Dumpukht and Bukhara: another list gives Alfalah 45%, max Rs 5,000.
- Burger O'Clock: BOP 40% ended 14 December; another list gives a Rs 2,500 maximum for Alfalah.
- Ten SC places have no Google Maps match, so they have no address.
