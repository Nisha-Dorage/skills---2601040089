# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Roll Number:** `2601040089`

A responsive React + TypeScript web application where students teach and learn using time credits instead of money, persisted in `localStorage` with a centralized business-logic engine.

## Features
- **No Sign-In Demo Mode:** Opens directly into the app with a top member switcher (`Aarav Mehta`, `Priya Nair`, `Rohan Kulkarni`, `Ananya Iyer`, `Kabir Sharma`, `Meera Joshi`) and a **Reset Demo Data** button.
- **Skill Marketplace:** 14 pre-populated offers across 6 categories with search, category/level filters, sorting, **Fully Booked** handling, and own-offer protection.
- **Credit Wallet:** Starts every member at `10` credits with an immutable transaction ledger (`booking`, `refund`, `earning`) enforcing `balance === startingCredits + sum(ledgerEntries)`.
- **Session Booking:** Unique `BK-XXXXXX` confirmation IDs and strict enforcement of all 5 booking blocks (insufficient credits, taken/past slot, 3-active-bookings cap, schedule overlap, and own-offer block).
- **My Sessions:** 2-hour cancellation refund window (`100%` refund `>= 2h` before start; `50%` rounded down `< 2h` before start) and one-time `1`–`5` star ratings on `Completed` sessions.
- **Mentor Desk:** Create new offers with validated fields and future slots over the next 7 days, view incoming bookings sorted by start time, and mark `Booked` sessions `Completed` only after start time passes.

## Local Development

```bash
npm install
npm test
npm run build
npm run preview
```

## GitHub Pages Deployment
Push to the `main` branch and enable **Settings → Pages → Source: GitHub Actions**; `.github/workflows/deploy.yml` builds and deploys `dist/` automatically.
