# Expenses

A small expense tracker. Add a record with a form, browse records, and view, edit or delete each one.

- **Stack:** Vue 3, Vite, Vue Router, vue-i18n, Tailwind CSS v4, Firebase (Auth + Firestore)
- **Features:** NTD amounts, Traditional Chinese UI, responsive layout (desktop and mobile)
- **Hosting:** GitHub Pages at `https://<your-github-username>.github.io/expenses/`

## Local development

Set up the [environment variables](#environment-variables) first, otherwise the app throws "Missing Firebase config".

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev      # http://localhost:5173/expenses/
npm run build    # production build into dist/
```

The `/expenses/` path is required because Vite's `base` is set to the repository name (`vite.config.js`).

## Firebase setup

Do these once per Firebase project.

### 1. Create the project and web app

1. Go to the [Firebase console](https://console.firebase.google.com) and click **Add project**.
2. In **Project settings → General → Your apps**, click the web icon (`</>`) to register a **Web app**.
3. Copy the `firebaseConfig` values into your env file. See [Environment variables](#environment-variables).

### 2. Enable Authentication (Google sign-in)

1. Open **Build → Authentication** and click **Get started**.
   Skipping this step causes `auth/configuration-not-found` when signing in.
2. Open **Sign-in method**, choose **Google**, switch it to **Enabled**, choose a support email, and click **Save**.

### 3. Authorize your domains

Open **Authentication → Settings → Authorized domains** and make sure these are listed:

| Domain | Used for |
| --- | --- |
| `localhost` | Local development (added by default) |
| `<your-github-username>.github.io` | The deployed site. Add it manually. |

Without the deployed domain, sign-in fails with `auth/unauthorized-domain`.
Opening the dev server by LAN IP (for example `192.168.x.x:5173`) fails the same way, so use `localhost`.

### 4. Create Firestore and publish the rules

1. Open **Build → Firestore Database** and click **Create database**.
   Until it exists, writes hang and the app reports a `timeout`.
2. Open the **Rules** tab, paste the contents of [`firestore.rules`](firestore.rules), and click **Publish**.

The rules let only the Google accounts on an email allowlist read and write, and only their own records. Firebase Auth alone doesn't restrict who can sign in: any Google account can, so the allowlist is what keeps others out. Edit the email list in the `allowed` function of [`firestore.rules`](firestore.rules) to your own address before publishing:

```
function allowed(uid) {
  return request.auth != null
    && request.auth.uid == uid
    && request.auth.token.email_verified == true
    && request.auth.token.email in ["you@gmail.com"];
}
match /users/{uid}/expenses/{id} { allow read, write: if allowed(uid); }
match /users/{uid}/splits/{id}   { allow read, write: if allowed(uid); }
match /users/{uid}/settings/{id} { allow read, write: if allowed(uid); }
```

The `splits` rule covers the split amounts (待分帳) and the `settings` rule the saved form layout. If you published the rules before those features existed, publish them again or they fail with `permission-denied`.

### Data model

Expenses are stored at `users/{uid}/expenses/{id}`:

| Field | Type | Notes |
| --- | --- | --- |
| `amount` | number | NTD. Also in `values`; kept at the top level for totals |
| `date` | string | `YYYY-MM-DD`. Also in `values`; kept at the top level for sorting |
| `values` | map | Answers keyed by form field id, for example `{ category: "food", note: "lunch" }` |
| `createdAt` | timestamp | set by the server |
| `splitPending` | boolean | the 待分帳 checkbox; the records with it set are listed on the 待分帳 page |

Split amounts (待分帳) are stored in their own collection, `users/{uid}/splits/{id}`, one document per amount: `{ expenseId, amount, createdAt }`. `expenseId` points at the expense. A record can have any number of them, and every total uses the record's amount minus the sum of its split amounts. Deleting an expense deletes its split amounts.

Records saved before the form became customizable have `category` and `note` at the top level instead of in `values`. They still display correctly.

The form layout is stored at `users/{uid}/settings/formLayout`:

```json
{
  "fields": [
    { "id": "amount", "type": "number", "labelKey": "field.amount", "required": true },
    { "id": "shop", "type": "text", "label": "Shop", "required": false },
    { "id": "pay", "type": "dropdown", "label": "Payment", "required": false,
      "options": [ { "value": "k3j2", "label": "Cash" }, { "value": "x9a1", "label": "Card" } ] }
  ]
}
```

If the document doesn't exist, the built-in default layout is used. It follows the old Google Sheet's form: a date first (defaults to today), then 消費金額, 消費項目 (吃的, 日常, 娛樂, 貓咪, 租車), 消費方式 (現金, 刷卡, 轉帳) and 備註. **Reset to default** on the form editor returns to it.

## Usage analytics

The deployed app reports what is used to Firebase (Google) Analytics. Open **Firebase console → Analytics → Events** (reports can take up to a day; **Realtime** is faster).

It is off unless `VITE_FIREBASE_MEASUREMENT_ID` is set (in `.env.local` for `npm run dev`, and as a GitHub repository variable for the deployed app). Events say what was done, never the content: no amounts, notes, categories, search words or user ids are sent. See `src/services/analytics.js`.

**Testing it locally.** With the id in `.env.local`, `npm run dev` sends events in debug mode: open **Firebase console → Analytics → DebugView** and use the app, and each event appears within seconds. Careful: Google does not keep debug events out of the regular reports. They land in the same Events report as real use, with `localhost` as the hostname. To keep them out, add a *developer traffic* data filter in Google Analytics (Admin → Data collection and modification → Data filters), or leave the id out of `.env.local` when you aren't testing.

| Event | When |
| --- | --- |
| `screen_view` | each page opened (`firebase_screen`: add, records, record-detail, split, layout) |
| `expense_add` / `expense_edit` / `expense_delete` | a record is saved or deleted (`expense_add` has `pending_split`) |
| `search` | a search finished (`has_keyword`, `has_date_range`, `result_count`) |
| `summary_open` | the charts popup is opened |
| `split_toggle` / `split_add` / `split_remove` | 待分帳 is ticked, a split amount is added or removed |
| `layout_save` / `layout_reset` | the form layout is saved or reset |

## Customizing the form

Tap the sliders icon in the header. It opens a separate page (`#/layout`) where you change what the form asks for. Your layout is saved to Firebase, so it applies on every device you sign in on.

- **Add a field:** choose a type (text, number, multi-line text, date or dropdown) and tap **Add field**.
- **Dropdowns:** add, rename and remove options. Removing an option doesn't change records that already use it. They keep showing the old value.
- **Rename, reorder, require:** edit the name, use ↑ ↓ to move a field, and tick **Required**.
- **Remove a field:** ✕. Answers already saved for it stay in the database but are no longer shown.
- **Amount and Date** can be renamed and moved but not removed, because the list totals and sorting use them.
- **Save form** stays on the page so you can keep editing. **Back** returns to the Add page.
- **Reset to default** deletes your saved layout, returns to the Add page, and uses the built-in form.

The records list and detail page follow the layout too. A list row's title is its note (the first filled-in text field), falling back to the first dropdown such as the category when there is no note. The date and the other filled-in fields go on the smaller line below.

## Records page (monthly view)

The **Records** page shows one month at a time. Use ‹ › or the month picker to move between months, and **This month** to jump back to the current one (it is greyed out when you're already there). The month is kept in the URL (`#/records?m=2026-11`), so it survives a reload and coming back from a record.

- **Summary:** the month's net total and record count, then one pie chart per dropdown field in your form layout (for example category and payment method). A legend beside each pie gives every slice's amount and share. At most six slices are drawn: the largest five plus a gray **Other**. Hover or focus a slice for its record count. Negative amounts (refunds) count toward the total but can't be a slice, so they are listed next to the pie.
- **List:** the month's records, newest first. Each row has a color square matching its slice in the first pie (the first dropdown field, usually the category). Items folded into **Other** are gray, and refunds, which have no slice, get an empty square. Tap a row to open its detail page, where you can edit or delete it. **Back** returns to that record's month.
- **Cost:** only the selected month is read from Firestore, so reads don't grow as your history does. The query filters on `date`, which needs no extra Firestore index.
- **Grouping:** records belong to the month of their `date` field, the date shown on the record.

## Search

The magnifier button on the **個人** page (the last tab, next to the month switcher) opens the search panel in place of the month view. Type keywords and/or pick a date range, then press **查詢** (or Enter). Nothing is searched, and the history isn't read, until you do. **返回** returns to the month view.

- **Fuzzy:** a word still matches with a typo (`ikae` finds `ikea`), partial words match (`麥當` finds `麥當勞`), and case is ignored. Very short Chinese words must be exact, so `便堂` will not find `便當`.
- **Several words:** separate them with spaces. All of them must match, and they can match different fields: `日常 房租` finds a 日常 record whose note says 房租.
- **Numbers and dates are exact:** `8514`, `33,000`, `2026-12` and `2026/12/04` match amounts and dates as written, so `8514` does not also return `854`.
- **What is searched:** every text and dropdown field of the form (as displayed), plus the amount and the date.
- **Results:** best match first, with the match count and their total. 50 are shown at a time. The search is in the URL (`#/records?q=...`; the old `#/search` link redirects there), so opening a record and tapping **Back** returns to the same search.
- **Cost:** Firestore has no text search, so pressing 查詢 reads the whole history the first time (one read per record, about 3,100 now) and keeps it in memory. Searching again costs nothing while that copy lasts. While a search is showing, the month listener is closed, so the month isn't read at the same time. Adding, editing or deleting a record clears the copy, and it also expires after 10 minutes, so the next search reads it again.

## Environment variables

The Firebase config is read from `VITE_FIREBASE_*` variables (see `src/config/firebase.js`). No keys are stored in the source code.

### Variables

Firebase shows these as a `firebaseConfig` object in **Project settings → General → Your apps → SDK setup and configuration**. Map each key to a variable:

| `firebaseConfig` key | Variable | Example |
| --- | --- | --- |
| `apiKey` | `VITE_FIREBASE_API_KEY` | `AIzaSy...` |
| `authDomain` | `VITE_FIREBASE_AUTH_DOMAIN` | `my-project.firebaseapp.com` |
| `projectId` | `VITE_FIREBASE_PROJECT_ID` | `my-project` |
| `storageBucket` | `VITE_FIREBASE_STORAGE_BUCKET` | `my-project.firebasestorage.app` |
| `messagingSenderId` | `VITE_FIREBASE_MESSAGING_SENDER_ID` | `123456789012` |
| `appId` | `VITE_FIREBASE_APP_ID` | `1:123456789012:web:abc123` |
| `measurementId` (optional) | `VITE_FIREBASE_MEASUREMENT_ID` | `G-XXXXXXXXXX` |

`measurementId` (Analytics) isn't used, so you can skip it.

### Local: `.env.local`

```bash
cp .env.example .env.local
```

Then edit `.env.local` so it looks like this (values are placeholders):

```
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=my-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=my-project
VITE_FIREBASE_STORAGE_BUCKET=my-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abc123
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

- No quotes and no spaces around `=`.
- `.env.local` is git-ignored. Don't commit it. `.env.example` is the committed template with blank values.
- Vite reads the file at startup. Restart `npm run dev` after editing it.

### GitHub Pages: repository variables

`.env.local` is not in the repo, so the deploy build gets its values from GitHub instead:

1. Open the repository → **Settings → Secrets and variables → Actions**.
2. Select the **Variables** tab and click **New repository variable**.
3. Add all six variables from the table, with the same names and values as `.env.local`.

`.github/workflows/deploy.yml` passes them to the build step. After adding or changing a variable, start a new run (**Actions → Deploy to GitHub Pages → Run workflow**) because values are baked in at build time. Use **Run workflow**, not **Re-run jobs** (see Troubleshooting).

### Are these secret?

No. Vite compiles `VITE_*` variables into the public JavaScript bundle, so anyone can read them in the browser, and that's expected for Firebase web config. Your data is protected by the Firestore security rules and Authentication (steps 2 and 4 above), not by hiding the key. Env vars keep config out of source control and let you point dev and production at different projects.

For extra protection, restrict the API key to your domains in Google Cloud Console → APIs & Services → Credentials → **HTTP referrers**: `https://<your-github-username>.github.io/*` and `http://localhost:5173/*`.

## Deploy to GitHub Pages

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the app and publishes it.

1. **Enable GitHub Pages first.** In the repository, open **Settings → Pages**, and under **Build and deployment** set **Source** to **GitHub Actions**.
   If you skip this, the deploy job fails (see [Troubleshooting](#troubleshooting)).
2. Add the six repository variables ([instructions](#github-pages-repository-variables)). If they are missing, the deployed page is blank with a "Missing Firebase config" error in the console.
3. Push to `main`.
4. Complete step 3 above for your `github.io` domain.

## Daily expense report by email

A Google Apps Script can email you a summary of each day's expenses. Setup and the script are in [`apps-script/README.md`](apps-script/README.md).

## Install on your phone (Add to Home Screen)

The app ships a web app manifest and icons (`public/manifest.webmanifest`, `public/icons/`), so it opens full-screen like a native app. There is no install button in the page. Use the browser menu:

- **iPhone / iPad (Safari):** open the site → tap **Share** (square with an arrow) → scroll down → **Add to Home Screen** → **Add**. If you can't see it, scroll to the bottom of the share sheet and tap **Edit Actions**.
- **Android (Chrome):** open the site → tap the **⋮** menu → **Install app** (or **Add to Home screen**).

Notes:
- Safari and the home-screen app don't share logins on iOS. You sign in again the first time you open the icon.
- Google sign-in uses a popup and falls back to a redirect if the popup is blocked. If sign-in doesn't complete inside the home-screen app, open the site in Safari instead and use it there. To make the icon open as a normal Safari tab, set `"display": "browser"` in `public/manifest.webmanifest` and remove the `apple-mobile-web-app-capable` tag in `index.html`.
- The icons are generated PNGs (180, 192 and 512 px). Replace the files in `public/icons/` with your own artwork using the same names and sizes.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `auth/configuration-not-found` | Authentication was never initialized. Click **Get started** (step 2). |
| `auth/operation-not-allowed` | The Google provider isn't enabled (step 2). |
| `auth/unauthorized-domain` | Add the domain to Authorized domains (step 3). |
| `auth/popup-blocked` | Allow popups for the site. |
| Save fails with `timeout` | The Firestore database doesn't exist yet (step 4). |
| Save or list fails with `permission-denied` | The rules aren't published, or you're signed out (step 4). |
| Blank page, console says "Missing Firebase config" | The `VITE_FIREBASE_*` values are missing. Locally, create `.env.local`. On GitHub, add the repository variables. |
| Deploy fails with `Multiple artifacts named "github-pages" were unexpectedly found` | The run was retried with **Re-run jobs**, which uploads a second artifact into the same run. Start a fresh run instead: **Actions → Deploy to GitHub Pages → Run workflow**. Always use **Run workflow** (or push a commit) rather than the Re-run buttons. |
| Deploy job fails with `Get Pages site failed`, `HttpError: Not Found` or "Ensure GitHub Pages has been enabled" | GitHub Pages isn't enabled for the repo. Open **Settings → Pages**, set **Source** to **GitHub Actions**, then start a new run (**Actions → Deploy to GitHub Pages → Run workflow**). Pages on a private repo needs a paid GitHub plan, so make the repo public if the Pages settings are missing or locked. |
| Page is blank or 404 on GitHub Pages | Pages source isn't set to GitHub Actions, or the repo name doesn't match `base` in `vite.config.js`. |

## Project structure

```
public/            manifest.webmanifest and app icons
src/
├── config/        Firebase initialization (reads VITE_FIREBASE_* env vars)
├── constants/     categories, default form layout, navigation
├── i18n/          vue-i18n setup and locales/zh.json (the app is Chinese only)
├── router/        routes (hash history, lazy-loaded views)
├── services/      Firestore and Auth calls (expenses, history cache, form layout)
├── composables/   useAuth, useMonthlyExpenses, useAllExpenses, useFormLayout, useAction
├── utils/         NTD and date formatting, month helpers, form field helpers, monthly summary, pie slices, fuzzy search
├── components/    layout/, ui/, expense/
└── views/         AddExpenseView, FormLayoutView, ExpenseListView (monthly + search), ExpenseDetailView
```

Views and components never call Firebase directly. They go through composables, which call services.
