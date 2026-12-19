import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AccountStatus,
  AnnouncementDoc,
  AnnouncementType,
  AuditLogDoc,
  FeedbackCategory,
  FeedbackItemDoc,
  FeedbackStatus,
  PrivateUserIdentity,
  PublicUserProfile,
  SchemaMetaDoc,
  StaffRoleDoc,
  SupportTicketDoc,
  TicketCategory,
  TicketInternalNoteDoc,
  TicketMessageDoc,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../types';
import { isBootstrappedDeveloperEmail, validateUsernameInput } from './authService';
import { auth, db } from './firebase';
import { formatFirestoreUserError, handleFirestoreError, OperationType } from './firestoreErrors';
import { CURRENT_SCHEMA_VERSION } from './firestoreMigrations';

function hasVerifiedAuthSession(expectedUid?: string): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (expectedUid && user.uid !== expectedUid) return false;
  return true;
}

// ==================== Announcements ====================

export async function fetchActiveAnnouncements(): Promise<AnnouncementDoc[]> {
  try {
    const q = query(
      collection(db, 'announcements'),
      where('active', '==', true),
      orderBy('publishedAt', 'desc'),
      limit(10),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'announcements');
  }
}

export async function fetchAllAnnouncementsForAdmin(): Promise<AnnouncementDoc[]> {
  if (!hasVerifiedAuthSession()) return [];
  try {
    const q = query(collection(db, 'announcements'), orderBy('publishedAt', 'desc'), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'announcements');
  }
}

export async function createAnnouncement(params: {
  title: string;
  body: string;
  type: AnnouncementType;
  active: boolean;
  actorUid: string;
  actorRole: 'admin' | 'developer';
}): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'announcements'), {
      title: params.title.trim().slice(0, 120),
      body: params.body.trim().slice(0, 1000),
      type: params.type,
      active: params.active,
      createdBy: params.actorUid,
      publishedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: 'create_announcement',
      targetCollection: 'announcements',
      targetId: ref.id,
      summary: `نشر إعلان: ${params.title.trim().slice(0, 80)}`,
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'announcements');
  }
}

export async function updateAnnouncement(params: {
  announcement: AnnouncementDoc;
  active: boolean;
  title?: string;
  body?: string;
  type?: AnnouncementType;
  actorUid: string;
  actorRole: 'admin' | 'developer';
}): Promise<void> {
  const { announcement, active, title, body, type, actorUid, actorRole } = params;
  try {
    await updateDoc(doc(db, 'announcements', announcement.id), {
      title: (title ?? announcement.title).trim().slice(0, 120),
      body: (body ?? announcement.body).trim().slice(0, 1000),
      type: type ?? announcement.type,
      active,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid,
      actorRole,
      action: 'update_announcement',
      targetCollection: 'announcements',
      targetId: announcement.id,
      summary: `${active ? 'تفعيل' : 'تعطيل'} إعلان: ${(title ?? announcement.title).slice(0, 80)}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `announcements/${announcement.id}`);
  }
}

export async function deleteAnnouncement(params: {
  announcementId: string;
  actorUid: string;
  actorRole: 'admin' | 'developer';
}): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', params.announcementId));
    await writeAuditLog({
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: 'delete_announcement',
      targetCollection: 'announcements',
      targetId: params.announcementId,
      summary: `حذف إعلان رقم ${params.announcementId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `announcements/${params.announcementId}`);
  }
}

// ==================== Support Tickets & Messages ====================

export async function fetchMyTickets(uid: string): Promise<SupportTicketDoc[]> {
  if (!uid || !hasVerifiedAuthSession(uid)) return [];
  try {
    const q = query(
      collection(db, 'supportTickets'),
      where('authorUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportTickets');
  }
}

export async function fetchAllTicketsForStaff(statusFilter: TicketStatus | 'all' = 'all'): Promise<SupportTicketDoc[]> {
  if (!hasVerifiedAuthSession()) return [];
  try {
    const q =
      statusFilter === 'all'
        ? query(collection(db, 'supportTickets'), orderBy('updatedAt', 'desc'), limit(50))
        : query(
            collection(db, 'supportTickets'),
            where('status', '==', statusFilter),
            orderBy('updatedAt', 'desc'),
            limit(50),
          );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportTickets');
  }
}

export async function createSupportTicket(params: {
  authorUid: string;
  authorUsername: string;
  category: TicketCategory;
  subjectId?: string | null;
  title: string;
  description: string;
}): Promise<string> {
  const title = params.title.trim();
  const description = params.description.trim();
  if (title.length < 5 || title.length > 120) {
    throw new Error('يجب أن يكون عنوان التذكرة بين 5 و120 حرفاً.');
  }
  if (description.length < 10 || description.length > 2000) {
    throw new Error('يجب أن يكون وصف التذكرة بين 10 و2000 حرف.');
  }

  try {
    const ref = await addDoc(collection(db, 'supportTickets'), {
      authorUid: params.authorUid,
      authorUsername: params.authorUsername,
      category: params.category,
      subjectId: params.subjectId || null,
      title,
      description,
      status: 'open',
      priority: 'normal',
      assignedToUid: null,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      closedAt: null,
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'supportTickets');
  }
}

export async function updateSupportTicketDescription(ticketId: string, description: string): Promise<void> {
  const clean = description.trim();
  if (clean.length < 10 || clean.length > 2000) {
    throw new Error('يجب أن يكون وصف التذكرة بين 10 و2000 حرف.');
  }
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      description: clean,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

export async function closeTicketByOwner(ticketId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status: 'closed',
      closedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

export async function updateTicketByStaff(params: {
  ticketId: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedToUid: string | null;
  actorUid: string;
  actorRole: 'moderator' | 'admin' | 'developer';
}): Promise<void> {
  const { ticketId, status, priority, assignedToUid, actorUid, actorRole } = params;
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status,
      priority,
      assignedToUid: assignedToUid || null,
      closedAt: status === 'closed' || status === 'resolved' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid,
      actorRole,
      action: 'update_ticket',
      targetCollection: 'supportTickets',
      targetId: ticketId,
      summary: `تحديث التذكرة إلى حالة (${status}) وأولوية (${priority})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

export function subscribeTicketMessages(
  ticketId: string,
  onUpdate: (messages: TicketMessageDoc[]) => void,
  onError?: (msg: string) => void,
): Unsubscribe {
  if (!hasVerifiedAuthSession()) {
    onUpdate([]);
    return () => {};
  }
  const q = query(
    collection(db, 'supportTickets', ticketId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TicketMessageDoc, 'id'>) })));
    },
    (err) => {
      if (!hasVerifiedAuthSession()) return;
      if (onError) onError(formatFirestoreUserError(err, 'تعذّر تحميل رسائل التذكرة.'));
      else handleFirestoreError(err, OperationType.LIST, `supportTickets/${ticketId}/messages`);
    },
  );
}

export async function sendTicketMessage(params: {
  ticketId: string;
  senderUid: string;
  senderRole: UserRole;
  senderUsername: string;
  body: string;
}): Promise<void> {
  const body = params.body.trim();
  if (!body || body.length > 1500) {
    throw new Error('يجب أن تكون الرسالة بين 1 و1500 حرف.');
  }
  try {
    await addDoc(collection(db, 'supportTickets', params.ticketId, 'messages'), {
      senderUid: params.senderUid,
      senderRole: params.senderRole,
      senderUsername: params.senderUsername.slice(0, 30),
      body,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportTickets/${params.ticketId}/messages`);
  }
}

export async function fetchTicketInternalNotes(ticketId: string): Promise<TicketInternalNoteDoc[]> {
  if (!hasVerifiedAuthSession()) return [];
  try {
    const q = query(
      collection(db, 'supportTickets', ticketId, 'internalNotes'),
      orderBy('createdAt', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TicketInternalNoteDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `supportTickets/${ticketId}/internalNotes`);
  }
}

export async function addTicketInternalNote(params: {
  ticketId: string;
  authorUid: string;
  authorUsername: string;
  body: string;
}): Promise<void> {
  const body = params.body.trim();
  if (!body || body.length > 1500) {
    throw new Error('يجب أن تكون الملاحظة بين 1 و1500 حرف.');
  }
  try {
    await addDoc(collection(db, 'supportTickets', params.ticketId, 'internalNotes'), {
      authorUid: params.authorUid,
      authorUsername: params.authorUsername.slice(0, 30),
      body,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportTickets/${params.ticketId}/internalNotes`);
  }
}

// ==================== Private Feedback ====================

export async function fetchMyFeedbackItems(uid: string): Promise<FeedbackItemDoc[]> {
  if (!uid || !hasVerifiedAuthSession(uid)) return [];
  try {
    const q = query(
      collection(db, 'feedbackItems'),
      where('authorUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeedbackItemDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'feedbackItems');
  }
}

export async function fetchAllFeedbackItemsForAdmin(): Promise<FeedbackItemDoc[]> {
  if (!hasVerifiedAuthSession()) return [];
  try {
    const q = query(collection(db, 'feedbackItems'), orderBy('createdAt', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeedbackItemDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'feedbackItems');
  }
}

export async function createFeedbackItem(params: {
  authorUid: string;
  authorUsername: string;
  title: string;
  description: string;
  category: FeedbackCategory;
}): Promise<string> {
  const title = params.title.trim();
  const description = params.description.trim();
  if (title.length < 5 || title.length > 120) {
    throw new Error('يجب أن يكون عنوان الاقتراح بين 5 و120 حرفاً.');
  }
  if (description.length < 10 || description.length > 1500) {
    throw new Error('يجب أن يكون وصف الاقتراح بين 10 و1500 حرف.');
  }
  try {
    const ref = await addDoc(collection(db, 'feedbackItems'), {
      authorUid: params.authorUid,
      authorUsername: params.authorUsername,
      title,
      description,
      category: params.category,
      status: 'under_review',
      voteCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'feedbackItems');
  }
}

export async function updateFeedbackStatus(params: {
  itemId: string;
  status: FeedbackStatus;
  actorUid: string;
  actorRole: 'admin' | 'developer';
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'feedbackItems', params.itemId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: 'update_feedback_status',
      targetCollection: 'feedbackItems',
      targetId: params.itemId,
      summary: `تغيير حالة الاقتراح إلى ${params.status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `feedbackItems/${params.itemId}`);
  }
}

export async function deleteFeedbackItem(params: {
  itemId: string;
  actorUid: string;
  actorRole: 'admin' | 'developer';
}): Promise<void> {
  try {
    await deleteDoc(doc(db, 'feedbackItems', params.itemId));
    await writeAuditLog({
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: 'delete_feedback',
      targetCollection: 'feedbackItems',
      targetId: params.itemId,
      summary: `حذف اقتراح رقم ${params.itemId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `feedbackItems/${params.itemId}`);
  }
}

// ==================== Staff Administration, Roles & Audit ====================

export async function writeAuditLog(params: {
  actorUid: string;
  actorRole: 'moderator' | 'admin' | 'developer';
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: params.action.slice(0, 80),
      targetCollection: params.targetCollection.slice(0, 60),
      targetId: params.targetId.slice(0, 128),
      summary: params.summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'auditLogs');
  }
}

export async function fetchStaffRoles(): Promise<(StaffRoleDoc & { profile?: PublicUserProfile | null })[]> {
  if (!hasVerifiedAuthSession()) return [];
  try {
    const snap = await getDocs(query(collection(db, 'roles'), limit(50)));
    const roles = snap.docs.map((d) => d.data() as StaffRoleDoc);
    const profiles = await Promise.all(
      roles.map((r) =>
        getDoc(doc(db, 'users', r.uid))
          .then((p) => (p.exists() ? (p.data() as PublicUserProfile) : null))
          .catch(() => null),
      ),
    );
    return roles.map((r, i) => ({ ...r, profile: profiles[i] }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'roles');
  }
}

export interface DeveloperUserDirectoryEntry {
  profile: PublicUserProfile;
  role: UserRole;
  hasRoleDoc: boolean;
}

const ROLE_SORT_PRIORITY: Record<UserRole, number> = {
  developer: 0,
  admin: 1,
  moderator: 2,
  student: 3,
};

export function sortUsersWithStaffPriority(entries: DeveloperUserDirectoryEntry[]): DeveloperUserDirectoryEntry[] {
  return [...entries].sort((a, b) => {
    const rankDiff = ROLE_SORT_PRIORITY[a.role] - ROLE_SORT_PRIORITY[b.role];
    if (rankDiff !== 0) return rankDiff;
    const nameA = (a.profile.displayName || a.profile.username || '').trim();
    const nameB = (b.profile.displayName || b.profile.username || '').trim();
    const nameDiff = nameA.localeCompare(nameB, 'ar', { sensitivity: 'base' });
    if (nameDiff !== 0) return nameDiff;
    return (a.profile.normalizedUsername || '').localeCompare(b.profile.normalizedUsername || '', 'en');
  });
}

export async function fetchAllUsersForDeveloper(): Promise<{
  users: DeveloperUserDirectoryEntry[];
  staffRoles: (StaffRoleDoc & { profile?: PublicUserProfile | null })[];
  hitLimit: boolean;
}> {
  if (!hasVerifiedAuthSession()) return { users: [], staffRoles: [], hitLimit: false };
  try {
    const [usersSnap, rolesSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'roles'), limit(50))),
    ]);

    const roleMap = new Map<string, StaffRoleDoc>();
    const roles = rolesSnap.docs.map((d) => {
      const data = d.data() as StaffRoleDoc;
      roleMap.set(data.uid, data);
      return data;
    });

    const profileMap = new Map<string, PublicUserProfile>();
    const rawEntries: DeveloperUserDirectoryEntry[] = usersSnap.docs.map((d) => {
      const profile = d.data() as PublicUserProfile;
      profileMap.set(profile.uid, profile);
      const roleDoc = roleMap.get(profile.uid);
      const roleVal = roleDoc?.role;
      const role: UserRole =
        roleVal === 'developer' || roleVal === 'admin' || roleVal === 'moderator' ? roleVal : 'student';
      return {
        profile,
        role,
        hasRoleDoc: Boolean(roleDoc),
      };
    });

    const users = sortUsersWithStaffPriority(rawEntries);
    const staffRoles = [...roles]
      .sort((a, b) => {
        const ra = ROLE_SORT_PRIORITY[a.role] ?? 3;
        const rb = ROLE_SORT_PRIORITY[b.role] ?? 3;
        if (ra !== rb) return ra - rb;
        const na = (profileMap.get(a.uid)?.displayName || profileMap.get(a.uid)?.username || a.uid).trim();
        const nb = (profileMap.get(b.uid)?.displayName || profileMap.get(b.uid)?.username || b.uid).trim();
        return na.localeCompare(nb, 'ar', { sensitivity: 'base' });
      })
      .map((r) => ({ ...r, profile: profileMap.get(r.uid) ?? null }));

    return {
      users,
      staffRoles,
      hitLimit: usersSnap.size >= 100,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export interface LookedUpUserRecord {
  profile: PublicUserProfile;
  privateIdentity: PrivateUserIdentity | null;
  role: UserRole;
  hasRoleDoc: boolean;
}

export async function lookupUserByUsername(rawUsername: string): Promise<LookedUpUserRecord | null> {
  if (!hasVerifiedAuthSession()) return null;
  const v = validateUsernameInput(rawUsername);
  if (!v.valid) {
    throw new Error(v.error || 'صيغة اسم المستخدم غير صحيحة.');
  }
  try {
    const uNameSnap = await getDoc(doc(db, 'usernames', v.normalized));
    if (!uNameSnap.exists()) return null;
    const targetUid = String(uNameSnap.data().uid || '');
    if (!targetUid) return null;

    const [profileSnap, privSnap, roleSnap] = await Promise.all([
      getDoc(doc(db, 'users', targetUid)),
      getDoc(doc(db, 'userPrivate', targetUid)),
      getDoc(doc(db, 'roles', targetUid)),
    ]);

    if (!profileSnap.exists()) return null;
    const roleVal = roleSnap.exists() ? roleSnap.data().role : 'student';
    const role: UserRole =
      roleVal === 'developer' || roleVal === 'admin' || roleVal === 'moderator' ? roleVal : 'student';

    return {
      profile: profileSnap.data() as PublicUserProfile,
      privateIdentity: privSnap.exists() ? (privSnap.data() as PrivateUserIdentity) : null,
      role,
      hasRoleDoc: roleSnap.exists(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `lookupUser/${v.normalized}`);
  }
}

export async function assignStaffRole(params: {
  targetUid: string;
  newRole: 'moderator' | 'admin' | 'developer';
  note?: string;
  actorUid: string;
  actorRole: 'admin' | 'developer';
  hasExistingRoleDoc: boolean;
}): Promise<void> {
  const { targetUid, newRole, note, actorUid, actorRole, hasExistingRoleDoc } = params;
  if (targetUid === actorUid) {
    throw new Error('لا يمكن تعديل صلاحيات حسابك الشخصي من هنا.');
  }
  const ref = doc(db, 'roles', targetUid);
  try {
    if (hasExistingRoleDoc) {
      await updateDoc(ref, {
        role: newRole,
        assignedBy: actorUid,
        note: note?.trim().slice(0, 160) || null,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: targetUid,
        role: newRole,
        assignedBy: actorUid,
        note: note?.trim().slice(0, 160) || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog({
      actorUid,
      actorRole,
      action: 'assign_role',
      targetCollection: 'roles',
      targetId: targetUid,
      summary: `تعيين الصلاحية (${newRole}) للمستخدم ${targetUid}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `roles/${targetUid}`);
  }
}

export async function revokeStaffRole(params: {
  targetUid: string;
  actorUid: string;
  actorRole: 'admin' | 'developer';
}): Promise<void> {
  if (params.targetUid === params.actorUid) {
    throw new Error('لا يمكن سحب صلاحيتك الحالية بنفسك.');
  }
  try {
    await deleteDoc(doc(db, 'roles', params.targetUid));
    await writeAuditLog({
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: 'revoke_role',
      targetCollection: 'roles',
      targetId: params.targetUid,
      summary: `إعادة المستخدم ${params.targetUid} إلى رتبة طالب`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `roles/${params.targetUid}`);
  }
}

export async function setAccountStatusByAdmin(params: {
  targetUid: string;
  accountStatus: AccountStatus;
  actorUid: string;
  actorRole: 'admin' | 'developer';
  targetRole?: UserRole;
}): Promise<void> {
  if (params.targetUid === params.actorUid) {
    throw new Error('لا يمكن تجميد حسابك الشخصي.');
  }
  if (params.actorRole === 'admin' && (params.targetRole === 'admin' || params.targetRole === 'developer')) {
    throw new Error('لا يملك المسؤول صلاحية تقييد حساب مسؤول آخر أو المطور.');
  }

  const actorIsBootstrappedDev = await isBootstrappedDeveloperEmail(auth.currentUser?.email);

  let privSnap;
  let roleSnap;
  try {
    [privSnap, roleSnap] = await Promise.all([
      getDoc(doc(db, 'userPrivate', params.targetUid)),
      getDoc(doc(db, 'roles', params.targetUid)),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `setAccountStatus/${params.targetUid}`);
  }

  const rawRole = roleSnap.exists() ? roleSnap.data().role : 'student';
  const actualTargetRole: UserRole =
    rawRole === 'developer' || rawRole === 'admin' || rawRole === 'moderator' ? rawRole : 'student';

  if (params.actorRole === 'admin' && (actualTargetRole === 'admin' || actualTargetRole === 'developer')) {
    throw new Error('لا يملك المسؤول صلاحية تقييد حساب مسؤول آخر أو المطور.');
  }
  if (!actorIsBootstrappedDev && actualTargetRole === 'developer') {
    throw new Error('صلاحية تقييد مطور آخر أو إلغاء تقييده مخصصة للمطور الأساسي فقط.');
  }

  const rawEmail = privSnap.exists() ? privSnap.data()?.email : null;
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
    throw new Error('تعذّر التحقق من البريد الخاص بالحساب؛ تم إلغاء العملية لمنع التقييد الجزئي.');
  }
  const targetEmailLower = rawEmail.trim().toLowerCase();
  if (
    targetEmailLower.length < 3 ||
    targetEmailLower.length > 120 ||
    !/^[^/\s@]+@[^/\s@]+\.[^/\s@]+$/.test(targetEmailLower)
  ) {
    throw new Error('صيغة البريد الخاص بالحساب غير صالحة لإنشاء قيد الحظر؛ تم إلغاء العملية بالكامل.');
  }
  if (await isBootstrappedDeveloperEmail(targetEmailLower)) {
    throw new Error('لا يمكن تقييد حساب المطور الأساسي.');
  }

  let restrictedSnap;
  try {
    restrictedSnap = await getDoc(doc(db, 'restrictedEmails', targetEmailLower));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `restrictedEmails/${targetEmailLower}`);
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', params.targetUid), {
      accountStatus: params.accountStatus,
      updatedAt: serverTimestamp(),
    });

    const roleRevoked = params.accountStatus === 'suspended' && roleSnap.exists();
    if (params.accountStatus === 'suspended') {
      if (roleSnap.exists()) {
        batch.delete(doc(db, 'roles', params.targetUid));
      }
      if (!restrictedSnap.exists()) {
        batch.set(doc(db, 'restrictedEmails', targetEmailLower), {
          email: targetEmailLower,
          uid: params.targetUid,
          restrictedBy: params.actorUid,
          createdAt: serverTimestamp(),
        });
      }
    } else if (restrictedSnap.exists()) {
      batch.delete(doc(db, 'restrictedEmails', targetEmailLower));
    }

    const auditRef = doc(collection(db, 'auditLogs'));
    batch.set(auditRef, {
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: 'set_account_status',
      targetCollection: 'users',
      targetId: params.targetUid,
      summary: roleRevoked
        ? `تغيير حالة الحساب ${params.targetUid} إلى suspended مع سحب رتبة (${actualTargetRole}) وحظر البريد`
        : params.accountStatus === 'suspended'
          ? `تغيير حالة الحساب ${params.targetUid} إلى suspended مع حظر البريد`
          : `إعادة تفعيل الحساب ${params.targetUid} ورفع حظر البريد`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `setAccountStatus/${params.targetUid}`);
  }
}

export async function fetchAuditLogs(): Promise<AuditLogDoc[]> {
  if (!hasVerifiedAuthSession()) return [];
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogDoc, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'auditLogs');
  }
}

export async function fetchSchemaMeta(): Promise<SchemaMetaDoc | null> {
  try {
    const snap = await getDoc(doc(db, '_meta', 'schema'));
    return snap.exists() ? (snap.data() as SchemaMetaDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, '_meta/schema');
  }
}

export async function updateSchemaMeta(params: {
  currentSchemaVersion: number;
  minSupportedAppVersion: string;
  actorUid: string;
}): Promise<void> {
  try {
    await setDoc(doc(db, '_meta', 'schema'), {
      currentSchemaVersion: Math.max(1, Math.floor(params.currentSchemaVersion)),
      minSupportedAppVersion: params.minSupportedAppVersion.trim().slice(0, 24) || '1.0.0',
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorUid: params.actorUid,
      actorRole: 'developer',
      action: 'update_schema_meta',
      targetCollection: '_meta',
      targetId: 'schema',
      summary: `تحديث نسخة البنية إلى ${params.currentSchemaVersion}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, '_meta/schema');
  }
}
