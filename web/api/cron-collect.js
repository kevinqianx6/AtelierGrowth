import { handleSchedule } from '@vercel/schedules';
import { getDb } from '../server/db.js';
import { runAutoBatchCollect } from '../server/autoCollector.js';

export const POST = handleSchedule(async (metadata) => {
  console.log(
    `[Vercel Schedule] ${metadata.name} run ${metadata.executionId} at ${metadata.scheduledAt.toISOString()}`
  );
  const db = await getDb();
  const result = await runAutoBatchCollect(db, 'vercel-schedule-mon-7am');
  console.log(`[Vercel Schedule] Completed: ${result.summary}`);
});
