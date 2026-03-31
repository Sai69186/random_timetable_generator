# Project Structure

## Overview
AI-powered college timetable scheduler with React frontend and Flask backend.

```
timetable-scheduler/
├── frontend/                    # React Frontend (JSX)
│   ├── public/
│   │   └── index.html          # HTML template
│   ├── src/
│   │   ├── App.jsx             # Main React component (JSX)
│   │   ├── App.css             # Main styles (uses CSS variables)
│   │   ├── index.jsx           # React entry point
│   │   ├── theme.jsx           # Theme configuration (JS object)
│   │   ├── styles/
│   │   │   └── variables.css   # CSS variables for theming
│   │   └── components/
│   │       ├── DataForm.jsx    # Form component (JSX)
│   │       └── TimetableView.jsx # Timetable display (JSX)
│   └── package.json            # Frontend dependencies
│
├── api/                        # Flask Backend
│   ├── app.py                  # REST API endpoints
│   └── requirements.txt        # API dependencies
│
├── src/                        # Core AI Logic
│   ├── scheduler.py            # Constraint programming solver
│   ├── constraints.py          # Constraint definitions
│   └── utils.py                # Helper functions
│
├── data/
│   └── sample_data.json        # Sample courses/teachers/rooms
│
├── main.py                     # CLI entry point
├── requirements.txt            # Python dependencies
├── THEMING_GUIDE.md           # How to customize theme
└── PROJECT_STRUCTURE.md       # This file
```

## Technology Stack

### Frontend (React JSX)
- React 18.2.0
- Axios for API calls
- CSS Variables for theming
- Functional components with hooks

### Backend (Flask)
- Flask 3.0+ REST API
- Flask-CORS for cross-origin requests
- Google OR-Tools for constraint solving

### AI/ML
- Constraint Programming (CP-SAT solver)
- Optimization algorithms
- Automatic conflict resolution

## Running the Project

### Start Backend
```bash
cd api
python app.py
```
Runs on: http://localhost:5000

### Start Frontend
```bash
cd frontend
npm start
```
Runs on: http://localhost:3000

## Key Features
✓ React JSX components
✓ CSS Variables for easy theming
✓ AI-powered scheduling
✓ Real-time timetable generation
✓ Constraint satisfaction solving
✓ REST API architecture

## Next Step: Theming
See THEMING_GUIDE.md for customization options.
