import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ClassConfig from '../components/wizard/ClassConfig';
import TeacherManagement from '../components/wizard/TeacherManagement';
import ScheduleConfig from '../components/wizard/ScheduleConfig';
import './Wizard.css';

function Wizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState([]);
  const navigate = useNavigate();

  const steps = [
    { number: 1, title: 'Class Configuration', component: ClassConfig },
    { number: 2, title: 'Teacher Management', component: TeacherManagement },
    { number: 3, title: 'Schedule Configuration', component: ScheduleConfig }
  ];

  const handleStepComplete = (stepNumber) => {
    if (!completedSteps.includes(stepNumber)) {
      setCompletedSteps([...completedSteps, stepNumber]);
    }
    if (stepNumber < 3) {
      setCurrentStep(stepNumber + 1);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const CurrentStepComponent = steps[currentStep - 1].component;

  const calculateProgressWidth = () => {
    if (currentStep === 1) return '0%';
    if (currentStep === 2) return '50%';
    return '100%';
  };

  return (
    <div className="wizard-container">
      <header className="wizard-header">
        <h1>Timetable Scheduler</h1>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </header>

      <div className="wizard-content">
        <div className="wizard-progress">
          <div className="progress-steps">
            <div className="progress-line" style={{ width: calculateProgressWidth() }}></div>
            {steps.map((step) => (
              <div key={step.number} className="progress-step">
                <div className={`step-circle ${currentStep === step.number ? 'active' : ''} ${completedSteps.includes(step.number) ? 'completed' : ''}`}>
                  {completedSteps.includes(step.number) ? '' : step.number}
                </div>
                <div className={`step-label ${currentStep === step.number ? 'active' : ''} ${completedSteps.includes(step.number) ? 'completed' : ''}`}>
                  {step.title}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="wizard-card">
          <CurrentStepComponent
            onComplete={() => handleStepComplete(currentStep)}
            onBack={() => setCurrentStep(currentStep - 1)}
            canGoBack={currentStep > 1}
          />
        </div>
      </div>
    </div>
  );
}

export default Wizard;
