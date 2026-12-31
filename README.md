# mmyz

Personal portfolio for Mohammed Mayiz Mohtesham. React, TypeScript and Vite serve a single page backed by a Node function at /api/whisper. The WebGL point cloud runs behind a masked original portrait. The playground and procedural SVG tree load near the viewport. The board engine comes from Mmyz03/tic-tac-toe-ai.

## Local development

Use Node 22.16 or a compatible newer LTS, npm and installed Chrome. Run in PowerShell.

~~~powershell
Set-Location E:\projects\mmyz
npm ci
npm run dev -- --host 127.0.0.1 --port 5174
~~~

Open [the local website](http://127.0.0.1:5174/). Fresh visits and hero reloads play eight multilingual greetings over 1.34 seconds. Escape shortens the entrance. A reload below the hero restores the section and scroll offset behind its title curtain. A tab-local snapshot captured on pagehide handles manual scrolling. When session storage is blocked, the current URL fragment is the fallback. Reduced motion skips both animations. The system pointer is intentional.

Vite dev and preview run the same handler as the serverless function. The portfolio works without credentials. The tree reports unavailable storage until configured. Submissions on a configured instance write to that database.

## Verification

~~~powershell
npm run typecheck
npm run lint
npm test
npm run integration
npm run build
npm run browser
node tests/refinements.js
node tests/work.js
node tests/phone.js
npm audit
npm run preview
~~~

The test command includes the HTTP suite. The integration command runs it separately. Both the HTTP and Chrome tests execute the real handler and production Lua via Wasmoon with simulated Redis commands and a controlled clock. Browser checks use built dist, local Chrome on port 4178 and ignored checks/ screenshots. These tests cannot establish hosted durability or Vercel behavior.

The navigation and document suite uses local Chrome on Vite ports 4190 and 4191. Keep the built-in PDF viewer enabled. View Research Paper, Résumé in the header and menu, and View Résumé in Contact open new tabs. About Me has no résumé action and the hero has no scroll indicator. Tests save the PDFs via the Chrome toolbar and compare every byte to the public originals. The suite also checks the custom 404, navigation, tilt, responsive layout and exact footer farewell “bbye-until next time”.

Contact links appear in the order GitHub, LinkedIn, [Instagram](https://www.instagram.com/__mmyz/), [Discord](https://discord.com/users/817146827409326180) and View Résumé. Instagram and Discord appear only here. Discord opens the direct profile for mmyzzz and may require sign-in. Tests intercept profile destinations and check that no clipboard write occurs.

Tools opens the existing #skills constellation from the hero header and right-side menu. Run node tests/refinements.js after building to verify alignment and capture both paths. After the hero leaves view, a circular menu button replaces the desktop row. The footer retains the right-aligned regular-weight farewell alone. All four social links are in Contact. After scrolling, use the circular Back to top arrow by mouse, touch or keyboard. It returns focus to the hero without replaying the entrance and disappears during dialogs. Check both motion preferences.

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

Check portrait and landscape, refresh, touch particles, menu, downloads, Tools, Tic-Tac-Toe, Beyond Code & Reality and the form layout. Vite preview includes the API. A phone using the plain HTTP Wi-Fi address is outside the permitted loopback and HTTPS origins. The site explains this limitation locally and keeps notes and credentials off that connection. Use the approved HTTPS site for live phone checks. The phone regression suite simulates both origins and clipboard responses without changing the system clipboard.

## Whisper Tree setup

Task 05 final decision — moderated public messages replace private email delivery. No mail service is used. Visitors can sign a note with up to 48 characters or leave the name blank for Anonymous. Messages require 1–500 characters. Both fields become public only after approval. The envelope that falls after a confirmed save is local decoration.

The owner has already verified real Upstash submission, administrator login, approval, persistence and deletion. Preserve the configured .env.local. The setup below is for a fresh installation only.

### Private configuration in PowerShell

1. Create or reuse a dedicated Redis database in the [Upstash console](https://console.upstash.com/). Disable eviction. Use separate test and production stores. Obtain the HTTPS REST endpoint ending in .upstash.io and standard read/write REST token.
2. Choose a unique password of 14–128 characters in a password manager. Run these commands from a private terminal. Input is masked, piped through stdin and never printed by the script. It refuses to overwrite an existing .env.local. If one exists, run the generator from a fresh private directory using the absolute script path, transfer the missing fields privately and secure the extra file.

~~~powershell
Set-Location E:\projects\mmyz
$previous = $OutputEncoding
$pw = Read-Host 'New Whisper Tree administrator password' -AsSecureString
try {
    $OutputEncoding = [Text.UTF8Encoding]::new($false)
    [System.Net.NetworkCredential]::new('', $pw).Password | node scripts/setup-tree.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Secret generation failed' }
} finally {
    $pw.Dispose()
    $OutputEncoding = $previous
}
git check-ignore .env.local
notepad.exe .env.local
~~~

3. In the editor, fill UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Keep the generated RATE_SECRET and ADMIN_SESSION_SECRET (independent 32-byte random values), ADMIN_PASSWORD_HASH (salted scrypt) and SITE_URL (exact canonical HTTPS origin, https://mmyz03.vercel.app for production). Save and close. Keep all secrets private and outside Git, screenshots, logs, chat and VITE_ variables. The site URL is public. Rotating the hash or session secret invalidates existing sessions.
4. Restart the local process with npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort and open http://127.0.0.1:5174/. Missing Redis or rate settings disable tree requests. Missing admin credentials disable administrator access.

### Moderation and hosted verification

- After the intro, press Ctrl+Shift+M or tap the tree illustration beneath The Whisper Tree five times in 2.5 seconds. Sign in. Close preserves the session. Log out revokes it. Sessions expire after 30 minutes. Production cookies require HTTPS, HttpOnly and SameSite Strict. Local HTTP uses a separate loopback cookie.
- Submit a harmless named and unsigned note. Check that both remain private in another browser until approved. Verify the total and pending counts and all four filters. Approve, refresh the second browser and open the envelope to verify name, text and date. Refresh after hiding. Restore returns a hidden note to pending. Approve publishes it again. Delete requires confirmation and permanently removes the record and indexes. Sign out and verify a new login is required.
- Repeat a note within ten minutes to verify duplicate blocking. Inspect the database privately. Records and indexes have no expiry. The tree shows six per page and the dashboard eight. Both use newest submission first. At 500 pending or 5,000 total, submissions stop until moderation frees capacity.
- The API requires exact origin, JSON, a custom header, a 4096-byte maximum body and an empty honeypot. Writes by administrators also require a session-bound CSRF token. Plain text only. Redis tracks HMAC keys for client limits and normalized duplicates without storing raw addresses. Limits are four submission attempts per client per ten minutes, 40 per hour overall and five login attempts per client or 40 overall per 15 minutes. Errors 429, 507 and 502/503 indicate throttling, capacity and service/configuration failure respectively. Check provider availability, quotas and configuration privately.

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
2. Before deploying add all six settings under Settings → Environment Variables for Production. Mark the token, password hash and both secrets sensitive. Keep preview credentials separate. Do not reuse a production database for unrelated previews.
3. Deploy only after approval. Check that the production domain and Whisper SITE_URL match https://mmyz03.vercel.app. Public metadata, robots.txt and sitemap.xml use the public origin in vite.config.js independently of the API configuration. Use the exact production origin to submit notes.
4. Check the homepage, both PDF viewers and their native download controls, share image, favicon, assets and a missing URL. Confirm the missing URL returns HTTP 404 and the designed 404.html. Verify CSP, referrer policy, permissions policy, frame denial, nosniff and PDF noindex headers. Verify the [Vercel client address header](https://vercel.com/docs/headers/request-headers) is available. Repeat the two-browser storage and moderation checks below the setup steps. Monitor provider errors and run mobile Lighthouse again.

## Work

Both Work links lead to #projects. The eight names alternate across one list. Choose any name to open one full-screen project with independent scrolling. Close, Escape or browser Back restores the previous focus and position. Forward can reopen the view within the same document. No additional server routes are required. The Chrome showcase suite uses port 4192, intercepts tree requests and saves screenshots under checks/.

Edit the ordered names in src/data.ts and matching project entries in src/work.ts. Keep the existing name-based anchors for Tools. src/SelectedWork.tsx owns history and the native dialog. src/Showcase.tsx lazily loads the content and graphics. Only add verified links, features and contributions.

The assessment, collection and FixIt captures come from existing local interfaces. The FixIt dashboard contains sample data. LORE shows the public demo, and billing.webp shows the voice-entry area of the repository frontend. The owner supplied the BLACKOUT concept art, HisabKitab waveform, facial recognition illustration and PosBytz reference image. HisabKitab retains its original billing capture first. The public Restaurant Management source verifies the Django workflows but gives no specific individual assignment for Mayiz.

## Maintenance

The approved social card is public/mayiz-social-landscape.png (1200 × 630). Retain mayiz-portrait-gold.jpg for cached links. Use a new filename for future artwork and update both image tags in index.html. Keep the 32px and 180px PNG icons in sync with public/mayiz-m.svg.

Content lives in src/data.ts and SEO metadata in index.html. Keep the masked WebP files aligned with public/silhouette.svg. Replace the research PDF and paper.webp together. Use a reviewed public résumé without a private phone number. heart.webp and aura.webp are authentic local captures. Project visual metadata lives in src/work.ts. The four supplied images use lossless WebP in public/ with 768px variants for the three larger files. The system cursor and magnetic buttons are independent of particle input.

### Visual regression checks

After npm run build, run node tests/visual.js with local Chrome and port 4193 available. The suite intercepts Whisper requests, saves desktop, tablet and phone PNGs under checks/ and compares still, moving and offscreen petal frames. Use tests/work.js for static image and project link checks and tests/refinements.js for responsive alignment.

The site inherits Times New Roman, Times, serif with regular weights and responsive spacing. Keep project screenshots unlinked at full brightness and team attribution in the overview. Experience identifies independent web work separately. The decorative Contact canvases in src/ContactTree.tsx echo the Whisper Tree without accessing messages. The footer has no copyright.

### Section navigation

At desktop widths the hero header shows About, Work, Research, Tools, The Fun Side, Whisper Tree, Contact and Résumé. Below 980px the menu button is always available. Experience remains available through Menu. Activating Hey there! replays the hand wave without changing the scroll position or URL. The arrow returns to the hero through “Back to the Beginning” without replaying the entrance. The desktop links merge into the floating menu when the hero leaves view. The curtain centers a dot and title for 800 ms between two 200 ms fades. Movement is instant under full cover, or immediate without a curtain for reduced motion. Project dialogs retain separate history and transitions. After building, node tests/sections.js uses Chrome on port 4196 with simulated Whisper responses. It captures navigation, unnumbered sections and sampled transition frames under checks/task21-*. Run node tests/reload.js on port 4197 for section reloads, greeting timing, focus and independent menu motion. See checks/task22-* for captures. Run node tests/journey.js to verify nested dialog and backdrop transitions, gallery and poster widths, scroll restoration and viewport scale.

### Beyond Code & Reality

The Beyond Code & Reality card in The Fun Side loads a separate full-screen collection when opened. The three shelves use owner-confirmed data and calculate their own counts. See GAMES.md for display order, public gaming profiles and artwork permissions. Gaming IDs use the Clipboard API on HTTPS and localhost. If unavailable, the button tries to copy the selected ID within the modal. Browser restrictions can require manual selection. Recommend a Game uses #tree and the existing moderated form. Run node tests/journey.js against the production build on port 4194. It intercepts all Whisper requests.

The owner supplied the gaming setup (upload 73466a25). Both dashboard and banner use the same lossless 1671 × 941 WebP in public/journey.webp. The gallery groups are Current Rotation, Where It All Began (Pokémon) and Past Adventures. The dashboard keeps its original subtitle.

#### Updating the archive

1. Edit playing or completedGames in src/games.ts in display order. Include the earliest full release year, genre, status and a short original summary. Keep a special achievement separate from campaign completion.
2. For Pokémon, update indexByRegion and the matching title key in src/Regions.tsx. TypeScript checks the edition metadata. Only the small title index is shared with the main gallery to derive totals. Descriptions, generation, platform and region UI load on selection.
3. For a permitted image, store a proportionally scaled WebP under public/games, add art.file and any known art.credit, and record source URL, authorization, notices and bytes in GAMES.md. Leave art absent when permission is unclear. Do not generate replacements. The same local file appears in the card and detail. Keep case-sensitive paths intact.
4. Update the expected titles, counts and image checks in tests/journey.js. Build and run the test. Confirm focus and scroll restoration after Back, Forward and Escape, plus navigation to the existing Whisper Tree. The archive uses no persistence or new API.

## Task 16 — Supplied artwork

GAMES.md maps 52 supplied WebPs to all 53 entries. Keep artwork optional and use the same file in gallery and details. Credit only known sources.

## Interaction checks

After building, run node tests/work.js to check the destinations and styling of all eight project showcases. Run node tests/browser.js for research and game links, Whisper Tree focus and submit button colors. Run node tests/reload.js for independent motion of the floating controls, node tests/refinements.js for small-screen clearance and node tests/sections.js for the return curtain.

## Task 24 — Experience bookshelf and layout stability

Under Experience, select a cover to read its entries. Turn pages with the controls, horizontal swipes or Left and Right. On phones, tap the right half or swipe left to advance. Tap the left half or swipe right to go back. Close with Escape, the × button or the dimmed background. After npm run build, run node tests/books.js for desktop, touch and reduced-motion checks and node tests/sections.js for navigation and scrollbar stability.

## Task 25 — Book spines and opening motion

Select a vertical book spine to start reading immediately. The number between the arrows identifies the current spread. Narrow screens display one page at a time.

## Task 26 — Interaction and visual refinements

Click or tap the right side of the open book to advance and the left side to go back. Swipe or use the arrow controls as before. In Tools, choose a category for its related project or expand View all tools for the full list.

## Task 27 — Tic-Tac-Toe

Under The Fun Side choose Two players or AI at Easy, Medium or Bihar (Impossible). X starts. Use Tab and Enter or Space, click, or tap to play. Restart clears the board. Run node tests/board.js after the production build to check gameplay and responsive layouts.

## Task 28 — Layout and touch feedback

After npm run build, run node tests/touch.js with Chrome installed. It measures game spacing, exercises touch feedback and scrolling, and saves full-section captures in checks/. Whisper requests use local fixtures.

## Final local QA

Run the production build before the browser suites. Run the suites individually so concurrent Chrome sessions do not distort animation or performance measurements. The touch test checks offscreen animation state and waits for inertial scrolling to finish before tapping the floating controls.

For a comparable Lighthouse check, use a fresh Chrome profile, a local production preview with the Whisper endpoint intercepted, and three mobile navigation runs. Report the median separately from desktop. The Vite HTML transform inlines entry CSS under 32 KiB. Check for a blocking entry stylesheet or repeated silhouette requests if the initial payload grows.

Before public release, review the artwork permission note in [GAMES.md](GAMES.md) and the publication and hosting steps above. Local browser and simulated storage checks cannot verify production environment settings or hosted persistence.
