/**
 * Simple reactive store to hold application state.
 * Uses a pub/sub pattern so UI modules can react to state changes.
 */

const state = {
  records: [],          // Parsed CSV records
  attendance: [],       // Computed attendance data
  kpis: null,           // Dashboard KPI object
  leaveSummary: [],     // Leave & payroll summary
  disciplineSummary: [], // Discipline/productivity summary
  minDate: null,        // Earliest date in CSV
  maxDate: null,        // Latest date in CSV
  filters: {
    startDate: '',
    endDate: '',
    worker: '',
    project: '',
    search: '',
  },
  currentPage: 'upload', // upload | dashboard | attendance | screenshots
  csvLoaded: false,
  csvFileName: '',
};

const listeners = new Set();

export function getState() {
  return state;
}

export function setState(partial) {
  Object.assign(state, partial);
  listeners.forEach(fn => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Apply current filters to the records and return the filtered subset.
 */
export function getFilteredRecords() {
  const { records, filters } = state;
  return records.filter(r => {
    // Date range
    if (filters.startDate && r.startTime) {
      const start = new Date(filters.startDate);
      if (r.startTime < start) return false;
    }
    if (filters.endDate && r.startTime) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      if (r.startTime > end) return false;
    }
    // Worker filter
    if (filters.worker && r.worker !== filters.worker) return false;
    // Project filter
    if (filters.project && r.project !== filters.project) return false;
    // Search
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const haystack = `${r.worker} ${r.project} ${r.activity}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Get unique workers from records.
 */
export function getUniqueWorkers() {
  return [...new Set(state.records.map(r => r.worker).filter(Boolean))].sort();
}

/**
 * Get unique projects from records.
 */
export function getUniqueProjects() {
  return [...new Set(state.records.map(r => r.project).filter(Boolean))].sort();
}
