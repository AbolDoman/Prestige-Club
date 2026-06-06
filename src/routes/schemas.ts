import { Type } from '@sinclair/typebox';
import { EDUCATION_LEVELS } from '../domain/user';

const UUID_PATTERN =
  '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';

export const EducationLevelSchema = Type.Union(
  EDUCATION_LEVELS.map((level) => Type.Literal(level)),
);

export const CreateUserBody = Type.Object(
  {
    name: Type.String({ minLength: 1, maxLength: 200 }),
    age: Type.Integer({ minimum: 13, maximum: 120 }),
    city: Type.String({ minLength: 1, maxLength: 120 }),
    educationLevel: EducationLevelSchema,
    goals: Type.Array(Type.String({ minLength: 1, maxLength: 100 }), {
      maxItems: 50,
      default: [],
    }),
    scoreSelfGrowth: Type.Number({ minimum: 0, maximum: 100 }),
  },
  { additionalProperties: false },
);

export const ListUsersQuery = Type.Object({
  limit: Type.Integer({ minimum: 1, maximum: 200, default: 100 }),
  offset: Type.Integer({ minimum: 0, default: 0 }),
});

export const UserIdParams = Type.Object({
  id: Type.String({ pattern: UUID_PATTERN }),
});

export const UserSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  age: Type.Integer(),
  city: Type.String(),
  educationLevel: EducationLevelSchema,
  goals: Type.Array(Type.String()),
  scoreSelfGrowth: Type.Number(),
  createdAt: Type.String(),
  updatedAt: Type.String(),
});

const ScoreBreakdownSchema = Type.Object({
  city: Type.Number(),
  age: Type.Number(),
  goals: Type.Number(),
  selfGrowth: Type.Number(),
  total: Type.Number(),
});

export const MatchSchema = Type.Object({
  user: UserSchema,
  score: Type.Number(),
  breakdown: ScoreBreakdownSchema,
});

export const ErrorSchema = Type.Object({
  statusCode: Type.Integer(),
  error: Type.String(),
  message: Type.String(),
});
