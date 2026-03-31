# MongoDB Setup Guide

## Option 1: Start Local MongoDB (If installed)

### Windows
```bash
# Start MongoDB service
net start MongoDB

# Or if installed manually, run:
"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe"
```

### Check if MongoDB is running
Open MongoDB Compass and try to connect to: `mongodb://127.0.0.1:27017`

## Option 2: Use MongoDB Atlas (Cloud - Recommended)

1. **Go to MongoDB Atlas**: https://www.mongodb.com/cloud/atlas
2. **Login** to your account
3. **Create a Cluster** (if you haven't already)
4. **Get Connection String**:
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - It looks like: `mongodb+srv://username:password@cluster.mongodb.net/`

5. **Update backend/.env**:
   ```
   MONGODB_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/timetable_db
   ```

6. **Whitelist IP Address**:
   - In Atlas, go to "Network Access"
   - Click "Add IP Address"
   - Choose "Allow Access from Anywhere" (for development)

## Current Connection String

Your backend is trying to connect to: `mongodb://127.0.0.1:27017/timetable_db`

This requires MongoDB to be running locally on your computer.

## Quick Test

After setting up MongoDB, test the connection:

1. Open MongoDB Compass
2. Connect using your connection string
3. You should see the `timetable_db` database appear after first use

## Troubleshooting

### "Connection Refused" Error
- MongoDB service is not running
- Start MongoDB service or use MongoDB Atlas

### "Authentication Failed" Error
- Check username and password in connection string
- Ensure user has read/write permissions

### "Network Error" Error (Atlas)
- Whitelist your IP address in Atlas Network Access
- Check internet connection
