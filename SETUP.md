# Put the AI Policy Builder on Netlify with a login (free plan)

## What's in this folder

| File | What it does |
|---|---|
| `public/index.html` | The builder, with a fix so "Download Word" works outside claude.ai |
| `netlify/edge-functions/login.js` | Shows the Ignite login page and checks the username and password on the server before the builder opens |
| `netlify.toml` | Tells Netlify to publish the `public` folder |
| `make-site.py` | Rebuilds `public/index.html` from the latest builder whenever the builder changes |

The logins are **not** stored in any file. You set them in Netlify, so nobody can read them from the code.

## Important: don't use drag-and-drop

Netlify's drag-and-drop upload (Netlify Drop) publishes only the page and skips the login check. Without the login check, the page is open to anyone who has the link. Deploy from GitHub instead, as described below.

## Steps

1. **Create a private GitHub repository**, for example `ai-policy-builder`, and upload everything in this folder to it, keeping the folder structure. A private repository is fine on Netlify's free plan.
2. **In Netlify:** Add new site → Import an existing project → GitHub → pick the repository. Leave the build command empty, set the publish directory to `public` (it's already set in `netlify.toml`), and click Deploy.
3. **Set the logins:** Site configuration → Environment variables → Add a variable.
   - Key: `BUILDER_LOGINS`
   - Value: one or more logins separated by commas, each written as `username:password:Full name:Company`, for example:
     `harcourt:Choose-A-Long-Password:Eleanor Whitfield:Harcourt & Lane LLP, acme:Another-Long-Password:Sam Lee:Acme Ltd`
   - The name and company show at the top right of the builder, next to the Log out button. They are optional: `username:password` still works, and the header then shows the username.
   - Don't use commas anywhere, or a colon in a username, name or company.
4. **Redeploy:** Deploys → Trigger deploy → Deploy site. Do this every time you change the logins.
5. **Test it:** open the site address in a private browser window. The login page appears. A wrong password is refused, and the right one opens the builder. Then click through to step 12 and download the Word file.
6. **Optional:** under Domain management you can use your own address, for example `policy.weignitegrowth.com`.

## Day to day

- **Add a client:** add `client:password:Name:Company` to `BUILDER_LOGINS`, then redeploy.
- **Remove a client:** delete their entry, then redeploy. Their access stops at once.
- **If no logins are set:** nobody gets in. This is deliberate, so the site is never open by accident.
- **Staying signed in:** a client stays signed in for 7 days on that browser. To sign out, click **Log out** at the top right of the builder (or go to `/logout`).
- **Removing or changing a login** also signs that person out on their next visit.

## When the builder changes

Run `python3 make-site.py path/to/ai-policy-builder-v2.html`, then upload the new `public/index.html` to GitHub. Netlify publishes it automatically. If the script says "Download code not found", the builder's download code has changed and the script needs a small update.

## Privacy note for clients

The builder runs entirely in the visitor's browser. Their answers are never sent to you or to Netlify. They're kept only in that browser so the visitor can pick up where they left off. The page loads one font from Google Fonts.
