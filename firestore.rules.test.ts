// Adversarial "Dirty Dozen" specification test matrix for myTennisPal Firestore Rules
// Intended for execution against @firebase/rules-unit-testing when emulator is available.

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; emailVerified: boolean; email?: string } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile create',
    operation: 'create',
    path: 'users/u1',
    auth: null,
    payload: { uid: 'u1', name: 'Alex' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email profile create',
    operation: 'create',
    path: 'users/u1',
    auth: { uid: 'u1', emailVerified: false, email: 'u1@example.com' },
    payload: { uid: 'u1', name: 'Alex' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII profile get',
    operation: 'get',
    path: 'users/u1',
    auth: { uid: 'u2', emailVerified: true, email: 'u2@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Blanket users collection list',
    operation: 'list',
    path: 'users',
    auth: { uid: 'u1', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing uid mismatch on create',
    operation: 'create',
    path: 'users/u1',
    auth: { uid: 'u1', emailVerified: true, email: 'u1@example.com' },
    payload: { uid: 'u2', email: 'u1@example.com', name: 'Alex' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field role escalation',
    operation: 'update',
    path: 'users/u1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { isAdmin: true, role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned session create without parent user document',
    operation: 'create',
    path: 'users/u1/sessions/clip-1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { id: 'clip-1', userId: 'u1', title: 'Forehand' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Document ID poisoning with invalid characters',
    operation: 'create',
    path: 'users/u1/sessions/bad$id..1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { id: 'bad$id..1', userId: 'u1', title: 'Forehand' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable createdAt tampering on session update',
    operation: 'update',
    path: 'users/u1/sessions/clip-1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client timestamp forgery bypassing request.time',
    operation: 'create',
    path: 'users/u1/sessions/clip-2',
    auth: { uid: 'u1', emailVerified: true },
    payload: { id: 'clip-2', userId: 'u1', createdAt: 1700000000000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized string value poisoning on name field',
    operation: 'update',
    path: 'users/u1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { name: 'A'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-user session collection list',
    operation: 'list',
    path: 'users/u1/sessions',
    auth: { uid: 'u2', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
];
