const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Config = require('../models/Config');
const Timetable = require('../models/Timetable');
const CSPScheduler = require('../algorithms/cspScheduler');
const GeneticScheduler = require('../algorithms/geneticScheduler');

// Generate timetable using advanced algorithms
router.post('/generate', auth, async (req, res) => {
  try {
    const config = await Config.findOne({ userId: req.userId });

    if (!config || !config.classConfig || !config.teachers || !config.scheduleConfig) {
      return res.status(400).json({ error: 'Please complete all configuration steps first' });
    }

    const { algorithm } = req.body;
    console.log(`Generating timetable using ${algorithm || 'hybrid'} algorithm...`);

    // Run generation in next tick so server stays responsive
    let schedule = await new Promise((resolve) => {
      setImmediate(() => {
        try {
          let result = [];

          if (algorithm === 'genetic') {
            const geneticScheduler = new GeneticScheduler(config, {
              populationSize: 30,
              generations: 50,
              mutationRate: 0.1,
              eliteSize: 3
            });
            result = geneticScheduler.generate();
          } else {
            // CSP first, fallback to genetic
            const cspScheduler = new CSPScheduler(config);
            result = cspScheduler.generate();

            if (!result || result.length === 0) {
              console.log('CSP failed, falling back to Genetic Algorithm...');
              const geneticScheduler = new GeneticScheduler(config, {
                populationSize: 30,
                generations: 50,
                mutationRate: 0.1,
                eliteSize: 3
              });
              result = geneticScheduler.generate();
            }
          }

          resolve(result);
        } catch (err) {
          console.error('Algorithm error:', err.message);
          resolve([]);
        }
      });
    });

    if (!schedule || schedule.length === 0) {
      return res.status(500).json({ error: 'Failed to generate a valid timetable. Try adjusting your configuration.' });
    }

    // Save timetable (breaks already included by scheduler)
    await Timetable.findOneAndUpdate(
      { userId: req.userId },
      { userId: req.userId, schedule, createdAt: new Date() },
      { upsert: true, new: true }
    );

    res.json({ message: 'Timetable generated successfully', schedule, algorithm: algorithm || 'hybrid' });
  } catch (error) {
    console.error('Timetable generation error:', error);
    res.status(500).json({ error: 'Failed to generate timetable' });
  }
});

// Save timetable manually
router.post('/save', auth, async (req, res) => {
  try {
    const { schedule } = req.body;

    if (!schedule || schedule.length === 0) {
      return res.status(400).json({ error: 'No schedule data provided' });
    }

    const timetable = new Timetable({
      userId: req.userId,
      schedule
    });
    await timetable.save();

    res.json({ message: 'Timetable saved successfully' });
  } catch (error) {
    console.error('Timetable save error:', error);
    res.status(500).json({ error: 'Failed to save timetable' });
  }
});

// Get current timetable
router.get('/', auth, async (req, res) => {
  try {
    const timetable = await Timetable.findOne({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(timetable || { schedule: [] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve timetable' });
  }
});

// Get timetable history
router.get('/history', auth, async (req, res) => {
  try {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const timetables = await Timetable.find({
      userId: req.userId,
      createdAt: { $gte: ninetyDaysAgo }
    }).sort({ createdAt: -1 });

    res.json(timetables);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve timetable history' });
  }
});

// Test time slot generation (for debugging)
router.post('/test-slots', auth, async (req, res) => {
  try {
    const { startTime, endTime, periodDuration, breaks } = req.body;
    
    const slots = generateTimeSlotsWithBreaks(
      startTime || '09:00',
      endTime || '16:00',
      periodDuration || 60,
      breaks || []
    );
    
    res.json({ 
      slots,
      count: slots.length,
      classPeriodsCount: slots.filter(s => !s.isBreak).length,
      breaksCount: slots.filter(s => s.isBreak).length
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate test slots' });
  }
});

// Helper function to add breaks to schedule
function addBreaksToSchedule(schedule, config) {
  const { workingDays } = config.scheduleConfig;
  const { classConfig } = config;
  const fullSchedule = [...schedule];
  
  const timeSlots = generateTimeSlotsWithBreaks(
    config.scheduleConfig.startTime,
    config.scheduleConfig.endTime,
    config.scheduleConfig.periodDuration,
    config.scheduleConfig.breaks || []
  );
  
  const breakSlots = timeSlots.filter(t => t.isBreak);
  
  classConfig.configurations.forEach(configItem => {
    const { department, year, sections, rooms } = configItem;
    const sectionsList = Array.from({ length: sections }, (_, i) => 
      String.fromCharCode(65 + i)
    );
    
    workingDays.forEach(day => {
      breakSlots.forEach(breakSlot => {
        sectionsList.forEach((section, sectionIndex) => {
          const assignedRoom = rooms && rooms[sectionIndex] ? rooms[sectionIndex] : `R${sectionIndex + 1}01`;
          
          fullSchedule.push({
            Course: breakSlot.breakName,
            Course_ID: 'BREAK',
            Teacher: '',
            Room: assignedRoom,
            Day: day,
            Time: breakSlot.time,
            Department: department,
            Year: year,
            Section: section,
            isBreak: true
          });
        });
      });
    });
  });
  
  return fullSchedule;
}

/**
 * Generate time slots with breaks inserted at exact configured times
 * 
 * Example:
 * - Start: 09:00, End: 16:00, Period: 60 min
 * - Breaks: [{ name: "Short Break", startTime: "11:00", duration: 15 },
 *            { name: "Lunch", startTime: "13:00", duration: 45 }]
 * 
 * Result:
 * - 09:00-10:00 (Class)
 * - 10:00-11:00 (Class)
 * - 11:00-11:15 (Short Break)
 * - 11:15-12:15 (Class)
 * - 12:15-13:00 (Class - adjusted to 45 min)
 * - 13:00-13:45 (Lunch Break)
 * - 13:45-14:45 (Class)
 * - 14:45-15:45 (Class)
 */
function generateTimeSlotsWithBreaks(startTime, endTime, duration, breaks) {
  const slots = [];
  const start = new Date(`2000-01-01T${startTime}`);
  const end = new Date(`2000-01-01T${endTime}`);
  
  // Sort breaks by start time and convert to Date objects
  const sortedBreaks = (breaks || [])
    .filter(b => b.startTime && b.duration)
    .map(b => ({
      name: b.name,
      start: new Date(`2000-01-01T${b.startTime}`),
      end: new Date(`2000-01-01T${b.startTime}`).getTime() + b.duration * 60000
    }))
    .sort((a, b) => a.start - b.start);

  let current = new Date(start);
  
  while (current < end) {
    // Check if current time is at a break start
    const currentBreak = sortedBreaks.find(b => 
      current.getTime() === b.start.getTime()
    );
    
    if (currentBreak) {
      // Add break slot
      const breakEnd = new Date(currentBreak.end);
      const breakStartStr = current.toTimeString().substring(0, 5);
      const breakEndStr = breakEnd.toTimeString().substring(0, 5);
      
      slots.push({
        time: `${breakStartStr}-${breakEndStr}`,
        isBreak: true,
        breakName: currentBreak.name
      });
      
      current = breakEnd;
      continue;
    }
    
    // Calculate next period end time
    let periodEnd = new Date(current.getTime() + duration * 60000);
    
    // Check if this period would overlap with any break
    const overlappingBreak = sortedBreaks.find(b => 
      current < b.start && periodEnd > b.start
    );
    
    if (overlappingBreak) {
      // Adjust period to end at break start
      periodEnd = new Date(overlappingBreak.start);
    }
    
    // Don't exceed end time
    if (periodEnd > end) {
      periodEnd = end;
    }
    
    // Only add period if it has meaningful duration (at least 5 minutes)
    const periodDuration = (periodEnd - current) / 60000;
    if (periodDuration >= 5) {
      const startStr = current.toTimeString().substring(0, 5);
      const endStr = periodEnd.toTimeString().substring(0, 5);
      
      slots.push({
        time: `${startStr}-${endStr}`,
        isBreak: false
      });
    }
    
    current = periodEnd;
    
    // Prevent infinite loop
    if (periodDuration < 1) {
      break;
    }
  }

  return slots;
}

module.exports = router;
