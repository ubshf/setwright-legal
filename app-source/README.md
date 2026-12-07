# Setwright

Setwright is a workout planner and training log built with React, Vite, and Supabase. GitHub Pages serves the production web app from this repository's root. The app source is in `app-source/`; the legal pages remain at the root so their existing HTTPS addresses keep working.

## Local development

Install Node.js 24 or newer, then:

```powershell
cd app-source
Copy-Item .env.example .env.local
# Add the Supabase project URL and sb_publishable_… key to .env.local
npm ci
npm run dev
```

Never commit `.env.local`, a Supabase `service_role` key, an OAuth client secret, signing keys, or user backups. The `sb_publishable_…` key is designed for browser apps; Supabase row-level policies must protect user data.

## Web releases

The public app is <https://ubshf.github.io/setwright-legal/>. Pages currently deploys the `main` branch root. To release a source change, build the app with the correct public Supabase configuration and redirect URL, then copy `app-source/dist/` to the repository root, preserving `privacy.html`, `terms.html`, `delete-account.html` and their English versions. Commit the source and build together; Pages publishes the commit automatically.

Add `https://ubshf.github.io/setwright-legal/` to Supabase Auth's allowed redirect URLs. Google OAuth's provider callback remains the Supabase callback URL. The public legal pages are:

- Privacy: <https://ubshf.github.io/setwright-legal/privacy.html>
- Terms: <https://ubshf.github.io/setwright-legal/terms.html>
- Account deletion: <https://ubshf.github.io/setwright-legal/delete-account.html>

## Moving existing testers

The old ChatGPT Site and this GitHub Pages site have different browser origins, so locally stored workouts do not transfer automatically. Each tester should export a full backup from the old site, open the new site, and import that file. Testers who already synced to the same Supabase account can sign in and sync on the new site. Keep the old site available until everyone confirms their data is present.

The app stores local data in each browser and can be installed from the browser as a PWA. Cloud sign-in and sync need an internet connection. Do not upload testers' backup files or screenshots containing account details here.
