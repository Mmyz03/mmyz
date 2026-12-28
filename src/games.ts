export type CompletedGame = {
  title: string;
  cover: `/covers/${string}`;
};

// Only add titles confirmed by Mayiz, with authorized local artwork.
export const completedGames: readonly CompletedGame[] = [];
