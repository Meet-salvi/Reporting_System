import React from 'react';
import { CloudUpload, FlaskConical } from 'lucide-react';

const EmptyState = ({ onUpload }) => {
  const handleFileChange = (e) => {
    if (e.target.files[0]) onUpload(e.target.files[0]);
  };

  return (
    <div className="upload-screen" style={{ minHeight: '50vh' }}>
      <div className="upload-zone">
        <div className="upload-icon"><CloudUpload size={32} /></div>
        <h1 className="upload-title">Welcome to HRMS Dashboard</h1>
        <p className="upload-subtitle">Upload your timesheet CSV to get started.</p>
        <div className="flex gap-3 justify-center">
          <label className="upload-btn cursor-pointer">
            <CloudUpload size={18} /> Upload CSV
            <input type="file" accept=".csv" hidden onChange={handleFileChange} />
          </label>
        </div>
        <p className="upload-formats">Supported: .csv with required timesheet columns</p>
      </div>
    </div>
  );
};

export default EmptyState;
