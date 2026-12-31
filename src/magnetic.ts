// One delegated listener also covers buttons inside lazy galleries and dialogs.
export function installMagnetism() {
  const motion = matchMedia(
    "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
  );
  const floating = ".menuBtn,.menuClose,.backTop";
  let current: HTMLElement | null = null;
  function reset() {
    if (!current) return;
    current.style.translate = "";
    current.classList.remove("magneticFill");
    current.style.removeProperty("--pull-x");
    current.style.removeProperty("--pull-y");
    current.removeEventListener("pointerleave", reset);
    current.removeEventListener("pointermove", move);
    current = null;
  }
  function track(event: PointerEvent) {
    if (
      event.pointerType !== "mouse" ||
      !motion.matches ||
      !(event.target instanceof Element)
    )
      return;
    const target = event.target.closest<HTMLElement>(
      "a[href],button:enabled,select:enabled,.farewell",
    );
    if (!target || target.matches('.logo,.board button,[aria-disabled="true"]'))
      return;
    if (current !== target) {
      reset();
      current = target;
      current.addEventListener("pointerleave", reset);
      current.addEventListener("pointermove", move);
      if (current.matches(floating)) {
        const rect = target.getBoundingClientRect();
        const angle = Math.atan2(
          event.clientY - rect.top - rect.height / 2,
          event.clientX - rect.left - rect.width / 2,
        );
        target.style.setProperty("--entry-x", 50 + 50 * Math.cos(angle) + "%");
        target.style.setProperty("--entry-y", 50 + 50 * Math.sin(angle) + "%");
        target.classList.add("magneticFill");
      }
      move(event);
    }
  }
  function move(event: PointerEvent) {
    const target = current;
    if (!target || event.pointerType !== "mouse") return;
    const rect = target.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2,
      y = event.clientY - rect.top - rect.height / 2;
    if (target.matches(floating)) {
      target.style.setProperty("--pull-x", x * 0.24 + "px");
      target.style.setProperty("--pull-y", y * 0.24 + "px");
      return;
    }
    const offset = (distance: number) =>
      Math.max(-4, Math.min(4, distance * 0.13)) + "px";
    target.style.translate = offset(x) + " " + offset(y);
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let press: Animation | undefined;
  let touchButton: Element | null = null;

  let origin: PointerEvent | null = null;
  function trackPress(event: PointerEvent) {
    if (
      origin &&
      origin.pointerId === event.pointerId &&
      Math.hypot(
        event.clientX - origin.clientX,
        event.clientY - origin.clientY,
      ) > 10
    )
      clearTouch();
  }
  function touchStart(event: PointerEvent) {
    if (!event.isPrimary) return;
    clearTouch();
    if (
      event.button !== 0 ||
      reduced.matches ||
      !(event.target instanceof Element)
    )
      return;
    origin = event;
    touchButton =
      event.pointerType === "touch" ? event.target.closest(floating) : null;
    const control = event.target.closest(
      "a[href],button:enabled,select:enabled,.farewell,main h2,.paperPreview",
    );
    if (
      !control ||
      (event.pointerType === "mouse" &&
        !control.matches("main h2,.paperPreview")) ||
      touchButton ||
      control.matches('.logo, [aria-disabled="true"], dialog h2')
    )
      return;
    press = control.animate([{ scale: "1" }, { scale: ".976" }], {
      duration: 110,
      easing: "ease-out",
      fill: "forwards",
    });
  }
  function release() {
    origin = null;
    const animation = press;
    if (!animation) return;
    // Even a quick tap reaches the pressed state before easing back.
    animation.finished.then(
      () => {
        if (press !== animation) return;
        const control = (animation.effect as KeyframeEffect).target;
        animation.cancel();
        press = undefined;
        if (!reduced.matches)
          control?.animate([{ scale: ".976" }, { scale: "1" }], {
            duration: 220,
            easing: "ease-out",
          });
      },
      () => {},
    );
  }
  function clearTouch() {
    origin = null;
    touchButton = null;
    press?.cancel();
    press = undefined;
  }
  function tap(event: MouseEvent) {
    const button = touchButton;
    touchButton = null;
    if (!button || !event.detail || event.target !== button || reduced.matches)
      return;
    // The dialog replaces the hamburger with the close control on the same frame.
    const visible = button.matches(".menuBtn")
      ? document.querySelector(".menu[open] .menuClose")
      : button;
    if (!visible) return;
    visible.classList.add("touchFill");
    const disc = visible.querySelector(".magneticDisc")!;
    const pulse = disc
      .getAnimations({ subtree: true })
      .find((a) => a instanceof CSSAnimation && a.animationName === "tapBlue");
    const done = () => visible.classList.remove("touchFill");
    if (!pulse) return done();
    pulse.currentTime = 0;
    pulse.finished.then(done, done);
  }
  document.addEventListener("pointerdown", touchStart, { passive: true });
  document.addEventListener("pointermove", trackPress, { passive: true });
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", clearTouch);
  document.addEventListener("click", tap);
  window.addEventListener("blur", clearTouch);
  reduced.addEventListener("change", clearTouch);
  document.addEventListener("pointerover", track);
  window.addEventListener("blur", reset);
  motion.addEventListener("change", reset);
  return () => {
    reset();
    clearTouch();
    document.removeEventListener("pointerdown", touchStart);
    document.removeEventListener("pointermove", trackPress);
    document.removeEventListener("pointerup", release);
    document.removeEventListener("pointercancel", clearTouch);
    document.removeEventListener("click", tap);
    window.removeEventListener("blur", clearTouch);
    reduced.removeEventListener("change", clearTouch);
    document.removeEventListener("pointerover", track);
    window.removeEventListener("blur", reset);
    motion.removeEventListener("change", reset);
  };
}
