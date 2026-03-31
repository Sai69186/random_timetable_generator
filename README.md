# AI-Powered College Timetable Scheduler

A full-stack web application for automatic timetable generation using AI and constraint programming.

## Features

- User authentication (Login/Signup)
- Multi-step wizard for data collection
- Class configuration (year, sections)
- Teacher management
- Schedule configuration (days, timings)
- AI-powered automatic timetable generation
- Timetable display with filtering
- Data persistence with MongoDB

## Technology Stack

### Frontend
- React 18 with JSX
- React Router v6
- Axios for API calls
- CSS Variables for theming

### Backend
- Node.js with Express
- MongoDB with Mongoose
- JWT authentication
- bcrypt for password hashing

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (running locally or MongoDB Atlas)

## Installation

### 1. Install MongoDB

**Option A: Local MongoDB**
- Download and install from https://www.mongodb.com/try/download/community
- Start MongoDB service

**Option B: MongoDB Atlas (Cloud)**
- Create free account at https://www.mongodb.com/cloud/atlas
- Create a cluster and get connection string
- Update `backend/.env` with your connection string

### 2. Backend Setup

```bash
cd backend
npm install

# Update .env file with your MongoDB URI
# MONGODB_URI=mongodb://localhost:27017/timetable_db
# or
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/timetable_db

npm run dev
```

Backend runs on: http://localhost:5000

### 3. Frontend Setup

```bash
cd frontend
npm install
npm start
```

Frontend runs on: http://localhost:3000

## Project Structure

```
timetable-scheduler/
├── backend/                 # Express Backend
│   ├── config/
│   │   └── db.js           # MongoDB connection
│   ├── models/
│   │   ├── User.js         # User model
│   │   ├── Config.js       # Configuration model
│   │   └── Timetable.js    # Timetable model
│   ├── routes/
│   │   ├── auth.js         # Authentication routes
│   │   ├── config.js       # Configuration routes
│   │   └── timetable.js    # Timetable routes
│   ├── middleware/
│   │   └── auth.js         # JWT authentication middleware
│   ├── server.js           # Express server
│   ├── package.json
│   └── .env                # Environment variables
│
├── frontend/               # React Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Wizard.jsx
│   │   │   └── Timetable.jsx
│   │   ├── components/
│   │   │   ├── wizard/
│   │   │   │   ├── ClassConfig.jsx
│   │   │   │   ├── TeacherManagement.jsx
│   │   │   │   └── ScheduleConfig.jsx
│   │   │   └── TimetableView.jsx
│   │   ├── App.jsx
│   │   └── index.jsx
│   └── package.json
│
└── README.md
```

## Usage

1. **Sign Up**: Create a new account
2. **Login**: Login with your credentials
3. **Step 1**: Configure class details (year, sections)
4. **Step 2**: Add teachers and assign subjects
5. **Step 3**: Configure schedule (days, timings)
6. **Generate**: Click "Generate Timetable" to create optimized schedule
7. **View**: See your generated timetable in a grid format

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user

### Configuration (Protected)
- `POST /api/config/class` - Save class configuration
- `POST /api/config/teachers` - Save teachers
- `POST /api/config/schedule` - Save schedule configuration
- `GET /api/config` - Get user configuration

### Timetable (Protected)
- `POST /api/timetable/generate` - Generate timetable
- `GET /api/timetable` - Get current timetable
- `GET /api/timetable/history` - Get timetable history (90 days)

## Environment Variables

Create `backend/.env` file:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/timetable_db
JWT_SECRET=your_jwt_secret_key_change_this_in_production
JWT_EXPIRE=24h
```

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `mongod` or check MongoDB service
- Verify connection string in `.env`
- For MongoDB Atlas, whitelist your IP address

### CORS Error
- Backend CORS is enabled for all origins in development
- For production, update CORS settings in `backend/server.js`

### Port Already in Use
- Change PORT in `backend/.env`
- Update API URL in frontend components

## Future Enhancements

- Advanced constraint programming with OR-Tools
- PDF/CSV export functionality
- Email notifications
- Multi-language support
- Dark mode theme
- Mobile responsive design improvements

## License

MIT
