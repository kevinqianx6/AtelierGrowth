import app from './app.js';
import { getDb } from './db.js';
import { startMondayScheduler } from './autoCollector.js';

const PORT = Number(process.env.PORT) || 3456;

async function start() {
  const db = await getDb();
  startMondayScheduler(db);
  app.listen(PORT, () => {
    console.log(`GrowthHub API server listening on http://localhost:${PORT} (storage: ${db.kind})`);
  });
}

start().catch((err) => {
  console.error('Failed to start GrowthHub server:', err);
  process.exit(1);
});
