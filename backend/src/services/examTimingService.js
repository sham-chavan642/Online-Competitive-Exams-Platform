const pool = require('../config/db');

exports.getRemainingSeconds = async (durationMinutes, attemptId) => {
    const remainingTimeQuery = pool.databaseDialect === 'mysql'
        ? `SELECT GREATEST(0, (? * 60) - TIMESTAMPDIFF(SECOND, started_at, CURRENT_TIMESTAMP)) AS remaining_seconds
           FROM attempt WHERE attempt_id = ?`
        : `SELECT MAX(0, (? * 60) - (
               CAST(strftime('%s', 'now') AS INTEGER) - CAST(strftime('%s', started_at) AS INTEGER)
           )) AS remaining_seconds
           FROM attempt WHERE attempt_id = ?`;
    const [timerRows] = await pool.query(remainingTimeQuery, [Number(durationMinutes), attemptId]);
    const remainingSeconds = Number(timerRows[0]?.remaining_seconds);

    if (!Number.isFinite(remainingSeconds)) {
        throw new Error(`Could not calculate remaining time for attempt ${attemptId}`);
    }

    return remainingSeconds;
};