const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Config = require('../models/Config');

// Save class configuration
router.post('/class', auth, async (req, res) => {
  try {
    const { academicYear, configurations } = req.body;

    if (!configurations || configurations.length === 0) {
      return res.status(400).json({ error: 'At least one configuration is required' });
    }

    let config = await Config.findOne({ userId: req.userId });
    
    if (config) {
      config.classConfig = { academicYear, configurations };
      config.updatedAt = Date.now();
    } else {
      config = new Config({
        userId: req.userId,
        classConfig: { academicYear, configurations }
      });
    }

    await config.save();
    res.json({ message: 'Class configuration saved', config });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save class configuration' });
  }
});

// Save teachers
router.post('/teachers', auth, async (req, res) => {
  try {
    const { teachers } = req.body;

    if (!teachers || teachers.length === 0) {
      return res.status(400).json({ error: 'At least one teacher is required' });
    }

    let config = await Config.findOne({ userId: req.userId });
    
    if (config) {
      config.teachers = teachers;
      config.updatedAt = Date.now();
    } else {
      config = new Config({
        userId: req.userId,
        teachers
      });
    }

    await config.save();
    res.json({ message: 'Teachers saved', config });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save teachers' });
  }
});

// Save schedule configuration
router.post('/schedule', auth, async (req, res) => {
  try {
    const { workingDays, startTime, endTime, periodDuration, breaks } = req.body;

    // Validate period duration
    if (periodDuration < 30 || periodDuration > 120) {
      return res.status(400).json({ error: 'Period duration must be between 30 and 120 minutes' });
    }

    let config = await Config.findOne({ userId: req.userId });
    
    if (config) {
      config.scheduleConfig = { workingDays, startTime, endTime, periodDuration, breaks };
      config.updatedAt = Date.now();
    } else {
      config = new Config({
        userId: req.userId,
        scheduleConfig: { workingDays, startTime, endTime, periodDuration, breaks }
      });
    }

    await config.save();
    res.json({ message: 'Schedule configuration saved', config });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save schedule configuration' });
  }
});

// Get user configuration
router.get('/', auth, async (req, res) => {
  try {
    const config = await Config.findOne({ userId: req.userId });
    res.json(config || {});
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve configuration' });
  }
});

module.exports = router;
