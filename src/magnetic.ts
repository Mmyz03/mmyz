// One delegated listener also covers buttons inside lazy galleries and dialogs.
export function installMagnetism() {
  const motion = matchMedia(
    "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
  );
  let current: HTMLElement | null = null;
  function reset() {
    if (!current) return;
    current.style.translate = "";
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
    if (!target || target.matches(".gameChoice,.journeyCard,.board button"))
      return;
    if (current !== target) {
      reset();
      current = target;
      current.addEventListener("pointerleave", reset);
      current.addEventListener("pointermove", move);
    }
  }
  function move(event: PointerEvent) {
    const target = current;
    if (!target || event.pointerType !== "mouse") return;
    const rect = target.getBoundingClientRect();
    const offset = (distance: number) =>
      Math.max(-4, Math.min(4, distance * 0.13)) + "px";
    target.style.translate =
      offset(event.clientX - rect.left - rect.width / 2) +
      " " +
      offset(event.clientY - rect.top - rect.height / 2);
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
