const readingService = require('../services/readingService');

async function createReading(req, res, next) {
  try {
    const { reading_date, time_slot, glucose_value } = req.body;
    const reading = await readingService.createReading(req.user.id, {
      reading_date,
      time_slot,
      glucose_value,
    });
    res.status(201).json({
      success: true,
      message: 'Reading added successfully.',
      data: reading,
    });
  } catch (err) {
    next(err);
  }
}

async function getReadings(req, res, next) {
  try {
    const { date, startDate, endDate, page, limit, sortOrder } = req.query;
    const data = await readingService.getReadings(req.user.id, {
      date,
      startDate,
      endDate,
      page,
      limit,
      sortOrder,
    });
    res.status(200).json({
      success: true,
      message: 'Readings retrieved successfully.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getReadingById(req, res, next) {
  try {
    const reading = await readingService.getReadingById(
      req.user.id,
      Number(req.params.id)
    );
    res.status(200).json({
      success: true,
      message: 'Reading retrieved successfully.',
      data: reading,
    });
  } catch (err) {
    next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const { reading_date, time_slot, glucose_value } = req.body;
    const reading = await readingService.updateReading(
      req.user.id,
      Number(req.params.id),
      { reading_date, time_slot, glucose_value }
    );
    res.status(200).json({
      success: true,
      message: 'Reading updated successfully.',
      data: reading,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    await readingService.deleteReading(req.user.id, Number(req.params.id));
    res.status(200).json({
      success: true,
      message: 'Reading deleted successfully.',
      data: null,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
};
