import { useEffect, useRef } from "react";

type Petal = {
  x: number;
  y: number;
  size: number;
  phase: number;
  duration: number;
};

// Keep the same branching pattern when the viewport changes.
function canopy(ctx: CanvasRenderingContext2D, w: number, h: number) {
  let seed = 71;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tips: Petal[] = [];
  const narrow = w < 760;
  const scale = Math.min(h / 470, w / 690);
  function branch(
    x: number,
    y: number,
    angle: number,
    length: number,
    r: number,
    depth: number,
  ) {
    const bend = (rand() - 0.5) * 0.63;
    const ex = x + Math.cos(angle + bend) * length;
    const ey = y + Math.sin(angle + bend) * length;
    const cx = x + Math.cos(angle) * length * 0.56;
    const cy = y + Math.sin(angle) * length * 0.56;
    const dx = Math.sin(angle) * r,
      dy = -Math.cos(angle) * r;
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.quadraticCurveTo(cx + dx, cy + dy, ex + dx * 0.67, ey + dy * 0.67);
    ctx.lineTo(ex - dx * 0.67, ey - dy * 0.67);
    ctx.quadraticCurveTo(cx - dx, cy - dy, x - dx, y - dy);
    ctx.fillStyle = depth > 3 ? "#604530" : "#946a43";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.quadraticCurveTo(cx - dx, cy - dy, ex - dx * 0.67, ey - dy * 0.67);
    ctx.strokeStyle = "#e6be8370";
    ctx.lineWidth = Math.max(0.45, r * 0.095);
    ctx.stroke();
    if (depth) {
      const side = rand() < 0.5 ? -1 : 1;
      branch(
        ex,
        ey,
        angle + bend + side * 0.16,
        length * (0.68 + rand() * 0.17),
        r * 0.72,
        depth - 1,
      );
      branch(
        ex,
        ey,
        angle + bend - side * (0.4 + rand() * 0.68),
        length * (0.55 + rand() * 0.27),
        r * 0.53,
        depth - 1,
      );
      return;
    }
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2,
        d = rand() * 22 * scale;
      const size = (1.4 + rand() * 4) * scale;
      ctx.beginPath();
      ctx.ellipse(
        ex + d * Math.cos(a),
        ey + d * Math.sin(a) * 0.7,
        size,
        size * 0.45,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = ["#eab66c80", "#ffe2ad9c", "#c5894955", "#f7dbac54"][
        i % 4
      ];
      ctx.fill();
    }
    if (ex > 0 && ex < w && ey >= 0 && ey < h * 0.7)
      tips.push({
        x: ex,
        y: ey,
        phase: rand(),
        duration: 10 + rand() * 12,
        size: 3 + rand() * 5,
      });
  }
  const x = w * (narrow ? 0.96 : 0.88),
    y = narrow ? h * 0.53 : h * 1.08;
  branch(x, y, -1.92, 175 * scale, 22 * scale, 9);
  branch(x, y, -1.38, 150 * scale, 14 * scale, 8);
  branch(x, y, -2.38, 148 * scale, 11 * scale, 8);
  const count = Math.min(
    tips.length,
    narrow || navigator.hardwareConcurrency <= 4 ? 15 : 34,
  );
  return Array.from(
    { length: count },
    (_, i) => tips[Math.floor((i * tips.length) / count)],
  );
}

export default function ContactTree() {
  const background = useRef<HTMLCanvasElement>(null);
  const foreground = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const tree = background.current!,
      fall = foreground.current!;
    const bark = tree.getContext("2d"),
      ctx = fall.getContext("2d");
    if (!bark || !ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      frame = 0,
      last = 0,
      time = 0,
      w = 0,
      h = 0;
    let petals: Petal[] = [];
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const { x, y, phase, duration, size } of petals) {
        const t = (phase + time / duration) % 1;
        const a = t * 10 + phase * 22;
        ctx.save();
        ctx.translate(x - t * w * 0.13 + Math.sin(a) * 22, y + t * (h - y));
        ctx.rotate(a * 0.7 + Math.sin(a));
        ctx.scale(size, size * (0.22 + Math.abs(Math.sin(a * 1.3)) * 0.78));
        ctx.globalAlpha = (Math.min(1, t * 10, (1 - t) * 5) * size) / 10;
        ctx.fillStyle = phase > 0.5 ? "#ffe6bb" : "#edb66c";
        ctx.beginPath();
        ctx.moveTo(-1, 0);
        ctx.bezierCurveTo(0.2, -0.92, 1.3, -0.58, 0.95, 0.08);
        ctx.quadraticCurveTo(0.55, 0.8, -1, 0);
        ctx.fill();
        ctx.restore();
      }
    };
    function tick(now: number) {
      time += last ? Math.min(64, now - last) / 1000 : 0;
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    }
    const update = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!visible || document.hidden) return;
      if (w !== tree.clientWidth || h !== tree.clientHeight) {
        w = tree.clientWidth;
        h = tree.clientHeight;
        const ratio = Math.min(devicePixelRatio, 1.5);
        for (const canvas of [tree, fall]) {
          canvas.width = Math.round(w * ratio);
          canvas.height = Math.round(h * ratio);
        }
        bark.scale(ratio, ratio);
        ctx.scale(ratio, ratio);
        petals = canopy(bark, w, h);
      }
      draw();
      if (!motion.matches && petals.length) frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const resize = new ResizeObserver(update);
    observer.observe(tree);
    resize.observe(tree);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="canopy" aria-hidden="true">
      <canvas ref={background} />
      <canvas ref={foreground} />
    </div>
  );
}
