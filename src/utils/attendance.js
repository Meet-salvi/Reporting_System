const LATE_THRESHOLD_MINUTES = 9 * 60 + 30; // 09:30 AM
const HALF_DAY_SECONDS = 7 * 3600;
const ABSENT_SECONDS = 4.5 * 3600;

export function isWeeklyOff(date) {
  const d = new Date(date);
  const day = d.getDay();
  if (day === 0) return { off: true, reason: 'Sunday Off' };
  if (day === 6) {
    const saturdayNumber = Math.ceil(d.getDate() / 7);
    if (saturdayNumber === 2) return { off: true, reason: '2nd Saturday Off' };
    if (saturdayNumber === 4) return { off: true, reason: '4th Saturday Off' };
  }
  return { off: false };
}

export function formatDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime(date) {
  if (!date) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateISO(date) {
  return date.toISOString().split('T')[0];
}

export function formatDateReadable(date) {
  return new Date(date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function buildAttendanceData(records) {
  const map = {};
  records.forEach(r => {
    const dateKey = formatDateISO(r.startTime);
    const key = `${r.worker}||${dateKey}`;
    if (!map[key]) {
      map[key] = { worker: r.worker, date: dateKey, dateObj: new Date(dateKey), totalSeconds: 0, entries: [] };
    }
    map[key].totalSeconds += r.durationSeconds;
    map[key].entries.push({ start: r.startTime, end: r.endTime });
  });

  return Object.values(map).map(item => {
    const starts = item.entries.map(e => e.start.getTime());
    const ends = item.entries.map(e => e.end.getTime());
    const entryTime = new Date(Math.min(...starts));
    const exitTime = new Date(Math.max(...ends));
    
    const weeklyOff = isWeeklyOff(item.dateObj);
    let notes = [];
    if (weeklyOff.off) {
      notes = [weeklyOff.reason];
    } else {
      if (item.totalSeconds < ABSENT_SECONDS) notes.push('Absent');
      else {
        if (item.totalSeconds < HALF_DAY_SECONDS) notes.push('Half Day');
        const entryMin = entryTime.getHours() * 60 + entryTime.getMinutes();
        if (entryMin > LATE_THRESHOLD_MINUTES) notes.push('Late');
        if (notes.length === 0) notes.push('On Time');
      }
    }

    return { ...item, entryTime, exitTime, totalHours: formatDuration(item.totalSeconds), notes, isWeeklyOff: weeklyOff.off };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

export function computeKPIs(attendance, records) {
  const workers = [...new Set(records.map(r => r.worker))];
  const totalHours = (records.reduce((sum, r) => sum + r.durationSeconds, 0) / 3600).toFixed(1);
  
  const latestDate = attendance[0]?.date;
  const today = attendance.filter(a => a.date === latestDate && !a.isWeeklyOff);
  
  const presentToday = today.filter(a => !a.notes.includes('Absent')).length;
  const lateToday = today.filter(a => a.notes.includes('Late')).length;
  const absentToday = workers.length - presentToday;

  return { totalEmployees: workers.length, totalHours, presentToday, absentToday, lateToday };
}

export function buildLeaveSummary(attendance) {
  const map = {};
  attendance.forEach(a => {
    if (!map[a.worker]) map[a.worker] = { worker: a.worker, absentDays: 0, halfDays: 0, lateDays: 0 };
    if (a.notes.includes('Absent')) map[a.worker].absentDays++;
    if (a.notes.includes('Half Day')) map[a.worker].halfDays++;
    if (a.notes.includes('Late')) map[a.worker].lateDays++;
  });
  return Object.values(map);
}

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
  })).sort((a, b) => a.worker.localeCompare(b.worker));
}
