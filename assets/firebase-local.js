// Local storage fallback for Firebase (useful during development)
// If Firebase config is missing, this allows offline-first testing

import { safeText } from './utils.js';

let localDb = {};

function getLocalDb(){
  try{
    const stored = localStorage.getItem('resumeBuilder_localDb_v1');
    if(stored) localDb = JSON.parse(stored);
  }catch{
    localDb = {};
  }
  return localDb;
}

function saveLocalDb(){
  try{
    localStorage.setItem('resumeBuilder_localDb_v1', JSON.stringify(localDb));
  }catch(e){
    console.warn('LocalDB save failed:', e);
  }
}

let mockUser = null;

export function enableLocalMode(){
  console.warn('⚠️  Using LOCAL STORAGE mode (Firebase not configured). Data persists locally only.');
  return true;
}

export function initializeLocal(){
  mockUser = { uid: 'local-user-' + Math.random().toString(36).slice(2), email: 'local@dev' };
  getLocalDb();
}

export function getCurrentUserLocal(){
  return mockUser;
}

export function authStateListenerLocal(callback){
  if(mockUser) callback(mockUser);
  return () => {};
}

export async function signInUserLocal(email, password){
  if(!email || !password) throw new Error('Email and password required');
  mockUser = { uid: 'local-' + Math.random().toString(36).slice(2), email };
  return { user: mockUser };
}

export async function signUpUserLocal(email, password){
  if(!email || !password) throw new Error('Email and password required');
  mockUser = { uid: 'local-' + Math.random().toString(36).slice(2), email };
  return { user: mockUser };
}

export async function signOutUserLocal(){
  mockUser = null;
  return {};
}

export async function fetchResumesForUserLocal(uid){
  const db = getLocalDb();
  if(!db[uid]) return [];
  return Object.values(db[uid] || {}).sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  );
}

export async function createResumeForUserLocal(uid, payload){
  const db = getLocalDb();
  if(!db[uid]) db[uid] = {};
  
  const id = 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  db[uid][id] = {
    id,
    userId: uid,
    resume_json: payload.resume_json,
    selected_template: payload.selected_template,
    ats_score: payload.ats_score ?? null,
    createdAt: payload.createdAt || new Date().toISOString(),
    updatedAt: payload.updatedAt || new Date().toISOString(),
  };
  saveLocalDb();
  
  return { id };
}

export async function updateResumeForUserLocal(id, uid, payload){
  const db = getLocalDb();
  if(!db[uid] || !db[uid][id]){
    throw new Error('Resume not found');
  }
  
  db[uid][id] = {
    ...db[uid][id],
    resume_json: payload.resume_json,
    selected_template: payload.selected_template,
    ats_score: payload.ats_score ?? null,
    updatedAt: payload.updatedAt || new Date().toISOString(),
  };
  saveLocalDb();
}

export async function deleteResumeForUserLocal(id, uid){
  const db = getLocalDb();
  if(!db[uid] || !db[uid][id]){
    throw new Error('Resume not found');
  }
  
  delete db[uid][id];
  saveLocalDb();
}

export async function loadResumeByIdLocal(id, uid){
  const db = getLocalDb();
  if(!db[uid] || !db[uid][id]) return null;
  return db[uid][id];
}
