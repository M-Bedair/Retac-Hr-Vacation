# Metrixa HR - Leave Management (version 1)

A small HR leave system: employees, leave records, a calendar, reports and settings.
Built with **React 18 + Vite**, **Tailwind CSS**, and **Firebase** (Firestore for data, Auth for login, Hosting for deploy).

Version 1 runs fully on **seeded sample data** in the browser, so you can click through every page
without a Firebase project. Add your Firebase values to `.env` and it switches to Firestore.

---

## 1. Run it on your computer

You need Node.js 18 or newer (https://nodejs.org).

```bash
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173).
Sign in with any email and any password of 6+ characters (demo mode).

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

## 2. The five pages

| Page | What it does |
| --- | --- |
| **Employees** | Stat cards, a donut of leave usage by type, a monthly trend chart, and the employee table with each person's yearly balance. Click a row to open a popup with the month's usage, days remaining, and full leave history. |
| **Leaves** | Add a leave for an employee (search by name or code), from/to dates, and the leave type behind the small **+** button (Annual / Casual / Official holiday). The form previews the balance after the leave. The table shows every record with the balance after it; a negative balance is red. |
| **Calendar** | A month calendar with leave days marked per employee, a day panel, and a month list. Fridays are the weekly rest day. |
| **Reports** | Pick an employee and a date range: shows whether they have leave in it, which records, how many days, and everyone else who has leave in the same period. |
| **Settings** | Reached from the top-right user menu (not the sidebar). Tabs: add employee, departments, user roles, leave rules. |

## 3. Leave rules in this build

- Annual leave: **21 days a year**, **30 days a year** after **10 years of service** (computed from the join date).
- Weekly rest: **52 days a year** (one day a week, Friday).
- **Total per year: 73 days**, or **82 days** after ten years of service.
- Official holidays: recorded and shown, **never deducted** from any balance.
- Casual leave: deducted from the combined yearly balance by default (see the open questions below).
- Optional employee overrides `annualLeaveEntitlement` and `weeklyRestEntitlement` accept integers 0–366 each. An automatic field follows service years or company settings. Overrides apply to all displayed years until reset to automatic.
- Remaining balance = annual entitlement + weekly rest − annual leave taken − casual leave taken (only when shared). For example, 21 + 52 − 20 = 53 days.
- A leave's length counts calendar days, inclusive of both dates.

## 4. Connect your own Firebase project

1. Go to https://console.firebase.google.com and create a project (the free Spark plan is enough).
2. In the project, click the **Web** icon (`</>`) to add an app, give it a name, and copy the config values it shows.
3. In this folder, copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

```ini
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

4. In the console, open **Firestore Database** and create a database (start in production mode, then publish the rules below).
5. Open **Authentication**, enable the **Email/Password** provider, and add your first user under the Users tab.
6. Restart `npm run dev`. The sidebar footer now says "Connected to Firestore" and the app reads and writes Firestore.

Collections used: `employees`, `leaves`, `departments`, `roles`, and the document `settings/app`.
They are created automatically the first time you add something.

### Security rules

`firestore.rules` in this folder allows any signed-in user to read and write. That is fine for a first version
with a small HR team, but tighten it to your admin/HR roles before real use:

```bash
firebase deploy --only firestore:rules
```

## 5. Deploy to Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase use --add          # pick your project, give it the alias "default"
npm run build
firebase deploy
```

`firebase.json` is already set up: it publishes `dist/` and rewrites every route to `index.html`, which the app needs
because it uses client-side routing.

If you prefer GitHub Actions later, the build needs the same six `VITE_FIREBASE_*` values as repository secrets,
because `.env` is intentionally not committed.

## 6. Project layout

```
src/
  lib/         date helpers, leave rules and the balance calculator, Firebase init
  data/        seed data, local (demo) repository, Firestore repository, repository switch
  state/       AppContext: data, auth, and the actions every page uses
  components/  layout, sidebar, navbar, cards, charts, modal, badges
  pages/       Login, Employees, EmployeeModal, Leaves, CalendarPage, Reports, Settings
```

The UI never talks to Firestore directly. Both data layers implement the same functions
(`addEmployee`, `addLeave`, `updateSettings`, ...), so switching between demo data and Firestore
changes nothing in the pages.

## 7. Decisions and open questions

Decided for version 1:

- **Casual leave** is deducted from the combined yearly balance, which is the literal reading of "adding a leave deducts from the yearly total".
  Settings -> Leave rules has a switch to give casual its own allowance (default 7 days) if that is what you meant.
- **Official holidays** are entered as a leave record with the type "Official holiday" and are never deducted.
- **Login** is email + password for one admin user. Roles exist in Settings but are not enforced on the pages yet.

Still open, worth confirming before this goes live:

1. Is casual leave its own bucket or part of the annual balance? (built both ways, switch in Settings)
2. Should official holidays be entered once for the whole company instead of per employee?
3. Does a leave that spans a Friday count that Friday? (currently yes, calendar days inclusive)
4. Do employees log in themselves to request leave, or does HR enter everything? (currently HR enters everything)
5. Is there an approval step (manager, then HR)? Version 1 has no approval workflow.
