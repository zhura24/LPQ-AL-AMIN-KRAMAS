import { initializeApp } from 'firebase/app';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const firebaseApp = initializeApp(firebaseConfig);
const firestoreDatabaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-524f7e79-e03e-4f44-8d10-e4ea5ce3343e';
export const db = getFirestore(firebaseApp, firestoreDatabaseId);

// Auth state mirrored from `firebaseAuth.ts`. Keeping the value here avoids
// importing the auth SDK into the public bundle just to redact error logs.
let authSnapshot: { isAnonymous: boolean | null } = { isAnonymous: null };

export function setAuthSnapshot(next: { isAnonymous: boolean | null }): void {
  authSnapshot = next;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'kerikilhd01@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    // Identity is deliberately redacted: this object is logged to the console
    // and rethrown into the error boundary, which is visible on shared devices.
    authInfo: {
      isAnonymous: authSnapshot.isAnonymous,
    },
    operationType,
    path,
  };
  console.error(
    `Firestore Error [${operationType}] ${path ?? '-'}:`,
    errInfo.error
  );
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
    }
  }
}
