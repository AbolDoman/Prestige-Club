export const EDUCATION_LEVELS = [
  'high_school',
  'diploma',
  'associate',
  'bachelor',
  'master',
  'phd',
  'other',
] as const;

export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export interface User {
  id: string;
  name: string;
  age: number;
  city: string;
  educationLevel: EducationLevel;
  goals: string[];
  scoreSelfGrowth: number;
  createdAt: string;
  updatedAt: string;
}

/** Fields supplied by the client when creating a user. */
export interface NewUser {
  name: string;
  age: number;
  city: string;
  educationLevel: EducationLevel;
  goals: string[];
  scoreSelfGrowth: number;
}
