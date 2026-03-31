class CSPScheduler {
  constructor(config) { this.config = config; }

  generate() {
    const { classConfig, teachers, scheduleConfig } = this.config;
    const timeSlots = generateTimeSlots(scheduleConfig.startTime, scheduleConfig.endTime, scheduleConfig.periodDuration, scheduleConfig.breaks || []);
    const workingDays = scheduleConfig.workingDays;
    const nonBreakSlots = timeSlots.map((s, i) => ({ ...s, idx: i })).filter(s => !s.isBreak);
    const labWindows = getLabWindows(timeSlots);

    const teacherBusy = new Map();
    const sectionBusy = new Map();
    const roomBusy    = new Map();

    const isFree = (teacher, dept, year, section, room, day, idxs) => {
      for (const si of idxs) {
        if (teacherBusy.get(teacher+'|'+day+'|'+si)) return false;
        if (sectionBusy.get(dept+'|'+year+'|'+section+'|'+day+'|'+si)) return false;
        if (roomBusy.get(room+'|'+day+'|'+si)) return false;
      }
      return true;
    };

    const occupy = (teacher, dept, year, section, room, day, idxs) => {
      for (const si of idxs) {
        teacherBusy.set(teacher+'|'+day+'|'+si, true);
        sectionBusy.set(dept+'|'+year+'|'+section+'|'+day+'|'+si, true);
        roomBusy.set(room+'|'+day+'|'+si, true);
      }
    };

    const schedule = [];

    classConfig.configurations.forEach(cfg => {
      const { department, year, sections, rooms } = cfg;
      const relevant = teachers.filter(t => t.department === department && t.year === year);

      Array.from({ length: sections }, (_, i) => String.fromCharCode(65 + i)).forEach((section, si) => {
        const room = (rooms && rooms[si]) ? rooms[si] : ('R'+(si+1)+'01');
        const sectionTeachers = relevant.filter(t => t.sections && t.sections.includes(section));
        const labTeachers    = sectionTeachers.filter(t => t.isLab);
        const theoryTeachers = sectionTeachers.filter(t => !t.isLab);

        // Labs: once per week, 2 consecutive slots
        labTeachers.forEach(teacher => {
          let placed = false;
          for (const day of workingDays) {
            if (placed) break;
            for (const win of labWindows) {
              if (placed) break;
              const idxs = [win.startIdx, win.startIdx + 1];
              if (isFree(teacher.name, department, year, section, room, day, idxs)) {
                occupy(teacher.name, department, year, section, room, day, idxs);
                schedule.push({ Course: teacher.subject, Teacher: teacher.name, Room: room, Day: day, Time: win.slots[0].time, Time2: win.slots[1].time, Department: department, Year: year, Section: section, isBreak: false, isLab: true, labDuration: 2, isLabStart: true });
                placed = true;
              }
            }
          }
        });

        // Theory: 5 slots per week, one per day, different slot each day
        theoryTeachers.forEach((teacher, tIdx) => {
          let placed = 0;
          for (let dIdx = 0; dIdx < workingDays.length && placed < 5; dIdx++) {
            const day = workingDays[dIdx];
            // Stagger start slot per teacher and day to avoid all landing on slot 0
            for (let sOff = 0; sOff < nonBreakSlots.length; sOff++) {
              const slot = nonBreakSlots[(sOff + tIdx + dIdx * 2) % nonBreakSlots.length];
              if (isFree(teacher.name, department, year, section, room, day, [slot.idx])) {
                occupy(teacher.name, department, year, section, room, day, [slot.idx]);
                schedule.push({ Course: teacher.subject, Teacher: teacher.name, Room: room, Day: day, Time: slot.time, Department: department, Year: year, Section: section, isBreak: false, isLab: false, labDuration: 1, isLabStart: false });
                placed++;
                break;
              }
            }
          }
          // Fill remaining if needed
          for (const day of workingDays) {
            if (placed >= 5) break;
            for (const slot of nonBreakSlots) {
              if (placed >= 5) break;
              if (isFree(teacher.name, department, year, section, room, day, [slot.idx])) {
                occupy(teacher.name, department, year, section, room, day, [slot.idx]);
                schedule.push({ Course: teacher.subject, Teacher: teacher.name, Room: room, Day: day, Time: slot.time, Department: department, Year: year, Section: section, isBreak: false, isLab: false, labDuration: 1, isLabStart: false });
                placed++;
                break;
              }
            }
          }
        });
      });
    });

    // Add breaks
    const breakSlots = timeSlots.filter(s => s.isBreak);
    classConfig.configurations.forEach(cfg => {
      const { department, year, sections, rooms } = cfg;
      Array.from({ length: sections }, (_, i) => String.fromCharCode(65 + i)).forEach((section, si) => {
        const room = (rooms && rooms[si]) ? rooms[si] : ('R'+(si+1)+'01');
        workingDays.forEach(day => {
          breakSlots.forEach(bs => {
            schedule.push({ Course: bs.breakName, Teacher: '', Room: room, Day: day, Time: bs.time, Department: department, Year: year, Section: section, isBreak: true });
          });
        });
      });
    });

    return schedule;
  }
}

function generateTimeSlots(startTime, endTime, duration, breaks) {
  const slots = [];
  const start = new Date('2000-01-01T' + startTime);
  const end   = new Date('2000-01-01T' + endTime);
  const sortedBreaks = (breaks || []).filter(b => b.startTime && b.duration).map(b => ({ name: b.name, start: new Date('2000-01-01T' + b.startTime), end: new Date('2000-01-01T' + b.startTime).getTime() + b.duration * 60000 })).sort((a, b) => a.start - b.start);
  let cur = new Date(start);
  while (cur < end) {
    const brk = sortedBreaks.find(b => cur.getTime() === b.start.getTime());
    if (brk) { const bEnd = new Date(brk.end); slots.push({ time: fmt(cur)+'-'+fmt(bEnd), isBreak: true, breakName: brk.name }); cur = bEnd; continue; }
    let pEnd = new Date(cur.getTime() + duration * 60000);
    const overlap = sortedBreaks.find(b => cur < b.start && pEnd > b.start);
    if (overlap) pEnd = new Date(overlap.start);
    if (pEnd > end) pEnd = end;
    const mins = (pEnd - cur) / 60000;
    if (mins >= 5) slots.push({ time: fmt(cur)+'-'+fmt(pEnd), isBreak: false });
    if (mins < 1) break;
    cur = pEnd;
  }
  return slots;
}

function getLabWindows(timeSlots) {
  const windows = [];
  for (let i = 0; i <= timeSlots.length - 2; i++) {
    if (!timeSlots[i].isBreak && !timeSlots[i+1].isBreak) windows.push({ startIdx: i, slots: [timeSlots[i], timeSlots[i+1]] });
  }
  return windows;
}

function fmt(d) { return d.toTimeString().substring(0, 5); }

module.exports = CSPScheduler;
module.exports.generateTimeSlots = generateTimeSlots;
module.exports.getLabWindows = getLabWindows;
