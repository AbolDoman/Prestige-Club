import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool, closePool } from './pool';

const here = dirname(fileURLToPath(import.meta.url));
const migrations = ['001_init.sql'];

async function run(): Promise<void> {
  for (const file of migrations) {
    const sql = readFileSync(join(here, 'migrations', file), 'utf8');
    process.stdout.write(`Applying ${file} ... `);
    await pool.query(sql);
    process.stdout.write('done\n');
  }
}

run()
  .then(() => closePool())
  .then(() => {
    console.log('Migrations complete.');
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Migration failed:', err);
    await closePool();
    process.exit(1);
  });
