import { useState, useEffect } from 'react';
import axios from 'axios';
import './WizardSteps.css';

function ClassConfig({ onComplete, onBack, canGoBack }) {
  const [formData, setFormData] = useState({
    academicYear: '',
    configurations: []
  });
  const [currentConfig, setCurrentConfig] = useState({
    department: '',
    year: '',
    sections: 1,
    rooms: []
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const departmentsList = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT'];
  const yearsList = [1, 2, 3, 4];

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
      
      if (response.data && response.data.classConfig) {
        setFormData({
          academicYear: response.data.classConfig.academicYear || '',
          configurations: response.data.classConfig.configurations || []
        });
      }
    } catch (err) {
      console.error('Failed to load saved data:', err.message);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleCurrentConfigChange = (field, value) => {
    if (field === 'sections') {
      const numSections = parseInt(value) || 1;
      // Generate room array for each section
      const rooms = Array.from({ length: numSections }, () => '');
      setCurrentConfig({ ...currentConfig, [field]: value, rooms });
    } else {
      setCurrentConfig({ ...currentConfig, [field]: value });
    }
  };

  const updateRoom = (index, roomNumber) => {
    const updatedRooms = [...currentConfig.rooms];
    updatedRooms[index] = roomNumber;
    setCurrentConfig({ ...currentConfig, rooms: updatedRooms });
  };

  const addConfiguration = () => {
    if (!currentConfig.department || !currentConfig.year || !currentConfig.sections) {
      setError('Please fill all fields');
      return;
    }

    // Check if all rooms are assigned
    const allRoomsAssigned = currentConfig.rooms.every(room => room.trim() !== '');
    if (!allRoomsAssigned) {
      setError('Please assign rooms for all sections');
      return;
    }

    const exists = formData.configurations.find(
      c => c.department === currentConfig.department && c.year === parseInt(currentConfig.year)
    );

    if (exists) {
      setError(`${currentConfig.department} Year ${currentConfig.year} is already configured`);
      return;
    }

    setFormData({
      ...formData,
      configurations: [...formData.configurations, {
        department: currentConfig.department,
        year: parseInt(currentConfig.year),
        sections: parseInt(currentConfig.sections),
        rooms: currentConfig.rooms
      }]
    });

    setCurrentConfig({ department: '', year: '', sections: 1, rooms: [] });
    setError('');
  };

  const removeConfiguration = (index) => {
    setFormData({
      ...formData,
      configurations: formData.configurations.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.configurations.length === 0) {
      setError('Please add at least one department-year configuration');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/config/class', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onComplete();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save configuration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wizard-step">
      {initialLoading ? (
        <div className="loading-state">Loading saved data...</div>
      ) : (
        <>
          <h2>Step 1: Class Configuration</h2>
          <p className="step-description">Configure departments, years, and sections</p>

          {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Academic Year</label>
          <input
            type="text"
            name="academicYear"
            value={formData.academicYear}
            onChange={handleChange}
            placeholder="e.g., 2024-2025"
            required
          />
        </div>

        <div className="add-config-section">
          <h3>Add Department Configuration</h3>
          
          <div className="config-flow">
            <div className="config-step">
              <label>1. Select Department</label>
              <select
                value={currentConfig.department}
                onChange={(e) => handleCurrentConfigChange('department', e.target.value)}
              >
                <option value="">Choose Department</option>
                {departmentsList.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            {currentConfig.department && (
              <div className="config-step">
                <label>2. Select Year</label>
                <select
                  value={currentConfig.year}
                  onChange={(e) => handleCurrentConfigChange('year', e.target.value)}
                >
                  <option value="">Choose Year</option>
                  {yearsList.map(year => (
                    <option key={year} value={year}>Year {year}</option>
                  ))}
                </select>
              </div>
            )}

            {currentConfig.department && currentConfig.year && (
              <div className="config-step">
                <label>3. Number of Sections</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={currentConfig.sections}
                  onChange={(e) => handleCurrentConfigChange('sections', e.target.value)}
                  placeholder="Enter number"
                />
              </div>
            )}

            {currentConfig.department && currentConfig.year && currentConfig.sections && (
              <div className="config-step">
                <label>4. Assign Rooms for Each Section</label>
                <div className="rooms-assignment">
                  {Array.from({ length: parseInt(currentConfig.sections) }, (_, i) => (
                    <div key={i} className="room-input-row">
                      <span className="section-label">Section {String.fromCharCode(65 + i)}:</span>
                      <input
                        type="text"
                        placeholder="Room Number (e.g., R101)"
                        value={currentConfig.rooms[i] || ''}
                        onChange={(e) => updateRoom(i, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentConfig.department && currentConfig.year && currentConfig.sections && 
             currentConfig.rooms.every(r => r.trim() !== '') && (
              <button
                type="button"
                onClick={addConfiguration}
                className="btn-add-config"
              >
                ✓ Add Configuration
              </button>
            )}
          </div>
        </div>

        {formData.configurations.length > 0 && (
          <div className="configurations-list">
            <h3>Configured Classes ({formData.configurations.length})</h3>
            <div className="config-grid">
              {formData.configurations.map((config, index) => (
                <div key={index} className="config-card">
                  <div className="config-info">
                    <div className="config-dept">{config.department}</div>
                    <div className="config-details">
                      Year {config.year} • {config.sections} {config.sections === 1 ? 'Section' : 'Sections'}
                    </div>
                    <div className="config-sections">
                      {Array.from({ length: config.sections }, (_, i) => (
                        <span key={i} className="section-room-badge">
                          {String.fromCharCode(65 + i)}: {config.rooms[i]}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeConfiguration(index)}
                    className="btn-remove-config"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {formData.configurations.length === 0 && (
          <div className="empty-state">
            <p>No configurations added yet. Follow the steps above to add department-year configurations.</p>
          </div>
        )}

        <div className="button-group">
          {canGoBack && (
            <button type="button" onClick={onBack} className="btn-secondary">
              Back
            </button>
          )}
          <button 
            type="submit" 
            className="btn-primary" 
            disabled={loading || formData.configurations.length === 0}
          >
            {loading ? 'Saving...' : 'Next'}
          </button>
        </div>
      </form>
        </>
      )}
    </div>
  );
}

export default ClassConfig;
