import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cityScore,
  ageScore,
  goalsScore,
  selfGrowthScore,
  compatibility,
} from './compatibility';
import { topMatches } from './matcher';
import type { User } from '../domain/user';

const makeUser = (over: Partial<User>): User => ({
  id: 'id',
  name: 'Test',
  age: 30,
  city: 'Tehran',
  educationLevel: 'bachelor',
  goals: [],
  scoreSelfGrowth: 50,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...over,
});

test('cityScore is case- and whitespace-insensitive', () => {
  assert.equal(cityScore('Tehran', 'tehran'), 100);
  assert.equal(cityScore(' Tehran ', 'Tehran'), 100);
  assert.equal(cityScore('Tehran', 'Shiraz'), 0);
});

test('ageScore decays linearly and floors at 0', () => {
  assert.equal(ageScore(30, 30), 100);
  assert.equal(ageScore(30, 40), 50); // 10-year gap → 50
  assert.equal(ageScore(30, 50), 0); // 20-year gap → 0
  assert.equal(ageScore(30, 60), 0); // beyond tolerance stays 0
});

test('goalsScore is Jaccard similarity as a percentage', () => {
  assert.equal(goalsScore(['a', 'b'], ['a', 'b']), 100); // identical
  // intersection {a} = 1, union {a,b,c} = 3 → 33.33
  assert.ok(Math.abs(goalsScore(['a', 'b'], ['a', 'c']) - 33.3333) < 0.001);
  assert.equal(goalsScore(['a'], ['b']), 0); // disjoint
  assert.equal(goalsScore([], []), 0); // no goals → no evidence
  assert.equal(goalsScore(['Fitness'], ['fitness']), 100); // normalised
});

test('selfGrowthScore is 100 minus absolute difference', () => {
  assert.equal(selfGrowthScore(80, 80), 100);
  assert.equal(selfGrowthScore(80, 60), 80);
  assert.equal(selfGrowthScore(100, 0), 0);
});

test('compatibility combines sub-scores with the documented weights', () => {
  const a = makeUser({ id: 'a', city: 'Tehran', age: 30, goals: ['x', 'y'], scoreSelfGrowth: 80 });
  const b = makeUser({ id: 'b', city: 'Tehran', age: 30, goals: ['x', 'y'], scoreSelfGrowth: 80 });
  // Perfect match across every dimension.
  assert.equal(compatibility(a, b).total, 100);

  const c = makeUser({ id: 'c', city: 'Shiraz', age: 50, goals: ['z'], scoreSelfGrowth: 0 });
  // city 0, age 0 (20yr gap), goals 0 (disjoint), selfGrowth |80-0|→20.
  // total = 0.3 * 20 = 6
  const cd = compatibility(a, c);
  assert.deepEqual(
    { city: cd.city, age: cd.age, goals: cd.goals, selfGrowth: cd.selfGrowth },
    { city: 0, age: 0, goals: 0, selfGrowth: 20 },
  );
  assert.equal(cd.total, 6);
});

test('topMatches returns the best N, excludes self, and is deterministic', () => {
  const target = makeUser({ id: 'target', city: 'Tehran', age: 30, goals: ['a'], scoreSelfGrowth: 70 });
  const perfect = makeUser({ id: 'perfect', city: 'Tehran', age: 30, goals: ['a'], scoreSelfGrowth: 70 });
  const okay = makeUser({ id: 'okay', city: 'Tehran', age: 35, goals: ['a', 'b'], scoreSelfGrowth: 60 });
  const poor = makeUser({ id: 'poor', city: 'Mashhad', age: 55, goals: ['q'], scoreSelfGrowth: 5 });

  const result = topMatches(target, [target, perfect, okay, poor], 2);
  assert.equal(result.length, 2);
  assert.equal(result[0]!.user.id, 'perfect');
  assert.equal(result[1]!.user.id, 'okay');
  assert.ok(result.every((m) => m.user.id !== 'target'));
});
