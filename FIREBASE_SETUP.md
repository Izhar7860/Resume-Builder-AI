# Firebase Setup Guide for Resume Builder AI

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click **"Add project"** or **"Create a project"**
3. Enter project name: `resume-builder-ai` (or your preference)
4. Accept the terms and click **Continue**
5. Choose a location (default is fine)
6. Disable Google Analytics (optional, we don't need it)
7. Click **Create project** and wait for completion

## Step 2: Get Your Firebase Config

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Under "Your apps", click the **Web** icon `</>`
3. Register app with nickname: `resume-builder-web`
4. Copy the entire Firebase config object:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};
```

5. Paste this into `index.html` in the Firebase config section:

```html
<script>
  window.FIREBASE_CONFIG = {
   apiKey: "AIzaSyDVw3YMkkMX7lo9HBYPp3Bvg3BrpeGcaN0",
  authDomain: "resume-builder-f4340.firebaseapp.com",
  projectId: "resume-builder-f4340",
  storageBucket: "resume-builder-f4340.firebasestorage.app",
  messagingSenderId: "478022312184",
  appId: "1:478022312184:web:3769c913e346f4f5391b0d",
  measurementId: "G-QVXXK8BZRQ"
  };
</script>
```

## Step 3: Enable Firestore Database

1. In Firebase Console, go to **Build > Firestore Database**
2. Click **Create database**
3. Choose location: same as your project region
4. Start in **Test mode** (for development; secure later with rules)
5. Click **Create**

## Step 4: Create Firestore Security Rules

1. In Firestore, go to **Rules** tab
2. Replace the default rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow authenticated users to create and read their own resumes
    match /resumes/{document=**} {
      allow read, write: if request.auth.uid == resource.data.userId || request.auth.uid == request.resource.data.userId;
      allow create: if request.auth.uid != null && request.auth.uid == request.resource.data.userId;
      allow delete: if request.auth.uid != null && request.auth.uid == resource.data.userId;
    }
  }
}
```

3. Click **Publish**

## Step 5: Enable Email/Password Authentication

1. Go to **Build > Authentication**
2. Click **Get started**
3. Under "Sign-in method", click **Email/Password**
4. Enable **Email/Password** toggle
5. Click **Save**

## Step 6: Create Firestore Collection Structure

The collection is auto-created when you save the first resume, but here's the structure:

**Collection:** `resumes`
**Document fields:**
```javascript
{
  userId: "string (Firebase Auth UID)",
  resume_json: {
    fullName: "string",
    headline: "string",
    email: "string",
    phone: "string",
    address: "string",
    linkedin: "string",
    portfolio: "string",
    professionalSummary: "string",
    skills: "string",
    education: "string",
    experience: "string",
    projects: "string",
    certifications: "string",
    languages: "string"
  },
  selected_template: "string (modern|minimal|corporate|dark)",
  ats_score: "number|null",
  createdAt: "timestamp",
  updatedAt: "timestamp"
}
```

## Step 7: Test Firebase Connection

1. Open `index.html` in your browser
2. Try signing up with an email and password
3. If successful, you'll see the Dashboard
4. Try creating a resume and it should auto-save to Firestore

## Troubleshooting

### "Missing Firebase config" error
- Make sure all Firebase config values are filled in `index.html`
- Check that `window.FIREBASE_CONFIG` is set before any scripts load

### "Permission denied" when saving resumes
- Check that your security rules are published
- Make sure you're logged in (Firebase auth must be enabled)
- Verify `userId` matches `request.auth.uid` in rules

### Firestore writes failing silently
- Open browser DevTools Console (F12)
- Check for error messages
- Verify Firestore database is created and in "Test" mode
- Check security rules allow your user

### Authentication not working
- Verify Email/Password is enabled in Authentication settings
- Check that user account was created (look in Authentication > Users)
- Ensure you're using correct email/password format

## Next Steps

- Set up proper security rules before deploying to production
- Consider adding Google Sign-In for easier authentication
- Set up Cloud Functions for server-side operations if needed
- Monitor Firestore usage in the Console to stay within free tier

## Security Note

The current setup uses **Test mode** which allows anyone to read/write. Before going production:
1. Use the security rules provided above
2. Enable App Check for additional protection
3. Set up proper authentication flow
4. Consider using custom claims for admin features
