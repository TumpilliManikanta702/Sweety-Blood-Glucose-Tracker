const reportService = require('../services/reportService');

async function getDailyReport(req, res, next) {
  try {
    const data = await reportService.getDailyReport(req.user.id, req.query.date);
    res.status(200).json({
      success: true,
      message: 'Daily report generated successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getMonthToDateReport(req, res, next) {
  try {
    const data = await reportService.getMonthToDateReport(
      req.user.id,
      req.query.date
    );
    res.status(200).json({
      success: true,
      message: 'Month-to-date report generated successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getMonthlyReport(req, res, next) {
  try {
    const data = await reportService.getMonthlyReport(
      req.user.id,
      req.query.date
    );
    res.status(200).json({
      success: true,
      message: 'Previous month report generated successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
};
