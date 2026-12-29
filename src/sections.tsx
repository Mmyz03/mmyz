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

// The lazy games and tree can change the position of Contact after a jump.
// Follow those changes only until the visitor starts navigating independently.
export function alignSection(target: HTMLElement) {
  const align = () => target.scrollIntoView({ behavior: "instant" });
  align();
  if (
    target.id === "research" &&
    matchMedia("(max-width:760px) and (max-height:520px)").matches
  ) {
    target
      .querySelector("h2")
      ?.scrollIntoView({ behavior: "instant", block: "center" });
  }
  if (target.id !== "contact" && target.id !== "tree") return;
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
  const curtain = document.querySelector<HTMLDialogElement>(".sectionCurtain")!;
  const menu = event.currentTarget.closest("dialog");
  if (curtain.open || menu?.classList.contains("closing")) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const sheet = curtain.querySelector("div")!;
  const title = curtain.querySelector("p")!;
  const events = new AbortController();
  let moved = false;
  function move() {
    if (moved) return;
    menu?.close();
    const hash = "#" + id;
    if (recommendation || id === "top")
      window.history.replaceState(null, "", hash);
    else if (location.hash !== hash) window.history.pushState(null, "", hash);
    alignSection(target!);
    moved = true;
  }
  function finish() {
    if (events.signal.aborted) return;
    events.abort();
    clearTimeout(timeout);
    curtain.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    curtain.close();
    if (moved) target!.focus({ preventScroll: true });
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
