import Papa from 'papaparse';

const REQUIRED_COLUMNS = [
  'activity', 'project', 'workers', 'duration', 'time',
  'duration_seconds', 'keyboard_hits', 'mouse_clicks',
  'screenshot_count', 'start_time', 'end_time'
];

/**
 * Validate CSV structure – checks that every required column exists.
 * @param {string[]} headers - Column headers from the parsed CSV.
 * @returns {{ valid: boolean, missing: string[] }}
 */
export function validateColumns(headers) {
  const lower = headers.map(h => h.trim().toLowerCase());
  const missing = REQUIRED_COLUMNS.filter(col => !lower.includes(col));
  return { valid: missing.length === 0, missing };
}

/**
 * Validate individual row data.
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateRow(row, index) {
  const errors = [];
  const i = index + 2; // 1-based + header row

  if (row.duration_seconds !== '' && isNaN(Number(row.duration_seconds))) {
    errors.push(`Row ${i}: duration_seconds is not numeric ("${row.duration_seconds}")`);
  }

  if (row.start_time && isNaN(Date.parse(row.start_time))) {
    errors.push(`Row ${i}: start_time is not a valid date ("${row.start_time}")`);
  }

  if (row.end_time && isNaN(Date.parse(row.end_time))) {
    errors.push(`Row ${i}: end_time is not a valid date ("${row.end_time}")`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Parse a CSV File object. Returns a promise that resolves with the
 * validated & normalised data or rejects with validation errors.
 */
export function parseCSV(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: h => h.trim().toLowerCase(),
      complete(results) {
        // 1. Column validation
        const colCheck = validateColumns(results.meta.fields || []);
        if (!colCheck.valid) {
          return reject({
            type: 'COLUMN_ERROR',
            message: `Invalid CSV format. Missing column(s): ${colCheck.missing.join(', ')}`
          });
        }

        // 2. Row-level validation (collect first 20 errors max)
        const allErrors = [];
        results.data.forEach((row, idx) => {
          const rv = validateRow(row, idx);
          if (!rv.valid) allErrors.push(...rv.errors);
        });
        if (allErrors.length > 0) {
          return reject({
            type: 'ROW_ERROR',
            message: `Data validation failed with ${allErrors.length} error(s).`,
            errors: allErrors.slice(0, 20)
          });
        }

        // 3. Normalise & build records
        const records = results.data.map(row => ({
          activity: row.activity || '',
          project: row.project || '',
          worker: row.workers || '',
          duration: row.duration || '',
          time: row.time || '',
          durationSeconds: Number(row.duration_seconds) || 0,
          keyboardHits: Number(row.keyboard_hits) || 0,
          mouseClicks: Number(row.mouse_clicks) || 0,
          screenshotCount: Number(row.screenshot_count) || 0,
          startTime: row.start_time ? new Date(row.start_time) : null,
          endTime: row.end_time ? new Date(row.end_time) : null,
        }));

        // 4. Detect date range
        const validStarts = records.filter(r => r.startTime).map(r => r.startTime.getTime());
        const minDate = validStarts.length ? new Date(Math.min(...validStarts)) : new Date();
        const maxDate = validStarts.length ? new Date(Math.max(...validStarts)) : new Date();

        resolve({ records, minDate, maxDate, totalRows: records.length });
      },
      error(err) {
        reject({ type: 'PARSE_ERROR', message: `CSV parsing failed: ${err.message}` });
      }
    });
  });
}
