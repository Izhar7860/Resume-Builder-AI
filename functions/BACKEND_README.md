# Firebase Cloud Functions Backend

This directory contains the serverless backend for Resume Builder AI using Firebase Cloud Functions.

## 📁 Structure

```
functions/
├── index.js                 Main Cloud Functions
├── package.json            Dependencies and scripts
├── .env.example            Environment variables template
└── .gitignore             Git ignore rules
```

## 🚀 Setup Instructions

### 1. Install Firebase CLI
```bash
npm install -g firebase-tools
```

### 2. Initialize Firebase Project
```bash
firebase login
firebase init
```

### 3. Install Dependencies
```bash
cd functions
npm install
```

### 4. Set Environment Variables
```bash
cp .env.example .env
# Edit .env with your Firebase credentials
```

### 5. Test Locally
```bash
npm run serve
```

This will start the Firebase emulator and your functions at:
- Functions Emulator: `http://localhost:5001`
- Firestore Emulator: `http://localhost:8080`

### 6. Deploy to Production
```bash
firebase deploy --only functions
```

## 📡 Available Functions

### 1. **scoreResume** - ATS Score Analysis
- **Method**: POST
- **Endpoint**: `/scoreResume`
- **Request**:
```json
{
  "resume": "John Doe...",
  "jobDescription": "We are looking for..."
}
```
- **Response**:
```json
{
  "score": 75,
  "keywords": ["javascript", "react", "nodejs"],
  "missing": ["typescript", "mongodb"],
  "suggestions": ["Consider adding typescript to your resume"]
}
```

### 2. **saveResume** - Save Resume to Firestore
- **Method**: POST
- **Endpoint**: `/saveResume`
- **Request**:
```json
{
  "userId": "user123",
  "title": "Software Engineer Resume",
  "resumeData": {...}
}
```
- **Response**:
```json
{
  "success": true,
  "resumeId": "resume_doc_id"
}
```

### 3. **getResume** - Retrieve Specific Resume
- **Method**: GET
- **Endpoint**: `/getResume?userId=user123&resumeId=resume123`
- **Response**:
```json
{
  "id": "resume_doc_id",
  "title": "Software Engineer Resume",
  "data": {...},
  "createdAt": "2024-01-15T10:30:00Z"
}
```

### 4. **listResumes** - List All User's Resumes
- **Method**: GET
- **Endpoint**: `/listResumes?userId=user123`
- **Response**:
```json
{
  "resumes": [
    {"id": "res1", "title": "Resume 1", "updatedAt": "..."},
    {"id": "res2", "title": "Resume 2", "updatedAt": "..."}
  ]
}
```

### 5. **deleteResume** - Delete Resume
- **Method**: DELETE
- **Endpoint**: `/deleteResume`
- **Request**:
```json
{
  "userId": "user123",
  "resumeId": "resume123"
}
```
- **Response**:
```json
{
  "success": true
}
```

## 🔐 Security

### Firestore Rules (firestore.rules)
Your Firestore database is protected by rules that ensure:
- Users can only access their own data
- Resumes can only be modified by their owner
- Authentication is required for all operations

### Environment Variables
- Store all sensitive credentials in `.env`
- Never commit `.env` to version control
- Use `firebase functions:secrets:set` for production secrets

## 📊 Database Schema

```
users/
├── {userId}
│   ├── field: email
│   ├── field: name
│   ├── field: resumeCount
│   ├── field: createdAt
│   ├── field: lastModified
│   └── resumes/
│       └── {resumeId}
│           ├── field: title
│           ├── field: data (object)
│           ├── field: createdAt
│           └── field: updatedAt
```

## 🧪 Testing

Run tests locally before deploying:
```bash
npm test
```

Check function logs:
```bash
npm run logs
```

## 🐛 Debugging

1. **Check Emulator Logs**:
```bash
firebase emulators:start --only functions --inspect-functions
```

2. **Check Production Logs**:
```bash
firebase functions:log
```

3. **Common Issues**:
- Ensure CORS is enabled for your frontend domain
- Check Firebase authentication is properly configured
- Verify Firestore rules allow your operations

## 📚 Next Steps

1. Update frontend to call these functions
2. Add user authentication middleware
3. Implement error handling
4. Add data validation
5. Set up monitoring and alerts
6. Configure automatic backups

## 🔗 Related Files

- [Firestore Rules](../firestore.rules)
- [Auth Rules](../firebase.auth.rules)
- [Main App](../index.html)
- [Firebase Setup Guide](../FIREBASE_SETUP.md)
