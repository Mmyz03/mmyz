# mmyz visual system

## Task 02 — unified hero

The previous separate full-screen portrait and silver particle field are superseded. A single 100dvh hero at #top contains the entire introduction. The original WebP portrait uses public/silhouette.svg as an alpha mask. Keep its 1024 × 1536 coordinate system aligned to the supplied illustration if changing image sources. The face is untouched. The illustrated portrait is framed from head to waist. The mask fades the suit from y=492 to y=697 so the live particles show through the lower edge. The portrait sits above a transparent, interactive gold point cloud against warm charcoal (#141313) and bronze (#76543e). The lower edge blends to the About Me background (#101112).

Use Times New Roman, Times, serif in ivory (#fffaf1) with a sand second line (#eed4b4). On wide screens the introduction aligns with the left navigation edge beside the portrait. On portrait screens center the face above the text and darken the lower jacket for contrast. Keep only the greeting, name, designation and navigation. Omit the hero scroll indicator.

Task 22 uses Hello for 500 ms, followed by السلام عليكم, नमस्कार, Hola, Olá, Bonjour, Ciao and Hallo for 120 ms each. Preserve the 1.34 s sequence, section-aware reloads and keyboard focus on interactive controls. Reveal as soon as the photo, mask, fonts and first particle frame or fallback are ready. Task 21 supersedes Task 03’s unconditional return to the hero. Fresh visits and hero reloads play eight greetings. On a section reload, restore the visible section and offset beneath its dotted curtain, including after manual scrolling. Keep the 800 ms hold, Escape and the reduced-motion bypass. Omit Welcome and the Skip Intro button. Render one point cloud with a cap of 85,000 points or 28,000 on low-core devices. Cap DPR at 1.7 or 1.35 on narrow screens. Pause behind greetings, outside the viewport and in hidden tabs. Use a still frame for reduced motion. Pointer influence recedes after 460ms.

## Portfolio below the hero

The opening About Me sentence is “I’m Mayiz, a computer science undergraduate specializing in data science, based in Bhatkal, Karnataka, India.”

Carbon ink (#101112), warm beige sections and off-white pills (#f3f2ed) and amber notes. 8px rhythm, 6.5vw gutters and 1440px maximum content. Native scrolling, one-shot upward reveals and static reduced motion. Selected Work alternates typographic project buttons across the same radial beige gradient used by Experience and Whisper Tree. Reserve imagery and supporting text for the full-screen view. The research preview is the actual first page. Connected orbital skills become compact on narrow screens. Stack split layouts below tablet widths. Keep focus visible and text outside canvases. Preserve the procedural SVG tree, native menu focus, Escape support, skip link, keyboard-accessible games and textual skills index.

## Task 04 — pointer behavior

Use the native system cursor throughout. No cursor follower or ring. Preserve the browser pointer on links and buttons and the canvas crosshair. Scope magnetic movement to the hovered link or button on mouse input with motion enabled. Gold WebGL displacement uses independent local pointer and touch listeners.

## Task 05 — public Whisper Tree

Moderated public notes replace private delivery. Preserve the warm radial background, SVG canopy, hanging notes and typography. On confirmed save, a folded gold envelope drifts down with rotation and settles by the roots. Show up to six approved envelopes per page beneath the tree. Use charcoal dialogs with champagne controls, visible focus and native Escape. Keep reduced motion static. Hide the moderation shortcut from ordinary navigation.

## Task 06 — fixed navigation, research and footer

Keep the greeting and navigation on the original hero grid. At scroll, use a 56px fixed bar with translucent charcoal and 14px blur. Native dialogs sit above the bar. Preserve the mobile menu and omit scroll progress indicators. Maintain clearance for section anchors.

The first-page preview rests at −4°. Mouse movement adds a 1.06 scale and gentle perspective with a 320ms return. Keep touch and reduced motion static. Keep one plain View Research Paper action.

Align “bbye-until next time” right at 15–17px and weight 400. Omit copyright and reserve clearance for the floating arrow. Keep all four profile links in Contact. Keep all other branding intact.

## Task 07 — PDF viewing and Contact

View Research Paper, the header and menu Résumé links and the Contact View Résumé button open the existing files in new tabs. Leave downloads to the browser PDF viewer. Preserve the magnetic hover in Contact and leave About Me text-only.

In Contact, align GitHub, LinkedIn, Instagram, Discord and View Résumé in that order. Wrap between actions on narrow screens. Instagram and Discord appear only here with the same plain text treatment as GitHub. Discord links directly to the profile and replaces the clipboard interface.

## Task 08 — navigation states

Retain the hero greeting and wave while the hero is even partially onscreen. Fade out the entire greeting at the hero boundary and preserve its space so the right-side links remain fixed. Use a 50px charcoal circle with a fine champagne border and upward arrow near the bottom-right safe area. Fade it in with the compact navigation, hide it at the top and while a dialog is open. Keep game and form controls clear of the touch target. Reduced motion uses immediate state changes.

## Task 09 — Selected Work

One sequence replaces the two tiers. I-HEART, BLACKOUT, LORE and Smart Attendance align left. Maison Aura, HisabKitab, FixIt and Restaurant Management align right in the intervening positions. Keep only the eight names and inward-placed diagonal arrows beneath the heading. Reveal each from its own side and wrap long names naturally within the gutters.

An opaque charcoal project view slides up, reveals the title, then the introduction and visual. Keep a sticky index and Close action above the independent reading area. Images retain their proportions and stay static at full brightness, without hover effects or links. Identify the hospital corridor, waveform and face matching visuals as illustrative. Credit the restaurant reference image to PosBytz. Stack supporting content on phones. Return to the same button and scroll position on close. Disable motion when requested.

## Task 10 — scale and closing scene

Use regular weight and natural letter spacing. At desktop widths, aim for 44–64px names, 24–32px designations, 32–44px section headings, 30–44px alternating buttons, 36–48px project titles and 17–19px prose. Align text, captions, controls and records with the shared gutters. Keep verified team context in project prose without a role block. Label web development as independent personal projects.

The Whisper Tree returns as a quiet silhouette on charcoal in Contact. Branches frame the right on wide screens and the upper area on phones. Gold and cream petals drift from branch tips, rotate and fade. Draw the canopy once per size, limit pixel density and animate only the foreground when visible and motion is enabled.

## Task 12 — Tools and résumé navigation

Place Tools after Research in the fixed right-aligned links and right-side panel. Match the constellation heading. Keep a single row with fluid gaps at 980px and above and the existing menu-only navigation at smaller widths. Give #skills 20px of scroll margin in addition to section padding for the 56px bar.

## Task 19 — Section navigation

Use unnumbered headings and curtains. Ease the sheet in over 560 ms. Fade the title in for 200 ms, hold at full opacity for 800 ms, then fade out for 200 ms. Ease the sheet out over 600 ms. Change destinations only under full cover. Reserve the actual scrollbar width while locked. Reduced motion bypasses the sheet.

## Task 14 — My Gaming Journey

The Playground pairs Tic-Tac-Toe with a compact, rounded panorama. Stack them at phone widths. Keep the samurai, luminous tree, rider and city car visible together. Place the serif title and invitation against the dark foreground. Hover gently enlarges the landscape and lifts the arrow. The full-screen dialog uses the existing showcase bar and motion. The gallery uses local portrait covers with a restrained Completed label and derived total. Keep the empty state honest. The recommendation action reveals the existing Whisper Tree through the shared curtain.

## Task 15 — Gallery and regional view

Use unnumbered headings with computed counts and a two-column phone grid. Show the full publisher image where available. For missing artwork use numbered text entries with year and genre or platform. Preserve the dimensions of the dashboard. Details open in a compact native dialog with a sticky Close control. Pokémon opens a separate scrollable dialog with a personal introduction, nine subtly tinted headings and an always available Back button. Do not imply separate completions for paired editions. Keep reduced-motion navigation immediate.

## Task 16 — Supplied artwork

The gallery uses square frames with object-fit contain to align icons and covers while preserving logos and original proportions. Use the full combined illustration for both Sinnoh remakes.

## Task 17 — Gaming collection

Keep the four active covers in one desktop row and two columns on smaller screens. Use a compact profile with a copy icon and inline status, a champagne accent for the historical PUBG Mobile rank and italics for the Getting Over It note. Give the single Pokémon card a horizontal image and caption. Center the play and recommendation invitations in sequence.

## Task 18 — Beyond Code & Reality

Use the full gaming setup in the dashboard button and collection banner. Pulse the controller and monitor light gently. Limit pointer movement to lighting and dust. Keep the plants and desk still. Game cards show titles without status labels. Regional cards retain platform and year.

The Fun Side gives the dashboard 64% of the laptop grid when the board has room and the full content width on phones. Keep the original setup proportions, lighting and dust. Contact opens with “Let's work together.”

## Task 20 — Navigation and interactions

Center the champagne dot and curtain title as one group. Use a 63px circular menu control 34px from the top. The desktop links fade and converge on its center over 550 ms and reverse as the hero returns. The charcoal panel enters over 580 ms and exits over 480 ms. Each successive link starts 32 ms later. The two icon strokes rotate over 420 ms. The panel takes 38% of desktop width and uses a scrollable list on short screens. A dot marks the current destination and follows hover or keyboard focus. Keep ordinary link movement within 4px per axis. Social links are plain text and the rounded View Résumé and Send Whisper buttons retain their contrasting fills.

## Task 22 — Motion details

Keep the floating control dark with a white icon at rest. On mouse entry, expand a blue circle from the entry edge. The disc follows 24% of the pointer offset and the icon travels 65% farther. Keep touch and reduced-motion controls still. Use an 18px slide and 400 ms fade for game details and the Pokémon collection, fading the backdrop in sync. Programmatic destination focus stays on sections without a decorative ring. Retain visible keyboard focus on controls.

## Task 23 — Link and form interactions

Project, game, research and social actions keep their typography and ease back over 320 ms on mouse exit. The return arrow shares the menu’s directional blue fill and two-axis movement. Reserve 6px beyond its resting edge for nearby controls. Retain the public Whisper Tree form’s fine rules and add a warm brown inset focus outline to the active field. The rounded submit button stays black with white text during magnetic movement, press and submission.

## Task 24 — Experience bookshelf and layout stability

Experience uses four embossed hardcovers on walnut shelves. Forest, burgundy, navy and brown covers pair gilt rules with line emblems. Open from the selected cover into a dimmed, cream spread. Single pages replace spreads at 720px and below. Keep the page stack scrollable on short displays. Reserve the root gutter through dialog transitions and let only the curtain extend across the track.

## Task 25 — Book spines and opening motion

Task 25 supersedes the front-facing covers. Four closely spaced leather spines vary in height and thickness on one walnut shelf. Gold rules cross the raised bands. Move the selected spine and front board around a shared hinge, then swing the cover open. Reverse that motion on close. Center the title on the first left page opposite the first entry. At 720px and below, put the title above the first entry on a single page.

## Task 26 — Interaction and visual refinements

Use the résumé pill for research, Tic-Tac-Toe and project actions. Keep the fill off-white through hover and press. The book turns from the outer edge across the binding in 580 ms. Show a small fold on hover where a turn is available. The constellation rotates gently with a 640 ms entrance and staggered tool names. The tool list expands and collapses in 400 ms.

## Task 27 — Tic-Tac-Toe

The board has a walnut rim, fine brass inlay, recessed squares, champagne-gold crosses and ivory rings. Each mark draws along its own path and settles. Use one line and one synchronized celebration for a win. Motion is finite, with immediate positions and results for reduced motion.

## Task 28 — Layout and touch feedback

The Fun Side uses a 60–80px desktop gap, a proportional tablet gap and 56–72px between stacked games. Align the game controls with the board edges and center its title, turn status and actions. Reserve space for the fixed arrow. Main headings press to 97.6% on touch. Floating controls pulse once in the desktop blue, then return to charcoal.

## Task 29 — Mobile game alignment

At 760px and below, center the game and Beyond Code & Reality independently in the same column. Keep equal space on both sides of the playable grid for the floating arrow. Align the selector and Restart on one row, with the two external actions together below the status. Preserve the 56–72px dashboard gap.

## Task 31 — Greeting, book turns and gaming card

Keep the greeting text still. Activating the button replays two waves of the hand without navigation. In single-page mode the outgoing sheet pivots around its left edge to advance and its right edge to return. The page beneath stays fixed throughout the 580ms turn. Center both lines under the gaming setup with equal horizontal padding.

## Task 32 — Interaction and loading checks

Keep hover treatments on fine, hover-capable pointers. Keyboard focus uses champagne on charcoal and brown on beige, including the darker showcase inside the Work section. Keep the Tools orbit and Whisper Tree sway paused outside the viewport. Preserve reduced motion and the existing one-time reveals.

Keep the silhouette preload, image decode and CSS mask in the same anonymous request mode. The research preview uses a 400px derivative where appropriate and keeps the full 743px source for larger displays. The PDF remains independent of the preview.

## Task 33 — Android interaction refinements

Keep the portrait and hero measured against the small viewport height so browser chrome changes leave framing intact. Native tap rectangles are transparent. Touch presses compress controls, cancel on movement and preserve text selection in prose and fields. Floating buttons retain their blue pulse. The centered farewell keeps its original wording and has no destination.

The Tools disclosure measures each transition once and reverses from the current height. Book navigation goes back to the shelf from the first page and stops at the last. Keep keyboard and swipe directions aligned with taps. The native mode select uses an animated picker where the browser supports base-select and keeps the platform picker elsewhere.

## Task 34 — Desktop and phone interactions

Keep the eight semantic section headings stationary on hover. Mouse and touch presses compress them briefly without activating anything. The five-tap moderation shortcut lives on the tree illustration. Keep gaming covers, book spines and the dashboard magnetic on fine pointers. Keep the board grid and greeting stationary.

Opening Tools reserves the final space once. A single clip and fade reveals the list while visible sections below move by the same distance. During collapse, keep that space until the animation finishes. Reverse the active animations for a second tap. Pause the orbit dash animation during the reveal and restore it at rest. Reduced motion uses the end layout immediately.
