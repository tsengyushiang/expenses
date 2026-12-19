# Expenses

A small expense tracker. Add a record with a form, browse records, and view, edit or delete each one.

- **Stack:** Vue 3, Vite, Vue Router, vue-i18n, Tailwind CSS v4, Firebase (Auth + Firestore)
- **Features:** NTD amounts, Chinese / English UI, responsive layout (desktop and mobile)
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

The rules let each signed-in user read and write only their own records:

```
match /users/{uid}/expenses/{id} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

### Data model

Records are stored at `users/{uid}/expenses/{id}`:

| Field | Type | Notes |
| --- | --- | --- |
| `amount` | number | NTD, whole numbers |
| `category` | string | one of the keys in `src/constants/categories.js` |
| `date` | string | `YYYY-MM-DD` |
| `note` | string | optional |
| `createdAt` | timestamp | set by the server |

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
```

- No quotes and no spaces around `=`.
- `.env.local` is git-ignored. Don't commit it. `.env.example` is the committed template with blank values.
- Vite reads the file at startup. Restart `npm run dev` after editing it.

### GitHub Pages: repository variables

`.env.local` is not in the repo, so the deploy build gets its values from GitHub instead:

1. Open the repository → **Settings → Secrets and variables → Actions**.
2. Select the **Variables** tab and click **New repository variable**.
3. Add all six variables from the table, with the same names and values as `.env.local`.

`.github/workflows/deploy.yml` passes them to the build step. After adding or changing a variable, re-run the workflow (**Actions → Deploy to GitHub Pages → Run workflow**) because values are baked in at build time.

### Are these secret?

No. Vite compiles `VITE_*` variables into the public JavaScript bundle, so anyone can read them in the browser, and that's expected for Firebase web config. Your data is protected by the Firestore security rules and Authentication (steps 2 and 4 above), not by hiding the key. Env vars keep config out of source control and let you point dev and production at different projects.

For extra protection, restrict the API key to your domains in Google Cloud Console → APIs & Services → Credentials → **HTTP referrers**: `https://<your-github-username>.github.io/*` and `http://localhost:5173/*`.

## Deploy to GitHub Pages

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the app and publishes it.

1. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Add the six repository variables ([instructions](#github-pages-repository-variables)). If they are missing, the deployed page is blank with a "Missing Firebase config" error in the console.
3. Push to `main`.
4. Complete step 3 above for your `github.io` domain.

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
| Page is blank or 404 on GitHub Pages | Pages source isn't set to GitHub Actions, or the repo name doesn't match `base` in `vite.config.js`. |

## Project structure

```
src/
├── config/        Firebase initialization (reads VITE_FIREBASE_* env vars)
├── constants/     categories, navigation
├── i18n/          vue-i18n setup and locales/{zh,en}.json
├── router/        routes (hash history, lazy-loaded views)
├── services/      Firestore and Auth calls
├── composables/   useAuth, useExpenses, useAction
├── utils/         NTD and date formatting
├── components/    layout/, ui/, expense/
└── views/         AddExpenseView, ExpenseListView, ExpenseDetailView
```

Views and components never call Firebase directly. They go through composables, which call services.
