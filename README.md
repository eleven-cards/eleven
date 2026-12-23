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

## Updating portfolio (admin)
`admin.html` saves changes in your browser (localStorage) for preview.
To publish portfolio changes to the live site:
1. Open `admin.html` locally.
2. Add/edit/remove works.
3. Click **تصدير portfolio.json**.
4. Replace `assets/data/portfolio.json` in the project with the exported file.
5. Add the image files to `assets/images/portfolio/` (or use hosted image URLs).
6. Commit and push the changes to GitHub.

## Reviews / ratings
The reviews section works on the live site, but because this is a static site (no backend), reviews are saved in each visitor's own browser (localStorage) and are **not shared** between visitors.

To make reviews shared for everyone, connect a backend/service (for example Supabase/Firebase/Formspree) and store/retrieve reviews from there.
