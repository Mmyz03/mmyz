import Journey from "./Journey";
import { useState, useEffect } from "react";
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
