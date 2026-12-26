import { initializeApp, getApps, getApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export let isFirebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId && config.authDomain)

let app = null
let db = null
let auth = null

if (isFirebaseConfigured && !((import.meta.env.DEV || import.meta.env.MODE === 'test') && import.meta.env.VITE_USE_DEMO_DATA === 'true')) {
 try {
  app = getApps().length ? getApp() : initializeApp(config)
  db = getFirestore(app)
  auth = getAuth(app)
 } catch {isFirebaseConfigured=false}
}

export { app, db, auth }
export const firebaseConfig = config
