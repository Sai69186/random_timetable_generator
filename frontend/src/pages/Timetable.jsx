import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import TimetableView from '../components/TimetableView';
import './Timetable.css';

function Timetable() {
  const location = useLocation();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState(location.state?.schedule || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If no schedule in state (e.g. after reload), fetch latest from DB
  useEffect(() => {
    if (schedule.length === 0) {
      fetchLatestTimetable();
    }
  }, []);

  const fetchLatestTimetable = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/timetable', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data?.schedule?.length > 0) {
        setSchedule(response.data.schedule);
      }
    } catch (err) {
      setError('Failed to load saved timetable.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleBackToWizard = () => {
    navigate('/wizard');
  };

  return (
    <div className="timetable-page">
      <header className="timetable-header">
        <h1>Timetable Scheduler</h1>
        <div className="header-actions">
          <button onClick={handleBackToWizard} className="btn-back">
            Back to Wizard
          </button>
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="timetable-content">
        {loading ? (
          <div className="no-schedule">
            <div className="loading-spinner-wrap">
              <div className="spinner"></div>
              <p>Loading timetable...</p>
            </div>
          </div>
        ) : error ? (
          <div className="no-schedule">
            <p style={{ color: '#ef4444' }}>{error}</p>
            <button onClick={handleBackToWizard} className="btn-primary">
              Go to Wizard
            </button>
          </div>
        ) : schedule.length > 0 ? (
          <TimetableView schedule={schedule} />
        ) : (
          <div className="no-schedule">
            <p>No timetable generated yet.</p>
            <button onClick={handleBackToWizard} className="btn-primary">
              Go to Wizard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Timetable;
