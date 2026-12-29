import type { MouseEvent } from "react";

const sections = {
  about: "About Me",
  projects: "Work",
  research: "Research",
  skills: "Tools",
  experience: "Experience",
  play: "The Fun Side",
  tree: "Whisper Tree",
  contact: "Contact",
  top: "Back to the Beginning",
};
export type Destination = keyof typeof sections;
export function SectionTitle({ section }: { section: Destination }) {
  return sections[section];
}

// Capture the viewport once on departure. The URL may still point to an
// earlier section after manual scrolling.
export function currentSection(): Destination {
  if (scrollY === 0) return "top";
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1)
    return "contact";
  const line = Math.min(100, innerHeight * 0.2);
  return (
    (Array.from(
      document.querySelectorAll<HTMLElement>("main section[id],#experience"),
    )
      .filter((el) => el.getBoundingClientRect().top <= line)
      .at(-1)?.id as Destination) || "top"
  );
}

const positionKey = "portfolio:viewport";
window.addEventListener("pagehide", () => {
  const id = currentSection();
  const offset = -document.getElementById(id)!.getBoundingClientRect().top;
  try {
    sessionStorage.setItem(
      positionKey,
      JSON.stringify({ url: location.href, id, offset }),
    );
  } catch {
    /* Storage can be blocked in private browsing. */
  }
});

function readPosition() {
  const navigation = performance.getEntriesByType("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  if (navigation?.type !== "reload") return;
  window.history.scrollRestoration = "manual";
  window.addEventListener(
    "pageshow",
    () => {
      window.history.scrollRestoration = "auto";
    },
    { once: true },
  );
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(positionKey) ?? "null");
    sessionStorage.removeItem(positionKey);
  } catch {
    /* Fall back to the current fragment. */
  }
  const valid =
    saved?.url === location.href &&
    Number.isFinite(saved.offset) &&
    Object.hasOwn(sections, saved.id);
  const id: Destination = valid ? saved.id : location.hash.slice(1);
  // Prevent the browser's fragment jump from competing with offset restoration.
  if (location.hash)
    window.history.replaceState(
      window.history.state,
      "",
      location.pathname + location.search,
    );
  if (!Object.hasOwn(sections, id) || id === "top") {
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  return { id, offset: valid ? saved.offset : 0 };
}
export const resumePosition = readPosition();

export function restoreSection(position: NonNullable<typeof resumePosition>) {
  const { id, offset } = position;
  const target = document.getElementById(id)!;
  void transition(id, target, () => alignSection(target, offset), offset);
}

function scrollToOffset(target: HTMLElement, offset: number) {
  window.scrollTo({
    top: scrollY + target.getBoundingClientRect().top + offset,
    behavior: "instant",
  });
}

// Realign while lazy content settles, stopping on independent navigation.
export function alignSection(target: HTMLElement, offset?: number) {
  const align = () => {
    if (offset === undefined) target.scrollIntoView({ behavior: "instant" });
    else scrollToOffset(target, offset);
  };
  align();
  if (
    offset === undefined &&
    target.id === "research" &&
    matchMedia("(max-width:760px) and (max-height:520px)").matches
  ) {
    target
      .querySelector("h2")
      ?.scrollIntoView({ behavior: "instant", block: "center" });
  }
  if (
    target.id !== "contact" &&
    target.id !== "tree" &&
    !(offset !== undefined && target.id === "play")
  )
    return;
  const events = new AbortController();
  const resize = new ResizeObserver(align);
  resize.observe(target.closest("main")!);
  const stop = () => {
    resize.disconnect();
    events.abort();
    clearTimeout(timer);
  };
  const timer = setTimeout(stop, 4500);
  for (const type of [
    "pointerdown",
    "wheel",
    "touchstart",
    "keydown",
    "popstate",
    "hashchange",
    "pagehide",
  ])
    window.addEventListener(type, stop, {
      signal: events.signal,
      passive: true,
    });
}

export async function navigateSection(
  event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
  id: Destination,
) {
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  )
    return;
  const target = document.getElementById(id);

  const recommendation =
    id === "tree" && event.currentTarget.closest(".journeyDialog");
  if (!target) return;
  event.preventDefault();
  const menu = event.currentTarget.closest("dialog");
  if (menu?.classList.contains("closing")) return;
  return transition(id, target, () => {
    menu?.close();
    const hash = "#" + id;
    if (recommendation || id === "top")
      window.history.replaceState(null, "", hash);
    else if (location.hash !== hash) window.history.pushState(null, "", hash);
    alignSection(target);
  });
}
async function transition(
  id: Destination,
  target: HTMLElement,
  action: () => void,
  restoredOffset?: number,
) {
  const curtain = document.querySelector<HTMLDialogElement>(".sectionCurtain")!;
  if (curtain.open) return;
  const motion = matchMedia("(prefers-reduced-motion:reduce)");
  const sheet = curtain.querySelector("div")!;
  const title = curtain.querySelector("p")!;
  const events = new AbortController();
  let moved = false;
  function move() {
    if (moved) return;
    action();
    moved = true;
  }
  function finish() {
    if (events.signal.aborted) return;
    events.abort();
    clearTimeout(timeout);
    curtain.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    curtain.close();
    if (moved) {
      target.focus({ preventScroll: true });
      // Unlocking the root scrollbar can clamp scrollY at the bottom of the page.
      if (restoredOffset !== undefined) scrollToOffset(target, restoredOffset);
    }
  }
  const timeout = setTimeout(finish, 5000);
  const options = { signal: events.signal };
  try {
    if (motion.matches || !sheet.animate) {
      move();
      return;
    }
    title.textContent = id === "about" ? "About" : sections[id];
    curtain.showModal();
    curtain.addEventListener("cancel", finish, options);
    window.addEventListener("popstate", finish, { ...options, capture: true });
    window.addEventListener("pagehide", finish, options);
    motion.addEventListener(
      "change",
      () => {
        move();
        finish();
      },
      options,
    );
    if (restoredOffset === undefined)
      await sheet.animate(
        [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
        {
          duration: 560,
          easing: "cubic-bezier(.6,0,.3,1)",
          fill: "both",
        },
      ).finished;
    if (events.signal.aborted) return;
    move();
    const fade = 200,
      hold = 800,
      duration = 2 * fade + hold;
    await title.animate(
      [
        { opacity: 0, transform: "translateY(8px)", easing: "ease-out" },
        { opacity: 1, transform: "none", offset: fade / duration },
        {
          opacity: 1,
          transform: "none",
          offset: (fade + hold) / duration,
          easing: "ease-in",
        },
        { opacity: 0, transform: "translateY(-6px)" },
      ],
      { duration, fill: "both" },
    ).finished;
    if (events.signal.aborted) return;
    await sheet.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
      {
        duration: 600,
        easing: "cubic-bezier(.6,0,.3,1)",
        fill: "both",
      },
    ).finished;
  } catch {
    if (!events.signal.aborted) move();
  } finally {
    finish();
  }
}
