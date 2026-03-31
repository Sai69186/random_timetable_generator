import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './WizardSteps.css';

function ScheduleConfig({ onComplete, onBack, canGoBack }) {
  const [formData, setFormData] = useState({
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    startTime: '09:00',
    endTime: '16:00',
    periodDuration: 60,
    breaks: [
      { name: 'Short Break', startTime: '11:00', duration: 15 },
      { name: 'Lunch Break', startTime: '13:00', duration: 45 }
    ]
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const navigate = useNavigate();

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Load saved data on component mount
  useEffect(() => {
    loadSavedData();
  }, []);

  const loadSavedData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setInitialLoading(false);
        return;
      }
      const response = await axios.get('http://localhost:5000/api/config', {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000
      });
      
      if (response.data && response.data.scheduleConfig) {
        setFormData({
          workingDays: response.data.scheduleConfig.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          startTime: response.data.scheduleConfig.startTime || '09:00',
          endTime: response.data.scheduleConfig.endTime || '16:00',
          periodDuration: response.data.scheduleConfig.periodDuration || 60,
          breaks: response.data.scheduleConfig.breaks || [
            { name: 'Short Break', startTime: '11:00', duration: 15 },
            { name: 'Lunch Break', startTime: '13:00', duration: 45 }
          ]
        });
      }
    } catch (err) {
      console.error('Failed to load saved data:', err.message);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleDayToggle = (day) => {
    if (formData.workingDays.includes(day)) {
      setFormData({
        ...formData,
        workingDays: formData.workingDays.filter(d => d !== day)
      });
    } else {
      setFormData({
        ...formData,
        workingDays: [...formData.workingDays, day]
      });
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const addBreak = () => {
    setFormData({
      ...formData,
      breaks: [...formData.breaks, { name: '', startTime: '', duration: 15 }]
    });
  };

  const removeBreak = (index) => {
    setFormData({
      ...formData,
      breaks: formData.breaks.filter((_, i) => i !== index)
    });
  };

  const updateBreak = (index, field, value) => {
    const updated = [...formData.breaks];
    updated[index][field] = field === 'duration' ? parseInt(value) : value;
    setFormData({ ...formData, breaks: updated });
  };

  const calculatePeriods = () => {
    const start = new Date(`2000-01-01T${formData.startTime}`);
    const end = new Date(`2000-01-01T${formData.endTime}`);
    const totalMinutes = (end - start) / 60000;
    
    const breakMinutes = formData.breaks.reduce((sum, b) => sum + b.duration, 0);
    const availableMinutes = totalMinutes - breakMinutes;
    
    return Math.floor(availableMinutes / formData.periodDuration);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/config/schedule', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onComplete();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save schedule configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTimetable = async () => {
    setError('');
    setGenerating(true);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:5000/api/timetable/generate',
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 60000 // 60 second timeout
        }
      );

      if (!response.data?.schedule || response.data.schedule.length === 0) {
        setError('Timetable generation returned empty schedule. Check your configuration.');
        return;
      }

      navigate('/timetable', { state: { schedule: response.data.schedule } });
    } catch (err) {
      if (err.code === 'ECONNABORTED') {
        setError('Generation timed out. Try reducing the number of sections or subjects.');
      } else {
        setError(err.response?.data?.error || 'Failed to generate timetable. Please check your configuration.');
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="wizard-step">
      {initialLoading ? (
        <div className="loading-state">Loading saved data...</div>
      ) : (
        <>
          <h2>Step 3: Schedule Configuration</h2>
          <p className="step-description">Configure schedule pattern, timings, and breaks</p>

          {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Working Days</label>
          <div className="days-selector">
            {days.map((day) => (
              <label key={day} className="day-checkbox">
                <input
                  type="checkbox"
                  checked={formData.workingDays.includes(day)}
                  onChange={() => handleDayToggle(day)}
                />
                <span>{day.slice(0, 3)}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Start Time</label>
            <input
              type="time"
              name="startTime"
              value={formData.startTime}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>End Time</label>
            <input
              type="time"
              name="endTime"
              value={formData.endTime}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Period Duration (minutes)</label>
            <input
              type="number"
              name="periodDuration"
              value={formData.periodDuration}
              onChange={handleChange}
              min="30"
              max="120"
              required
            />
          </div>
        </div>

        <div className="breaks-section">
          <div className="section-header">
            <h3>Breaks</h3>
            <button type="button" onClick={addBreak} className="btn-add-small">
              + Add Break
            </button>
          </div>

          {formData.breaks.map((breakItem, index) => (
            <div key={index} className="break-row">
              <input
                type="text"
                placeholder="Break Name"
                value={breakItem.name}
                onChange={(e) => updateBreak(index, 'name', e.target.value)}
                required
              />
              <input
                type="time"
                value={breakItem.startTime}
                onChange={(e) => updateBreak(index, 'startTime', e.target.value)}
                required
              />
              <input
                type="number"
                placeholder="Duration (min)"
                value={breakItem.duration}
                onChange={(e) => updateBreak(index, 'duration', e.target.value)}
                min="5"
                max="60"
                required
              />
              <button
                type="button"
                onClick={() => removeBreak(index)}
                className="btn-remove-small"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <div className="periods-info">
          <strong>Total Periods per day:</strong> {calculatePeriods()}
          <span className="info-text">
            (excluding {formData.breaks.reduce((sum, b) => sum + b.duration, 0)} minutes of breaks)
          </span>
        </div>

        <div className="button-group">
          {canGoBack && (
            <button type="button" onClick={onBack} className="btn-secondary">
              Back
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </form>

      <div className="generate-section">
        <button
          type="button"
          onClick={handleGenerateTimetable}
          className="btn-generate"
          disabled={generating}
        >
          {generating ? 'Generating Timetable...' : '🚀 Generate Timetable'}
        </button>
      </div>
        </>
      )}
    </div>
  );
}

export default ScheduleConfig;
