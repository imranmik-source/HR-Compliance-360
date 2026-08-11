import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, updateDoc, deleteDoc, getDocs, collection, getDocFromServer, getDoc } from 'firebase/firestore';
import { auth } from './firebaseAuth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firestore DB
export const db = getFirestore(initializeApp(firebaseConfig), firebaseConfig.firestoreDatabaseId);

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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection test helper mandated by the skill
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
    return false;
  }
}

// Helper to sanitize document IDs to avoid invalid Firestore paths, slashes, or unprintable characters
export function sanitizeDocId(rawId: string | null | undefined): string {
  if (!rawId) {
    return `DOC_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  }
  const clean = String(rawId)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);

  return clean || `DOC_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

// Core Collection Helper Functions with strict Error Handling and Type Safety

export async function createDocument<T extends { id?: string; code?: string; projectCode?: string }>(
  collectionName: string,
  rawDocId: string,
  data: T
): Promise<void> {
  const docId = sanitizeDocId(rawDocId);
  const path = `${collectionName}/${docId}`;
  try {
    await setDoc(doc(db, collectionName, docId), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateDocument<T>(
  collectionName: string,
  rawDocId: string,
  data: Partial<T>
): Promise<void> {
  const docId = sanitizeDocId(rawDocId);
  const path = `${collectionName}/${docId}`;
  try {
    await updateDoc(doc(db, collectionName, docId), data as any);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteDocument(
  collectionName: string,
  rawDocId: string
): Promise<void> {
  const docId = sanitizeDocId(rawDocId);
  const path = `${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchCollection<T>(collectionName: string): Promise<T[]> {
  try {
    const querySnapshot = await getDocs(collection(db, collectionName));
    const list: T[] = [];
    querySnapshot.forEach((doc) => {
      list.push(doc.data() as T);
    });
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionName);
  }
}

export async function fetchDocument<T>(collectionName: string, rawDocId: string): Promise<T | null> {
  const docId = sanitizeDocId(rawDocId);
  const path = `${collectionName}/${docId}`;
  try {
    const docSnap = await getDoc(doc(db, collectionName, docId));
    if (docSnap.exists()) {
      return docSnap.data() as T;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Perform a differential sync of an array state to Firestore.
 * This determines added, updated, and deleted items and makes the minimum required Firestore calls.
 */
export async function syncCollectionDiff<T extends { [key: string]: any }>(
  collectionName: string,
  keyField: string,
  prev: T[],
  next: T[]
): Promise<void> {
  const prevMap = new Map(prev.map(item => [sanitizeDocId(item[keyField]), item]));
  const nextMap = new Map(next.map(item => [sanitizeDocId(item[keyField]), item]));

  // 1. Process added or updated items (use setDoc via createDocument for atomic upserts)
  for (const [key, item] of nextMap.entries()) {
    if (!key) continue;
    const prevItem = prevMap.get(key);
    if (!prevItem || JSON.stringify(prevItem) !== JSON.stringify(item)) {
      try {
        await createDocument(collectionName, key, item);
      } catch (e) {
        console.error(`Error syncing item ${key} in ${collectionName}:`, e);
      }
    }
  }

  // 2. Process deleted items
  for (const key of prevMap.keys()) {
    if (!key) continue;
    if (!nextMap.has(key)) {
      try {
        await deleteDocument(collectionName, key);
      } catch (e) {
        console.error(`Error deleting item ${key} in ${collectionName}:`, e);
      }
    }
  }
}
