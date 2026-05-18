import * as LocalDB from './firebase-local.js';

let app = null;
let auth = null;
let db = null;
let firebase = null;
let useLocalMode = false;

function getFirebaseConfig(){
  const config = window.FIREBASE_CONFIG;
  if(!config){
    console.warn('⚠️  window.FIREBASE_CONFIG not found. Ensure Firebase config is loaded before app initialization.');
    return null;
  }
  if(!config.apiKey || !config.projectId){
    console.error('❌ Firebase config incomplete. Missing required fields:', config);
    return null;
  }
  console.log('✅ Firebase config found:', config.projectId);
  return config;
}

async function loadFirebaseModules(){
  if(firebase) return firebase;
  const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.10.0/firebase-app.js');
  const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut: firebaseSignOut, onAuthStateChanged } = await import('https://www.gstatic.com/firebasejs/10.10.0/firebase-auth.js');
  const { getFirestore, collection, query, where, orderBy, getDocs, addDoc, doc, getDoc, updateDoc, deleteDoc } = await import('https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js');
  firebase = { initializeApp, getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, firebaseSignOut, onAuthStateChanged, getFirestore, collection, query, where, orderBy, getDocs, addDoc, doc, getDoc, updateDoc, deleteDoc };
  return firebase;
}

export async function initializeFirebase(){
  if(useLocalMode || app) return;
  
  const config = getFirebaseConfig();
  if(!config){
    console.log('ℹ️  Firebase config not found. Using local storage mode for development.');
    useLocalMode = true;
    LocalDB.enableLocalMode();
    LocalDB.initializeLocal();
    return;
  }
  
  try{
    const fb = await loadFirebaseModules();
    app = fb.initializeApp(config);
    auth = fb.getAuth(app);
    db = fb.getFirestore(app);
    console.log('✅ Firebase initialized');
  }catch(e){
    console.warn('Firebase init failed, falling back to local mode:', e.message);
    useLocalMode = true;
    LocalDB.enableLocalMode();
    LocalDB.initializeLocal();
  }
}

export function getCurrentUser(){
  if(useLocalMode) return LocalDB.getCurrentUserLocal();
  return auth?.currentUser || null;
}

export function authStateListener(callback){
  if(useLocalMode) return LocalDB.authStateListenerLocal(callback);
  if(!auth) return () => {};
  return firebase?.onAuthStateChanged(auth, callback) || (() => {});
}

export async function signInUser(email, password){
  if(useLocalMode) return LocalDB.signInUserLocal(email, password);
  
  if(!auth) await initializeFirebase();
  if(useLocalMode) return LocalDB.signInUserLocal(email, password);
  
  try{
    const fb = await loadFirebaseModules();
    return await fb.signInWithEmailAndPassword(auth, email, password);
  }catch(e){
    console.warn('Firebase sign in failed, trying local mode:', e.message);
    useLocalMode = true;
    LocalDB.initializeLocal();
    return await LocalDB.signInUserLocal(email, password);
  }
}

export async function signUpUser(email, password){
  if(useLocalMode) return LocalDB.signUpUserLocal(email, password);
  
  if(!auth) await initializeFirebase();
  if(useLocalMode) return LocalDB.signUpUserLocal(email, password);
  
  try{
    const fb = await loadFirebaseModules();
    return await fb.createUserWithEmailAndPassword(auth, email, password);
  }catch(e){
    console.warn('Firebase sign up failed, trying local mode:', e.message);
    useLocalMode = true;
    LocalDB.initializeLocal();
    return await LocalDB.signUpUserLocal(email, password);
  }
}

export async function signOutUser(){
  if(useLocalMode) return LocalDB.signOutUserLocal();
  
  if(!auth) await initializeFirebase();
  if(useLocalMode) return LocalDB.signOutUserLocal();
  
  try{
    const fb = await loadFirebaseModules();
    return await fb.firebaseSignOut(auth);
  }catch(e){
    console.warn('Firebase sign out failed:', e.message);
    useLocalMode = true;
    return await LocalDB.signOutUserLocal();
  }
}

export async function fetchResumesForUser(uid){
  if(useLocalMode) return LocalDB.fetchResumesForUserLocal(uid);
  
  if(!db) await initializeFirebase();
  if(useLocalMode) return LocalDB.fetchResumesForUserLocal(uid);
  
  try{
    const fb = await loadFirebaseModules();
    const q = fb.query(fb.collection(db, 'resumes'), fb.where('userId', '==', uid), fb.orderBy('createdAt', 'desc'));
    const snapshot = await fb.getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }catch(e){
    console.error('Fetch resumes failed:', e.message);
    return [];
  }
}

export async function createResumeForUser(uid, payload){
  if(useLocalMode) return LocalDB.createResumeForUserLocal(uid, payload);
  
  if(!db) await initializeFirebase();
  if(useLocalMode) return LocalDB.createResumeForUserLocal(uid, payload);
  
  try{
    const fb = await loadFirebaseModules();
    return await fb.addDoc(fb.collection(db, 'resumes'), {
      userId: uid,
      resume_json: payload.resume_json,
      selected_template: payload.selected_template,
      ats_score: payload.ats_score ?? null,
      createdAt: payload.createdAt || new Date().toISOString(),
      updatedAt: payload.updatedAt || new Date().toISOString(),
    });
  }catch(e){
    console.error('Create resume failed:', e.message);
    throw e;
  }
}

export async function updateResumeForUser(id, uid, payload){
  if(useLocalMode) return LocalDB.updateResumeForUserLocal(id, uid, payload);
  
  if(!db) await initializeFirebase();
  if(useLocalMode) return LocalDB.updateResumeForUserLocal(id, uid, payload);
  
  try{
    const fb = await loadFirebaseModules();
    const ref = fb.doc(db, 'resumes', id);
    const existing = await fb.getDoc(ref);
    if(!existing.exists() || existing.data().userId !== uid){
      throw new Error('Resume not found or access denied.');
    }
    await fb.updateDoc(ref, {
      resume_json: payload.resume_json,
      selected_template: payload.selected_template,
      ats_score: payload.ats_score ?? null,
      updatedAt: payload.updatedAt || new Date().toISOString(),
    });
  }catch(e){
    console.error('Update resume failed:', e.message);
    throw e;
  }
}

export async function deleteResumeForUser(id, uid){
  if(useLocalMode) return LocalDB.deleteResumeForUserLocal(id, uid);
  
  if(!db) await initializeFirebase();
  if(useLocalMode) return LocalDB.deleteResumeForUserLocal(id, uid);
  
  try{
    const fb = await loadFirebaseModules();
    const ref = fb.doc(db, 'resumes', id);
    const existing = await fb.getDoc(ref);
    if(!existing.exists() || existing.data().userId !== uid){
      throw new Error('Resume not found or access denied.');
    }
    await fb.deleteDoc(ref);
  }catch(e){
    console.error('Delete resume failed:', e.message);
    throw e;
  }
}

export async function loadResumeById(id, uid){
  if(useLocalMode) return LocalDB.loadResumeByIdLocal(id, uid);
  
  if(!db) await initializeFirebase();
  if(useLocalMode) return LocalDB.loadResumeByIdLocal(id, uid);
  
  try{
    const fb = await loadFirebaseModules();
    const ref = fb.doc(db, 'resumes', id);
    const snapshot = await fb.getDoc(ref);
    if(!snapshot.exists()) return null;
    const data = snapshot.data();
    if(data.userId !== uid) return null;
    return { id: snapshot.id, ...data };
  }catch(e){
    console.error('Load resume failed:', e.message);
    return null;
  }
}
