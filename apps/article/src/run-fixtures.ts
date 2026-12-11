import { readdir, readFile } from 'node:fs/promises';
import { DataSource } from 'typeorm';

import { config } from './config.js';

const directory = new URL('../fixtures/', import.meta.url);
const dataSource = await new DataSource({
  type: 'postgres',
  url: config.databaseUrl,
}).initialize();

const files = await readdir(directory);

try {
  for (const file of files
    .filter((name) => name.endsWith('.sql'))
    .toSorted((a, b) => a.localeCompare(b))) {
    const sql = await readFile(new URL(file, directory), 'utf8');
    await dataSource.transaction((manager) => manager.query(sql));
    console.log(`Fixture applied: ${file}`);
  }
} finally {
  await dataSource.destroy();
}
