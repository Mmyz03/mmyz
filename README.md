# mmyz

A single-page portfolio for Mohammed Mayiz Mohtesham. React and TypeScript render typed records in src/data.ts. Vite builds a static frontend. Native WebGL renders one point cloud, CSS and IntersectionObserver handle reveals, and a canvas simulates softened central gravity. Native scrolling preserves keyboard and browser behavior. The original game.js and ai.js modules are from Mmyz03/tic-tac-toe-ai. Play and Tree load near the viewport.

## Local use

Tested with Node 22.16, npm 10 and installed Chrome. In E:/projects/mmyz run npm ci (or npm install), npm run dev and open the printed URL. To reproduce the review address run npm run dev -- --host 127.0.0.1 --port 5174. Vite dev and preview both serve the real /api/whisper handler via vite.config.js. No credentials are needed to browse. Reload to replay the entrance from the top, including after a section link. Normal in-page navigation does not replay it. Skip and Escape shorten the entrance. Reduced motion bypasses it.

Run npm run typecheck, npm run lint, npm test, npm run build, npm run browser, npm audit and npm run preview. Browser checks use installed Chrome, built dist and loopback port 4178, writing images to ignored checks/. They mock all browser submissions. Unit tests mock both services. For the platform runtime use npx vercel dev after authorizing and linking the new project. Use a separate test database and verified test sender for real delivery checks. Never submit real private notes during testing.

## Delivery configuration

Copy .env.example to .env.local for local development only. Restart after changes. Set the same keys in the new Vercel project's environment. Never use VITE_ for private keys.

1. Create a Resend account, add a sending domain, publish the requested DNS records and verify it. Create a sending-only RESEND_API_KEY. Set WHISPER_FROM_EMAIL to a plain address on that domain. A test sender may only reach the account owner's permitted address. No Gmail password is needed.
2. Keep WHISPER_RECIPIENT_EMAIL set to mohammadmayiz9060@gmail.com. The API enforces this destination. Configure SITE_URL as the exact HTTPS production origin, initially https://mmyz.vercel.app. Configure preview origins separately if needed. Vite loopback requests use their own origin.
3. Create an Upstash Redis database supporting EVAL and set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Supply an independent random RATE_SECRET of at least 32 characters using a password manager. Server-side keyed digests expire in Redis. The script allows four attempts per IP per ten minutes, suppresses repeated normalized notes for ten minutes and caps allowed mail attempts at forty per hour. Failed sends also consume quota. No raw IP or message goes to Redis. The receiver sees message text, timestamp and site only. The hosting provider and mail processor have their own processing policies.
4. Missing configuration disables mail. After deployment test one non-sensitive message with permission, confirm provider acceptance and Gmail receipt, then verify duplicate rejection. Confirm the Vercel client address header is present. Check provider quotas and set alerts. A 200 indicates provider acceptance only.

## Content and release

Update src/data.ts and the matching metadata in index.html. Use the protected public résumé derivative in public/Mayiz-Mohtesham-Resume.pdf. Review contact data before replacing it. Research_Paper.pdf is the original, with a first-page render in paper.webp. Replace both together. The paper contains author contact details. intro.webp is a resized original, only used during entry. heart.webp and aura.webp are local project captures. Replace with 14:9 screenshots. Edit the illustrative SVGs in main.tsx. share.jpg is 1200 × 630. Never copy local credentials, raw source folders or test output into public.

After explicit authorization, create a new empty mmyz repository, review git status and staged files, connect that repository as origin and push the reviewed branch. Import it as a new Vercel Vite project with npm run build and dist output. Leave the existing mayiz project alone. Vercel supplies the api directory as Node functions and serves dist/404.html for missing pages. Verify the assigned domain before setting SITE_URL, rebuild, check headers, PDFs, social image, 404 response and email. No domain is reserved by this code.

Limitations include third-party demo availability and cold starts, WebGL falling back to a neutral background, and incomplete production verification until service configuration. See PROGRESS.md for results.
