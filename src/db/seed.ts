import { pool, closePool } from './pool';
import { userRepository } from '../repositories/userRepository';
import type { NewUser } from '../domain/user';

const sample: NewUser[] = [
  { name: 'Sara',   age: 28, city: 'Tehran', educationLevel: 'master',   goals: ['fitness', 'reading', 'startup'], scoreSelfGrowth: 85 },
  { name: 'Reza',   age: 30, city: 'Tehran', educationLevel: 'bachelor', goals: ['fitness', 'startup', 'travel'],  scoreSelfGrowth: 80 },
  { name: 'Mina',   age: 26, city: 'Tehran', educationLevel: 'bachelor', goals: ['reading', 'fitness'],            scoreSelfGrowth: 78 },
  { name: 'Ali',    age: 35, city: 'Shiraz', educationLevel: 'phd',      goals: ['startup', 'investing'],          scoreSelfGrowth: 90 },
  { name: 'Niloofar', age: 29, city: 'Tehran', educationLevel: 'master', goals: ['travel', 'language', 'fitness'], scoreSelfGrowth: 70 },
  { name: 'Hossein', age: 42, city: 'Mashhad', educationLevel: 'diploma', goals: ['investing'],                    scoreSelfGrowth: 40 },
  { name: 'Parisa', age: 27, city: 'Tehran', educationLevel: 'bachelor', goals: ['reading', 'startup', 'fitness'], scoreSelfGrowth: 88 },
  { name: 'Kaveh',  age: 33, city: 'Isfahan', educationLevel: 'master',  goals: ['travel', 'investing'],           scoreSelfGrowth: 65 },
];

async function run(): Promise<void> {
  await pool.query('TRUNCATE TABLE users');
  for (const u of sample) {
    const created = await userRepository.create(u);
    console.log(`Created ${created.name} (${created.id})`);
  }
}

run()
  .then(() => closePool())
  .then(() => {
    console.log(`Seeded ${sample.length} users.`);
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await closePool();
    process.exit(1);
  });
