import { auth } from './firebase';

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

export function formatFirestoreUserError(err: unknown, fallbackArabic: string): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (!raw) return fallbackArabic;

  let inner = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: unknown };
    if (parsed && typeof parsed.error === 'string') {
      inner = parsed.error;
    }
  } catch {
    // plain string error
  }

  const lower = inner.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('insufficient permissions') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return 'ليست لديك صلاحية لتنفيذ هذه العملية، أو أن الحساب مقيّد مؤقتاً.';
  }
  if (lower.includes('failed-precondition') || lower.includes('requires an index')) {
    return 'يجري تجهيز فهرس البيانات السحابي حالياً، يرجى المحاولة بعد قليل.';
  }
  if (
    lower.includes('unavailable') ||
    lower.includes('client is offline') ||
    lower.includes('network-request-failed')
  ) {
    return 'تعذّر الاتصال بالسحابة حالياً. تحقق من اتصال الإنترنت ثم حاول مجدداً.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'تم تجاوز حد الطلبات مؤقتاً، يرجى الانتظار قليلاً والمحاولة مجدداً.';
  }

  const trimmed = inner.trim();
  if (
    /[\u0600-\u06FF]/.test(trimmed) &&
    !trimmed.startsWith('{') &&
    !trimmed.includes('FirebaseError') &&
    !trimmed.includes('authInfo')
  ) {
    return trimmed;
  }

  return fallbackArabic;
}
