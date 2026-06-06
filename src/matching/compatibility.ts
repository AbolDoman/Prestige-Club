import type { User } from '../domain/user';

// Compatibility score between two users, 0-100.
// S = 0.2*City + 0.2*Age + 0.3*Goals + 0.3*SelfGrowth
// Each sub-score is normalised to 0-100 so the total stays in range.

export const WEIGHTS = {
  city: 0.2,
  age: 0.2,
  goals: 0.3,
  selfGrowth: 0.3,
} as const;

// A 20-year age gap drops the age sub-score to 0.
export const AGE_TOLERANCE_YEARS = 20;

export interface ScoreBreakdown {
  city: number;
  age: number;
  goals: number;
  selfGrowth: number;
  total: number;
}

const clamp0to100 = (n: number): number => Math.min(100, Math.max(0, n));
const round2 = (n: number): number => Math.round(n * 100) / 100;
const normalise = (value: string): string => value.trim().toLowerCase();

export function cityScore(cityA: string, cityB: string): number {
  return normalise(cityA) === normalise(cityB) ? 100 : 0;
}

export function ageScore(ageA: number, ageB: number): number {
  const gap = Math.abs(ageA - ageB);
  return clamp0to100(100 * (1 - gap / AGE_TOLERANCE_YEARS));
}

// Jaccard similarity of the goal sets, as a percentage.
// no goals on either side -> 0 (not 100)
export function goalsScore(goalsA: string[], goalsB: string[]): number {
  const setA = new Set(goalsA.map(normalise).filter(Boolean));
  const setB = new Set(goalsB.map(normalise).filter(Boolean));
  if (setA.size === 0 && setB.size === 0) return 0;

  let intersection = 0;
  for (const g of setA) {
    if (setB.has(g)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : (100 * intersection) / union;
}

export function selfGrowthScore(scoreA: number, scoreB: number): number {
  return clamp0to100(100 - Math.abs(scoreA - scoreB));
}

export function compatibility(a: User, b: User): ScoreBreakdown {
  const city = cityScore(a.city, b.city);
  const age = ageScore(a.age, b.age);
  const goals = goalsScore(a.goals, b.goals);
  const selfGrowth = selfGrowthScore(a.scoreSelfGrowth, b.scoreSelfGrowth);

  const total =
    WEIGHTS.city * city +
    WEIGHTS.age * age +
    WEIGHTS.goals * goals +
    WEIGHTS.selfGrowth * selfGrowth;

  return {
    city: round2(city),
    age: round2(age),
    goals: round2(goals),
    selfGrowth: round2(selfGrowth),
    total: round2(total),
  };
}
