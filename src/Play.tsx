import { useState, useEffect, useRef } from "react";
import { createGameState, makeMove } from "./game";
import { getBestMove } from "./ai";
function Board() {
  const [mode, setMode] = useState("medium");
  const [game, set] = useState(() => createGameState("pve"));
  const ai =
    mode !== "pvp" &&
    game.currentTurn === "O" &&
    game.gameStatus === "in_progress";
  function restart(next = mode) {
    setMode(next);
    set(createGameState(next === "pvp" ? "pvp" : "pve"));
  }
  function play(i: number) {
    const copy = structuredClone(game);
    if (makeMove(copy, i).success) set(copy);
  }
  useEffect(() => {
    if (ai) {
      const id = setTimeout(() => {
        const move = getBestMove(
          game.board,
          "O",
          "X",
          mode as "easy" | "medium" | "bihar",
        );
        if (move !== null) play(move);
      }, 340);
      return () => clearTimeout(id);
    }
  }, [game, ai, mode]);
  return (
    <div>
      <h3>Tic-Tac-Toe AI</h3>
      <div className="tools">
        <select
          aria-label="Game mode"
          value={mode}
          onChange={(e) => restart(e.target.value)}
        >
          <option value="pvp">Two players</option>
          <option value="easy">AI · Easy</option>
          <option value="medium">AI · Medium</option>
          <option value="bihar">AI · Bihar (Impossible)</option>
        </select>
        <button onClick={() => restart()}>Restart ↻</button>
      </div>
      <div className="board">
        {game.board.map((v: string | null, i: number) => (
          <button
            key={i}
            aria-label={"Square " + (i + 1) + " " + (v || "empty")}
            disabled={!!v || ai || game.gameStatus !== "in_progress"}
            className={
              (game.winningCombination as number[] | null)?.includes(i)
                ? "win"
                : ""
            }
            onClick={() => play(i)}
          >
            {v}
          </button>
        ))}
      </div>
      <p role="status">
        {game.winner
          ? game.winner + " wins"
          : game.gameStatus === "draw"
            ? "Draw"
            : ai
              ? "AI is thinking…"
              : game.currentTurn + " to play"}
      </p>
      <div className="actions">
        <a
          href="https://github.com/Mmyz03/tic-tac-toe-ai"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub ↗
        </a>
        <a
          target="_blank"
          rel="noopener noreferrer"
          href="https://ttt-ai-ten.vercel.app/"
        >
          Original game ↗
        </a>
      </div>
    </div>
  );
}
type Body = { x: number; y: number; vx: number; vy: number };
function Gravity() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const [paused, pause] = useState(reduced),
    [gravity, setG] = useState(1),
    [speed, setSpeed] = useState(1),
    [reset, setReset] = useState(0);
  const syncAnimation = useRef(() => {});
  const config = useRef({ paused, gravity, speed });
  useEffect(() => {
    config.current = { paused, gravity, speed };
    syncAnimation.current();
  }, [paused, gravity, speed]);
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d");
    if (!ctx) return;
    const bodies: Body[] = [];
    function add(x: number, y: number) {
      const r = Math.max(12, Math.hypot(x, y)),
        v =
          Math.sqrt((52000 * config.current.gravity) / r) *
          (0.72 + Math.random() * 0.38);
      if (bodies.length >= 320) bodies.shift();
      bodies.push({ x, y, vx: (-y * v) / r, vy: (x * v) / r });
    }
    for (let i = 0; i < 145; i++) {
      const a = i * 2.4,
        r = 28 + Math.random() * 132;
      add(Math.cos(a) * r, Math.sin(a) * r);
    }
    function pointer(e: PointerEvent) {
      const b = c.getBoundingClientRect();
      for (let i = 0; i < 9; i++)
        add(
          ((e.clientX - b.left) * 600) / b.width - 300 + Math.random() * 8,
          ((e.clientY - b.top) * 400) / b.height - 200 + Math.random() * 8,
        );
      draw(0);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        add(125, 0);
        draw(0);
      }
    }
    function draw(dt: number) {
      const g = ctx!;
      g.fillStyle = dt ? "rgba(5,8,12,.16)" : "#05080c";
      g.fillRect(0, 0, 600, 400);
      g.fillStyle = "#ffd497";
      g.beginPath();
      g.arc(300, 200, 9, 0, 7);
      g.fill();
      g.fillStyle = "#ddeafa";
      for (const b of bodies) {
        // Softened central force, bounded symplectic substeps.
        for (let i = 0; i < 4; i++) {
          const k =
            (-52000 * config.current.gravity) /
            (b.x * b.x + b.y * b.y + 100) ** 1.5;
          b.vx += (b.x * k * dt) / 4;
          b.vy += (b.y * k * dt) / 4;
          b.x += (b.vx * dt) / 4;
          b.y += (b.vy * dt) / 4;
        }
        if (Math.hypot(b.x, b.y) > 375) {
          b.x = 140;
          b.y = 0;
          b.vx = 0;
          b.vy = 18;
        }
        g.fillRect(300 + b.x, 200 + b.y, 2.6, 2.6);
      }
    }
    let visible = false;
    let frame = 0,
      last = 0;
    function tick(t: number) {
      draw(Math.min(0.04, (t - last) / 1000) * config.current.speed);
      last = t;
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !config.current.paused && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    syncAnimation.current = sync;
    document.addEventListener("visibilitychange", sync);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    draw(0);
    io.observe(c);
    c.addEventListener("pointerdown", pointer);
    c.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      io.disconnect();
      cancelAnimationFrame(frame);
      c.removeEventListener("pointerdown", pointer);
      c.removeEventListener("keydown", key);
    };
  }, [reset]);
  return (
    <div>
      <h3>Gravity Simulator</h3>
      <div className="tools">
        <button onClick={() => pause(!paused)}>
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          onClick={() => {
            setG(1);
            setSpeed(1);
            pause(reduced);
            setReset(reset + 1);
          }}
        >
          Reset ↻
        </button>
      </div>
      <canvas
        aria-label="Orbiting particles. Press Enter to add a particle."
        ref={canvas}
        tabIndex={0}
        width="600"
        height="400"
      />
      <p>Tap the field or press Enter on it to add particles.</p>
      <div className="tools">
        {(["Gravity", "Speed"] as const).map((l, i) => (
          <label key={l}>
            {l} {i ? speed : gravity}×{" "}
            <input
              type="range"
              min=".2"
              max="3"
              step=".1"
              value={i ? speed : gravity}
              onChange={(e) => (i ? setSpeed : setG)(+e.target.value)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
export default function Play() {
  return (
    <div className="games">
      <Board />
      <Gravity />
    </div>
  );
}
