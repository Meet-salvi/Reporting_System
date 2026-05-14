import React from 'react';
import { LayoutGrid, CalendarCheck, Clock, ListTodo } from 'lucide-react';

const TabNav = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'dashboard', icon: LayoutGrid, label: 'Dashboard' },
    { id: 'attendance', icon: CalendarCheck, label: 'Attendance' },
    { id: 'workhours', icon: Clock, label: 'Work Hours' },
    { id: 'activities', icon: ListTodo, label: 'Activities' },
  ];

  return (
    <nav className="tab-nav">
      {tabs.map(({ id, icon: Icon, label }) => (
        <button 
          key={id}
          className={`tab-btn ${activeTab === id ? 'active' : ''}`}
          onClick={() => onTabChange(id)}
        >
          <Icon size={16} /> {label}
        </button>
      ))}
    </nav>
  );
};

export default TabNav;
