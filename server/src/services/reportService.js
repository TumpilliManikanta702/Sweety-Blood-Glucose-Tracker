const db = require('../config/database');

async function getAggregatedReport(userId, startDate, endDate) {
  const statsResult = await db.query(
    `SELECT
       COUNT(*)::int AS total_readings,
       MAX(glucose_value)::int AS highest,
       MIN(glucose_value)::int AS lowest,
       ROUND(AVG(glucose_value)::numeric, 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  const stats = statsResult.rows[0];
  const totalReadings = stats.total_readings;

  const readingsResult = await db.query(
    `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
            time_slot, glucose_value
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     ORDER BY reading_date ASC,
       CASE time_slot
         WHEN 'Morning (fasting)' THEN 1
         WHEN 'After breakfast' THEN 2
         WHEN 'After lunch' THEN 3
         WHEN 'After dinner' THEN 4
       END ASC`,
    [userId, startDate, endDate]
  );

  return {
    startDate,
    endDate,
    highest: totalReadings > 0 ? stats.highest : null,
    lowest: totalReadings > 0 ? stats.lowest : null,
    average: totalReadings > 0 ? stats.average : null,
    totalReadings,
    readings: readingsResult.rows,
  };
}

async function getDailyReport(userId, dateStr) {
  const report = await getAggregatedReport(userId, dateStr, dateStr);
  return {
    date: dateStr,
    ...report,
  };
}

async function getMonthToDateReport(userId, dateStr) {
  const [year, month] = dateStr.split('-');
  const startDate = `${year}-${month}-01`;
  return getAggregatedReport(userId, startDate, dateStr);
}

async function getMonthlyReport(userId, dateStr) {
  const [yearNum, monthNum] = dateStr.split('-').map(Number);

  let prevYear = yearNum;
  let prevMonth = monthNum - 1;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear -= 1;
  }

  // Day 0 of current month in UTC gives the last day of the previous month (handles leap years)
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const monthStr = String(prevMonth).padStart(2, '0');
  const startDate = `${prevYear}-${monthStr}-01`;
  const endDate = `${prevYear}-${monthStr}-${String(lastDay).padStart(2, '0')}`;

  return getAggregatedReport(userId, startDate, endDate);
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
};
