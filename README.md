# Ramay

Calorie tracker, gym coach and budget food shop planner for iPhone. Expo SDK 58, React Native, TypeScript, Zustand.

## Use it: home-screen web app

This is the everyday version. No computer, app store or Apple account needed, and it opens without signal.

1. Open the site in **Safari** on the iPhone.
2. Tap Share, then **Add to Home Screen**.
3. Open Ramay from the new icon and set your goal there. The icon keeps its own data, separate from the Safari tab.

Everything you log stays on that phone. Use **You > Save a backup** now and then, because deleting the icon can delete the data.

### Put a new version live

```
npm install
npm run web:build
```

This rebuilds `docs/`. Commit and push it, and GitHub Pages updates the site. Phones pick it up the next time the app opens. First time only: in the repository, go to **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/docs`. If the repository isn't called `ramay`, build with its name: `WEB_PATH=/other-name npm run web:build`.

## Optional: native iPhone app

You need Node 20 or later. In this folder:

```
npm install
```

### Quick look: Expo Go (free)

```
npx expo start
```

Install Expo Go from the App Store, then scan the QR code with the iPhone camera (same Wi-Fi). If Expo Go says the project needs a different version, use one of the installs below.

### Proper install, with its own icon

**From Windows, or without Xcode.** Needs a paid Apple Developer membership and a free Expo account.

```
npx eas-cli@latest login
npx eas-cli@latest device:create
npx eas-cli@latest build --platform ios --profile phone
```

Run `device:create` once for each phone, then open the link the build gives you on that phone.

**From a Mac with Xcode.** Works with a free Apple ID, but the app stops opening after 7 days until you install it again.

```
npx expo run:ios --device
```

If Apple says the bundle identifier is taken, change `uk.ramay.app` in `app.json`.

## Test it

```
npm run check
```

This type-checks the code and runs the 67 automated tests. Then try this by hand on the phone:

1. Open the app. It should go straight to the diary.
2. Add a food by search, then scan a barcode.
3. Search "Tesco yogurt" and tap **Search brands**. This needs internet.
4. Save a breakfast as a meal, then add it to tomorrow.
5. Add a second person on the You tab and check they have their own diary.
6. Plan a shop for both of you with **Pick the best shop for me** on, change a price, and check the total moves.
7. Take a progress photo, close the app fully and reopen it. The photo should still be there.

## Change things

| To change | Edit |
| --- | --- |
| Colours and fonts | `src/ui/theme.ts` |
| Supermarket products and prices | `src/data/products.ts` |
| Planned meals | `src/data/recipes.ts` |
| Drinks | `src/data/drinks.ts` |
| The big product list (rebuild it) | `scripts/build_catalogue.py`, `src/lib/catalogue.ts` |
| Romanian and world dishes, everyday foods | `scripts/dishes.py` |
| What the photo food finder is told | `src/lib/photofood.ts`, `src/lib/vision.ts` |
| Exercises the coach knows | `src/data/exercises.ts` |
| Workout plans, progression, typed sets | `src/lib/training.ts` |
| Coach review, timeline, supplements, chat answers | `src/lib/coach.ts` |
| Food filters (vegetarian, gluten free, low FODMAP and so on) | `src/lib/filters.ts` |
| Name shown the first time it opens | `src/data/people.ts` |
| Restaurant items | `src/data/restaurants.ts` |
| Everyday foods and serving sizes | `src/data/staples.txt`, then `npm run data` (see below) |
| Calorie and protein rules | `src/lib/nutrition.ts` |
| How the shop picks meals | `scorer` in `src/lib/planner.ts` |
| Waves, menu and blue highlight | `src/ui/wave.tsx` |

`npm run data` needs Python with `openpyxl`, and the official food table saved here as `cofid.xlsx` (search GOV.UK for "composition of foods integrated dataset").

## Known limits

- Prices are a snapshot. There's no official public price feed from UK supermarkets. `checked: true` in `products.ts` means a published price; the rest are estimates until you type in yours.
- Everything lives on one phone. Two phones don't sync. You can move a diary with Save a backup and Restore a backup.
- The coach uses fixed rules, so it costs nothing and works offline. Open questions go to Claude only when you tap the button.
- No home screen widget yet. iPhone widgets can't read a web app's saved data, so it needs the native build. `glance()` in `src/lib/coach.ts` already returns what it would show.
- There's no lock, so anyone holding the unlocked phone can see everyone's diary, weight and photos.
- Open Food Facts asks apps to identify themselves. Before sharing the app, put your email in `HEADERS` in `src/lib/online.ts`.

- Food filters only show clear matches, and branded products depend on the labels recorded for them. They don't replace reading the pack for an allergy or coeliac disease.

## Security

- No server, accounts, tracking or keys. Food photos are read inside Claude with the person's own account and come back as a pasted code, which is checked like any outside data.
- The site carries a content security policy: only its own files run, and it can only connect to Open Food Facts.
- The barcode engine is served from this site, not from a CDN.
- Backups are rebuilt field by field on restore (`src/lib/backup.ts`), so a tampered file can't add code or odd data.
- Every app hosted at the same address (for example `yourname.github.io`) can read the others' saved data. For full separation, give Ramay an address of its own and build with `WEB_PATH=/`.
- `npm audit` currently lists issues in `css-select`, `css-what`, `domutils` and `minimatch`. They belong to unused SVG styling and to build tools, and aren't in the website. Recheck after updating Expo.

## Sources

- Training volume and frequency: ACSM position stand on resistance training, 2026.
- Muscle gain timelines: Benito and others 2020 (average gain in trials); University of Jyvaskyla 2024 (regaining after a break). The monthly rates in `PACE` are judgement built on these.
- Vitamin D: NHS. Creatine: International Society of Sports Nutrition position stand.

- McCance and Widdowson's Composition of Foods Integrated Dataset 2019, Public Health England. Contains public sector information licensed under the Open Government Licence v3.0.
- Open Food Facts, Open Database Licence.
- Aldi, Tesco and Asda own-brand prices: pennypea.co.uk, 26 December 2026.
- Restaurant figures: public calorie listings, December 2026. Approximate.
- Low FODMAP filter: diet sheets from Cambridge University Hospitals and Gloucestershire Hospitals NHS trusts.
- Beers, ciders, spirits and some soft drinks: typical values for their strength or type.

## Food data licences
- `src/data/catalogue.json`: contains information from Open Food Facts, made available under the Open Database License (ODbL) 1.0, through github.com/TerjeRu/lethio-food-db. This file is shared under the same licence. Its American foods are from USDA FoodData Central (public domain), taken from the TempoLife Food Nutrition Dataset (tempolife.app, CC BY 4.0).
- `src/data/ukfoods.json`: CoFID, Crown copyright, Open Government Licence v3.0.
