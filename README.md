# YUSUF TECH (Node.js / Express)

Run locally: `npm install && npm start` then open http://localhost:3000

## Editing the site (admin page)
Open **/admin** (e.g. https://www.hireyusuftech.online/admin) and sign in with your admin password.
Every piece of text, link, image URL, project, package, FAQ, colour and social link is editable there, on phone or desktop.
Press **Save changes** and the live site updates within a few seconds. No redeploy needed.

The original content still lives in `data/site.js`. It is the fallback and what "Reset" restores.

### Setup
1. Environment variables (Vercel > Settings > Environment Variables, or a local `.env`):
   - `ADMIN_PASSWORD` : the password for /admin. Use a long one. Admin stays switched off until this is set.
   - `ADMIN_SECRET` (optional) : any long random string used to sign login cookies.
2. Saving on Vercel needs a small database, because Vercel's file system is read-only:
   Vercel project > **Storage** > add **Upstash Redis** (free tier) and connect it to the project.
   It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically. Redeploy once.
3. Running locally needs no database: edits are saved to `data/content.json`.

Use **Backup & reset** in the admin to download a backup of all content.

## Contact form
`RESEND_API_KEY`, `CONTACT_TO`, optional `CONTACT_FROM` (see `.env.example`).

## Deploy on Vercel
1. Push this folder to GitHub, import the repo in Vercel (framework: Express/Other, no build command).
2. Add the environment variables above.
3. Settings > Domains: add your domain and set the DNS records Vercel shows. Delete the old `CNAME` file from the repo.

## Where things are
- `views/index.ejs` page layout, `public/css/style.css` styles
- `lib/schema.js` the list of editable fields and their validation (add a field here to make it editable)
- `lib/content.js` loads and saves content, `lib/admin.js` login and admin API
- `views/admin.ejs`, `public/js/admin.js`, `public/css/admin.css` the admin screen
