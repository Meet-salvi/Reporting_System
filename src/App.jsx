import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setData, setFilters, setCurrentPage, resetData } from './store/store';
import { parseCSV } from './utils/csvParser';
import { buildAttendanceData, computeKPIs, buildLeaveSummary, buildDisciplineSummary, formatDateISO } from './utils/attendance';
import Header from './components/Header';
import TabNav from './components/TabNav';
import Dashboard from './components/Dashboard';
import AttendanceLog from './components/AttendanceLog';
import WorkHours from './components/WorkHours';
import Activities from './components/Activities';
import EmptyState from './components/EmptyState';
import './style.css';

function App() {
  const dispatch = useDispatch();
  const state = useSelector((state) => state.hrms);
  const { csvLoaded, currentPage, filters, records } = state;

  const handleFileUpload = async (file) => {
    try {
      const { records, minDate, maxDate } = await parseCSV(file);
      const attendance = buildAttendanceData(records);
      const kpis = computeKPIs(attendance, records);
      const leaveSummary = buildLeaveSummary(attendance);
      const disciplineSummary = buildDisciplineSummary(records);

      dispatch(setData({
        records,
        attendance,
        kpis,
        leaveSummary,
        disciplineSummary,
        minDate: formatDateISO(minDate),
        maxDate: formatDateISO(maxDate),
        fileName: file.name
      }));
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to parse CSV");
    }
  };

  const getFilteredData = () => {
    return records.filter(r => {
      if (filters.startDate && new Date(r.startTime) < new Date(filters.startDate)) return false;
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(r.startTime) > end) return false;
      }
      if (filters.worker && r.worker !== filters.worker) return false;
      if (filters.project && r.project !== filters.project) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const haystack = `${r.worker} ${r.project} ${r.activity}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  };

  const filteredRecords = getFilteredData();
  const filteredAttendance = buildAttendanceData(filteredRecords);

  return (
    <div className="min-h-screen bg-[#f5f7fa]">
      <Header onUpload={handleFileUpload} />
      <TabNav activeTab={currentPage} onTabChange={(page) => dispatch(setCurrentPage(page))} />
      
      <main className="page-content">
        {!csvLoaded ? (
          <EmptyState onUpload={handleFileUpload} />
        ) : (
          <>
            {currentPage === 'dashboard' && <Dashboard attendance={filteredAttendance} records={filteredRecords} />}
            {currentPage === 'attendance' && <AttendanceLog attendance={filteredAttendance} />}
            {currentPage === 'workhours' && <WorkHours records={filteredRecords} />}
            {currentPage === 'activities' && <Activities records={filteredRecords} />}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
