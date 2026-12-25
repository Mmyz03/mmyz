type State = {
  board: (string | null)[];
  currentTurn: string;
  gameStatus: string;
  winner: string | null;
  winningCombination: number[] | null;
};
export function createGameState(mode: "pve" | "pvp"): State;
export function makeMove(game: State, i: number): { success: boolean };
