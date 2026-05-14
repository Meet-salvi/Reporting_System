import React from 'react';
import { formatDuration } from '../utils/attendance';

const Activities = ({ records }) => {
  const map = {};
  records.forEach(r => {
    const key = `${r.activity}||${r.project}`;
    if (!map[key]) map[key] = { activity: r.activity, project: r.project, totalSeconds: 0, workers: new Set(), sessions: 0, screenshots: 0 };
    map[key].totalSeconds += r.durationSeconds;
    map[key].workers.add(r.worker);
    map[key].sessions++;
    map[key].screenshots += r.screenshotCount;
  });
  
  const rows = Object.values(map).sort((a, b) => b.totalSeconds - a.totalSeconds);

  return (
    <div className="table-card">
      <div className="table-card-header"><h2 className="table-card-title">Activity Log</h2></div>
      <div className="table-wrapper">
        <table>
          <thead><tr><th>Activity</th><th>Project</th><th>Employees</th><th>Sessions</th><th>Total Duration</th><th>Screenshots</th></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan="6" className="text-center py-8 text-muted">No activities found</td></tr> :
              rows.map((r, i) => (
                <tr key={i}>
                  <td><strong>{r.activity || '—'}</strong></td>
                  <td><span className="badge badge-blue">{r.project || '—'}</span></td>
                  <td>{r.workers.size}</td>
                  <td>{r.sessions}</td>
                  <td>{formatDuration(r.totalSeconds)}</td>
                  <td>{r.screenshots}</td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Activities;
