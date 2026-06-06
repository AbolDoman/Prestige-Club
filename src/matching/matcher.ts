import type { User } from '../domain/user';
import { compatibility, type ScoreBreakdown } from './compatibility';

export interface Match {
  user: User;
  score: number;
  breakdown: ScoreBreakdown;
}

// Score target against all candidates, return the best `limit`.
// Self is excluded; ties broken by id so ordering is stable.
export function topMatches(target: User, candidates: User[], limit = 3): Match[] {
  return candidates
    .filter((c) => c.id !== target.id)
    .map((c) => {
      const breakdown = compatibility(target, c);
      return { user: c, score: breakdown.total, breakdown };
    })
    .sort((a, b) => b.score - a.score || a.user.id.localeCompare(b.user.id))
    .slice(0, limit);
}
