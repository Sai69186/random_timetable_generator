import { useState, useEffect } from 'react';
import axios from 'axios';
import './WizardSteps.css';

function TeacherManagement({ onComplete, onBack, canGoBack }) {
  const [teachers, setTeachers] = useState([]);
  const [newTeacher, setNewTeacher] = useState({ 
    name: '', 
    subject: '', 
    department: '',
    year: '',
    sections: [],
    isLab: false
  });
  const [classConfig, setClassConfig] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClassConfig();
    loadSavedTeachers();
  }, []);

  const loadSavedTeachers = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await axios.get('http://localhost:5000/api/config', {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000
      });
      if (response.data && response.data.teachers) {
        setTeachers(response.data.teachers);
      }
    } catch (err) {
      console.error('Failed to load saved teachers:', err.message);
    }
  };

  const fetchClassConfig = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await axios.get('http://localhost:5000/api/config', {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000
      });
      setClassConfig(response.data.classConfig || { configurations: [] });
    } catch (err) {
      console.error('Failed to fetch class config:', err.message);
      setClassConfig({ configurations: [] });
    }
  };

  const getAvailableDepartments = () => {
    if (!classConfig || !classConfig.configurations) return [];
    const uniqueDepts = [...new Set(classConfig.configurations.map(c => c.department))];
    return uniqueDepts;
  };

  const getAvailableYears = () => {
    if (!classConfig || !newTeacher.department) return [];
    return classConfig.configurations
      .filter(c => c.department === newTeacher.department)
      .map(c => c.year);
  };

  const getAvailableSections = () => {
    if (!classConfig || !newTeacher.department || !newTeacher.year) return [];
    
    const config = classConfig.configurations.find(
      c => c.department === newTeacher.department && c.year === parseInt(newTeacher.year)
    );
    
    if (!config) return [];
    
    return Array.from({ length: config.sections }, (_, i) => String.fromCharCode(65 + i));
  };

  const handleAddTeacher = () => {
    if (newTeacher.name && newTeacher.subject && newTeacher.department && 
        newTeacher.year && newTeacher.sections.length > 0) {
      
      // Check for conflicts: same teacher + same subject + same sections
      // Allow same teacher with different subjects (e.g., theory and lab)
      const conflict = teachers.find(t => 
        t.name === newTeacher.name &&
        t.subject === newTeacher.subject && 
        t.department === newTeacher.department &&
        t.year === newTeacher.year &&
        t.isLab === newTeacher.isLab &&
        t.sections.some(s => newTeacher.sections.includes(s))
      );

      if (conflict) {
        setError(`${newTeacher.name} is already assigned to teach ${newTeacher.subject}${newTeacher.isLab ? ' Lab' : ''} for these sections`);
        return;
      }

      setTeachers([...teachers, { ...newTeacher, id: Date.now() }]);
      setNewTeacher({ name: '', subject: '', department: '', year: '', sections: [], isLab: false });
      setError('');
    }
  };

  const handleRemoveTeacher = (id) => {
    setTeachers(teachers.filter(t => t.id !== id));
  };

  const toggleSection = (section) => {
    if (newTeacher.sections.includes(section)) {
      setNewTeacher({
        ...newTeacher,
        sections: newTeacher.sections.filter(s => s !== section)
      });
    } else {
      setNewTeacher({
        ...newTeacher,
        sections: [...newTeacher.sections, section]
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (teachers.length === 0) {
      setError('Please add at least one teacher');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/config/teachers', { teachers }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onComplete();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save teachers');
    } finally {
      setLoading(false);
    }
  };

  if (!classConfig) {
    return (
      <div className="wizard-step">
        <div className="loading-state">Loading configuration...</div>
      </div>
    );
  }

  return (
    <div className="wizard-step">
      <h2>Step 2: Teacher Management</h2>
      <p className="step-description">Assign teachers to subjects and sections</p>

      {error && <div className="error-message">{error}</div>}

      <div className="add-teacher-form">
        <div className="form-grid">
          <input
            type="text"
            placeholder="Teacher Name (e.g., Dr. Smith)"
            value={newTeacher.name}
            onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
          />
          <input
            type="text"
            placeholder="Subject / Lab Name (e.g., Database Systems)"
            value={newTeacher.subject}
            onChange={(e) => setNewTeacher({ ...newTeacher, subject: e.target.value })}
          />
          <select
            value={newTeacher.department}
            onChange={(e) => setNewTeacher({ ...newTeacher, department: e.target.value, year: '', sections: [] })}
          >
            <option value="">Select Department</option>
            {getAvailableDepartments().map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
          <select
            value={newTeacher.year}
            onChange={(e) => setNewTeacher({ ...newTeacher, year: e.target.value, sections: [] })}
            disabled={!newTeacher.department}
          >
            <option value="">Select Year</option>
            {getAvailableYears().map(year => (
              <option key={year} value={year}>Year {year}</option>
            ))}
          </select>
        </div>

        <div className="lab-checkbox-container">
          <label className="lab-checkbox">
            <input
              type="checkbox"
              checked={newTeacher.isLab}
              onChange={(e) => setNewTeacher({ ...newTeacher, isLab: e.target.checked })}
            />
            <span>This is a Lab (2 consecutive periods, once per week)</span>
          </label>
          <div className="lab-help-text">
            💡 You can add the same teacher for both theory and lab by adding them twice with different subjects
          </div>
        </div>

        {newTeacher.department && newTeacher.year && (
          <div className="sections-selector">
            <label>Select Sections:</label>
            <div className="sections-checkboxes">
              {getAvailableSections().map(section => (
                <label key={section} className="section-checkbox">
                  <input
                    type="checkbox"
                    checked={newTeacher.sections.includes(section)}
                    onChange={() => toggleSection(section)}
                  />
                  <span>Section {section}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <button 
          type="button" 
          onClick={handleAddTeacher} 
          className="btn-add"
          disabled={!newTeacher.name || !newTeacher.subject || newTeacher.sections.length === 0}
        >
          + Add Teacher
        </button>
      </div>

      {teachers.length > 0 && (
        <div className="teachers-list">
          <h3>Added Teachers ({teachers.length})</h3>
          <div className="teachers-info-note">
            💡 Tip: Same teacher can be added multiple times for different subjects (e.g., Theory + Lab)
          </div>
          {teachers.map((teacher, index) => (
            <div key={teacher.id || index} className="teacher-card">
              <div className="teacher-info">
                <strong>{teacher.name}</strong>
                <span>{teacher.subject} - {teacher.department} Year {teacher.year} {teacher.isLab && '🧪 LAB'}</span>
                <span className="sections-badge">
                  Sections: {teacher.sections.join(', ')}
                </span>
                {teacher.isLab && (
                  <span className="lab-badge">Lab Session (2 periods, once per week)</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemoveTeacher(teacher.id)}
                className="btn-remove"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="button-group">
          {canGoBack && (
            <button type="button" onClick={onBack} className="btn-secondary">
              Back
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Next'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default TeacherManagement;
