import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setFilters } from '../store/store';
import { Users, Settings, Upload, Search, Calendar } from 'lucide-react';

const Header = ({ onUpload }) => {
  const { filters, csvFileName } = useSelector(state => state.hrms);
  const dispatch = useDispatch();

  const handleFileChange = (e) => {
    if (e.target.files[0]) onUpload(e.target.files[0]);
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="header-logo"><Users size={20} /></div>
        <div className="header-brand">
          <h1>HRMS Dashboard</h1>
          <p>Resource & Leave Tracking {csvFileName && `• ${csvFileName}`}</p>
        </div>
      </div>
      <div className="header-right">
        <div className="attendance-search" style={{ marginRight: '10px' }}>
          <Search size={16} className="text-muted" />
          <input 
            type="text" 
            placeholder="Global search..." 
            value={filters.search}
            onChange={(e) => dispatch(setFilters({ search: e.target.value }))}
          />
        </div>
        <div className="date-range-display">
          <Calendar size={16} />
          <input 
            type="date" 
            value={filters.startDate || ''} 
            onChange={(e) => dispatch(setFilters({ startDate: e.target.value }))}
          />
          <span>to</span>
          <Calendar size={16} />
          <input 
            type="date" 
            value={filters.endDate || ''} 
            onChange={(e) => dispatch(setFilters({ endDate: e.target.value }))}
          />
        </div>
        <button className="btn-settings"><Settings size={18} /></button>
        <label className="btn-upload-csv cursor-pointer">
          <Upload size={16} /> Upload CSV
          <input type="file" accept=".csv" hidden onChange={handleFileChange} />
        </label>
      </div>
    </header>
  );
};

export default Header;
