import React from 'react';
import { useSelector } from 'react-redux';
import { Users, Clock, UserCheck, UserX, Hourglass } from 'lucide-react';
import { computeKPIs, buildLeaveSummary } from '../utils/attendance';

const Dashboard = ({ attendance, records }) => {
  const kpis = computeKPIs(attendance, records);
  const leave = buildLeaveSummary(attendance);

  const kpiItems = [
    { icon: Users, color: 'blue', label: 'Total Employees', value: kpis.totalEmployees },
    { icon: Clock, color: 'green', label: 'Total Hours Logged', value: `${kpis.totalHours}h` },
    { icon: UserCheck, color: 'purple', label: 'Present Today', value: kpis.presentToday },
    { icon: UserX, color: 'red', label: 'Absent Today', value: kpis.absentToday },
    { icon: Hourglass, color: 'amber', label: 'Late Arrivals', value: kpis.lateToday },
  ];

  return (
    <div className="space-y-6">
      <div className="kpi-grid">
        {kpiItems.map((item, i) => (
          <div key={i} className="kpi-card">
            <div className={`kpi-icon ${item.color}`}><item.icon size={20} /></div>
            <div className="kpi-info">
              <div className="kpi-label">{item.label}</div>
              <div className="kpi-value">{item.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="summary-grid">
        <div className="table-card">
          <div className="table-card-header"><h2 className="table-card-title">Leave & Payroll Summary</h2></div>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Employee</th><th>Total Leaves</th><th>Paid (1.5 Max)</th><th>Unpaid</th></tr></thead>
              <tbody>
                {leave.map((l, i) => {
                  const totalLeaves = l.absentDays + l.halfDays;
                  const paid = Math.min(totalLeaves, 1.5);
                  const unpaid = Math.max(0, totalLeaves - 1.5);
                  return (
                    <tr key={i}>
                      <td><strong>{l.worker}</strong></td>
                      <td>{totalLeaves}</td>
                      <td className="text-blue">{paid}</td>
                      <td className="text-red">{unpaid}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="table-card">
          <div className="table-card-header"><h2 className="table-card-title">Discipline Summary</h2></div>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Employee</th><th>Lates</th><th>Early Exits</th><th>Absents</th></tr></thead>
              <tbody>
                {leave.map((l, i) => (
                  <tr key={i}>
                    <td><strong>{l.worker}</strong></td>
                    <td className={l.lateDays > 0 ? 'text-red' : ''}>{l.lateDays}</td>
                    <td className={l.halfDays > 0 ? 'text-red' : ''}>{l.halfDays}</td>
                    <td className={l.absentDays > 0 ? 'text-red' : ''}>{l.absentDays}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
