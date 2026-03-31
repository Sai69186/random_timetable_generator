import React, { useState } from 'react';

function DataForm({ initialData, onGenerate, loading }) {
  const [formData, setFormData] = useState(initialData);

  const handleSubmit = (e) => {
    e.preventDefault();
    onGenerate(formData);
  };

  const addCourse = () => {
    setFormData({
      ...formData,
      courses: [...formData.courses, { id: '', name: '', credits: 3, teacher: '' }]
    });
  };

  const updateCourse = (index, field, value) => {
    const updated = [...formData.courses];
    updated[index][field] = value;
    setFormData({ ...formData, courses: updated });
  };

  return (
    <div className="data-form">
      <h2>Configure Schedule Data</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-section">
          <h3>Courses</h3>
          {formData.courses.map((course, idx) => (
            <div key={idx} className="course-row">
              <input
                placeholder="Course ID"
                value={course.id}
                onChange={(e) => updateCourse(idx, 'id', e.target.value)}
                required
              />
              <input
                placeholder="Course Name"
                value={course.name}
                onChange={(e) => updateCourse(idx, 'name', e.target.value)}
                required
              />
              <input
                placeholder="Teacher ID"
                value={course.teacher}
                onChange={(e) => updateCourse(idx, 'teacher', e.target.value)}
                required
              />
            </div>
          ))}
          <button type="button" onClick={addCourse}>+ Add Course</button>
        </div>

        <button type="submit" className="generate-btn" disabled={loading}>
          {loading ? 'Generating...' : '🚀 Generate Timetable'}
        </button>
      </form>
    </div>
  );
}

export default DataForm;
