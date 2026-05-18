# 🚀 Resume Builder AI with Firebase

A modern, AI-powered resume builder SaaS application with:
- ✅ Firebase Email/Password Authentication
- ✅ Firestore Cloud Database (optional)
- ✅ Works Offline with Local Storage
- ✅ AI-Powered Features (ATS scoring, keyword optimization)
- ✅ Multiple Resume Templates
- ✅ PDF Export
- ✅ Dark/Light Theme

---

## ⚡ Quick Start (Choose One)

### Option A: Test Right Now (Recommended First)
```bash
# 1. Just open the file
Open: index.html in your browser

# 2. Signup with any email and password
# 3. Create and edit resumes
# 4. Everything works locally!
```

**Data Location:** Browser's localStorage (persists when you close the tab)

### Option B: Use Cloud Storage
```bash
# 1. Create Firebase project (5 min, free)
# 2. Copy 7 config values to index.html
# 3. Enable Firestore Database
# 4. Data auto-syncs to cloud
```

**Data Location:** Firebase Firestore (secure cloud database)

---

## 📂 What's Included

```
Resume Builder AI/
├── 📄 index.html                     Main application
├── 🚀 QUICKSTART.md                  Start here for setup
├── 📘 FIREBASE_SETUP.md              Detailed Firebase guide  
├── 📋 SETUP_STATUS.md                Configuration checklist
├── 📜 SETUP.md                       This file
│
├── assets/
│   ├── firebase.js                   Auth wrapper (auto-fallback)
│   ├── firebase-local.js             Local storage backend
│   ├── app.js                        Main app logic
│   ├── ats.js                        ATS scoring engine
│   ├── ai.js                         AI features
│   ├── pdf.js                        PDF export
│   ├── styles.css                    UI styling
│   └── utils.js                      Utilities
│
└── templates/
    ├── modern.html
    ├── minimal.html
    ├── corporate.html
    └── dark.html
```

---

## 🎯 Features

### Authentication
- **Email/Password signup & login**
- **Session persistence** (auto-login on refresh)
- **Logout** (clears session)

### Resume Management  
- **Create** new resumes
- **Edit** with live preview
- **Delete** resumes
- **Auto-save** (every 1.2 seconds)
- **Multiple resumes** (store as many as you need)

### AI Features
- **AI Summary Generator** - Creates professional summaries
- **Skill Suggestions** - Recommends skills from job keywords
- **ATS Scoring** - Analyzes resume quality
- **Keyword Optimization** - Improves keyword matching

### Templates
- Modern (colored, clean)
- Minimal (simple, printable)
- Corporate (professional)
- Dark (eye-friendly)

### Export
- **PDF Download** - Export to professional PDF

### Themes
- **Dark Mode** (default)
- **Light Mode** (toggle button)

---

## 💻 How to Use

### 1. Signup
- Enter email and password
- Click "Create account"
- Auto-logged in

### 2. Create Resume
- Click "Create new" in Dashboard
- Or edit directly in Builder

### 3. Edit
- Fill in your information
- Live preview updates as you type
- Changes auto-save

### 4. Score
- Click "Run ATS" to analyze
- See score breakdown
- Get improvement tips

### 5. Optimize
- Add job keywords
- Click "Keyword optimize"
- Skills updated for job match

### 6. Export
- Click "Download PDF"
- Save to your computer
- Ready to submit

---

## 🔧 Configuration

### Without Firebase (Default)
App works immediately - no setup needed!

### With Firebase
Edit `index.html` and fill in your Firebase config:

```html
<script>
  window.FIREBASE_CONFIG = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID",
    measurementId: "YOUR_MEASUREMENT_ID"
  };
</script>
```

See **QUICKSTART.md** for step-by-step Firebase setup.

---

## 📱 Browser Support

- Chrome/Chromium ✅
- Firefox ✅
- Safari ✅
- Edge ✅
- Mobile browsers ✅

---

## 🔒 Privacy & Security

### Local Mode (Default)
- ✅ All data stays in your browser
- ✅ Nothing sent to any server
- ✅ Your data is private
- ⚠️ Lost if you clear browser data

### Firebase Mode
- ✅ Encrypted storage in Google Cloud
- ✅ Only you can access your data
- ✅ Auto-backed up
- ✅ Secure authentication
- ⚠️ Requires Firebase account (free)

---

## 🚀 Deploy

### Option 1: Vercel (Recommended)
```bash
# 1. Push code to GitHub
# 2. Import to Vercel
# 3. Done! Auto-deployed
```

### Option 2: Netlify
```bash
# 1. Push code to GitHub
# 2. Import to Netlify
# 3. Done! Auto-deployed
```

### Option 3: Firebase Hosting
```bash
# 1. npm install -g firebase-tools
# 2. firebase init
# 3. firebase deploy
```

### Option 4: Self-Host
- Any web server (Apache, Nginx)
- Static files only (no backend needed)
- Just point to `index.html`

---

## ❓ Troubleshooting

| Problem | Solution |
|---------|----------|
| Signup fails | Check email format, use strong password |
| Data disappears | In Firebase mode, check Firestore in console |
| Offline doesn't work | Make sure JavaScript is enabled |
| Can't download PDF | Check browser download settings |
| Templates not showing | Ensure `templates/` folder has HTML files |

See **SETUP_STATUS.md** for debugging help.

---

## 📚 More Info

- **QUICKSTART.md** - Get running in 2 minutes
- **FIREBASE_SETUP.md** - Complete Firebase guide
- **SETUP_STATUS.md** - Configuration checklist
- **TODO.md** - Feature roadmap

---

## 📄 License

This project uses open-source libraries:
- Firebase SDK (Apache 2.0)
- html2pdf (MIT)
- AOS (MIT)
- Font Awesome (CC BY 4.0)

---

## 🎉 Ready?

1. **Open `index.html` in your browser**
2. **Signup with any email/password**
3. **Start building resumes!**

That's it - the app is fully functional right now. 🚀

No setup required to start testing. Firebase is optional for production.

---

## 📞 Need Help?

1. Check the guides in this folder
2. Open DevTools (F12) to see console logs
3. Try test account first
4. Clear browser cache if stuck

Enjoy building amazing resumes! ✨
