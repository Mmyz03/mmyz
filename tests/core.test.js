import test from "node:test";
import assert from "node:assert/strict";

import { makeMove, createGameState } from "../src/game.js";
import { getBestMove } from "../src/ai.js";
test("game wins, illegal moves, draw and minimax block", () => {
  const g = createGameState("pvp");
  for (const i of [0, 3, 1, 4, 2]) makeMove(g, i);
  assert.equal(g.winner, "X");
  assert.equal(makeMove(g, 5).success, false);
  const d = createGameState("pvp");
  for (const i of [0, 1, 2, 4, 3, 5, 7, 6, 8]) makeMove(d, i);
  assert.equal(d.gameStatus, "draw");
  assert.equal(
    getBestMove(["X", "X", null, null, "O", null, null, null, null]),
    2,
  );
});
