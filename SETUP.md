# KOSHA: fully free starter — cloud database and website

**Prototype warning:** Not audited for production, not a tax lodgment service, and not suitable for TFN, government ID numbers, bank credentials, or high-risk documents. Do not invite public users until a security audit and privacy/compliance review. This static frontend is intended for private testing with non-sensitive data.

## 0. Important privacy change
The source package contains **NO personal travel seeds**. Never publish `ledger-seed.js`, the prior `data/kosha-ledger.json`, personal ledger backups, receipts, or tax workbooks to GitHub or Cloudflare static hosting. Keep the previous private master ledger on your device for authenticated import after setup.

## 1. Create Supabase database ($0)
1. Go to https://supabase.com/dashboard and sign up.
2. New project → name `kosha-dev` → choose **Free** and nearest available region. Save your database password in a secure password manager, not in code.
3. SQL Editor → New query → paste `sql/01_kosha_records.sql` → Run.
4. Authentication → Providers → Email: enable email/password and email confirmations. Authentication → URL Configuration: add your final Cloudflare Pages URL as **Site URL** and redirect URL. During local testing, add `http://localhost:8000` as a redirect URL.
5. Project Connect or Project Settings → API Keys: copy **Project URL** and **publishable key** (`sb_publishable_...`). Never copy a secret key into frontend or GitHub.

## 2. Connect KOSHA to Supabase
Open `cloud-config.js` and replace the two placeholder strings with the project URL and **publishable** key. Publishable is designed to be public; the SQL row-level-security policies enforce private per-user access. Never use `sb_secret_...` or the legacy `service_role` key here.

## 3. Launch locally for testing
Run `python3 -m http.server 8000` in this directory and open http://localhost:8000. This runs only temporarily for preview; you won't need the laptop on once deployed.
Create an account in KOSHA. Confirm the email if prompted, then log in.
Add a **fake** test entry. Reload the page and press **Sync now**. Open the same site in a different browser, log in as the same user, verify the record appears. Create another account and verify isolation (the other account must see no records).

## 4. Publish source with GitHub
1. Upload only these clean starter files to the KOSHA repository.
2. Whether the repository is public or private, never upload a personal ledger, receipts, spreadsheets, TFNs, ABNs, addresses, API secret keys or private finance data.
3. Keep production credentials out of the repository; browser configuration may contain only a Supabase publishable key.

## 5. Deploy on Cloudflare Pages Free
1. https://dash.cloudflare.com → Workers & Pages → Create application → Pages → Connect to Git → your KOSHA GitHub repository.
2. Choose **Framework preset: None**; output directory should be the repository root (`.`). No build command required for this static app.
3. Deploy and copy the `https://<name>.pages.dev` website URL.
4. In Supabase Authentication → URL Configuration, set that production URL and add the same URL as an allowed redirect URL.
5. Open the public URL, sign in and run the two-account isolation test.

## 6. Transfer only YOUR previous data
Your prior backup contains 7 records: 6 *estimated* journeys totalling 82 km and one $30 fuel purchase. It is intentionally **not embedded in this public-facing code**.
- First, export the JSON from your current personal KOSHA app or use the previous private master ledger JSON provided in chat.
- In the new authenticated KOSHA account, press **Import / merge records** and select the JSON. Importing may keep their provisional dates; verify before claiming deductions.
- Press **Sync now** and check they appear from another device.
- Do not paste financial records into GitHub Issues, code, pull requests, browser developer consoles or public prompts.

## 7. Verify after every change
- `node --test tests/*.test.cjs`
- Verify add → cross-device pull, edit/import, delete → tombstone propagation, sign-out clears cache, separate accounts cannot see each other, offline -> reconnection sync.
- Export encrypted, securely stored backups periodically; Supabase Free does not provide managed daily backups.

## Known production gaps
- Sync is a **beta last-writer-wins implementation** based on client timestamps. Concurrent edits on multiple devices could overwrite each other; before public launch implement server-validated revisions/conditional writes, audit history, cursor pagination, input/output schema validation, quotas, and conflict resolution.
- Financial data is stored in plaintext JSON within the user's RLS-protected database row, not end-to-end encrypted. RLS is necessary, not sufficient for a public financial product.
- The current browser data cache is not hardware-encrypted. Do not use on shared computers and sign out after use.
- Email sender rates, password recovery, abuse protection, privacy documents, and incident response need production work.
- No actual receipt file uploads or OCR integration are included.
- A chat message cannot independently update a separate cloud database unless an authenticated connector/API grants access. Until then, import/export is necessary for chat-supplied updates.
- Running at $0 depends on free-tier allowances and service terms. Free project may pause after a week of inactivity; Supabase Free does not include managed daily backups.

## Special point: ChatGPT-to-cloud updates
The new deployed app synchronizes its own entered records between signed-in devices. **It does not give this conversation access to your Supabase database.** To push records from chat into live KOSHA automatically, install and explicitly authorize an authenticated connector or deploy a narrow permissioned API endpoint with appropriate audit logging. Never share project secret keys or user passwords in chat. In the meantime, export a private JSON backup from the ledger and import it inside your signed-in KOSHA app.
