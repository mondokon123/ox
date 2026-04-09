const DEFAULT_K = 32;

export function expectedScore(ratingA: number, ratingB: number) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

export function calculateTeamDeltas(input: {
  teamAAvg: number;
  teamBAvg: number;
  teamAScore: 0 | 0.5 | 1;
  kFactor?: number;
}) {
  const k = input.kFactor ?? DEFAULT_K;
  const expA = expectedScore(input.teamAAvg, input.teamBAvg);
  const expB = 1 - expA;

  const deltaA = k * (input.teamAScore - expA);
  const deltaB = -deltaA;

  return {
    expectedA: expA,
    expectedB: expB,
    deltaA,
    deltaB
  };
}

export function toMatchScore(teamAScore: number, teamBScore: number): 0 | 0.5 | 1 {
  if (teamAScore === teamBScore) return 0.5;
  return teamAScore > teamBScore ? 1 : 0;
}
