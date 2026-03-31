# MongoDB Connection Check

## Current Status: ❌ MongoDB Not Connected

The backend cannot connect to MongoDB at `mongodb://localhost:27017`

## Quick Check Steps:

### 1. Open MongoDB Compass
- Launch MongoDB Compass application
- Try to connect using: `mongodb://localhost:27017`
- If it connects successfully, MongoDB is running

### 2. If Compass Cannot Connect:

**Option A: Start MongoDB Service (Windows)**
```bash
# Open Command Prompt as Administrator
net start MongoDB
```

**Option B: Start MongoDB Manually**
```bash
# Find your MongoDB installation (usually):
C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe

# Or
C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe
```

**Option C: Use MongoDB Atlas (Cloud)**
If local MongoDB is not working, use MongoDB Atlas:
1. Go to: https://cloud.mongodb.com
2. Login to your account
3. Click "Connect" on your cluster
4. Choose "Connect your application"
5. Copy the connection string (looks like: `mongodb+srv://...`)
6. Update `backend/.env`:
   ```
   MONGODB_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/timetable_db
   ```

### 3. Verify MongoDB is Running

**Check if mongod process is running:**
```bash
tasklist | findstr mongod
```

If you see `mongod.exe` in the output, MongoDB is running.

### 4. After Starting MongoDB

The backend will automatically reconnect. You should see:
```
✅ MongoDB connected successfully
```

## Need Help?

If you're still having issues:
1. Check if MongoDB is installed: Look for MongoDB folder in Program Files
2. Try MongoDB Compass - it's the easiest way to verify MongoDB is working
3. Consider using MongoDB Atlas (cloud) - no local installation needed
