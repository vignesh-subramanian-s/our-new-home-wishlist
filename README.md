# Wedding & New Home Wishlist

A clean, zero-login wedding wishlist application built for **February 11, 2027**, where guests can browse items seamlessly, view online product links or offline store addresses, and pledge full or partial gifts via **Cash**, **Gift Card**, or **Direct Purchase**.

## Included Starter Wishes

- **Semi-Acoustic Guitar** — `https://amzn.in/d/0e613VaW`
- **120 Hz Monitor** — `https://amzn.in/d/04hteTVv`
- Sample new-home appliance & offline-only boutique items (all editable or removable inside **Manage Wishlist**).

## Running Locally

```bash
npm install
npm run dev
```

To run with the built-in shared JSON API server (`data/registry.json`) so multiple people on your network or web host see live updates:

```bash
npm run build
npm run serve
```

## Hosting on the Web Later

- **With shared live pledges (Node host like Render, Railway, Fly.io):** deploy the repo, run `npm run build` as the build command and `npm run serve` as the start command (`PORT` env var supported).
- **Static preview (Netlify, Vercel, GitHub Pages):** deploy `dist/` directly — the app automatically falls back to browser `localStorage` and supports JSON backup/restore & CSV pledge export from **Couple's Wishlist Studio**.
