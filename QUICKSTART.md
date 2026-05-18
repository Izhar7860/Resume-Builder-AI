# Resume Builder AI - Quick Start

## Option 1: Start Immediately (Local Development)

The app works **offline** without Firebase setup!

1. Open `index.html` in your browser
2. The app will auto-detect missing Firebase config and use local storage
3. Create an account, build resumes, and test everything
4. Data persists in your browser's localStorage

✅ This is perfect for **testing, demo, and development**

## Option 2: Set Up Firebase (Production Ready)

For cloud storage and real authentication:

### 2.1 Get Firebase Credentials (5 minutes)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Register a web app (get your config)
4. Copy all 7 values to `index.html`:

```html
<script>
  window.FIREBASE_CONFIG = {
    apiKey: "YOUR_VALUE",
    authDomain: "YOUR_VALUE",
    projectId: "YOUR_VALUE",
    storageBucket: "YOUR_VALUE",
    messagingSenderId: "YOUR_VALUE",
    appId: "YOUR_VALUE",
    measurementId: "YOUR_VALUE"
  };
</script>
```

### 2.2 Enable Firebase Services

1. **Authentication**: Build > Authentication > Enable Email/Password
2. **Firestore**: Build > Firestore Database > Create (Test mode)

### 2.3 Add Security Rules

1. Go to Firestore > Rules tab
2. Paste these rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /resumes/{document=**} {
      allow read, write: if request.auth.uid == resource.data.userId;
      allow create: if request.auth.uid != null;
    }
  }
}
```

3. Click Publish

### 2.4 Test

Open `index.html` and sign up. Your resumes will sync to Firestore! 🎉

---

## What's Stored

**Locally (browser):**
- Resume content
- Templates selected
- ATS scores
- All data in `localStorage`

**Firestore (when configured):**
- Same data, synced to cloud
- Auto-saves every 1.2 seconds
- Secure (each user sees only their resumes)

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Signup failed" | Check email format, strong password |
| Data not saving | Open DevTools (F12), check Console tab |
| Firebase not working | Make sure Firestore is in Test mode |
| Lost data when closing browser | Data is in localStorage - refresh to restore |

---

## Development vs Production

| Feature | Local (No Firebase) | Firebase |
|---------|-------------------|----------|
| Authentication | Demo user | Real auth |
| Storage | Browser localStorage | Cloud Firestore |
| Sharing resumes | Not possible | Possible (future) |
| Offline support | ✅ Full | Only cached |
| Free tier | Forever | Always free |

---

See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for detailed Firebase configuration.
