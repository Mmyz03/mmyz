import type { PointerEvent } from "react";

// Only the button under the pointer needs to track mouse movement.
export const magnetic = {
  onPointerMove({
    currentTarget: target,
    pointerType,
    clientX,
    clientY,
  }: PointerEvent<HTMLElement>) {
    if (
      pointerType !== "mouse" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const rect = target.getBoundingClientRect();
    target.style.translate =
      (clientX - rect.left - rect.width / 2) * 0.09 +
      "px " +
      (clientY - rect.top - rect.height / 2) * 0.18 +
      "px";
  },
  onPointerLeave({ currentTarget }: PointerEvent<HTMLElement>) {
    currentTarget.style.translate = "";
  },
};
