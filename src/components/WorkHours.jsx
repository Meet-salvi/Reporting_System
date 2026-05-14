import React from 'react';
import { useSelector } from 'react-redux';
import { formatDuration, formatDateISO } from '../utils/attendance';

const WorkHours = ({ records }) => {
  // Group by worker
  const map = {};
  records.forEach(r => {
    if (!r.worker) return;
    if (!map[r.worker]) map[r.worker] = { worker: r.worker, totalSeconds: 0, days: new Set() };
    map[r.worker].totalSeconds += r.durationSeconds;
    if (r.startTime) map[r.worker].days.add(formatDateISO(r.startTime));
  });
  
  const rows = Object.values(map).sort((a, b) => b.totalSeconds - a.totalSeconds);
  const maxSec = rows.length ? rows[0].totalSeconds : 1;

  return (
    <div className="table-card">
      <div className="table-card-header"><h2 className="table-card-title">Work Hours by Employee</h2></div>
      <div className="table-wrapper">
        <table>
          <thead><tr><th>Employee</th><th>Days Active</th><th>Total Hours</th><th>Avg / Day</th><th>Progress</th></tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const totalH = (r.totalSeconds / 3600).toFixed(1);
              const avgH = r.days.size > 0 ? (r.totalSeconds / 3600 / r.days.size).toFixed(1) : '0';
              const pct = Math.round((r.totalSeconds / maxSec) * 100);
              const cls = parseFloat(avgH) >= 8 ? 'good' : parseFloat(avgH) >= 6 ? 'warn' : 'low';
              return (
                <tr key={i}>
                  <td><strong>{r.worker}</strong></td>
                  <td>{r.days.size}</td>
                  <td>{totalH}h</td>
                  <td>{avgH}h</td>
                  <td>
                    <div className="hours-bar-container">
                      <div className="hours-bar">
                        <div className={`hours-bar-fill ${cls}`} style={{ width: `${pct}%` }}></div>
                      </div>
                      <span className="hours-label">{pct}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WorkHours;
