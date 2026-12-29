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
    const target = event.target.closest<HTMLElement>("a[href],button:enabled");
    if (
      !target ||
      target.matches(".volume,.gameChoice,.journeyCard,.board button")
    )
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
        move(event);
        target.classList.add("magneticFill");
      }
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
  document.addEventListener("pointerover", track);
  window.addEventListener("blur", reset);
  motion.addEventListener("change", reset);
  return () => {
    reset();
    document.removeEventListener("pointerover", track);
    window.removeEventListener("blur", reset);
    motion.removeEventListener("change", reset);
  };
}
