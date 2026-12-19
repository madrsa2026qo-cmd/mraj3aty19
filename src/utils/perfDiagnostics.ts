import { FIRESTORE_DATABASE_ID, FIREBASE_PROJECT_ID } from '../services/firebase';

export type PerfDiagStatus = 'info' | 'ok' | 'warn' | 'error';

export interface PerfDiagEvent {
  seq: number;
  ts: string;
  step: string;
  status: PerfDiagStatus;
  data?: Record<string, unknown>;
}

export interface PerfDiagLiveState {
  authStatus: string;
  userProfileUid: string | null;
  accountStatus: string | null;
  perfLoading: boolean;
  perfPendingOutboxCount: number;
  perfGoals: { dailyQuestionTarget: number; weeklyQuestionTarget: number };
  rollupDateKeys: string[];
  recentAttemptIds: string[];
  snapshotTodayKey: string;
  snapshotTodayAnswered: number;
  snapshotWeekAnswered: number;
  snapshotHasAnyData: boolean;
}

const SESSION_DIAG_KEY = 'mraj3aty_perf_diag_v1';
const MAX_DIAG_EVENTS = 60;

let memEvents: PerfDiagEvent[] = [];
let seqCounter = 0;
let liveStateReader: (() => PerfDiagLiveState) | null = null;
let authReader: (() => { uid: string; email: string | null; emailVerified: boolean } | null) | null = null;

function readSessionEvents(): PerfDiagEvent[] {
  if (typeof sessionStorage === 'undefined') return memEvents;
  try {
    const raw = sessionStorage.getItem(SESSION_DIAG_KEY);
    if (!raw) return memEvents;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memEvents = parsed as PerfDiagEvent[];
      if (memEvents.length > 0) {
        seqCounter = Math.max(seqCounter, memEvents[memEvents.length - 1].seq || 0);
      }
      return memEvents;
    }
  } catch {
    // ignore
  }
  return memEvents;
}

function writeSessionEvents(events: PerfDiagEvent[]): void {
  memEvents = events.slice(-MAX_DIAG_EVENTS);
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_DIAG_KEY, JSON.stringify(memEvents));
  } catch {
    // ignore
  }
}

export function logPerfDiag(
  step: string,
  status: PerfDiagStatus,
  data?: Record<string, unknown>,
): void {
  const existing = readSessionEvents();
  seqCounter += 1;
  const entry: PerfDiagEvent = {
    seq: seqCounter,
    ts: new Date().toISOString(),
    step,
    status,
    ...(data ? { data } : {}),
  };
  writeSessionEvents([...existing, entry]);

  if (typeof window !== 'undefined' && typeof console !== 'undefined') {
    const label = `[Mraj3aty:PerfDiag #${entry.seq}] ${step}`;
    if (status === 'error') {
      console.error(label, data ?? '');
    } else if (status === 'warn') {
      console.warn(label, data ?? '');
    } else {
      console.info(label, data ?? '');
    }
  }
}

export function clearPerfDiagEvents(): void {
  memEvents = [];
  seqCounter = 0;
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem(SESSION_DIAG_KEY);
    } catch {
      // ignore
    }
  }
}

function inspectPerformanceStorageSummary(): Record<string, unknown> {
  if (typeof localStorage === 'undefined') return {};
  const summary: Record<string, unknown> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.includes('mraj3aty_perf_')) continue;
      const raw = localStorage.getItem(k) || '';
      if (k.startsWith('mraj3aty_perf_outbox_v1_goals_')) {
        summary[k] = raw ? 'pending_goals' : 'empty';
      } else if (k.startsWith('mraj3aty_perf_outbox_v1_') || k === 'mraj3aty_perf_attempts_v1') {
        try {
          const arr = JSON.parse(raw);
          summary[k] = Array.isArray(arr) ? `count:${arr.length}` : 'non-array';
        } catch {
          summary[k] = 'unparseable';
        }
      } else if (k.startsWith('mraj3aty_perf_cache_v1_')) {
        try {
          const parsed = JSON.parse(raw) as {
            rollupsByDate?: Record<string, unknown>;
            recentAttempts?: unknown[];
          };
          summary[k] = {
            rollupKeys: parsed?.rollupsByDate ? Object.keys(parsed.rollupsByDate) : [],
            attemptsCount: Array.isArray(parsed?.recentAttempts) ? parsed.recentAttempts.length : 0,
          };
        } catch {
          summary[k] = 'unparseable';
        }
      } else {
        summary[k] = raw ? 'present' : 'empty';
      }
    }
  } catch {
    // ignore
  }
  return summary;
}

export function getPerfDiagReport() {
  return {
    generatedAt: new Date().toISOString(),
    firebaseConfig: {
      projectId: FIREBASE_PROJECT_ID,
      firestoreDatabaseId: FIRESTORE_DATABASE_ID,
    },
    currentAuthUser: authReader ? authReader() : null,
    appLiveState: liveStateReader ? liveStateReader() : null,
    localStoragePerfSummary: inspectPerformanceStorageSummary(),
    events: readSessionEvents(),
  };
}

export function registerPerfDiagReaders(params: {
  readAuth: () => { uid: string; email: string | null; emailVerified: boolean } | null;
  readLiveState: () => PerfDiagLiveState;
}): void {
  authReader = params.readAuth;
  liveStateReader = params.readLiveState;

  if (typeof window !== 'undefined') {
    const win = window as unknown as {
      __MRAJ3ATY_PERF_DIAG__?: () => ReturnType<typeof getPerfDiagReport>;
      __MRAJ3ATY_PERF_DIAG_CLEAR__?: () => void;
    };
    win.__MRAJ3ATY_PERF_DIAG__ = getPerfDiagReport;
    win.__MRAJ3ATY_PERF_DIAG_CLEAR__ = clearPerfDiagEvents;
  }
}
