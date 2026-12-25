# mmyz

Personal portfolio for Mohammed Mayiz Mohtesham. React, TypeScript and Vite serve a single page backed by a Node function at /api/whisper. The WebGL point cloud runs behind a masked original portrait. The playground and procedural SVG tree load near the viewport. The board engine comes from Mmyz03/tic-tac-toe-ai.

## Local development

Use Node 22.16 or a compatible newer LTS, npm and installed Chrome. Run in PowerShell.

~~~powershell
Set-Location E:\projects\mmyz
npm ci
npm run dev -- --host 127.0.0.1 --port 5174
~~~

Open [the local website](http://127.0.0.1:5174/). Reload to replay the entrance from the top. Normal scrolling and internal links do not replay it. Skip and Escape shorten it. Reduced motion bypasses it. The system pointer is intentional.

Vite dev and preview run the same handler as the serverless function. No credentials are required for browsing. Do not submit test messages through a configured instance unless you intend to send email. The full platform emulator is optional. After authorizing and linking only the new mmyz project, run npx vercel dev.

## Verification

~~~powershell
npm run typecheck
npm run lint
npm test
npm run integration
npm run build
npm run browser
npm audit
npm run preview
~~~

The test command includes the HTTP integration suite. The separate integration command runs that suite alone. Tests execute the limiter's Lua via Wasmoon with simulated Redis commands, a controlled clock and mocked Resend. Browser checks use local Chrome, built dist, port 4178, mock submissions and screenshots under ignored checks/. No test command sends live mail. The tests do not verify hosted Redis, Vercel or Gmail. See PROGRESS.md for measured results.

## Check on a phone

1. Connect the PC and phone to the same trusted private Wi-Fi. Use a separate terminal and run the commands below. The preview serves the production build.
2. Find the active Wi-Fi adapter's IPv4 address in ipconfig. Open http://YOUR-PC-IP:4174/ on the phone, replacing YOUR-PC-IP with that address. Use the network address of the PC, not localhost on the phone.
3. If prompted, allow Node only on the private network. Avoid guest networks with client isolation, public Wi-Fi, router port forwarding and public tunnels. Stop the preview with Ctrl+C when finished.

~~~powershell
Set-Location E:\projects\mmyz
npm run build
ipconfig
npm run preview -- --host 0.0.0.0 --port 4174 --strictPort
~~~

Check portrait and landscape, refresh, touch particles, menu, downloads, skills, both games and the form layout. The HTTP LAN origin is deliberately excluded from the email allowlist. Test real delivery on loopback or the configured HTTPS site.

## Whisper Tree setup

Only the message is required. The recipient is fixed to mohammadmayiz9060@gmail.com. A visitor never provides a login, sender or recipient. There is no Gmail password or OAuth setup.

### 1. Try the Resend test sender first

1. Register at [Resend](https://resend.com/signup) using **mohammadmayiz9060@gmail.com** and verify that address. The [resend.dev restriction](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) allows the built-in sender to reach the account's own email address for testing. A custom domain is unnecessary for that check. Using a different account address will not work with this fixed recipient.
2. In [API Keys](https://resend.com/api-keys), create a key named mmyz-test with [Sending access](https://resend.com/docs/dashboard/api-keys/permissions). Copy it to a password manager immediately. Keep it server-side.
3. Use onboarding@resend.dev as WHISPER_FROM_EMAIL for this test. Keep WHISPER_RECIPIENT_EMAIL exactly as supplied.
4. For ongoing production use, add a domain or subdomain you control under [Domains](https://resend.com/domains). Publish the exact DNS records Resend displays, including SPF, DKIM and any required MX record for the sending subdomain. Verify in the dashboard and wait for verified status. Leave existing inbox MX records alone. Use a plain sender address on the verified domain and create a production sending key restricted to that domain. See [verified domains](https://resend.com/docs/dashboard/domains/introduction). A Gmail address is the destination only. No purchases are needed to run the initial self-test.

### 2. Configure durable rate limits

1. Sign in at the [Upstash console](https://console.upstash.com/), choose Redis and create a database named mmyz-whisper. Select a region near the intended function and choose the [free plan](https://upstash.com/pricing/redis) if available and sufficient. Avoid key eviction so active limits are retained. No paid upgrade is required by the code.
2. Open the database's REST or Connect panel. Copy the HTTPS URL ending in .upstash.io and the standard read/write token. The read-only token cannot run this script. Do not use the redis:// connection string. See [REST setup](https://upstash.com/docs/redis/features/restapi) and [Lua support](https://upstash.com/docs/redis/overall/compatibility).
3. Generate a separate random RATE_SECRET of at least 32 characters. The following PowerShell command copies a fresh 32-byte secret to the clipboard without printing it. Save it privately and clear the clipboard after pasting.

~~~powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
~~~

### 3. Add the settings privately

If .env.local does not already exist, create it once.

~~~powershell
if (-not (Test-Path -LiteralPath .env.local)) { Copy-Item -LiteralPath .env.example -Destination .env.local }
~~~

Edit .env.local in a trusted local editor. Never put a secret in chat, Git, a screenshot or a VITE_ variable. Restart the local server after edits.

| Key | Value |
|---|---|
| RESEND_API_KEY | Private Resend sending key |
| WHISPER_FROM_EMAIL | onboarding@resend.dev for testing, then a verified sender |
| WHISPER_RECIPIENT_EMAIL | mohammadmayiz9060@gmail.com |
| UPSTASH_REDIS_REST_URL | HTTPS endpoint of the database |
| UPSTASH_REDIS_REST_TOKEN | Private read/write REST token |
| RATE_SECRET | Separate random secret shared by all instances in this environment |
| SITE_URL | Exact HTTPS site origin, initially https://mmyz.vercel.app |

### 4. Test actual delivery

1. Restart npm run dev on 127.0.0.1:5174. Open Whisper Tree and send one distinctive non-sensitive note.
2. A successful response requires a valid message ID from [Resend](https://resend.com/docs/api-reference/emails/send-email). The floating note confirms acceptance. Independently check Resend's email events for delivery, then Gmail Inbox and Spam for the subject “mmyz — A New Whisper Tree Note”. Confirm only the website identifier, UTC time and note appear in the message body.
3. Resubmit the same note within ten minutes. Confirm HTTP 429 with no additional email or success animation. Check Upstash for short-lived counter keys. Verify with a separate test database before public traffic.
4. On errors, inspect provider dashboards privately. HTTP 400/413/415 indicates invalid input, size or content type. A 403 indicates origin mismatch. A 429 means duplicate or quota reached. A 503 means incomplete configuration or missing client address. A 502 means Redis or Resend could not confirm success. Failed sends can consume quota. After a timeout check provider events before retrying.

The handler uses plain text, a 500-character limit, a 4096-byte request limit, a honeypot and exact origin checks. One atomic script limits attempts to four per client per ten minutes, suppresses normalized duplicate notes for ten minutes and caps mail attempts at forty per hour. Redis stores keyed digests and counters with expiration. IP addresses are not added to the delivered message. Visitors can still identify themselves in their own text. Providers process their normal connection and delivery data. Missing limiter configuration disables sending. Set provider alerts and monitor quotas.

## Publication checklist

The intended new repository is Mmyz03/mmyz. No existing project needs to be changed. Confirm publication permission first. Review the original paper's author emails, public résumé, full source portraits behind the visual mask and project history. Keep local configuration, checks and credentials private. Stop if status shows unreviewed changes or origin points elsewhere.

~~~powershell
Set-Location E:\projects\mmyz
git status --short
git remote -v
git log -5 --oneline
git ls-files -- ".env*"
~~~

Only .env.example should be listed. After authorization, create an empty repository named mmyz under Mmyz03 on GitHub, choosing visibility explicitly and leaving the README, license and ignore options unchecked. Alternatively, with authenticated GitHub CLI, use the following to create a private empty repository.

~~~powershell
gh repo create Mmyz03/mmyz --private
~~~

For the current local master branch with no remote, run the following only after authorization. Skip remote add if origin already has this exact URL. Do not force push.

~~~powershell
git remote add origin https://github.com/Mmyz03/mmyz.git
git push -u origin HEAD:main
~~~

## New Vercel project after authorization

1. Use Add New → Project and import Mmyz03/mmyz as a **new** project named mmyz. Leave mayiz and its domains unchanged. Use the repository root, production branch main, Vite, npm ci, npm run build and dist. The Node function is api/whisper.js. Keep server code outside public and dist. No catch-all SPA rewrite is needed.
2. Before deploying add all seven settings under Settings → Environment Variables for Production. Mark the key, token and secret sensitive. Keep preview credentials separate. Do not reuse a production database for unrelated previews.
3. Deploy only after approval. Check Settings → Domains for actual availability of mmyz.vercel.app. If the final address differs, update SITE_URL, redeploy and check the canonical URL, robots.txt, sitemap.xml, Open Graph URL and share.jpg. Use the exact production origin to submit notes.
4. Check the homepage, both PDF downloads, paper view, share image, favicon, assets and a missing URL. Confirm the missing URL returns HTTP 404 and the designed 404.html. Verify CSP, referrer policy, permissions policy, frame denial, nosniff and PDF noindex headers. Verify the [Vercel client address header](https://vercel.com/docs/headers/request-headers) is available. Repeat the real Gmail check and duplicate rejection test. Monitor provider errors and run mobile Lighthouse again.

## Maintenance

Content lives in src/data.ts and SEO metadata in index.html. Keep the masked WebP files aligned with public/silhouette.svg. Replace the research PDF and paper.webp together. Use a reviewed public résumé without a private phone number. heart.webp and aura.webp are authentic local captures. The two illustrations live in src/main.tsx. share.jpg is 1200 × 630. The system cursor and magnetic buttons are independent of particle input.
