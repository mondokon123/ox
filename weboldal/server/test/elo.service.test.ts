import { calculateTeamDeltas, expectedScore, toMatchScore } from "../src/services/elo.service";

describe("elo.service", () => {
  test("expectedScore is 0.5 when ratings equal", () => {
    expect(expectedScore(1000, 1000)).toBeCloseTo(0.5, 5);
  });

  test("toMatchScore returns win/lose/draw", () => {
    expect(toMatchScore(16, 14)).toBe(1);
    expect(toMatchScore(10, 13)).toBe(0);
    expect(toMatchScore(12, 12)).toBe(0.5);
  });

  test("deltas are symmetric and bounded by K", () => {
    const { deltaA, deltaB, expectedA } = calculateTeamDeltas({
      teamAAvg: 1200,
      teamBAvg: 1000,
      teamAScore: 1,
      kFactor: 32
    });

    expect(deltaA).toBeCloseTo(-deltaB, 8);
    expect(expectedA).toBeGreaterThan(0.5);
    expect(deltaA).toBeLessThanOrEqual(32);
  });
});
