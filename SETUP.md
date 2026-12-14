# Put the AI Policy Builder on Netlify with a login (free plan)

## What's in this folder

| File | What it does |
|---|---|
| `public/index.html` | The builder, with a fix so "Download Word" works outside claude.ai |
| `netlify/edge-functions/login.js` | Shows the Ignite login page and checks the username and password on the server before the builder opens |
| `netlify.toml` | Tells Netlify to publish the `public` folder |
| `package.json` | Adds Netlify Blobs, which stores each login's saved work |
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

- **Add a client:** add `client:password:Name:Company:www.company.com:YYYY-MM-DD` to `BUILDER_LOGINS` (website and end date are optional; the company and website are locked in the builder), then redeploy.
  Use the client's exact legal name as Company: the builder fills it in and the client cannot change it.
- **End date:** add the last day of access at the end, for example `client:password:Name:Company:2028-12-13` (24 months). After that day the login stops working.
- **Download counts:** set `BUILDER_ADMINS` to your own username (comma-separated for more), redeploy, then sign in and open `/downloads`.
- **Remove a client:** delete their entry, then redeploy. Their access stops at once.
- **If no logins are set:** nobody gets in. This is deliberate, so the site is never open by accident.
- **Staying signed in:** a client stays signed in for 7 days on that browser. To sign out, click **Log out** at the top right of the builder (or go to `/logout`).
- **Removing or changing a login** also signs that person out on their next visit.

## When the builder changes

Run `python3 make-site.py path/to/ai-policy-builder-v2.html`, then upload the new `public/index.html` to GitHub. Netlify publishes it automatically. If the script says "Download code not found", the builder's download code has changed and the script needs a small update.

## Saved work

- **Automatic saving to the account:** every login's answers, custom sections and text changes save to the site's own storage (Netlify Blobs, store `builder-progress`, free on Netlify's plan) about a second after each change. Signing in on another computer, or after clearing the browser, brings the work back. Each login can only read and write its own saved work.
- **Several people on one login, comments and changes:** colleagues may share one client login. After signing in, the builder asks "Who are you?" once per browser (Menu > Change name to switch). Every comment, reply and change is saved with that name and the time. In the preview, selecting any words shows a small Comment / Edit popup, as in Word or Google Docs. A comment keeps those words highlighted and can be replied to, resolved or deleted. An edit changes the text straight away (so the Word file has it) and shows as a tracked change (old words struck out, new words underlined) with the name and time, plus Accept and Undo. The Comments and Changes buttons above the policy list everything. Comments are never in the Word files. Comments and the change log are in Netlify Blobs store `builder-review`. If two people save at the same time, the builder combines both sets of changes; open pages refresh every 12 seconds. Clearing a login's saved work on /downloads also clears its comments and change log.
- **Save to file / Open file (in the Menu):** downloads one small `.aipolicy` file with everything in it. Clients can keep it on their own computer, server or SharePoint, and open it again later or pass it to a colleague.
- **Deleting a client's saved work:** in Netlify, open the site, then Blobs (under Project/Site configuration or the Storage tab), store `builder-progress`, and delete the entry `user/<username>`. Removing a login does not delete its saved work on its own.
- Both computers can be open at once: the last change saved wins.

## Privacy note for clients

The builder runs in the visitor's browser. Their answers and text changes are saved to their own login on the site's storage (Netlify, on Ignite's account), so they can carry on from any computer. Only that login can open them in the builder; Ignite's Netlify administrators can technically see the stored data. A copy is also kept in the browser. "Save to file" makes a file the client keeps themselves. The page loads one font from Google Fonts.
