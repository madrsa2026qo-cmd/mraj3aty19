import {
  deleteUser,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CloudUserSettingsDoc,
  CurriculumSelectionState,
  PrivateUserIdentity,
  PublicUserProfile,
  QuranReciterId,
  SiteSettings,
  UserRole,
} from '../types';
import {
  clearAuthSyncMeta,
  saveAuthSyncMeta,
} from '../utils/storage';
import {
  sanitizeGlobalSettings,
  sanitizeStageSettings,
} from '../utils/storageValidation';
import { createGeneralCurriculumSelection, GENERAL_CURRICULUM_ID } from '../data/curricula';
import { auth, db, googleProvider } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import { clearAllUserPerformanceStorage } from './performanceService';
import { CURRENT_SCHEMA_VERSION, upgradeUserProfile, upgradeUserSettings } from './firestoreMigrations';
import { logPerfDiag } from '../utils/perfDiagnostics';

const BOOTSTRAP_DEV_EMAIL_SHA256 = 'ab10f36772a63bf1bc533ac6ff87d926ed4515a1ed3ec844e9f6e299bd1cc0d7';

export async function isBootstrappedDeveloperEmail(email?: string | null): Promise<boolean> {
  if (!email || typeof crypto === 'undefined' || !crypto.subtle) return false;
  try {
    const encoded = new TextEncoder().encode(email.trim().toLowerCase());
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return hex === BOOTSTRAP_DEV_EMAIL_SHA256;
  } catch {
    return false;
  }
}

const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'moderator',
  'mod',
  'developer',
  'dev',
  'support',
  'mraj3aty',
  'system',
  'root',
  'staff',
  'official',
]);

export function validateUsernameInput(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 20) {
    return {
      valid: false,
      normalized: trimmed.toLowerCase(),
      error: 'يجب أن يتكوّن اسم المستخدم من 3 إلى 20 حرفاً أو رقماً.',
    };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed.toLowerCase(),
      error: 'يُسمح فقط بالحروف الإنجليزية والأرقام والشرطة السفلية (_).',
    };
  }
  const normalized = trimmed.toLowerCase();
  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'اسم المستخدم هذا محجوز للنظام. اختر اسماً آخر.',
    };
  }
  return { valid: true, normalized };
}

export function validateDisplayNameInput(raw: string): { valid: boolean; clean: string; error?: string } {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (clean.length < 2 || clean.length > 30) {
    return { valid: false, clean, error: 'يجب أن يكون الاسم الظاهر بين حرفين و30 حرفاً.' };
  }
  return { valid: true, clean };
}

export async function signInWithGoogle(): Promise<User> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('تم إلغاء نافذة تسجيل الدخول قبل إتمام العملية.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('قام المتصفح بحظر نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة ثم حاول مجدداً.');
    }
    throw new Error('تعذّر إتمام تسجيل الدخول عبر Google. حاول مرة أخرى.');
  }
}

export async function signOutAndResetSession(): Promise<void> {
  clearAuthSyncMeta();
  await signOut(auth);
}

export async function checkUsernameAvailable(rawUsername: string): Promise<{ available: boolean; error?: string }> {
  const v = validateUsernameInput(rawUsername);
  if (!v.valid) {
    return { available: false, error: v.error };
  }
  const path = `usernames/${v.normalized}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', v.normalized));
    return { available: !snap.exists() };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export interface LoadedSessionData {
  exists: boolean;
  profile: PublicUserProfile | null;
  privateIdentity: PrivateUserIdentity | null;
  role: UserRole;
  cloudSettings: CloudUserSettingsDoc | null;
  isRestricted?: boolean;
}

export async function loadUserSessionData(firebaseUser: User): Promise<LoadedSessionData> {
  const uid = firebaseUser.uid;
  const isBootstrappedDev =
    Boolean(firebaseUser.emailVerified) && (await isBootstrappedDeveloperEmail(firebaseUser.email));

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  if (!profileSnap.exists()) {
    let isRestricted = false;
    if (!isBootstrappedDev && firebaseUser.email && firebaseUser.emailVerified) {
      try {
        const restrictedSnap = await getDoc(
          doc(db, 'restrictedEmails', firebaseUser.email.trim().toLowerCase()),
        );
        isRestricted = restrictedSnap.exists();
      } catch {
        isRestricted = false;
      }
    }
    return {
      exists: false,
      profile: null,
      privateIdentity: null,
      role: isBootstrappedDev ? 'developer' : 'student',
      cloudSettings: null,
      isRestricted,
    };
  }

  const rawProfile = profileSnap.data() as Record<string, unknown>;
  logPerfDiag('auth:rawUserDoc', rawProfile.accountStatus === 'active' ? 'ok' : 'warn', {
    uid,
    hasAccountStatus: 'accountStatus' in rawProfile,
    rawAccountStatus: rawProfile.accountStatus ?? null,
    hasSchemaVersion: 'schemaVersion' in rawProfile,
    profileKeys: Object.keys(rawProfile),
    isBootstrappedDev,
  });

  if (isBootstrappedDev && rawProfile.accountStatus !== 'active') {
    try {
      await updateDoc(doc(db, 'users', uid), {
        accountStatus: 'active',
        updatedAt: serverTimestamp(),
      });
      logPerfDiag('auth:devAccountSelfHeal', 'ok', { uid });
    } catch (healErr) {
      logPerfDiag('auth:devAccountSelfHeal', 'error', {
        uid,
        error: healErr instanceof Error ? healErr.message : String(healErr),
      });
    }
  }

  let privateSnap;
  let roleSnap;
  let settingsSnap;
  try {
    [privateSnap, roleSnap, settingsSnap] = await Promise.all([
      getDoc(doc(db, 'userPrivate', uid)),
      getDoc(doc(db, 'roles', uid)),
      getDoc(doc(db, 'userSettings', uid)),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userSession/${uid}`);
  }

  let role: UserRole = 'student';
  if (roleSnap.exists()) {
    const rawRole = roleSnap.data().role;
    if (rawRole === 'developer' || rawRole === 'admin' || rawRole === 'moderator') {
      role = rawRole;
    }
  } else if (isBootstrappedDev) {
    role = 'developer';
    // Persist initial bootstrapped developer role doc if absent so rules + UI stay aligned.
    try {
      await setDoc(doc(db, 'roles', uid), {
        uid,
        role: 'developer',
        assignedBy: uid,
        note: 'Bootstrapped developer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore if another client already created it
    }
  }

  const profile = upgradeUserProfile(profileSnap.data() as Record<string, unknown>);
  if (profile.accountStatus === 'suspended' && !isBootstrappedDev) {
    role = 'student';
  }
  const privateIdentity = privateSnap.exists()
    ? (privateSnap.data() as PrivateUserIdentity)
    : null;
  const cloudSettings = settingsSnap.exists()
    ? upgradeUserSettings(settingsSnap.data() as Record<string, unknown>, uid)
    : null;

  saveAuthSyncMeta(uid);

  return {
    exists: true,
    profile,
    privateIdentity,
    role,
    cloudSettings,
  };
}

export async function createAccountAtomic(params: {
  firebaseUser: User;
  username: string;
  displayName: string;
  curriculumSelection: CurriculumSelectionState | null;
  initialSettings: SiteSettings;
  initialReciter: QuranReciterId;
  initialAchievementSound: boolean;
}): Promise<LoadedSessionData> {
  const {
    firebaseUser,
    username,
    displayName,
    curriculumSelection,
    initialSettings,
    initialReciter,
    initialAchievementSound,
  } = params;

  const uid = firebaseUser.uid;
  const vUsername = validateUsernameInput(username);
  if (!vUsername.valid) {
    throw new Error(vUsername.error || 'اسم المستخدم غير صالح.');
  }
  const vDisplay = validateDisplayNameInput(displayName);
  if (!vDisplay.valid) {
    throw new Error(vDisplay.error || 'الاسم الظاهر غير صالح.');
  }
  if (!firebaseUser.email || !firebaseUser.emailVerified) {
    throw new Error('يلزم التحقق من البريد الإلكتروني لحساب Google أولاً.');
  }

  const isBootstrappedDev = await isBootstrappedDeveloperEmail(firebaseUser.email);

  if (!isBootstrappedDev) {
    try {
      const restrictedSnap = await getDoc(
        doc(db, 'restrictedEmails', firebaseUser.email.trim().toLowerCase()),
      );
      if (restrictedSnap.exists()) {
        throw new Error('هذا البريد الإلكتروني مقيّد حالياً ولا يمكن إعادة إنشاء حساب جديد به.');
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('مقيّد')) {
        throw err;
      }
      handleFirestoreError(err, OperationType.GET, `restrictedEmails/${firebaseUser.email.trim().toLowerCase()}`);
    }
  }

  const usernameRef = doc(db, 'usernames', vUsername.normalized);
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'userPrivate', uid);
  const settingsRef = doc(db, 'userSettings', uid);
  const roleRef = doc(db, 'roles', uid);

  const normalizedSelection = createGeneralCurriculumSelection(curriculumSelection?.verifiedAt);
  const curriculumId = normalizedSelection.curriculumId;
  const schoolId = null;
  const cleanGlobal = sanitizeGlobalSettings(initialSettings);
  const cleanStage = sanitizeStageSettings(initialSettings);

  try {
    await runTransaction(db, async (tx) => {
      const [uNameSnap, userSnap, existingRoleSnap] = await Promise.all([
        tx.get(usernameRef),
        tx.get(userRef),
        isBootstrappedDev ? tx.get(roleRef) : Promise.resolve(null),
      ]);

      if (uNameSnap.exists()) {
        throw new Error('USERNAME_TAKEN');
      }
      if (userSnap.exists()) {
        throw new Error('ACCOUNT_ALREADY_EXISTS');
      }

      tx.set(usernameRef, {
        uid,
        username: username.trim(),
        createdAt: serverTimestamp(),
      });

      tx.set(userRef, {
        uid,
        username: username.trim(),
        normalizedUsername: vUsername.normalized,
        displayName: vDisplay.clean,
        curriculumId,
        schoolId,
        avatarPreset: null,
        accountStatus: 'active',
        schemaVersion: CURRENT_SCHEMA_VERSION,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(privateRef, {
        uid,
        email: firebaseUser.email!,
        authProvider: 'google.com',
        migratedFromLocalAt: null,
        activeCurriculumSelection: {
          mode: 'general',
          schoolId: null,
          curriculumId,
          verifiedAt: normalizedSelection.verifiedAt || new Date().toISOString(),
        },
        schemaVersion: CURRENT_SCHEMA_VERSION,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(settingsRef, {
        uid,
        globalSettings: cleanGlobal,
        stageSettings: cleanStage,
        quranReciter: initialReciter,
        achievementSoundEnabled: initialAchievementSound,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      });

      if (isBootstrappedDev && existingRoleSnap && !existingRoleSnap.exists()) {
        tx.set(roleRef, {
          uid,
          role: 'developer',
          assignedBy: uid,
          note: 'Bootstrapped developer',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      throw new Error('اسم المستخدم محجوز لطالب آخر. يرجى اختيار اسم مختلف.');
    }
    if (err instanceof Error && err.message === 'ACCOUNT_ALREADY_EXISTS') {
      return loadUserSessionData(firebaseUser);
    }
    handleFirestoreError(err, OperationType.WRITE, `createAccountAtomic/${uid}`);
  }

  return loadUserSessionData(firebaseUser);
}

export async function updateAccountProfile(params: {
  uid: string;
  currentProfile: PublicUserProfile;
  displayName?: string;
  curriculumSelection?: CurriculumSelectionState | null;
}): Promise<PublicUserProfile> {
  const { uid, currentProfile, displayName, curriculumSelection } = params;
  const nextDisplay = displayName !== undefined ? validateDisplayNameInput(displayName) : null;
  if (nextDisplay && !nextDisplay.valid) {
    throw new Error(nextDisplay.error || 'الاسم غير صالح.');
  }

  const nextCurriculumId = GENERAL_CURRICULUM_ID;
  const nextSchoolId = null;

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: nextDisplay ? nextDisplay.clean : currentProfile.displayName,
      curriculumId: nextCurriculumId,
      schoolId: nextSchoolId,
      avatarPreset: currentProfile.avatarPreset ?? null,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    });

    if (curriculumSelection !== undefined) {
      await updateDoc(doc(db, 'userPrivate', uid), {
        activeCurriculumSelection: {
          mode: 'general',
          schoolId: null,
          curriculumId: nextCurriculumId,
          verifiedAt: curriculumSelection?.verifiedAt || new Date().toISOString(),
        },
        schemaVersion: CURRENT_SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }

  return {
    ...currentProfile,
    displayName: nextDisplay ? nextDisplay.clean : currentProfile.displayName,
    curriculumId: nextCurriculumId,
    schoolId: nextSchoolId,
  };
}

export async function changeUsernameAtomic(params: {
  uid: string;
  currentProfile: PublicUserProfile;
  newUsername: string;
}): Promise<PublicUserProfile> {
  const { uid, currentProfile, newUsername } = params;
  const v = validateUsernameInput(newUsername);
  if (!v.valid) {
    throw new Error(v.error || 'اسم المستخدم غير صالح.');
  }
  if (v.normalized === currentProfile.normalizedUsername) {
    return currentProfile;
  }

  const oldNameRef = doc(db, 'usernames', currentProfile.normalizedUsername);
  const newNameRef = doc(db, 'usernames', v.normalized);
  const userRef = doc(db, 'users', uid);

  try {
    await runTransaction(db, async (tx) => {
      const [newSnap, userSnap] = await Promise.all([tx.get(newNameRef), tx.get(userRef)]);
      if (newSnap.exists()) {
        throw new Error('USERNAME_TAKEN');
      }
      if (!userSnap.exists()) {
        throw new Error('لم يتم العثور على الحساب.');
      }

      tx.set(newNameRef, {
        uid,
        username: newUsername.trim(),
        createdAt: serverTimestamp(),
      });
      tx.delete(oldNameRef);
      tx.update(userRef, {
        username: newUsername.trim(),
        normalizedUsername: v.normalized,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      throw new Error('اسم المستخدم الجديد مستخدم بالفعل.');
    }
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }

  return {
    ...currentProfile,
    username: newUsername.trim(),
    normalizedUsername: v.normalized,
  };
}

export async function deleteAccountSafely(normalizedUsername: string | null): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('لا يوجد مستخدم مسجل حالياً.');
  }

  const uid = currentUser.uid;
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (profileSnap.exists() && profileSnap.data()?.accountStatus === 'suspended') {
      throw new Error('لا يمكن حذف الحساب أثناء تقييده مؤقتاً من الإدارة.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('تقييده')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  try {
    await reauthenticateWithPopup(currentUser, googleProvider);
  } catch {
    throw new Error('يلزم إعادة تأكيد تسجيل الدخول عبر Google قبل حذف الحساب نهائياً.');
  }

  try {
    // Delete bounded subcollections first (max 100/90 each per rules)
    const [qSnap, eSnap, pAttSnap, pDailySnap] = await Promise.all([
      getDocs(query(collection(db, 'userProgress', uid, 'savedQuestions'), limit(100))),
      getDocs(query(collection(db, 'userProgress', uid, 'savedExams'), limit(100))),
      getDocs(query(collection(db, 'userProgress', uid, 'performanceAttempts'), limit(100))),
      getDocs(query(collection(db, 'userProgress', uid, 'dailyPerformance'), limit(90))),
    ]);

    const batch = writeBatch(db);
    qSnap.docs.forEach((d) => batch.delete(d.ref));
    eSnap.docs.forEach((d) => batch.delete(d.ref));
    pAttSnap.docs.forEach((d) => batch.delete(d.ref));
    pDailySnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'userProgress', uid, 'preferences', 'glossary'));
    batch.delete(doc(db, 'userProgress', uid, 'preferences', 'performanceGoals'));
    batch.delete(doc(db, 'userProgress', uid));
    batch.delete(doc(db, 'userSettings', uid));
    batch.delete(doc(db, 'userPrivate', uid));
    batch.delete(doc(db, 'users', uid));
    if (normalizedUsername) {
      batch.delete(doc(db, 'usernames', normalizedUsername));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `deleteAccount/${uid}`);
  }

  clearAllUserPerformanceStorage(uid);
  clearAuthSyncMeta();
  await deleteUser(currentUser);
}
