# Keeping the urn catalogue current

Two screens show the Ocean View niche urns:

| where | who opens it | what it shows |
|---|---|---|
| **Niche urns** in the cemetery portal header | a signed-in advisor | opens on Family; Advisor is one tap away |
| **`/urns`** | anyone with the link, no sign-in | opens on Advisor — supplier and HMIS included |

They are **the same React component reading the same database table**. There is
no second copy of the list and no second copy of the code. That is the whole
answer to "how do I make sure both get updated": you cannot update one without
the other, because there is only one of each.

What follows is what to do for each kind of change, and the one place a stale
copy could still hide.

---

## 1. Prices, or which urns are on the list

Edit `supabase/migration_cemetery_niche_urns.sql` and run it in the Supabase
SQL Editor. **No deploy.** Both screens show the new figures on their next
load, because both read `cemetery.niche_urns` live.

That file **is** the list, so re-running it does all three jobs at once: it
adds rows that are new, corrects rows that changed, and deletes rows that are
no longer in it. Never write a one-off `update` against the table — the next
run of this file would put the old value back.

Checks at the end of the file print the stored list, the ARIA/ESSENCE splits
and any HMIS code sitting on two urns. Read them; they are the receipt.

> The file deliberately does **not** revoke anything from `anon`. A revoke here
> would switch off `/urns` every time the price list changed. Signed-out access
> lives in one place: `migration_cemetery_niche_urns_public_read.sql`.

## 2. A new or replaced picture

Add the file to `public/urns/`, named after the row's `image_url`
(`/urns/dove-vase-single.jpg` → `public/urns/dove-vase-single.jpg`), then
commit and deploy. A row whose file is missing shows a quiet "No picture yet"
rather than a broken image, so a row can wait for its photograph.

Replacing a photograph reuses its name, so it is not a new URL and a browser
may hold the old one for up to an hour — see the cache note below.

## 3. The screen itself

`src/components/cemetery/NicheUrnCatalog.jsx` serves both. Change it, commit,
deploy; both are new. The data access is `src/lib/nicheUrns.js`, and how a
catalogue name splits into a family and a variant is `src/lib/nicheUrnName.js`,
pinned by `tools/cemetery/niche_urn_name_test.mjs`.

To see a change without deploying:

```bash
cd tools/cemetery/harness
HARNESS_URNS=1 npx vite --port 5174
#   /urns.html               as the portal opens it
#   /urns.html?standalone=1  as /urns serves it
```

The harness serves the real 41 rows and the real pictures;
`harness/urnRows.js` is generated from the migration.

---

## The one place a stale copy can hide

Not the database — both screens read it live. The risk is the browser holding
an old **build** of the app: an advisor whose phone cached `index.html` keeps
loading last week's bundle, because that file is what names the current
JavaScript.

`firebase.json` settles it:

- `/`, `/index.html`, `/urns`, `/share/**` — `no-cache`. The shell is fetched
  every time, so a deploy is live on the next page load.
- `/assets/**` — cached for a year. Vite content-hashes these
  (`index-B-3V4rJm.js`), so a changed file is a different URL.
- `/urns/**`, `/caskets/**` — one hour. Pictures are *not* hashed, so this is
  the compromise: long enough that a 40-picture catalogue is quick, short
  enough that a corrected photograph appears the same morning. Someone who
  needs it immediately can hard-reload.

Those `source` patterns are deliberately non-overlapping — Firebase does not
document which rule wins when two match the same path, so no path matches
twice. `/urns` is the HTML page; `/urns/**` are the picture files.

After a deploy, confirm it took:

```bash
curl -sI https://<the app>/urns | grep -i cache-control
#   expect: cache-control: no-cache
curl -sI https://<the app>/urns/aria-birds-single.jpg | grep -i cache-control
#   expect: cache-control: public, max-age=3600
```

If the first one says anything other than `no-cache`, the headers did not
deploy and an old build can still be served.

---

## Checklist

| what changed | run the SQL | deploy |
|---|---|---|
| a price, a new urn, an urn withdrawn | yes | no |
| a picture added or replaced | no | yes |
| the catalogue screen | no | yes |
| who may read the list signed out | `..._public_read.sql` | no |
