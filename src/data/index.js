import { isFirebaseConfigured } from '../lib/firebase'
import { firestoreRepository } from './firestoreRepository'

const demo = (import.meta.env.DEV || import.meta.env.MODE === 'test') && import.meta.env.VITE_USE_DEMO_DATA === 'true'
export const dataMode = demo ? 'demo' : isFirebaseConfigured ? 'firebase' : 'unavailable'
export const repository = demo ? (await import('./localRepository')).localRepository : firestoreRepository
