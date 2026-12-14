const db = require('../config/database');
const AppError = require('../utils/AppError');
const { MAX_READINGS_PER_DAY } = require('../utils/constants');

function formatDuplicateSlotMessage(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

async function lockUserDate(client, userId, readingDate) {
  // Advisory transaction lock serializes concurrent writes for the same (userId, readingDate),
  // even when zero rows currently exist in the readings table.
  await client.query(
    'SELECT pg_advisory_xact_lock($1::int, hashtext($2))',
    [userId, readingDate]
  );
}

async function createReading(userId, { reading_date, time_slot, glucose_value }) {
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');
    await lockUserDate(client, userId, reading_date);

    const existingResult = await client.query(
      `SELECT id, time_slot
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, reading_date]
    );

    const existingRows = existingResult.rows;

    if (existingRows.length >= MAX_READINGS_PER_DAY) {
      throw new AppError('You can add only 4 readings per day.', 400);
    }

    if (existingRows.some((row) => row.time_slot === time_slot)) {
      throw new AppError(formatDuplicateSlotMessage(time_slot), 409);
    }

    const insertResult = await client.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, glucose_value, created_at, updated_at`,
      [userId, reading_date, time_slot, Number(glucose_value)]
    );

    await client.query('COMMIT');
    return insertResult.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getReadings(
  userId,
  { date, startDate, endDate, page, limit, sortOrder = 'DESC' } = {}
) {
  const conditions = ['user_id = $1'];
  const params = [userId];
  let paramIndex = 2;

  if (date) {
    conditions.push(`reading_date = $${paramIndex++}`);
    params.push(date);
  } else {
    if (startDate) {
      conditions.push(`reading_date >= $${paramIndex++}`);
      params.push(startDate);
    }
    if (endDate) {
      conditions.push(`reading_date <= $${paramIndex++}`);
      params.push(endDate);
    }
  }

  const whereClause = conditions.join(' AND ');
  const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  let queryText = `
    SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
           time_slot, glucose_value, created_at, updated_at
    FROM readings
    WHERE ${whereClause}
    ORDER BY reading_date ${order},
      CASE time_slot
        WHEN 'Morning (fasting)' THEN 1
        WHEN 'After breakfast' THEN 2
        WHEN 'After lunch' THEN 3
        WHEN 'After dinner' THEN 4
      END ASC
  `;

  const queryParams = [...params];

  if (limit) {
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const offset = (parsedPage - 1) * parsedLimit;

    queryText += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    queryParams.push(parsedLimit, offset);

    const result = await db.query(queryText, queryParams);
    return {
      readings: result.rows,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
      },
    };
  }

  const result = await db.query(queryText, queryParams);
  return {
    readings: result.rows,
    pagination: {
      total,
      page: 1,
      limit: total || 1,
      totalPages: 1,
    },
  };
}

async function getReadingById(userId, readingId) {
  const result = await db.query(
    `SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
            time_slot, glucose_value, created_at, updated_at
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Reading not found.', 404);
  }

  return result.rows[0];
}

async function updateReading(
  userId,
  readingId,
  { reading_date, time_slot, glucose_value }
) {
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the target date first (and the row's current date once known) in deterministic order
    await lockUserDate(client, userId, reading_date);

    const currentResult = await client.query(
      `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot
       FROM readings
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [readingId, userId]
    );

    if (currentResult.rows.length === 0) {
      throw new AppError('Reading not found.', 404);
    }

    const oldDate = currentResult.rows[0].reading_date;
    if (oldDate !== reading_date) {
      await lockUserDate(client, userId, oldDate);
    }

    const targetDateRows = await client.query(
      `SELECT id, time_slot
       FROM readings
       WHERE user_id = $1 AND reading_date = $2 AND id != $3`,
      [userId, reading_date, readingId]
    );

    if (targetDateRows.rows.length >= MAX_READINGS_PER_DAY) {
      throw new AppError('You can add only 4 readings per day.', 400);
    }

    if (targetDateRows.rows.some((row) => row.time_slot === time_slot)) {
      throw new AppError(formatDuplicateSlotMessage(time_slot), 409);
    }

    const updateResult = await client.query(
      `UPDATE readings
       SET reading_date = $1,
           time_slot = $2,
           glucose_value = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, glucose_value, created_at, updated_at`,
      [reading_date, time_slot, Number(glucose_value), readingId, userId]
    );

    await client.query('COMMIT');
    return updateResult.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deleteReading(userId, readingId) {
  const result = await db.query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
    [readingId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Reading not found.', 404);
  }

  return { id: result.rows[0].id };
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
};
