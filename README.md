# ELÉVEN Website

Static website for **ELÉVEN (إلفن)** — luxury wedding invitations / stationery studio.

## Structure
- `index.html` — main website
- `admin.html` — local admin page (add/remove portfolio items, export `portfolio.json`)
- `assets/css/` — styles
- `assets/js/` — interactions
- `assets/data/portfolio.json` — portfolio data used by the website
- `assets/images/portfolio/` — put portfolio images here
- `assets/fonts/` — optional local font files (Bahij TheSansArabic-Bold.woff2)

## Publish on GitHub Pages (free)
1. Create a new GitHub repository (public is free for GitHub Pages).
2. Upload/push all project files to the repository root (keep the same folder structure).
3. In GitHub: **Settings → Pages**.
4. Under **Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **main** (or `master`) / Folder: **/(root)**
5. Save. Your site will be available at:
   `https://<your-username>.github.io/<repo-name>/`

## Updating portfolio (admin) — auto-publish to GitHub Pages
`admin.html` can publish directly to the GitHub repository, so every add/delete updates the live site automatically (no manual export/replace/commit).

One-time setup in `admin.html` → **الربط التلقائي بـ GitHub Pages**:
1. Create a **fine-grained personal access token** on GitHub with `Contents: Read and write` for this repository only.
2. Enter the repo (`owner/repo` or its GitHub URL), branch (`main`), and the token, then click **حفظ واختبار الربط**.
3. The token is kept only in your browser's localStorage and sent only to `api.github.com`.

After that:
- Adding a work uploads its image to `assets/images/portfolio/<id>.<ext>` and commits the updated `assets/data/portfolio.json` to the repo → GitHub Pages publishes it automatically.
- Deleting a work commits the updated `assets/data/portfolio.json`.
- `index.html` always reads the published `assets/data/portfolio.json` first (localStorage is only an offline fallback).
- Manual fallback remains available: **تصدير portfolio.json** + replace `assets/data/portfolio.json`, or **مزامنة الآن** to re-sync current items.

## Reviews / ratings
The reviews section works on the live site, but because this is a static site (no backend), reviews are saved in each visitor's own browser (localStorage) and are **not shared** between visitors.

To make reviews shared for everyone, connect a backend/service (for example Supabase/Firebase/Formspree) and store/retrieve reviews from there.
