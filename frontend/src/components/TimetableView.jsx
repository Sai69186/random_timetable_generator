import React, { useState } from 'react';
import axios from 'axios';

function TimetableView({ schedule }) {
  // Get unique departments, years, and sections
  const departments = [...new Set(schedule.map(s => s.Department))];
  const [selectedDept, setSelectedDept] = useState(departments[0] || '');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  // Filter schedule based on selection
  const filteredSchedule = schedule.filter(s => {
    if (selectedDept && s.Department !== selectedDept) return false;
    if (selectedYear && s.Year !== parseInt(selectedYear)) return false;
    if (selectedSection && s.Section !== selectedSection) return false;
    return true;
  });

  // Get unique years for selected department
  const years = selectedDept 
    ? [...new Set(schedule.filter(s => s.Department === selectedDept).map(s => s.Year))].sort()
    : [];

  // Get unique sections for selected department and year
  const sections = selectedDept && selectedYear
    ? [...new Set(schedule.filter(s => s.Department === selectedDept && s.Year === parseInt(selectedYear)).map(s => s.Section))].sort()
    : [];

  const days = [...new Set(filteredSchedule.map(s => s.Day))];
  const times = [...new Set(filteredSchedule.map(s => s.Time))].sort();

  const getClassAt = (day, time) => {
    return filteredSchedule.find(s => s.Day === day && s.Time === time);
  };

  // Get unique teachers for legend
  const teachers = [...new Set(filteredSchedule.filter(s => !s.isBreak).map(s => `${s.Course}: ${s.Teacher}`))].sort();

  // Download as CSV
  const downloadCSV = () => {
    const headers = ['Time', 'Day', 'Department', 'Year', 'Section', 'Course', 'Teacher', 'Room'];
    const csvContent = [
      headers.join(','),
      ...filteredSchedule.map(item => [
        item.Time,
        item.Day,
        item.Department,
        item.Year,
        item.Section,
        item.isBreak ? 'BREAK' : item.Course,
        item.Teacher || '',
        item.Room
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timetable_${selectedDept || 'all'}_${selectedYear || 'all'}_${selectedSection || 'all'}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Download as JSON
  const downloadJSON = () => {
    const jsonContent = JSON.stringify(filteredSchedule, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timetable_${selectedDept || 'all'}_${selectedYear || 'all'}_${selectedSection || 'all'}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Print timetable (can be saved as PDF)
  const printTimetable = () => {
    window.print();
  };

  // Share timetable (copy link)
  const shareTimetable = async () => {
    try {
      const shareData = {
        title: 'Timetable',
        text: `Timetable for ${selectedDept || 'All'} - Year ${selectedYear || 'All'} - Section ${selectedSection || 'All'}`,
        url: window.location.href
      };

      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  // Save timetable to database
  const saveTimetable = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/timetable/save', 
        { schedule: filteredSchedule },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Timetable saved successfully!');
    } catch (err) {
      console.error('Error saving timetable:', err);
      alert('Failed to save timetable');
    }
  };

  // Render a single timetable for a specific section
  const renderSectionTimetable = (dept, year, section) => {
    const sectionSchedule = schedule.filter(s => 
      s.Department === dept && 
      s.Year === year && 
      s.Section === section
    );

    if (sectionSchedule.length === 0) return null;

    const sectionDays = [...new Set(sectionSchedule.map(s => s.Day))];
    const sectionTimes = [...new Set(sectionSchedule.map(s => s.Time))].sort();

    const getClassAt = (day, time) => {
      return sectionSchedule.find(s => s.Day === day && s.Time === time);
    };

    const sectionTeachers = [...new Set(sectionSchedule.filter(s => !s.isBreak).map(s => `${s.Course}: ${s.Teacher}`))].sort();

    return (
      <div key={`${dept}-${year}-${section}`} className="section-timetable-wrapper">
        <div className="section-timetable-header">
          <h3>{dept} - Year {year} - Section {section}</h3>
        </div>
        
        <div className="timetable-container">
          <table className="timetable-classic">
            <thead>
              <tr>
                <th className="corner-cell">DAY</th>
                {sectionTimes.map(time => {
                  const firstEntry = sectionSchedule.find(s => s.Time === time);
                  const isBreak = firstEntry?.isBreak;
                  return (
                    <th key={time} className={isBreak ? 'break-header' : 'time-header'}>
                      {time}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sectionDays.map(day => (
                <tr key={day}>
                  <td className="day-cell">{day.toUpperCase().substring(0, 3)}</td>
                  {sectionTimes.map((time, timeIndex) => {
                    const cls = getClassAt(day, time);
                    const isBreak = cls?.isBreak;
                    
                    // Check if this cell is part of a lab that started earlier
                    // Lab stores Time (first period) and Time2 (second period)
                    const isPartOfLab = sectionSchedule.some(s => 
                      s.Day === day && s.isLab && s.isLabStart && !s.isBreak && s.Time2 === time
                    );
                    
                    if (isPartOfLab) {
                      return null;
                    }
                    
                    if (isBreak) {
                      return (
                        <td key={`${day}-${time}`} className="break-slot">
                          <div className="slot-content">
                            <div className="break-label">BREAK</div>
                          </div>
                        </td>
                      );
                    }
                    
                    // Lab cell: isLabStart marks the first of 2 periods
                    const isLab = cls?.isLab && cls?.isLabStart;
                    const colSpan = isLab ? 2 : 1;
                    
                    // For lab cells, find the actual lab entry by matching start time
                    const labEntry = !cls && sectionSchedule.find(s => 
                      s.isLab && s.isLabStart && !s.isBreak && s.Day === day && s.Time === time
                    );
                    const displayEntry = cls || labEntry;
                    const displayIsLab = displayEntry?.isLab && displayEntry?.isLabStart;
                    
                    return (
                      <td 
                        key={`${day}-${time}`} 
                        className={displayEntry ? (displayIsLab ? 'lab-slot' : 'class-slot') : 'empty-slot'}
                        colSpan={displayIsLab ? 2 : 1}
                      >
                        {displayEntry ? (
                          <div className="slot-content">
                            <div className="subject-code">
                              {displayIsLab && '🧪 '}
                              {displayEntry.Course}
                              {displayIsLab && ' LAB'}
                            </div>
                            <div className="room-code">{displayEntry.Room}</div>
                          </div>
                        ) : (
                          <div className="slot-content">—</div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {sectionTeachers.length > 0 && (
          <div className="timetable-legend">
            <h3>Legend</h3>
            <div className="legend-grid">
              {sectionTeachers.map((teacher, idx) => (
                <div key={idx} className="legend-item">
                  {teacher}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Determine if we should show all sections
  const shouldShowAllSections = selectedDept && selectedYear && !selectedSection && sections.length > 0;

  return (
    <div className="timetable-view">
      <div className="timetable-header-section">
        <div className="header-left">
          <h2>TIMETABLE</h2>
          {selectedDept && (
            <div className="timetable-subtitle">
              {selectedDept} 
              {selectedYear && ` - Year ${selectedYear}`}
              {selectedSection ? ` - Section ${selectedSection}` : selectedYear ? ' - All Sections' : ''}
            </div>
          )}
        </div>
        
        <div className="timetable-actions">
          <button onClick={downloadCSV} className="action-btn">
            <span className="btn-icon">📊</span>
            <span className="btn-text">CSV</span>
          </button>
          <button onClick={downloadJSON} className="action-btn">
            <span className="btn-icon">📄</span>
            <span className="btn-text">JSON</span>
          </button>
          <button onClick={printTimetable} className="action-btn">
            <span className="btn-icon">🖨️</span>
            <span className="btn-text">Print</span>
          </button>
          <button onClick={shareTimetable} className="action-btn">
            <span className="btn-icon">🔗</span>
            <span className="btn-text">Share</span>
          </button>
          <button onClick={saveTimetable} className="action-btn action-btn-primary">
            <span className="btn-icon">💾</span>
            <span className="btn-text">Save</span>
          </button>
        </div>
      </div>
      
      <div className="timetable-filters">
        <div className="filter-group">
          <label>Department</label>
          <select value={selectedDept} onChange={(e) => {
            setSelectedDept(e.target.value);
            setSelectedYear('');
            setSelectedSection('');
          }}>
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {selectedDept && years.length > 0 && (
          <div className="filter-group">
            <label>Year</label>
            <select value={selectedYear} onChange={(e) => {
              setSelectedYear(e.target.value);
              setSelectedSection('');
            }}>
              <option value="">All Years</option>
              {years.map(year => (
                <option key={year} value={year}>Year {year}</option>
              ))}
            </select>
          </div>
        )}

        {selectedDept && selectedYear && sections.length > 0 && (
          <div className="filter-group">
            <label>Section</label>
            <select value={selectedSection} onChange={(e) => setSelectedSection(e.target.value)}>
              <option value="">All Sections</option>
              {sections.map(section => (
                <option key={section} value={section}>Section {section}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {shouldShowAllSections ? (
        // Show all sections one by one
        <div className="all-sections-container">
          {sections.map(section => 
            renderSectionTimetable(selectedDept, parseInt(selectedYear), section)
          )}
        </div>
      ) : filteredSchedule.length > 0 ? (
        // Show single filtered timetable
        <>
          <div className="timetable-container">
            <table className="timetable-classic">
              <thead>
                <tr>
                  <th className="corner-cell">DAY</th>
                  {times.map(time => {
                    const firstEntry = filteredSchedule.find(s => s.Time === time);
                    const isBreak = firstEntry?.isBreak;
                    return (
                      <th key={time} className={isBreak ? 'break-header' : 'time-header'}>
                        {time}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {days.map(day => (
                  <tr key={day}>
                    <td className="day-cell">{day.toUpperCase().substring(0, 3)}</td>
                    {times.map((time, timeIndex) => {
                      const cls = getClassAt(day, time);
                      const isBreak = cls?.isBreak;
                      
                      // Check if this cell is part of a lab that started earlier
                      const isPartOfLab = filteredSchedule.some(s => 
                        s.Day === day && s.isLab && s.isLabStart && !s.isBreak && s.Time2 === time
                      );
                      
                      if (isPartOfLab) {
                        // Skip this cell as it's part of a lab span
                        return null;
                      }
                      
                      if (isBreak) {
                        return (
                          <td key={`${day}-${time}`} className="break-slot">
                            <div className="slot-content">
                              <div className="break-label">BREAK</div>
                            </div>
                          </td>
                        );
                      }
                      
                      // Check if this is a lab session — match by start time
                      const labEntry = !cls && filteredSchedule.find(s => 
                        s.isLab && s.isLabStart && !s.isBreak && s.Day === day && s.Time === time
                      );
                      const displayEntry = cls || labEntry;
                      const displayIsLab = displayEntry?.isLab && displayEntry?.isLabStart;
                      
                      return (
                        <td 
                          key={`${day}-${time}`} 
                          className={displayEntry ? (displayIsLab ? 'lab-slot' : 'class-slot') : 'empty-slot'}
                          colSpan={displayIsLab ? 2 : 1}
                        >
                          {displayEntry ? (
                            <div className="slot-content">
                              <div className="subject-code">
                                {displayIsLab && '🧪 '}
                                {displayEntry.Course}
                                {displayIsLab && ' LAB'}
                              </div>
                              <div className="room-code">{displayEntry.Room}</div>
                            </div>
                          ) : (
                            <div className="slot-content">—</div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {teachers.length > 0 && (
            <div className="timetable-legend">
              <h3>Legend</h3>
              <div className="legend-grid">
                {teachers.map((teacher, idx) => (
                  <div key={idx} className="legend-item">
                    {teacher}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="no-data">
          <div className="no-data-icon">📅</div>
          <p>No timetable data available for the selected filters.</p>
          <p className="no-data-hint">Try adjusting your filter selection above.</p>
        </div>
      )}
    </div>
  );
}

export default TimetableView;
