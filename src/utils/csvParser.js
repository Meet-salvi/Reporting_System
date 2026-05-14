import Papa from 'papaparse';

const REQUIRED_COLUMNS = [
  'activity', 'project', 'workers', 'duration', 'time',
  'duration_seconds', 'keyboard_hits', 'mouse_clicks',
  'screenshot_count', 'start_time', 'end_time'
];

export function validateColumns(headers) {
  const lower = headers.map(h => h.trim().toLowerCase());
  const missing = REQUIRED_COLUMNS.filter(col => !lower.includes(col));
  return { valid: missing.length === 0, missing };
}

export function parseCSV(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: h => h.trim().toLowerCase(),
      complete(results) {
        const colCheck = validateColumns(results.meta.fields || []);
        if (!colCheck.valid) {
          return reject({ message: `Invalid CSV format. Missing columns: ${colCheck.missing.join(', ')}` });
        }

        const records = results.data.map(row => ({
          activity: row.activity || '',
          project: row.project || '',
          worker: row.workers || '',
          durationSeconds: Number(row.duration_seconds) || 0,
          keyboardHits: Number(row.keyboard_hits) || 0,
          mouseClicks: Number(row.mouse_clicks) || 0,
          screenshotCount: Number(row.screenshot_count) || 0,
          startTime: row.start_time ? new Date(row.start_time) : null,
          endTime: row.end_time ? new Date(row.end_time) : null,
        })).filter(r => r.startTime);

        const validStarts = records.map(r => r.startTime.getTime());
        const minDate = new Date(Math.min(...validStarts));
        const maxDate = new Date(Math.max(...validStarts));

        resolve({ records, minDate, maxDate });
      },
      error: (err) => reject(err)
    });
  });
}
