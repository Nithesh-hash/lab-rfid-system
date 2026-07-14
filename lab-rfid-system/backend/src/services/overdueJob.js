const cron = require('node-cron');
const pool = require('../db/pool');

/**
 * Runs every 15 minutes. Finds ISSUED transactions whose due_date has
 * passed and flips both the transaction and the equipment status to
 * OVERDUE, via the state machine's legal ISSUED -> OVERDUE transition.
 */
async function sweepOverdue() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(`
      SELECT transaction_id, equipment_id
      FROM transactions
      WHERE status = 'ISSUED' AND due_date < NOW()
      FOR UPDATE
    `);

    for (const row of rows) {
      await client.query(
        `UPDATE transactions SET status = 'OVERDUE' WHERE transaction_id = $1`,
        [row.transaction_id]
      );
      await client.query(
        `UPDATE equipment SET status = 'OVERDUE' WHERE equipment_id = $1 AND status = 'ISSUED'`,
        [row.equipment_id]
      );
    }

    await client.query('COMMIT');
    if (rows.length) {
      console.log(`[overdueJob] Marked ${rows.length} transaction(s) OVERDUE.`);
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[overdueJob] failed:', err.message);
  } finally {
    client.release();
  }
}

function startOverdueJob() {
  // Every 15 minutes
  cron.schedule('*/15 * * * *', sweepOverdue);
  console.log('[overdueJob] scheduled every 15 minutes');
}

module.exports = { startOverdueJob, sweepOverdue };
