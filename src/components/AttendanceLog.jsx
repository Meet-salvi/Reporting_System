import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setFilters } from '../store/store';
import { Filter, Search as SearchIcon } from 'lucide-react';
import { formatTime, formatDateReadable } from '../utils/attendance';

const AttendanceLog = ({ attendance }) => {
  const { filters, records } = useSelector(state => state.hrms);
  const dispatch = useDispatch();

  const workers = [...new Set(records.map(r => r.worker))].sort();
  const projects = [...new Set(records.map(r => r.project))].sort();

  const dateGroups = {};
  attendance.forEach(a => {
    if (!dateGroups[a.date]) dateGroups[a.date] = [];
    dateGroups[a.date].push(a);
  });
  const sortedDates = Object.keys(dateGroups).sort().reverse();

  return (
    <div className="space-y-4">
      <div className="attendance-filter-bar">
        <span className="filter-label"><Filter size={14} /> Quick Filters:</span>
        <select 
          className="filter-select" 
          value={filters.worker}
          onChange={(e) => dispatch(setFilters({ worker: e.target.value }))}
        >
          <option value="">All Employees</option>
          {workers.map(w => <option key={w} value={w}>{w}</option>)}
        </select>
        <select 
          className="filter-select"
          value={filters.project}
          onChange={(e) => dispatch(setFilters({ project: e.target.value }))}
        >
          <option value="">All Projects</option>
          {projects.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <span className="ml-auto text-muted text-xs">Showing {attendance.length} entries</span>
      </div>

      <div className="table-card">
        <div className="table-card-header"><h2 className="table-card-title">Attendance Log</h2></div>
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Date</th><th>Employee</th><th>Entry</th><th>Exit</th><th>Total Hours</th><th>Notes</th></tr></thead>
            <tbody>
              {sortedDates.length === 0 ? <tr><td colSpan="6" className="text-center py-8 text-muted">No records found</td></tr> : 
                sortedDates.map(date => (
                  <React.Fragment key={date}>
                    <tr className="date-group-header"><td colSpan="6">{formatDateReadable(date)}</td></tr>
                    {dateGroups[date].map((a, idx) => (
                      <tr key={`${date}-${idx}`}>
                        <td>{new Date(a.date).toLocaleDateString(undefined, {month:'short', day:'numeric'})}</td>
                        <td><strong>{a.worker}</strong></td>
                        <td>{formatTime(a.entryTime)}</td>
                        <td>{formatTime(a.exitTime)}</td>
                        <td>{a.totalHours}</td>
                        <td className="flex gap-1 flex-wrap">
                          {a.notes.map((n, i) => {
                            const cls = n === 'On Time' ? 'badge-green' : n === 'Late' ? 'badge-amber' : n === 'Half Day' ? 'badge-purple' : 'badge-red';
                            return <span key={i} className={`badge ${cls}`}>{n}</span>;
                          })}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AttendanceLog;
