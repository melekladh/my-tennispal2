import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CoachingReport,
  DominantHand,
  MediaKind,
  PlayerProfile,
  SessionPhase,
  StrokeSession,
  StrokeSummaryMetrics,
  StrokeType,
} from '../types/tennis';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function clampStr(value: string | undefined, maxLen: number, fallback = ''): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function clampList(values: string[] | undefined, maxItems: number, fallback: string[]): string[] {
  const cleaned = (values ?? [])
    .map((v) => clampStr(v, 80))
    .filter(Boolean)
    .slice(0, maxItems);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeSafeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function stripUndefinedDeep<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return input;
}

export async function loadUserProfile(uid: string): Promise<PlayerProfile | null> {
  const safeUid = sanitizeSafeId(uid);
  const path = `users/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<PlayerProfile>;
    if (!data.courtSurface || !data.name) return null;
    return {
      name: data.name,
      age: data.age ?? '',
      gender: data.gender ?? 'Prefer not to say',
      courtSurface: data.courtSurface,
      referralSource: data.referralSource ?? 'Other',
      playingDuration: data.playingDuration ?? '6 months – 2 years',
      skillLevel: data.skillLevel ?? 'Intermediate',
      playFrequency: data.playFrequency ?? '2–3 times a week',
      competitionLevel: data.competitionLevel ?? 'Never',
      mainGoal: data.mainGoal ?? 'Improve my technique',
      improveFocus: data.improveFocus ?? 'Forehand',
      targetAchievement: data.targetAchievement ?? 'Reach an advanced level',
      dominantHand: data.dominantHand ?? 'right',
      backhandStyle: data.backhandStyle ?? 'two-handed',
      playingStyle: data.playingStyle ?? 'Aggressive baseline player',
      biggestWeakness: data.biggestWeakness ?? 'Forehand consistency',
      trainingDaysPerWeek: data.trainingDaysPerWeek ?? '3 days',
      injuries: Array.isArray(data.injuries) && data.injuries.length ? data.injuries : ['No injuries'],
      injuryOtherNote: data.injuryOtherNote,
      practiceLocation: data.practiceLocation ?? 'Public tennis court',
      equipment:
        Array.isArray(data.equipment) && data.equipment.length
          ? data.equipment
          : ['Tennis racket and balls'],
      sessionDuration: data.sessionDuration ?? '45 minutes',
      completedAt: data.completedAt ?? new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  email: string,
  profile: PlayerProfile,
): Promise<void> {
  const safeUid = sanitizeSafeId(uid);
  const path = `users/${safeUid}`;
  const docRef = doc(db, 'users', safeUid);

  const sanitizedFields: Record<string, unknown> = {
    email: clampStr(email, 254, 'player@mytennispal.app'),
    name: clampStr(profile.name, 80, 'Player'),
    age: clampStr(profile.age, 3, '25'),
    gender: profile.gender,
    courtSurface: profile.courtSurface,
    referralSource: clampStr(profile.referralSource, 80, 'Other'),
    playingDuration: clampStr(profile.playingDuration, 80, '6 months – 2 years'),
    skillLevel: clampStr(profile.skillLevel, 80, 'Intermediate'),
    playFrequency: clampStr(profile.playFrequency, 80, '2–3 times a week'),
    competitionLevel: clampStr(profile.competitionLevel, 80, 'Never'),
    mainGoal: clampStr(profile.mainGoal, 100, 'Improve my technique'),
    improveFocus: clampStr(profile.improveFocus, 80, 'Forehand'),
    targetAchievement: clampStr(profile.targetAchievement, 100, 'Reach an advanced level'),
    dominantHand: profile.dominantHand,
    backhandStyle: profile.backhandStyle,
    playingStyle: clampStr(profile.playingStyle, 80, 'Aggressive baseline player'),
    biggestWeakness: clampStr(profile.biggestWeakness, 80, 'Forehand consistency'),
    trainingDaysPerWeek: clampStr(profile.trainingDaysPerWeek, 40, '3 days'),
    injuries: clampList(profile.injuries, 10, ['No injuries']),
    practiceLocation: clampStr(profile.practiceLocation, 80, 'Public tennis court'),
    equipment: clampList(profile.equipment, 10, ['Tennis racket and balls']),
    sessionDuration: clampStr(profile.sessionDuration, 40, '45 minutes'),
    completedAt: clampStr(profile.completedAt, 40, new Date().toISOString()),
    updatedAt: serverTimestamp(),
  };

  if (profile.injuries.includes('Other') && profile.injuryOtherNote?.trim()) {
    sanitizedFields.injuryOtherNote = clampStr(profile.injuryOtherNote, 240);
  }

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, sanitizedFields);
    } else {
      await setDoc(docRef, {
        uid: safeUid,
        ...sanitizedFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface StoredSessionMetadata {
  id: string;
  userId: string;
  title: string;
  strokeType: StrokeType;
  dominantHand: DominantHand;
  phase: SessionPhase;
  mediaKind: MediaKind;
  isBuiltInSample?: boolean;
  summary: StrokeSummaryMetrics;
  report?: CoachingReport;
  clientCreatedAt: string;
}

export async function saveSessionSummary(uid: string, session: StrokeSession): Promise<void> {
  const safeUid = sanitizeSafeId(uid);
  const safeSessionId = sanitizeSafeId(session.id);
  const path = `users/${safeUid}/sessions/${safeSessionId}`;
  const docRef = doc(db, 'users', safeUid, 'sessions', safeSessionId);

  const cleanSummary = stripUndefinedDeep(session.summary);
  const cleanReport = session.report ? stripUndefinedDeep(session.report) : undefined;

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      if (cleanReport) {
        await updateDoc(docRef, {
          report: cleanReport,
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    const payload: Record<string, unknown> = {
      id: safeSessionId,
      userId: safeUid,
      title: clampStr(session.title, 100, 'Tennis Stroke'),
      strokeType: session.strokeType,
      dominantHand: session.dominantHand,
      phase: session.phase,
      mediaKind: session.mediaKind,
      summary: cleanSummary,
      clientCreatedAt: clampStr(session.createdAt, 40, new Date().toISOString()),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (typeof session.isBuiltInSample === 'boolean') {
      payload.isBuiltInSample = session.isBuiltInSample;
    }
    if (cleanReport) {
      payload.report = cleanReport;
    }

    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserSessions(
  uid: string,
  onData: (sessions: StoredSessionMetadata[]) => void,
): Unsubscribe {
  const safeUid = sanitizeSafeId(uid);
  const path = `users/${safeUid}/sessions`;
  const q = query(
    collection(db, 'users', safeUid, 'sessions'),
    where('userId', '==', safeUid),
    limit(25),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as StoredSessionMetadata);
      items.sort((a, b) => (b.clientCreatedAt ?? '').localeCompare(a.clientCreatedAt ?? ''));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function deleteUserSession(uid: string, sessionId: string): Promise<void> {
  const safeUid = sanitizeSafeId(uid);
  const safeSessionId = sanitizeSafeId(sessionId);
  const path = `users/${safeUid}/sessions/${safeSessionId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'sessions', safeSessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Keep reference to orderBy exported or unused avoided cleanly
export { orderBy };
