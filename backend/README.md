# Timetable Scheduler - Express Backend

Node.js/Express backend with MongoDB for the AI Timetable Scheduler.

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (running locally or MongoDB Atlas)

## Installation

```bash
cd backend
npm install
```

## Configuration

Update `.env` file with your MongoDB connection string:

```
MONGODB_URI=mongodb://localhost:27017/timetable_db
JWT_SECRET=your_secret_key
```

## Running the Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

Server runs on: http://localhost:5000

## API Endpoints

### Authentication
- POST `/api/auth/signup` - Register new user
- POST `/api/auth/login` - Login user

### Configuration
- POST `/api/config/class` - Save class configuration
- POST `/api/config/teachers` - Save teachers
- POST `/api/config/schedule` - Save schedule configuration
- GET `/api/config` - Get user configuration

### Timetable
- POST `/api/timetable/generate` - Generate timetable
- GET `/api/timetable` - Get current timetable
- GET `/api/timetable/history` - Get timetable history (90 days)

## Database Models

- **User**: username, email, password
- **Config**: classConfig, teachers, scheduleConfig
- **Timetable**: schedule array, createdAt
