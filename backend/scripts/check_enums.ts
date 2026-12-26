import { DatabaseService } from '../src/database/db.service';

async function check() {
  await DatabaseService.init();
  const res = await DatabaseService.query(`
    SELECT t.typname, e.enumlabel
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
    ORDER BY t.typname, e.enumsortorder;
  `);
  
  const enums: Record<string, string[]> = {};
  for (const row of res.rows) {
    if (!enums[row.typname]) enums[row.typname] = [];
    enums[row.typname].push(row.enumlabel);
  }
  
  console.log('=== ENUMS IN PUBLIC SCHEMA ===');
  for (const [name, vals] of Object.entries(enums)) {
    console.log(`${name}: [${vals.join(', ')}]`);
  }
  process.exit(0);
}

check();
