# FUTBOLI site setup

## 1. Put the site online (GitHub Pages)

1. Sign in to GitHub as **futboliph**.
2. Repo **Settings → General → Danger Zone → Change visibility → Public**. GitHub Pages on a free account needs a public repo.
3. Repo **Settings → Pages**: under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After about a minute the site is live at the address GitHub shows on that page.
   If the repo is named `futboliph.github.io`, the address is **https://futboliph.github.io**.

## 2. Turn on live stock (about 2 minutes, in your FUTBOLI Gmail)

1. Go to sheets.new and name the sheet **FUTBOLI ON HAND**.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what's there and paste everything from `stock-script/Code.gs`.
4. On the line `const START_PASSKEY = 'PUT-YOUR-PASSKEY-HERE';`, put your team passkey between the quotes. Use at least 8 characters, and a new one you have not used before. The script refuses changes until you replace the sample.
   Only put it in Apps Script. Never save it in this repo, because the repo is public.
5. Click **Deploy → New deployment**, then the gear icon → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Click **Deploy**, allow the permissions it asks for, and copy the **Web app URL** (it ends in `/exec`).
7. Open `config.js` in this repo, paste the URL between the quotes, and commit.
   Or send the URL to Claude and it will do it.

After 15 wrong passkeys, staff changes pause for 15 minutes so nobody can keep guessing. Shoppers can still see stock, and you can still edit the sheet.

The sheet gets an **ON HAND** tab. Staff can change counts on the site's On hand page with the passkey, or straight in the sheet.
To change the passkey later, use **Change the passkey** on the On hand page while unlocked.
