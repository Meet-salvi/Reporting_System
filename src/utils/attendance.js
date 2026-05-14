/**
 * Attendance calculation engine.
 * Implements late-coming, half-day, absent, and weekly-off rules.
 */

const LATE_THRESHOLD_MINUTES = 9 * 60 + 30; // 09:30 AM in minutes
const HALF_DAY_SECONDS = 7 * 3600;          // 7 hours
const ABSENT_SECONDS = 4.5 * 3600;          // 4.5 hours

/**
 * Check if a date is a weekly off (Sunday, 2nd Saturday, 4th Saturday).
 */
export function isWeeklyOff(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun

  // Sunday
  if (day === 0) return { off: true, reason: 'Sunday Off' };

  // Saturday logic – find which Saturday of the month
  if (day === 6) {
    const dayOfMonth = d.getDate();
    const saturdayNumber = Math.ceil(dayOfMonth / 7);
    if (saturdayNumber === 2) return { off: true, reason: '2nd Saturday Off' };
    if (saturdayNumber === 4) return { off: true, reason: '4th Saturday Off' };
  }

  return { off: false, reason: '' };
}

/**
 * Format seconds to HH:MM string.
 */
export function formatDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Format a Date to HH:MM AM/PM.
 */
export function formatTime(date) {
  if (!date) return '—';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/**
 * Format a Date to YYYY-MM-DD.
 */
export function formatDateISO(date) {
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}

/**
 * Format a Date to readable string.
 */
export function formatDateReadable(date) {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
  });
}

/**
 * Determine the attendance status/note for an employee-day.
 */
export function getAttendanceNote(entryTime, totalSeconds) {
  const notes = [];

  if (!entryTime || totalSeconds === 0) {
    return ['Absent'];
  }

  // Full-day absent if < 4:30
  if (totalSeconds < ABSENT_SECONDS) {
    return ['Absent'];
  }

  // Half day if < 7 hours
  if (totalSeconds < HALF_DAY_SECONDS) {
    notes.push('Half Day');
  }

  // Late check
  const entryMinutes = entryTime.getHours() * 60 + entryTime.getMinutes();
  if (entryMinutes > LATE_THRESHOLD_MINUTES) {
    notes.push('Late');
  }

  // Short hours (> 4:30 but < 8 hrs and not already half day)
  if (totalSeconds >= HALF_DAY_SECONDS && totalSeconds < 8 * 3600) {
    notes.push('Short Hours');
  }

  if (notes.length === 0) {
    notes.push('On Time');
  }

  return notes;
}

/**
 * Build daily attendance records from raw timesheet data.
 * Groups by worker + date, computes entry/exit/total/notes.
 * @param {Array} records - Parsed CSV records.
 * @returns {Array} Attendance rows sorted by date, then worker.
 */
export function buildAttendanceData(records) {
  // Group by worker + date
  const map = {};

  records.forEach(r => {
    if (!r.startTime || !r.worker) return;
    const dateKey = formatDateISO(r.startTime);
    const key = `${r.worker}||${dateKey}`;

    if (!map[key]) {
      map[key] = {
        worker: r.worker,
        date: dateKey,
        dateObj: new Date(dateKey),
        entries: [],
        totalSeconds: 0,
      };
    }

    map[key].entries.push({ start: r.startTime, end: r.endTime });
    map[key].totalSeconds += r.durationSeconds;
  });

  // Compute entry/exit/notes for each
  return Object.values(map).map(item => {
    const starts = item.entries.map(e => e.start).filter(Boolean);
    const ends = item.entries.map(e => e.end).filter(Boolean);

    const entryTime = starts.length ? new Date(Math.min(...starts.map(d => d.getTime()))) : null;
    const exitTime = ends.length ? new Date(Math.max(...ends.map(d => d.getTime()))) : null;

    const weeklyOff = isWeeklyOff(item.dateObj);
    let notes;
    if (weeklyOff.off) {
      notes = [weeklyOff.reason];
    } else {
      notes = getAttendanceNote(entryTime, item.totalSeconds);
    }

    return {
      date: item.date,
      dateObj: item.dateObj,
      worker: item.worker,
      entryTime,
      exitTime,
      totalSeconds: item.totalSeconds,
      totalHours: formatDuration(item.totalSeconds),
      notes,
      isWeeklyOff: weeklyOff.off,
    };
  }).sort((a, b) => a.date.localeCompare(b.date) || a.worker.localeCompare(b.worker));
}

/**
 * Compute dashboard KPIs from attendance data.
 */
export function computeKPIs(attendanceData, records) {
  const uniqueWorkers = [...new Set(records.map(r => r.worker).filter(Boolean))];
  const totalEmployees = uniqueWorkers.length;

  const totalDurationSec = records.reduce((sum, r) => sum + r.durationSeconds, 0);
  const totalHours = (totalDurationSec / 3600).toFixed(1);

  // For "today" stats, use the latest date in the data
  const dates = attendanceData.map(a => a.date);
  const latestDate = dates.length ? dates.sort().pop() : null;

  let presentToday = 0, absentToday = 0, lateToday = 0;

  if (latestDate) {
    const todayRecords = attendanceData.filter(a => a.date === latestDate && !a.isWeeklyOff);
    const todayWorkers = new Set(todayRecords.map(a => a.worker));
    const allOnLatest = new Set(uniqueWorkers);

    todayRecords.forEach(a => {
      if (!a.notes.includes('Absent')) {
        presentToday++;
      }
      if (a.notes.includes('Late')) {
        lateToday++;
      }
    });

    // Absent = total employees minus present
    absentToday = totalEmployees - presentToday;
  }

  return { totalEmployees, totalHours, presentToday, absentToday, lateToday };
}

/**
 * Build leave & payroll summary per employee.
 */
export function buildLeaveSummary(attendanceData) {
  const map = {};

  attendanceData.forEach(a => {
    if (!map[a.worker]) {
      map[a.worker] = {
        worker: a.worker,
        totalDays: 0, presentDays: 0, absentDays: 0,
        halfDays: 0, lateDays: 0, weeklyOffs: 0, totalSeconds: 0,
      };
    }
    const e = map[a.worker];
    e.totalDays++;
    e.totalSeconds += a.totalSeconds;

    if (a.isWeeklyOff) { e.weeklyOffs++; }
    else if (a.notes.includes('Absent')) { e.absentDays++; }
    else {
      e.presentDays++;
      if (a.notes.includes('Half Day')) e.halfDays++;
      if (a.notes.includes('Late')) e.lateDays++;
    }
  });

  return Object.values(map).sort((a, b) => a.worker.localeCompare(b.worker));
}

/**
 * Build discipline summary per employee (keyboard/mouse/screenshot stats).
 */
export function buildDisciplineSummary(records) {
  const map = {};

  records.forEach(r => {
    if (!r.worker) return;
    if (!map[r.worker]) {
      map[r.worker] = {
        worker: r.worker, totalKeyboard: 0, totalMouse: 0,
        totalScreenshots: 0, totalSeconds: 0, sessions: 0,
      };
    }
    const e = map[r.worker];
    e.totalKeyboard += r.keyboardHits;
    e.totalMouse += r.mouseClicks;
    e.totalScreenshots += r.screenshotCount;
    e.totalSeconds += r.durationSeconds;
    e.sessions++;
  });

  return Object.values(map).map(e => ({
    ...e,
    avgKeyboard: e.sessions ? Math.round(e.totalKeyboard / e.sessions) : 0,
    avgMouse: e.sessions ? Math.round(e.totalMouse / e.sessions) : 0,
    productivityScore: e.totalSeconds > 0
      ? Math.min(100, Math.round(((e.totalKeyboard + e.totalMouse) / (e.totalSeconds / 60)) * 10))
      : 0,
  })).sort((a, b) => a.worker.localeCompare(b.worker));
}
