import './style.css';
import { parseCSV } from './utils/csvParser.js';
import {
  buildAttendanceData, computeKPIs, buildLeaveSummary,
  buildDisciplineSummary, formatDuration, formatTime,
  formatDateReadable, formatDateISO
} from './utils/attendance.js';
import {
  getState, setState, subscribe, getFilteredRecords,
  getUniqueWorkers, getUniqueProjects
} from './store.js';
import { showToast } from './utils/toast.js';

const app = document.getElementById('app');
function navigate(page) { setState({ currentPage: page }); }
subscribe(() => render());
render();

// ═══════════════════════════════════════════════════════
//  MASTER RENDER
// ═══════════════════════════════════════════════════════
function render() {
  const s = getState();
  
  // Always show Header and Tabs
  app.innerHTML = `
    ${renderHeader()}
    ${renderTabNav()}
    <div class="page-content">
      ${!s.csvLoaded ? renderEmptyState() : `
        ${s.currentPage === 'dashboard' ? renderDashboard() : ''}
        ${s.currentPage === 'attendance' ? renderAttendancePage() : ''}
        ${s.currentPage === 'workhours' ? renderWorkHoursPage() : ''}
        ${s.currentPage === 'activities' ? renderActivitiesPage() : ''}
      `}
    </div>
  `;
  
  bindAppEvents();
}

function renderEmptyState() {
  return `
    <div class="upload-screen" style="min-height: 50vh;">
      <div class="upload-zone" id="upload-zone">
        <div class="upload-icon"><i class="fas fa-chart-line"></i></div>
        <h1 class="upload-title">Welcome to HRMS Dashboard</h1>
        <p class="upload-subtitle">Upload your timesheet CSV to get started.</p>
        <div style="display:flex; gap:12px; justify-content:center;">
          <button class="upload-btn" id="upload-btn"><i class="fas fa-upload"></i> Upload CSV</button>
        </div>
        <input type="file" id="csv-input" accept=".csv" hidden>
        <p class="upload-formats">Supported: .csv with required timesheet columns</p>
      </div>
    </div>
  `;
}

function bindUploadEvents() {
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('csv-input');
  const btn = document.getElementById('upload-btn');
  if (!zone) return;
  btn?.addEventListener('click', e => { e.stopPropagation(); input.click(); });
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('drag-over'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
  input.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); });
}

async function handleFile(file) {
  if (!file.name.endsWith('.csv')) { showToast('Please upload a .csv file.', 'error'); return; }
  try {
    showToast('Parsing CSV…', 'info', 2000);
    const { records, minDate, maxDate, totalRows } = await parseCSV(file);
    const attendance = buildAttendanceData(records);
    const kpis = computeKPIs(attendance, records);
    const leaveSummary = buildLeaveSummary(attendance);
    const disciplineSummary = buildDisciplineSummary(records);
    setState({
      records, attendance, kpis, leaveSummary, disciplineSummary,
      minDate, maxDate, csvLoaded: true, csvFileName: file.name,
      currentPage: 'dashboard',
      filters: { startDate: formatDateISO(minDate), endDate: formatDateISO(maxDate), worker: '', project: '', search: '' },
    });
    showToast(`Loaded ${totalRows} records successfully!`, 'success');
  } catch (err) {
    showToast(err.message || 'Failed to parse CSV.', 'error', 6000);
  }
}

// ═══════════════════════════════════════════════════════
//  HEADER
// ═══════════════════════════════════════════════════════
function renderHeader() {
  const s = getState();
  return `
    <header class="app-header">
      <div class="header-left">
        <div class="header-logo"><i class="fas fa-users"></i></div>
        <div class="header-brand"><h1>HRMS Dashboard</h1><p>Resource & Leave Tracking</p></div>
      </div>
      <div class="header-right">
        <div class="attendance-search" style="margin-right: 10px;">
          <i class="fas fa-search"></i>
          <input type="text" placeholder="Global search..." id="global-search" value="${s.filters.search || ''}">
        </div>
        <div class="date-range-display">
          <i class="far fa-calendar-alt"></i>
          <input type="date" id="filter-start" value="${s.filters.startDate}">
          <span>to</span>
          <i class="far fa-calendar-alt"></i>
          <input type="date" id="filter-end" value="${s.filters.endDate}">
        </div>
        <button class="btn-settings" id="btn-settings" title="Settings"><i class="fas fa-cog"></i></button>
        <button class="btn-upload-csv" id="btn-reupload"><i class="fas fa-upload"></i> Upload CSV</button>
      </div>
    </header>
  `;
}

// ═══════════════════════════════════════════════════════
//  TAB NAVIGATION
// ═══════════════════════════════════════════════════════
function renderTabNav() {
  const s = getState();
  const tabs = [
    { id: 'dashboard', icon: 'fa-th-large', label: 'Dashboard' },
    { id: 'attendance', icon: 'fa-calendar-check', label: 'Attendance' },
    { id: 'workhours', icon: 'fa-clock', label: 'Work Hours' },
    { id: 'activities', icon: 'fa-tasks', label: 'Activities' },
  ];
  return `
    <nav class="tab-nav">
      ${tabs.map(t => `
        <button class="tab-btn ${s.currentPage === t.id ? 'active' : ''}" data-page="${t.id}">
          <i class="fas ${t.icon}"></i> ${t.label}
        </button>
      `).join('')}
    </nav>
  `;
}

// ═══════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════
function renderDashboard() {
  const filtered = getFilteredRecords();
  const att = buildAttendanceData(filtered);
  const kpis = computeKPIs(att, filtered);
  const leave = buildLeaveSummary(att);
  const discipline = buildDisciplineSummary(filtered);

  // Find latest date label
  const dates = att.map(a => a.date).sort();
  const latestDate = dates.length ? dates[dates.length - 1] : '';
  const latestLabel = latestDate ? new Date(latestDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

  return `
    ${renderKPIs(kpis, latestLabel)}
    <div class="summary-grid">
      ${renderLeaveTable(leave)}
      ${renderDisciplineTable(att)}
    </div>
  `;
}

function renderKPIs(kpis, dateLabel) {
  const totalMin = Math.round(kpis.totalHours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  const hoursStr = `${h}h ${m}m`;
  const lbl = dateLabel ? ` (${dateLabel})` : '';

  return `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon blue"><i class="fas fa-users"></i></div>
        <div class="kpi-info"><div class="kpi-label">Total Employees</div><div class="kpi-value">${kpis.totalEmployees}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon green"><i class="fas fa-clock"></i></div>
        <div class="kpi-info"><div class="kpi-label">Total Hours Logged</div><div class="kpi-value">${hoursStr}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon purple"><i class="fas fa-user-check"></i></div>
        <div class="kpi-info"><div class="kpi-label">Present${lbl}</div><div class="kpi-value">${kpis.presentToday}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon red"><i class="fas fa-user-times"></i></div>
        <div class="kpi-info"><div class="kpi-label">Absent${lbl}</div><div class="kpi-value">${kpis.absentToday}</div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon amber"><i class="fas fa-hourglass-half"></i></div>
        <div class="kpi-info"><div class="kpi-label">Late Arrivals${lbl}</div><div class="kpi-value">${kpis.lateToday}</div></div>
      </div>
    </div>
  `;
}

function renderLeaveTable(leave) {
  return `
    <div class="table-card" style="animation-delay:0.1s">
      <div class="table-card-header"><h2 class="table-card-title">Leave & Payroll Summary</h2></div>
      <div class="table-wrapper"><table>
        <thead><tr><th>Employee</th><th>Total Leaves</th><th>Paid (1.5 Max)</th><th>Unpaid (Deduction)</th></tr></thead>
        <tbody>
          ${leave.map(l => {
            const totalLeaves = l.absentDays + l.halfDays;
            const paid = Math.min(totalLeaves, 1.5);
            const unpaid = Math.max(0, totalLeaves - 1.5);
            return `<tr>
              <td><strong>${l.worker}</strong></td>
              <td>${totalLeaves}</td>
              <td class="text-blue">${paid % 1 === 0 ? paid : paid.toFixed(1)}</td>
              <td class="text-red">${unpaid % 1 === 0 ? unpaid : unpaid.toFixed(1)}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>
    </div>
  `;
}

function renderDisciplineTable(att) {
  // Discipline: Lates, Early Exits, Absents per employee
  const map = {};
  att.forEach(a => {
    if (!map[a.worker]) map[a.worker] = { worker: a.worker, lates: 0, earlyExits: 0, absents: 0 };
    if (a.notes.includes('Late')) map[a.worker].lates++;
    if (a.notes.includes('Short Hours') || a.notes.includes('Half Day')) map[a.worker].earlyExits++;
    if (a.notes.includes('Absent')) map[a.worker].absents++;
  });
  const rows = Object.values(map).sort((a, b) => a.worker.localeCompare(b.worker));

  return `
    <div class="table-card" style="animation-delay:0.15s">
      <div class="table-card-header"><h2 class="table-card-title">Discipline Summary</h2></div>
      <div class="table-wrapper"><table>
        <thead><tr><th>Employee</th><th>Lates</th><th>Early Exits</th><th>Absents</th></tr></thead>
        <tbody>
          ${rows.map(r => `<tr>
            <td><strong>${r.worker}</strong></td>
            <td class="${r.lates > 0 ? 'text-red' : ''}">${r.lates}</td>
            <td class="${r.earlyExits > 0 ? 'text-red' : ''}">${r.earlyExits}</td>
            <td class="${r.absents > 0 ? 'text-red' : ''}">${r.absents}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </div>
  `;
}

// ═══════════════════════════════════════════════════════
//  ATTENDANCE PAGE
// ═══════════════════════════════════════════════════════
function renderAttendancePage() {
  const s = getState();
  const filtered = getFilteredRecords();
  const att = buildAttendanceData(filtered);
  const workers = getUniqueWorkers();
  const projects = getUniqueProjects();

  // Group by date
  const dateGroups = {};
  att.forEach(a => {
    if (!dateGroups[a.date]) dateGroups[a.date] = [];
    dateGroups[a.date].push(a);
  });
  const sortedDates = Object.keys(dateGroups).sort().reverse();

  return `
    <div class="attendance-filter-bar">
      <span class="filter-label"><i class="fas fa-filter"></i> Quick Filters:</span>
      <select class="filter-select" id="filter-worker">
        <option value="">All Employees</option>
        ${workers.map(w => `<option value="${w}" ${s.filters.worker === w ? 'selected' : ''}>${w}</option>`).join('')}
      </select>
      <select class="filter-select" id="filter-project">
        <option value="">All Projects</option>
        ${projects.map(p => `<option value="${p}" ${s.filters.project === p ? 'selected' : ''}>${p}</option>`).join('')}
      </select>
      <span style="margin-left:auto; color:var(--text-muted); font-size:0.75rem;">Showing ${filtered.length} entries</span>
    </div>

    <div class="table-card">
      <div class="table-card-header">
        <h2 class="table-card-title">Attendance Log</h2>
      </div>
      <div class="table-wrapper">
        <table id="attendance-table">
          <thead><tr>
            <th>Date ↓</th><th>Employee ↕</th><th>Entry</th><th>Exit</th><th>Total Hours</th><th>Notes</th>
          </tr></thead>
          <tbody>
            ${sortedDates.length === 0 ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:32px;">No records match current filters</td></tr>' :
              sortedDates.map(date => {
                const dayLabel = new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', weekday: 'short' });
                const rows = dateGroups[date];
                return `
                  <tr class="date-group-header"><td colspan="6">${dayLabel}</td></tr>
                  ${rows.map(a => {
                    const noteBadges = a.notes.map(n => {
                      if (n === 'On Time') return `<span class="badge badge-green">On Time</span>`;
                      if (n === 'Late') {
                        const lateMin = a.entryTime ? Math.max(0, (a.entryTime.getHours() * 60 + a.entryTime.getMinutes()) - 570) : 0;
                        return `<span class="badge badge-amber">Late (+${lateMin}m)</span>`;
                      }
                      if (n === 'Half Day') return `<span class="badge badge-purple">Half Day</span>`;
                      if (n === 'Absent') return `<span class="badge badge-red">Absent</span>`;
                      if (n === 'Short Hours') {
                        const shortSec = Math.max(0, 8 * 3600 - a.totalSeconds);
                        const sh = Math.floor(shortSec / 3600);
                        const sm = Math.floor((shortSec % 3600) / 60);
                        return `<span class="badge badge-amber">Short (${sh}h ${sm}m)</span>`;
                      }
                      if (n.includes('Off')) return `<span class="badge badge-blue">${n}</span>`;
                      return `<span class="badge badge-amber">${n}</span>`;
                    }).join(' ');

                    return `<tr>
                      <td>${new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                      <td><strong>${a.worker}</strong></td>
                      <td>${formatTime(a.entryTime)}</td>
                      <td>${formatTime(a.exitTime)}</td>
                      <td>${a.totalHours}</td>
                      <td>${noteBadges}</td>
                    </tr>`;
                  }).join('')}
                `;
              }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ═══════════════════════════════════════════════════════
//  WORK HOURS PAGE
// ═══════════════════════════════════════════════════════
function renderWorkHoursPage() {
  const filtered = getFilteredRecords();
  // Group by worker
  const map = {};
  filtered.forEach(r => {
    if (!r.worker) return;
    if (!map[r.worker]) map[r.worker] = { worker: r.worker, totalSeconds: 0, days: new Set() };
    map[r.worker].totalSeconds += r.durationSeconds;
    if (r.startTime) map[r.worker].days.add(formatDateISO(r.startTime));
  });
  const rows = Object.values(map).sort((a, b) => b.totalSeconds - a.totalSeconds);
  const maxSec = rows.length ? rows[0].totalSeconds : 1;

  return `
    <div class="table-card">
      <div class="table-card-header"><h2 class="table-card-title">Work Hours by Employee</h2></div>
      <div class="table-wrapper"><table>
        <thead><tr><th>Employee</th><th>Days Active</th><th>Total Hours</th><th>Avg / Day</th><th>Progress</th></tr></thead>
        <tbody>
          ${rows.map(r => {
            const totalH = (r.totalSeconds / 3600).toFixed(1);
            const avgH = r.days.size > 0 ? (r.totalSeconds / 3600 / r.days.size).toFixed(1) : '0';
            const pct = Math.round((r.totalSeconds / maxSec) * 100);
            const cls = parseFloat(avgH) >= 8 ? 'good' : parseFloat(avgH) >= 6 ? 'warn' : 'low';
            return `<tr>
              <td><strong>${r.worker}</strong></td>
              <td>${r.days.size}</td>
              <td>${totalH}h</td>
              <td>${avgH}h</td>
              <td>
                <div class="hours-bar-container">
                  <div class="hours-bar"><div class="hours-bar-fill ${cls}" style="width:${pct}%"></div></div>
                  <span class="hours-label">${pct}%</span>
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>
    </div>
  `;
}

// ═══════════════════════════════════════════════════════
//  ACTIVITIES PAGE
// ═══════════════════════════════════════════════════════
function renderActivitiesPage() {
  const filtered = getFilteredRecords();
  const map = {};
  filtered.forEach(r => {
    const key = `${r.activity}||${r.project}`;
    if (!map[key]) map[key] = { activity: r.activity, project: r.project, totalSeconds: 0, workers: new Set(), sessions: 0, screenshots: 0 };
    map[key].totalSeconds += r.durationSeconds;
    map[key].workers.add(r.worker);
    map[key].sessions++;
    map[key].screenshots += r.screenshotCount;
  });
  const rows = Object.values(map).sort((a, b) => b.totalSeconds - a.totalSeconds);

  return `
    <div class="table-card">
      <div class="table-card-header"><h2 class="table-card-title">Activity Log</h2></div>
      <div class="table-wrapper"><table>
        <thead><tr><th>Activity</th><th>Project</th><th>Employees</th><th>Sessions</th><th>Total Duration</th><th>Screenshots</th></tr></thead>
        <tbody>
          ${rows.length === 0 ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:32px;">No activities found</td></tr>' :
            rows.map(r => `<tr>
              <td><strong>${r.activity || '—'}</strong></td>
              <td><span class="badge badge-blue">${r.project || '—'}</span></td>
              <td>${r.workers.size}</td>
              <td>${r.sessions}</td>
              <td>${formatDuration(r.totalSeconds)}</td>
              <td>${r.screenshots}</td>
            </tr>`).join('')}
        </tbody>
      </table></div>
    </div>
  `;
}

// ═══════════════════════════════════════════════════════
//  EVENT BINDING
// ═══════════════════════════════════════════════════════
function bindAppEvents() {
  const s = getState();

  // Tab navigation
  document.querySelectorAll('.tab-btn[data-page]').forEach(el => {
    el.addEventListener('click', () => navigate(el.dataset.page));
  });

  // Upload Zone (if present in empty state)
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('csv-input');
  const uploadBtn = document.getElementById('upload-btn');

  if (zone && input) {
    uploadBtn?.addEventListener('click', e => { e.stopPropagation(); input.click(); });
    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    input.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); });
  }

  // Re-upload button in header
  const reupload = document.getElementById('btn-reupload');
  if (reupload) {
    const hInput = document.createElement('input');
    hInput.type = 'file'; hInput.accept = '.csv'; hInput.hidden = true;
    document.body.appendChild(hInput);
    reupload.addEventListener('click', () => hInput.click());
    hInput.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); });
  }

  // Date range filters
  const startInput = document.getElementById('filter-start');
  const endInput = document.getElementById('filter-end');
  const workerSelect = document.getElementById('filter-worker');
  const projectSelect = document.getElementById('filter-project');
  const searchInput = document.getElementById('global-search');

  const updateFilters = () => {
    const current = getState();
    setState({
      filters: {
        startDate: startInput?.value || current.filters.startDate,
        endDate: endInput?.value || current.filters.endDate,
        worker: workerSelect?.value || '',
        project: projectSelect?.value || '',
        search: searchInput?.value || '',
      }
    });
  };

  startInput?.addEventListener('change', updateFilters);
  endInput?.addEventListener('change', updateFilters);
  workerSelect?.addEventListener('change', updateFilters);
  projectSelect?.addEventListener('change', updateFilters);

  let searchTimeout;
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        // Capture cursor position before re-render
        const start = searchInput.selectionStart;
        const end = searchInput.selectionEnd;
        
        const current = getState();
        setState({
          filters: {
            ...current.filters,
            search: searchInput.value
          }
        });
        
        // Restore focus and cursor position after re-render
        const newSearchInput = document.getElementById('global-search');
        if (newSearchInput) {
          newSearchInput.focus();
          newSearchInput.setSelectionRange(start, end);
        }
      }, 300);
    });
  }
}
