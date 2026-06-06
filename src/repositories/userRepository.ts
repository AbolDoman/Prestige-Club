import { pool } from '../db/pool';
import type { User, NewUser } from '../domain/user';

interface UserRow {
  id: string;
  name: string;
  age: number;
  city: string;
  education_level: User['educationLevel'];
  goals: string[];
  score_self_growth: string; // numeric comes back as a string from pg
  created_at: Date;
  updated_at: Date;
}

function mapRow(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    city: row.city,
    educationLevel: row.education_level,
    goals: row.goals,
    scoreSelfGrowth: Number(row.score_self_growth),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

const COLUMNS = `
  id, name, age, city, education_level, goals, score_self_growth,
  created_at, updated_at
`;

export const userRepository = {
  async create(input: NewUser): Promise<User> {
    const { rows } = await pool.query<UserRow>(
      `INSERT INTO users (name, age, city, education_level, goals, score_self_growth)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${COLUMNS}`,
      [input.name, input.age, input.city, input.educationLevel, input.goals, input.scoreSelfGrowth],
    );
    return mapRow(rows[0]!);
  },

  async findAll(limit: number, offset: number): Promise<User[]> {
    const { rows } = await pool.query<UserRow>(
      `SELECT ${COLUMNS} FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
    return rows.map(mapRow);
  },

  async findById(id: string): Promise<User | null> {
    const { rows } = await pool.query<UserRow>(
      `SELECT ${COLUMNS} FROM users WHERE id = $1`,
      [id],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  },

  // everyone except the target; scoring happens in the app layer (see README)
  async findMatchCandidates(excludeId: string): Promise<User[]> {
    const { rows } = await pool.query<UserRow>(
      `SELECT ${COLUMNS} FROM users WHERE id <> $1`,
      [excludeId],
    );
    return rows.map(mapRow);
  },
};
