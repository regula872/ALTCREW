import { DatabaseService } from '../src/database/db.service';

async function check() {
  await DatabaseService.init();
  const res = await DatabaseService.query(`
    SELECT table_name, column_name, data_type, udt_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'id' AND udt_name IN ('int8', 'int4', 'int2');
  `);
  console.table(res.rows);
  process.exit(0);
}

check();
