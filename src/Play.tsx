import Journey from "./Journey";
import { useState, useEffect } from "react";
import { createGameState, makeMove } from "./game";
import { getBestMove } from "./ai";
import "./board.css";

type Round = ReturnType<typeof createGameState>;

function Piece({ mark }: { mark: string }) {
  const paths =
    mark === "X"
      ? ["M24 24L76 76", "M76 24L24 76"]
      : ["M50 18a32 32 0 1 1 0 64a32 32 0 1 1 0 -64"];
  return (
    <svg
      viewBox="0 0 100 100"
      className={"piece piece" + mark}
      aria-hidden="true"
    >
      {paths.map((d) => (
        <g key={d}>
          <path
            d={d}
            pathLength="1"
            strokeWidth="17"
            stroke="var(--edge)"
            transform="translate(0 4)"
          />
          <path d={d} pathLength="1" strokeWidth="17" stroke="var(--rim)" />
          <path
            d={d}
            pathLength="1"
            strokeWidth="14"
            stroke={"url(#inlay" + mark + ")"}
          />
        </g>
      ))}
    </svg>
  );
}
function WinningLine({ cells }: { cells: number[] }) {
  const [first, , last] = cells;
  const dx = Math.sign((last % 3) - (first % 3)),
    dy = Math.sign(Math.floor(last / 3) - Math.floor(first / 3));
  return (
    <svg className="winRule" viewBox="0 0 300 300" aria-hidden="true">
      <line
        pathLength="1"
        x1={(first % 3) * 100 + 50 - dx * 38}
        y1={Math.floor(first / 3) * 100 + 50 - dy * 38}
        x2={(last % 3) * 100 + 50 + dx * 38}
        y2={Math.floor(last / 3) * 100 + 50 + dy * 38}
      />
    </svg>
  );
}
function Board() {
  const [mode, setMode] = useState("medium");
  const [game, set] = useState(() => createGameState("pve"));
  const ai =
    mode !== "pvp" &&
    game.currentTurn === "O" &&
    game.gameStatus === "in_progress";
  const [round, setRound] = useState(0);
  const [outgoing, setOutgoing] = useState<Round | null>(null);
  const message = game.winner
    ? mode === "pvp"
      ? game.winner + " wins"
      : game.winner === "X"
        ? "You win"
        : "AI wins"
    : game.gameStatus === "draw"
      ? "Draw"
      : ai
        ? "AI is thinking"
        : game.currentTurn + " to play";
  function restart(next = mode) {
    setOutgoing(
      matchMedia("(prefers-reduced-motion:reduce)").matches ? null : game,
    );
    setRound((n) => n + 1);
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
    <div className="ticTacToe">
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
        <button onClick={() => restart()}>
          Restart{" "}
          <span
            key={round}
            className={round ? "spinning" : ""}
            aria-hidden="true"
          >
            ↻
          </span>
        </button>
      </div>
      <div className="board" role="group" aria-label="Tic-Tac-Toe board">
        <svg aria-hidden="true" width="0" height="0" className="finishes">
          <defs>
            <linearGradient id="inlayX" x2="0.32" y2="1">
              <stop stopColor="#fff1be" />
              <stop offset=".3" stopColor="#d7a458" />
              <stop offset=".54" stopColor="#ffdf99" />
              <stop offset="1" stopColor="#ae7133" />
            </linearGradient>
            <linearGradient id="inlayO" x2=".32" y2="1">
              <stop stopColor="#fffefa" />
              <stop offset=".58" stopColor="#f6eedb" />
              <stop offset="1" stopColor="#c5ab8a" />
            </linearGradient>
          </defs>
        </svg>
        <div className="squares">
          {game.board.map((v, i) => (
            <button
              key={i}
              aria-label={"Square " + (i + 1) + " " + (v || "empty")}
              disabled={!!v || ai || game.gameStatus !== "in_progress"}
              className={game.winningCombination?.includes(i) ? "win" : ""}
              onClick={() => play(i)}
            >
              {v ? (
                <span className="played">
                  <Piece mark={v} />
                </span>
              ) : (
                <span className="preview">
                  <Piece mark={game.currentTurn} />
                </span>
              )}
            </button>
          ))}
          {game.winningCombination && (
            <WinningLine cells={game.winningCombination} />
          )}
        </div>
        {outgoing && (
          <div
            key={round}
            className="squares clearing"
            aria-hidden="true"
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) setOutgoing(null);
            }}
          >
            {outgoing.board.map((v, i) => (
              <span key={i}>{v && <Piece mark={v} />}</span>
            ))}
            {outgoing.winningCombination && (
              <WinningLine cells={outgoing.winningCombination} />
            )}
          </div>
        )}
      </div>
      <p role="status" aria-atomic="true">
        <span
          key={message + round}
          className={
            ai
              ? "thinking"
              : game.gameStatus === "in_progress"
                ? "turn"
                : "result"
          }
        >
          {message}
          {ai && <i aria-hidden="true" />}
        </span>
      </p>
      <div className="actions">
        <a
          className="pill"
          href="https://github.com/Mmyz03/tic-tac-toe-ai"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        <a
          className="pill"
          target="_blank"
          rel="noopener noreferrer"
          href="https://ttt-ai-ten.vercel.app/"
        >
          Original game
        </a>
      </div>
    </div>
  );
}
export default function Play() {
  return (
    <div className="games">
      <Board />
      <Journey />
    </div>
  );
}
