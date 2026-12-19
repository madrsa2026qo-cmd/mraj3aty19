import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Lightbulb,
  Lock,
  LogIn,
  Megaphone,
  MessageSquare,
  Plus,
  Send,
  Ticket,
} from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import {
  AnnouncementDoc,
  FeedbackCategory,
  FeedbackItemDoc,
  FeedbackStatus,
  PublicUserProfile,
  SubjectKey,
  SupportTicketDoc,
  TicketCategory,
  TicketMessageDoc,
  TicketStatus,
  UserRole,
} from '../types';
import {
  closeTicketByOwner,
  createFeedbackItem,
  createSupportTicket,
  fetchActiveAnnouncements,
  fetchMyFeedbackItems,
  fetchMyTickets,
  sendTicketMessage,
  subscribeTicketMessages,
  updateSupportTicketDescription,
} from '../services/communityService';
import { auth } from '../services/firebase';
import { formatFirestoreUserError } from '../services/firestoreErrors';

interface CommunityHubScreenProps {
  isAuthenticated: boolean;
  profile: PublicUserProfile | null;
  role: UserRole;
  onOpenSignIn: () => void;
  onShowToast: (msg: string) => void;
}

type HubTab = 'announcements' | 'tickets' | 'feedback';

const TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
  bug: 'عطل تقني',
  content_error: 'خطأ في محتوى أو سؤال',
  account: 'استفسار عن الحساب',
  suggestion: 'مقترح تحسيني',
};

const TICKET_STATUS_LABELS: Record<TicketStatus, { text: string; cls: string }> = {
  open: {
    text: 'مفتوحة',
    cls: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300',
  },
  in_progress: {
    text: 'قيد المراجعة',
    cls: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300',
  },
  resolved: {
    text: 'تم الحل',
    cls: 'bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300',
  },
  closed: {
    text: 'مغلقة',
    cls: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
  },
};

const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, { text: string; cls: string }> = {
  under_review: {
    text: 'قيد المراجعة',
    cls: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
  },
  planned: {
    text: 'مخطط للتنفيذ',
    cls: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300',
  },
  in_progress: {
    text: 'قيد التنفيذ',
    cls: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300',
  },
  done: {
    text: 'مُنجز ✓',
    cls: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300',
  },
  declined: {
    text: 'مؤجل',
    cls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300',
  },
};

const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  feature: 'ميزة جديدة',
  content: 'محتوى ومواد',
  ui: 'تحسين الواجهة',
  other: 'أخرى',
};

export const CommunityHubScreen: React.FC<CommunityHubScreenProps> = ({
  isAuthenticated,
  profile,
  role,
  onOpenSignIn,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('announcements');
  const [announcements, setAnnouncements] = useState<AnnouncementDoc[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketDoc | null>(null);
  const [ticketMessages, setTicketMessages] = useState<TicketMessageDoc[]>([]);
  const [replyBody, setReplyBody] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [descInput, setDescInput] = useState('');

  // New ticket form
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [tCategory, setTCategory] = useState<TicketCategory>('content_error');
  const [tSubject, setTSubject] = useState<string>('');
  const [tTitle, setTTitle] = useState('');
  const [tDescription, setTDescription] = useState('');

  // Feedback
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItemDoc[]>([]);
  const [newFeedbackOpen, setNewFeedbackOpen] = useState(false);
  const [fCategory, setFCategory] = useState<FeedbackCategory>('feature');
  const [fTitle, setFTitle] = useState('');
  const [fDescription, setFDescription] = useState('');

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSuspended = profile?.accountStatus === 'suspended';

  const hasActiveAuthSession = Boolean(
    isAuthenticated &&
      profile &&
      auth.currentUser &&
      auth.currentUser.emailVerified &&
      auth.currentUser.uid === profile.uid,
  );

  const loadTabData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (activeTab === 'announcements') {
        const list = await fetchActiveAnnouncements();
        setAnnouncements(list);
      } else if (activeTab === 'tickets') {
        if (!hasActiveAuthSession || !profile || profile.accountStatus === 'suspended') {
          setTickets([]);
          setSelectedTicket(null);
          return;
        }
        const list = await fetchMyTickets(profile.uid);
        setTickets(list);
        if (selectedTicket) {
          const updated = list.find((t) => t.id === selectedTicket.id) || null;
          setSelectedTicket(updated);
        }
      } else if (activeTab === 'feedback') {
        if (!hasActiveAuthSession || !profile || profile.accountStatus === 'suspended') {
          setFeedbackItems([]);
          return;
        }
        const list = await fetchMyFeedbackItems(profile.uid);
        setFeedbackItems(list);
      }
    } catch (err) {
      setErrorMsg(formatFirestoreUserError(err, 'تعذّر تحميل البيانات حالياً.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, hasActiveAuthSession, profile, selectedTicket?.id]);

  useEffect(() => {
    void loadTabData();
  }, [activeTab, hasActiveAuthSession, profile?.uid]);

  useEffect(() => {
    if (!selectedTicket || !hasActiveAuthSession) {
      setTicketMessages([]);
      return;
    }
    const unsub = subscribeTicketMessages(
      selectedTicket.id,
      (msgs) => setTicketMessages(msgs),
      (msg) => setErrorMsg(msg),
    );
    return () => unsub();
  }, [selectedTicket?.id, hasActiveAuthSession]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createSupportTicket({
        authorUid: profile.uid,
        authorUsername: profile.username,
        category: tCategory,
        subjectId: tSubject || null,
        title: tTitle,
        description: tDescription,
      });
      setTTitle('');
      setTDescription('');
      setTSubject('');
      setNewTicketOpen(false);
      onShowToast('تم إرسال تذكرة الدعم بنجاح.');
      await loadTabData();
    } catch (err) {
      setErrorMsg(formatFirestoreUserError(err, 'تعذّر إرسال التذكرة.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !selectedTicket || !replyBody.trim() || isSuspended) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await sendTicketMessage({
        ticketId: selectedTicket.id,
        senderUid: profile.uid,
        senderRole: role,
        senderUsername: profile.username,
        body: replyBody,
      });
      setReplyBody('');
    } catch (err) {
      setErrorMsg(formatFirestoreUserError(err, 'تعذّر إرسال الرد.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || isSuspended) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createFeedbackItem({
        authorUid: profile.uid,
        authorUsername: profile.username,
        title: fTitle,
        description: fDescription,
        category: fCategory,
      });
      setFTitle('');
      setFDescription('');
      setNewFeedbackOpen(false);
      onShowToast('تم إرسال اقتراحك الخاص للإدارة بنجاح.');
      await loadTabData();
    } catch (err) {
      setErrorMsg(formatFirestoreUserError(err, 'تعذّر إرسال الاقتراح.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              التواصل والمجتمع · مراجعاتي | Mraj3aty
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              الإعلانات وتذاكر الدعم والاقتراحات
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              تابع أحدث إعلانات المنصة، وأرسل تذاكر الدعم أو الاقتراحات الخاصة بك للإدارة.
            </p>
          </div>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>تسجيل الدخول بحساب Google</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'announcements' as HubTab, label: 'الإعلانات والتحديثات', icon: Megaphone },
            { key: 'tickets' as HubTab, label: 'تذاكر الدعم والبلاغات', icon: MessageSquare },
            { key: 'feedback' as HubTab, label: 'الاقتراحات الخاصة', icon: Lightbulb },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setSelectedTicket(null);
                  setErrorMsg(null);
                }}
                className={`px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-black inline-flex items-center gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Tab 1: Announcements */}
        {activeTab === 'announcements' && (
          <div className="space-y-3">
            {loading ? (
              <div className="p-8 text-center text-sm font-bold text-slate-500">جارٍ تحميل الإعلانات...</div>
            ) : announcements.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                  <Megaphone className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="font-black text-slate-800 dark:text-slate-100">لا توجد إعلانات منشورة حالياً</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ستظهر هنا التحديثات الجديدة وإعلانات الاختبارات والمناهج فور نشرها.
                </p>
              </div>
            ) : (
              announcements.map((ann) => (
                <div
                  key={ann.id}
                  className={`rounded-2xl border p-4 sm:p-5 space-y-1.5 ${
                    ann.type === 'warning'
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                      : ann.type === 'update'
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-black text-base text-slate-900 dark:text-white">{ann.title}</h2>
                    <span className="text-[11px] font-black text-slate-500 dark:text-slate-400">
                      {ann.type === 'warning' ? 'تنبيه' : ann.type === 'update' ? 'تحديث' : 'إعلان'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {ann.body}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Requires Login Guard for Tickets & Feedback */}
        {(activeTab === 'tickets' || activeTab === 'feedback') && !isAuthenticated && (
          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <Lock className="w-8 h-8 text-emerald-600 mx-auto" />
            <div className="font-black text-base text-slate-900 dark:text-white">
              هذه الميزة تتطلب تسجيل الدخول بحساب Google
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              سجّل الدخول مرة واحدة فقط لفتح التذاكر، متابعة الردود، وإرسال مقترحاتك الخاصة للإدارة.
            </p>
            <button
              type="button"
              onClick={onOpenSignIn}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>تسجيل الدخول الآن</span>
            </button>
          </div>
        )}

        {/* Suspended Guard for Tickets & Feedback */}
        {(activeTab === 'tickets' || activeTab === 'feedback') && isAuthenticated && profile && isSuspended && (
          <div className="p-8 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-center space-y-2.5">
            <AlertTriangle className="w-8 h-8 text-amber-600 dark:text-amber-400 mx-auto" />
            <div className="font-black text-base text-slate-900 dark:text-white">
              هذا الحساب مقيّد حالياً
            </div>
            <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 max-w-md mx-auto">
              تم تقييد الحساب مؤقتاً من قِبل الإدارة، لذا يتعذّر إنشاء أو تعديل التذاكر والاقتراحات حتى إعادة التفعيل.
            </p>
          </div>
        )}

        {/* Tab 2: Support Tickets */}
        {activeTab === 'tickets' && isAuthenticated && profile && !isSuspended && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-black text-slate-900 dark:text-white">
                تذاكري ({tickets.length})
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewTicketOpen((v) => !v);
                  setSelectedTicket(null);
                }}
                className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>تذكرة جديدة</span>
              </button>
            </div>

            {newTicketOpen && (
              <form
                onSubmit={(e) => void handleCreateTicket(e)}
                className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      نوع التذكرة
                    </label>
                    <select
                      value={tCategory}
                      onChange={(e) => setTCategory(e.target.value as TicketCategory)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      {Object.entries(TICKET_CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      المادة المرتبطة (اختياري)
                    </label>
                    <select
                      value={tSubject}
                      onChange={(e) => setTSubject(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="">عام / بدون مادة</option>
                      {(Object.keys(SUBJECT_META) as SubjectKey[]).map((key) => (
                        <option key={key} value={key}>
                          {SUBJECT_META[key].name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    عنوان التذكرة (5–120 حرفاً)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={120}
                    value={tTitle}
                    onChange={(e) => setTTitle(e.target.value)}
                    placeholder="مثال: تصحيح إجابة سؤال في درس التوصيل الحراري"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    التفاصيل الكاملة (10–2000 حرف)
                  </label>
                  <textarea
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={4}
                    value={tDescription}
                    onChange={(e) => setTDescription(e.target.value)}
                    placeholder="اكتب وصفاً واضحاً للمشكلة أو الخطأ مع ذكر رقم الدرس أو نص السؤال إن أمكن..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setNewTicketOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    {submitting ? 'جارٍ الإرسال...' : 'إرسال التذكرة'}
                  </button>
                </div>
              </form>
            )}

            {selectedTicket ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(null)}
                      className="text-xs font-black text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      → العودة لقائمة التذاكر
                    </button>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">{selectedTicket.title}</h2>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500">
                      <span>{TICKET_CATEGORY_LABELS[selectedTicket.category]}</span>
                      {selectedTicket.subjectId && SUBJECT_META[selectedTicket.subjectId as SubjectKey] && (
                        <span>· {SUBJECT_META[selectedTicket.subjectId as SubjectKey].name}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-xl text-xs font-black ${TICKET_STATUS_LABELS[selectedTicket.status].cls}`}>
                      {TICKET_STATUS_LABELS[selectedTicket.status].text}
                    </span>
                    {(selectedTicket.status === 'open' || selectedTicket.status === 'in_progress') && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await closeTicketByOwner(selectedTicket.id);
                            onShowToast('تم إغلاق التذكرة.');
                            await loadTabData();
                          } catch (err) {
                            setErrorMsg(formatFirestoreUserError(err, 'تعذّر إغلاق التذكرة.'));
                          }
                        }}
                        className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        إغلاق التذكرة
                      </button>
                    )}
                  </div>
                </div>

                {!editingDesc ? (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3.5 space-y-2">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      {selectedTicket.description}
                    </p>
                    {selectedTicket.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => {
                          setDescInput(selectedTicket.description);
                          setEditingDesc(true);
                        }}
                        className="text-[11px] font-black text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        تعديل الوصف
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={descInput}
                      onChange={(e) => setDescInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingDesc(false)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateSupportTicketDescription(selectedTicket.id, descInput);
                            setEditingDesc(false);
                            onShowToast('تم تحديث وصف التذكرة.');
                            await loadTabData();
                          } catch (err) {
                            setErrorMsg(formatFirestoreUserError(err, 'تعذّر تحديث وصف التذكرة.'));
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
                      >
                        حفظ التعديل
                      </button>
                    </div>
                  </div>
                )}

                {/* Conversation Thread */}
                <div className="space-y-2.5 pt-2">
                  <div className="text-xs font-black text-slate-700 dark:text-slate-300">المحادثة والردود</div>
                  {ticketMessages.length === 0 ? (
                    <div className="text-xs text-slate-500 dark:text-slate-400 py-3">
                      لا توجد ردود بعد؛ سيظهر رد فريق الدعم هنا فور مراجعة التذكرة.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {ticketMessages.map((m) => {
                        const isStaffReply = m.senderRole !== 'student';
                        return (
                          <div
                            key={m.id}
                            className={`rounded-2xl p-3 text-xs sm:text-sm space-y-1 ${
                              isStaffReply
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800'
                                : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px] font-black">
                              <span className={isStaffReply ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-200'}>
                                {isStaffReply ? `فريق الدعم (@${m.senderUsername})` : `@${m.senderUsername}`}
                              </span>
                            </div>
                            <p className="text-slate-800 dark:text-slate-100 whitespace-pre-line">{m.body}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(selectedTicket.status === 'open' || selectedTicket.status === 'in_progress') && (
                    <form onSubmit={(e) => void handleSendReply(e)} className="flex gap-2 pt-2">
                      <input
                        type="text"
                        required
                        maxLength={1500}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="اكتب رداً أو توضيحاً إضافياً..."
                        className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={submitting || !replyBody.trim()}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>إرسال</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ) : loading ? (
              <div className="p-8 text-center text-sm font-bold text-slate-500">جارٍ تحميل التذاكر...</div>
            ) : tickets.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center mx-auto">
                  <Ticket className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="font-black text-slate-800 dark:text-slate-100">لم تُرسل أي تذكرة دعم بعد</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  إذا لاحظت خطأ في سؤال أو مشكلة تقنية، اضغط على «تذكرة جديدة» وسيتابعها الفريق.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicket(t)}
                    className="w-full text-right rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-400 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 transition cursor-pointer"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="font-black text-sm sm:text-base text-slate-900 dark:text-white truncate">
                        {t.title}
                      </div>
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {TICKET_CATEGORY_LABELS[t.category]}
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-xl text-xs font-black shrink-0 ${TICKET_STATUS_LABELS[t.status].cls}`}>
                      {TICKET_STATUS_LABELS[t.status].text}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Private Feedback */}
        {activeTab === 'feedback' && isAuthenticated && profile && !isSuspended && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  اقتراحاتي الخاصة ({feedbackItems.length})
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  تبقى اقتراحاتك خاصة بك وتصل للإدارة والمطور فقط لمتابعة حالتها.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewFeedbackOpen((v) => !v)}
                className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة اقتراح</span>
              </button>
            </div>

            {newFeedbackOpen && (
              <form
                onSubmit={(e) => void handleCreateFeedback(e)}
                className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      مجال الاقتراح
                    </label>
                    <select
                      value={fCategory}
                      onChange={(e) => setFCategory(e.target.value as FeedbackCategory)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      {Object.entries(FEEDBACK_CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                      عنوان الاقتراح (5–120 حرفاً)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={5}
                      maxLength={120}
                      value={fTitle}
                      onChange={(e) => setFTitle(e.target.value)}
                      placeholder="مثال: إضافة ملخصات PDF لكل وحدة"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    شرح الفكرة وفائدتها للطلاب (10–1500 حرف)
                  </label>
                  <textarea
                    required
                    minLength={10}
                    maxLength={1500}
                    rows={3}
                    value={fDescription}
                    onChange={(e) => setFDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setNewFeedbackOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    {submitting ? 'جارٍ الإرسال...' : 'إرسال الاقتراح'}
                  </button>
                </div>
              </form>
            )}

            {loading ? (
              <div className="p-8 text-center text-sm font-bold text-slate-500">جارٍ تحميل اقتراحاتك...</div>
            ) : feedbackItems.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
                  <Lightbulb className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="font-black text-slate-800 dark:text-slate-100">لم تُرسل أي اقتراح خاص بعد</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  شاركنا فكرتك لتطوير المنصة وستصل مباشرة للإدارة مع متابعة حالتها هنا.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {feedbackItems.map((item) => {
                  const st = FEEDBACK_STATUS_LABELS[item.status];
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black ${st.cls}`}>{st.text}</span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {FEEDBACK_CATEGORY_LABELS[item.category]}
                        </span>
                      </div>
                      <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
