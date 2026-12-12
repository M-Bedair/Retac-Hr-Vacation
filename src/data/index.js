import { isFirebaseConfigured } from '../lib/firebase'
import { localRepository } from './localRepository'
import { firestoreRepository } from './firestoreRepository'

const forceDemo = import.meta.env.VITE_USE_DEMO_DATA === 'true'

export const dataMode = isFirebaseConfigured && !forceDemo ? 'firebase' : 'demo'
export const repository = dataMode === 'firebase' ? firestoreRepository : localRepository
