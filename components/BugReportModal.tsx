import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  Bug,
  Send,
  ShieldCheck,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wrench,
  ChevronDown,
  ChevronUp,
  Info,
  Sparkles,
  Loader2,
  Users,
  Search,
  Mail,
  Smartphone,
  Monitor,
  Crown,
} from 'lucide-react';
import {
  AdminAccountRecord,
  BugReportCategory,
  BugReportDiagnostics,
  BugReportEntry,
  BugReportStatus,
  CosmeticLoadout,
  PlayerProfile,
  StyleThemeId,
} from '../types';
import {
  deleteBugReportAdmin,
  fetchAllAccountsAdmin,
  fetchBugReportsAdmin,
  purgePreResetScores,
  submitBugReport,
  updateBugReportAdmin,
} from '../utils/firebase';
import { getThemeClasses } from '../utils/themes';
import { LATEST_CHANGELOG_VERSION } from '../constants';
import PlayerAvatar from './PlayerAvatar';

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'zh' | 'en';
  styleTheme: StyleThemeId;
  isDeveloper: boolean;
  profile: PlayerProfile | null;
  currentView: string;
  loadout: CosmeticLoadout;
  initialTab?: 'submit' | 'admin' | 'accounts';
}

const CATEGORIES: {
  id: BugReportCategory;
  zh: string;
  en: string;
  badgeCls: string;
}[] = [
  {
    id: 'visual_ui',
    zh: '畫面 / 圖層異常',
    en: 'Visual / UI Glitch',
    badgeCls: 'bg-pink-500/15 text-pink-600 dark:text-pink-300 border-pink-400/35',
  },
  {
    id: 'gameplay_feel',
    zh: '方塊手感 / 卡頓',
    en: 'Controls / Lag',
    badgeCls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/35',
  },
  {
    id: 'theme_gacha',
    zh: '三麗鷗主題 / 抽獎',
    en: 'Sanrio / Roulette',
    badgeCls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-400/35',
  },
  {
    id: 'level_record',
    zh: '關卡 / 紀錄異常',
    en: 'Stages / Scores',
    badgeCls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/35',
  },
  {
    id: 'suggestion',
    zh: '功能建議 / 想法',
    en: 'Feature Idea',
    badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/35',
  },
];

const STATUS_META: Record<
  BugReportStatus,
  { zh: string; en: string; cls: string }
> = {
  open: {
    zh: '待處理',
    en: 'Open',
    cls: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-400/40',
  },
  in_progress: {
    zh: '處理中',
    en: 'In Progress',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40',
  },
  resolved: {
    zh: '已修復',
    en: 'Resolved',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
  },
};

const formatReportTime = (ms: number, lang: 'zh' | 'en'): string => {
  if (!ms) return '-';
  try {
    return new Date(ms).toLocaleString(lang === 'zh' ? 'zh-TW' : 'en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(ms);
  }
};

const formatRelativeTime = (ms: number, lang: 'zh' | 'en'): string => {
  if (!ms) return '-';
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return lang === 'zh' ? '剛剛' : 'Just now';
  if (diffMin < 60) return lang === 'zh' ? `${diffMin} 分鐘前` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'zh' ? `${diffHr} 小時前` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return lang === 'zh' ? `${diffDay} 天前` : `${diffDay}d ago`;
};

const BugReportModal: React.FC<BugReportModalProps> = ({
  isOpen,
  onClose,
  lang,
  styleTheme,
  isDeveloper,
  profile,
  currentView,
  loadout,
  initialTab = 'submit',
}) => {
  const [activeTab, setActiveTab] = useState<'submit' | 'admin' | 'accounts'>(
    isDeveloper && (initialTab === 'admin' || initialTab === 'accounts') ? initialTab : 'submit'
  );

  // Submit form state
  const [category, setCategory] = useState<BugReportCategory>('visual_ui');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<{
    id: string;
    syncedToCloud: boolean;
    permissionPending?: boolean;
  } | null>(null);

  // Developer Admin Inbox state
  const [reports, setReports] = useState<BugReportEntry[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminPermissionPending, setAdminPermissionPending] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | BugReportStatus>('all');
  const [expandedDiagId, setExpandedDiagId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  // Developer Google Accounts Monitor state
  const [accounts, setAccounts] = useState<AdminAccountRecord[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [purgingOldScores, setPurgingOldScores] = useState(false);
  const [purgeFeedback, setPurgeFeedback] = useState<string | null>(null);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [registryPending, setRegistryPending] = useState(false);
  const [accountQuery, setAccountQuery] = useState('');
  const [accountSort, setAccountSort] = useState<'lastLogin' | 'created' | 'score' | 'crowns'>('lastLogin');

  const themeCls = getThemeClasses(styleTheme);

  const diagnostics: BugReportDiagnostics = useMemo(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 0;
    const h = typeof window !== 'undefined' ? window.innerHeight : 0;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
    return {
      appVersion: LATEST_CHANGELOG_VERSION,
      view: currentView || 'home',
      styleSummary: `bg:${loadout.background} | board:${loadout.board} | blk:${loadout.blocks} | pet:${loadout.pet ?? 'none'}`,
      viewport: `${w}x${h}@${dpr.toFixed(1)}x`,
      userAgent: ua.slice(0, 240),
      lang,
    };
  }, [currentView, loadout, lang]);

  const loadAdminReports = useCallback(async () => {
    if (!isDeveloper) return;
    setLoadingAdmin(true);
    setAdminError(null);
    setAdminPermissionPending(false);
    try {
      const res = await fetchBugReportsAdmin(120);
      setReports(res.entries);
      if (res.permissionPending) {
        setAdminPermissionPending(true);
      } else if (res.cloudError) {
        setAdminError(res.cloudError);
      }
      setNoteDrafts((prev) => {
        const next = { ...prev };
        for (const r of res.entries) {
          if (next[r.id] === undefined) {
            next[r.id] = r.devNote || '';
          }
        }
        return next;
      });
    } finally {
      setLoadingAdmin(false);
    }
  }, [isDeveloper]);

  const loadAdminAccounts = useCallback(async () => {
    if (!isDeveloper) return;
    setLoadingAccounts(true);
    setAccountsError(null);
    setRegistryPending(false);
    try {
      const res = await fetchAllAccountsAdmin(200);
      setAccounts(res.accounts);
      if (res.registryPermissionPending) setRegistryPending(true);
      if (res.cloudError) setAccountsError(res.cloudError);
    } finally {
      setLoadingAccounts(false);
    }
  }, [isDeveloper]);

  const handlePurgeOldScores = useCallback(async () => {
    if (!isDeveloper || purgingOldScores) return;
    setPurgingOldScores(true);
    setPurgeFeedback(null);
    try {
      const deleted = await purgePreResetScores();
      setPurgeFeedback(
        deleted > 0
          ? lang === 'zh'
            ? `已永久清除 ${deleted} 筆重置前舊紀錄！`
            : `Permanently purged ${deleted} pre-reset score records!`
          : lang === 'zh'
          ? '雲端已無重置前舊紀錄 ✓'
          : 'Cloud scores already clean ✓'
      );
      await loadAdminAccounts();
    } catch {
      setPurgeFeedback(
        lang === 'zh' ? '清除失敗，請稍後再試' : 'Failed to purge old scores'
      );
    } finally {
      setPurgingOldScores(false);
    }
  }, [isDeveloper, purgingOldScores, lang, loadAdminAccounts]);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitError(null);
    if (isDeveloper && activeTab === 'admin') {
      void loadAdminReports();
    } else if (isDeveloper && activeTab === 'accounts') {
      purgePreResetScores().catch(() => 0);
      void loadAdminAccounts();
    }
  }, [isOpen, isDeveloper, activeTab, loadAdminReports, loadAdminAccounts]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(
      isDeveloper && (initialTab === 'admin' || initialTab === 'accounts') ? initialTab : 'submit'
    );
  }, [isOpen, isDeveloper, initialTab]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setSubmitError(
        lang === 'zh'
          ? '請填寫問題標題與詳細描述。'
          : 'Please enter both a title and description.'
      );
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await submitBugReport({
        category,
        title,
        description,
        contact: contact.trim() || undefined,
        reporterUid: profile?.uid || 'guest',
        reporterCode: profile?.playerCode || 'GUEST',
        reporterNickname: profile?.nickname || (lang === 'zh' ? '訪客玩家' : 'Guest'),
        diagnostics,
      });
      setSubmitSuccess({
        id: result.entry.id,
        syncedToCloud: result.syncedToCloud,
        permissionPending: result.permissionPending,
      });
      setTitle('');
      setDescription('');
      setContact('');
      if (isDeveloper) {
        setReports((prev) => [result.entry, ...prev]);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : lang === 'zh'
          ? '送出失敗，請稍後再試。'
          : 'Submission failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (entry: BugReportEntry, nextStatus: BugReportStatus) => {
    setSavingId(entry.id);
    const devNote = noteDrafts[entry.id] ?? entry.devNote ?? '';
    try {
      await updateBugReportAdmin(
        entry.id,
        { status: nextStatus, devNote },
        Boolean(entry.localOnly)
      );
      setReports((prev) =>
        prev.map((r) =>
          r.id === entry.id
            ? { ...r, status: nextStatus, devNote, updatedAtMs: Date.now() }
            : r
        )
      );
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteReport = async (entry: BugReportEntry) => {
    setSavingId(entry.id);
    try {
      await deleteBugReportAdmin(entry.id, Boolean(entry.localOnly));
      setReports((prev) => prev.filter((r) => r.id !== entry.id));
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setSavingId(null);
    }
  };

  const counts = {
    all: reports.length,
    open: reports.filter((r) => r.status === 'open').length,
    in_progress: reports.filter((r) => r.status === 'in_progress').length,
    resolved: reports.filter((r) => r.status === 'resolved').length,
  };

  const filteredReports =
    statusFilter === 'all'
      ? reports
      : reports.filter((r) => r.status === statusFilter);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-2xl max-h-[90dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Top-Right Large Close Button */}
        <button
          type="button"
          onClick={onClose}
          className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 w-11 h-11 rounded-2xl flex items-center justify-center shadow-md active:scale-95 transition-all ${themeCls.iconBtn}`}
          aria-label={lang === 'zh' ? '關閉' : 'Close'}
        >
          <X size={22} strokeWidth={2.5} />
        </button>

        {/* Modal Header + Developer Tab Bar */}
        <div className="px-5 sm:px-6 pt-5 pb-4 pr-16 border-b border-slate-200/80 dark:border-white/10 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-500 flex items-center justify-center shrink-0">
              <Bug size={22} />
            </div>
            <div className="min-w-0">
              <h2 className={`text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight ${themeCls.displayFont}`}>
                {lang === 'zh' ? '問題回報與建議箱' : 'Bug Report & Feedback'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'zh'
                  ? '回報畫面異常、卡頓或建議，開發者可直接於後台查看並追蹤修復！'
                  : 'Report visual glitches, lag, or ideas directly to the developer inbox.'}
              </p>
            </div>
          </div>

          {/* Mode Tabs — Developer Admin & Google Accounts Monitor strictly gated to verified developer */}
          {isDeveloper && (
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`h-10 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 transition-all ${
                  activeTab === 'admin'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md'
                    : `${themeCls.subSurface} text-amber-700 dark:text-amber-300 border border-amber-400/40`
                }`}
              >
                <ShieldCheck size={14} />
                <span>{lang === 'zh' ? 'Bug 後台' : 'Bugs'}</span>
                {counts.open > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-black">
                    {counts.open}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('accounts')}
                className={`h-10 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 transition-all ${
                  activeTab === 'accounts'
                    ? 'bg-gradient-to-r from-indigo-500 to-sky-500 text-white shadow-md'
                    : `${themeCls.subSurface} text-indigo-700 dark:text-indigo-300 border border-indigo-400/40`
                }`}
              >
                <Users size={14} />
                <span>{lang === 'zh' ? 'Google 帳號' : 'Accounts'}</span>
                {accounts.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-black/20 text-[10px] font-mono font-black">
                    {accounts.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('submit')}
                className={`h-10 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 transition-all ${
                  activeTab === 'submit'
                    ? themeCls.primaryBtn
                    : `${themeCls.subSurface} text-slate-600 dark:text-slate-300`
                }`}
              >
                <Send size={13} />
                <span>{lang === 'zh' ? '填寫回報' : 'Report'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto visible-scrollbar px-5 sm:px-6 py-4">
          {activeTab === 'accounts' && isDeveloper ? (() => {
            const nowMs = Date.now();
            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);
            const todayCount = accounts.filter((a) => a.lastLoginAtMs >= todayStart.getTime()).length;
            const weekCount = accounts.filter((a) => a.lastLoginAtMs >= nowMs - 7 * 86400000).length;
            const emailRecordedCount = accounts.filter((a) => Boolean(a.email)).length;
            const q = accountQuery.trim().toLowerCase();
            const filteredAccounts = accounts
              .filter((a) => {
                if (!q) return true;
                return (
                  a.nickname.toLowerCase().includes(q) ||
                  a.playerCode.toLowerCase().includes(q) ||
                  a.email.toLowerCase().includes(q) ||
                  a.uid.toLowerCase().includes(q)
                );
              })
              .sort((a, b) => {
                if (accountSort === 'created') return (b.createdAtMs || 0) - (a.createdAtMs || 0);
                if (accountSort === 'score') return (b.bestScore || 0) - (a.bestScore || 0);
                if (accountSort === 'crowns') return (b.totalCrowns || 0) - (a.totalCrowns || 0);
                return (b.lastLoginAtMs || 0) - (a.lastLoginAtMs || 0);
              });

            return (
              <div className="flex flex-col gap-3.5">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-4 gap-2">
                  <div className={`p-2.5 rounded-2xl text-center ${themeCls.subSurface}`}>
                    <div className="text-[10px] font-bold opacity-70">{lang === 'zh' ? '總帳號' : 'Total'}</div>
                    <div className="text-lg font-mono font-black text-indigo-600 dark:text-indigo-300">
                      {accounts.length}
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-2xl text-center ${themeCls.subSurface}`}>
                    <div className="text-[10px] font-bold opacity-70">{lang === 'zh' ? '今日登入' : 'Today'}</div>
                    <div className="text-lg font-mono font-black text-emerald-600 dark:text-emerald-300">
                      {todayCount}
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-2xl text-center ${themeCls.subSurface}`}>
                    <div className="text-[10px] font-bold opacity-70">{lang === 'zh' ? '7日活躍' : '7d Active'}</div>
                    <div className="text-lg font-mono font-black text-sky-600 dark:text-sky-300">
                      {weekCount}
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-2xl text-center ${themeCls.subSurface}`}>
                    <div className="text-[10px] font-bold opacity-70">{lang === 'zh' ? '已記信箱' : 'Emails'}</div>
                    <div className="text-lg font-mono font-black text-amber-600 dark:text-amber-300">
                      {emailRecordedCount}
                    </div>
                  </div>
                </div>

                {registryPending && (
                  <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-400/45 text-xs text-amber-800 dark:text-amber-200 leading-relaxed flex items-start gap-2.5">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-500" />
                    <div>
                      <div className="font-extrabold">
                        {lang === 'zh'
                          ? '需發布最新 firestore.rules 才會記錄 Google 信箱與精確登入時間'
                          : 'Publish updated firestore.rules to enable Google email & exact login timestamps'}
                      </div>
                      <div className="text-[11px] opacity-85 mt-0.5">
                        {lang === 'zh'
                          ? '目前已先列出所有既有的 players 玩家帳號；將最新 firestore.rules（含 accountRegistry 規則）發布至 Firebase Console 後，每位登入玩家都會自動記錄信箱、時間與裝置。'
                          : 'Existing player profiles are already shown below. Deploy firestore.rules with accountRegistry to capture Google emails & login history.'}
                      </div>
                    </div>
                  </div>
                )}

                {accountsError && (
                  <div className="p-3 rounded-2xl bg-rose-500/12 border border-rose-400/40 text-xs font-bold text-rose-600 dark:text-rose-300">
                    {accountsError}
                  </div>
                )}

                {/* Search + Sort + Refresh */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={accountQuery}
                      onChange={(e) => setAccountQuery(e.target.value)}
                      placeholder={
                        lang === 'zh' ? '搜尋暱稱、B10 編號或 Google 信箱…' : 'Search name, B10 code or email...'
                      }
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ['lastLogin', lang === 'zh' ? '最近登入' : 'Recent'],
                        ['created', lang === 'zh' ? '註冊時間' : 'Joined'],
                        ['score', lang === 'zh' ? '最高分' : 'Score'],
                        ['crowns', lang === 'zh' ? '皇冠' : 'Crowns'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAccountSort(key)}
                        className={`h-9 px-2.5 rounded-xl text-[11px] font-extrabold transition-all ${
                          accountSort === key
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : `${themeCls.subSurface} opacity-80 hover:opacity-100`
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => void handlePurgeOldScores()}
                      disabled={purgingOldScores || loadingAccounts}
                      className="h-9 px-2.5 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 border border-rose-400/40 text-rose-700 dark:text-rose-300 text-[11px] font-extrabold inline-flex items-center gap-1 disabled:opacity-50"
                      title={lang === 'zh' ? '永久刪除重置前雲端舊分數' : 'Delete pre-reset scores'}
                    >
                      <Trash2 size={12} />
                      <span>{lang === 'zh' ? '清除舊紀錄' : 'Purge Old'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadAdminAccounts()}
                      disabled={loadingAccounts}
                      className={`h-9 w-9 rounded-xl flex items-center justify-center ${themeCls.iconBtn}`}
                      title={lang === 'zh' ? '重新整理' : 'Refresh'}
                    >
                      <RefreshCw size={14} className={loadingAccounts ? 'animate-spin' : ''} />
                    </button>
                  </div>
                </div>

                {purgeFeedback && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-500/12 border border-emerald-400/40 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {purgeFeedback}
                  </div>
                )}

                {/* Accounts List */}
                {loadingAccounts && accounts.length === 0 ? (
                  <div className="py-12 flex items-center justify-center gap-2 text-sm font-bold opacity-70">
                    <Loader2 size={18} className="animate-spin" />
                    <span>{lang === 'zh' ? '讀取所有 Google 登入帳號中…' : 'Loading all accounts...'}</span>
                  </div>
                ) : filteredAccounts.length === 0 ? (
                  <div className="py-10 text-center text-xs font-bold opacity-65">
                    {lang === 'zh' ? '找不到符合條件的帳號。' : 'No matching accounts found.'}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {filteredAccounts.map((acc) => {
                      const isDevRow = acc.playerCode === 'B10-000000';
                      const isMobilePlatform = acc.platform.toLowerCase().includes('mobile');
                      return (
                        <div
                          key={acc.uid}
                          className={`p-3.5 rounded-2xl border flex flex-col gap-2 ${themeCls.card}`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <PlayerAvatar
                                uid={acc.uid}
                                nickname={acc.nickname}
                                avatarColor={acc.avatarColor}
                                sizeClass="w-10 h-10"
                                textClass="text-sm"
                                roundedClass="rounded-xl"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-sm font-black truncate">{acc.nickname}</span>
                                  <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-extrabold">
                                    {acc.playerCode}
                                  </span>
                                  {isDevRow && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono text-[10px] font-black">
                                      DEV
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-mono">
                                  <Mail size={11} className="text-sky-500 shrink-0" />
                                  {acc.email ? (
                                    <span className="text-sky-700 dark:text-sky-300 font-bold truncate">
                                      {acc.email}
                                    </span>
                                  ) : (
                                    <span className="opacity-55 italic">
                                      {lang === 'zh'
                                        ? '舊帳號（待下次登入自動補齊 Google 信箱）'
                                        : 'Legacy account (email records on next sign-in)'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                                {formatRelativeTime(acc.lastLoginAtMs, lang)}
                              </div>
                              <div className="text-[10px] font-mono opacity-65">
                                {formatReportTime(acc.lastLoginAtMs, lang)}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70 dark:border-white/10 text-[10.5px]">
                            <div className="flex flex-wrap items-center gap-2 opacity-80 font-mono">
                              <span className="inline-flex items-center gap-1">
                                <Clock size={11} />
                                {lang === 'zh' ? '註冊' : 'Joined'}: {formatReportTime(acc.createdAtMs, lang)}
                              </span>
                              {acc.hasRegistryRecord && (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1">
                                    {isMobilePlatform ? <Smartphone size={11} /> : <Monitor size={11} />}
                                    {acc.platform}
                                  </span>
                                  <span>·</span>
                                  <span>
                                    {lang === 'zh' ? `登入 ${acc.loginCount} 次` : `${acc.loginCount} logins`}
                                  </span>
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-2 font-mono font-bold">
                              <span className="text-amber-600 dark:text-amber-300 inline-flex items-center gap-0.5">
                                <Crown size={11} /> {acc.totalCrowns}
                              </span>
                              <span className="text-sky-600 dark:text-sky-300">
                                {lang === 'zh'
                                  ? `最高 ${acc.bestScore.toLocaleString()} 分`
                                  : `Best ${acc.bestScore.toLocaleString()}`}
                              </span>
                              <span className="opacity-70">
                                {lang === 'zh' ? '功德' : 'Merit'} {acc.totalMerit.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })() : activeTab === 'submit' ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {submitSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-400/40 flex items-start gap-3">
                  <CheckCircle2 size={20} className="text-emerald-500 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 leading-relaxed">
                    <div className="font-extrabold">
                      {lang === 'zh' ? '已收到你的回報！感謝幫忙一起讓 Block10 更好。' : 'Report submitted! Thank you for helping improve Block10.'}
                    </div>
                    <div className="text-[11px] opacity-85 font-mono mt-0.5">
                      ID: {submitSuccess.id}
                      {submitSuccess.syncedToCloud
                        ? lang === 'zh'
                          ? ' · 已即時同步至開發者雲端後台'
                          : ' · Synced to Developer Cloud'
                        : lang === 'zh'
                        ? ' · 已暫存於本機（待雲端規則部署後即開通同步）'
                        : ' · Saved locally (pending cloud rules publish)'}
                    </div>
                  </div>
                </div>
              )}

              {submitError && (
                <div className="p-3 rounded-2xl bg-rose-500/12 border border-rose-400/40 text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Category Selector */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {lang === 'zh' ? '問題分類' : 'Category'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition-all active:scale-95 ${
                          active
                            ? 'bg-sky-500 text-white border-sky-400 shadow-sm'
                            : `${themeCls.subSurface} text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-white/10 hover:brightness-95`
                        }`}
                      >
                        {lang === 'zh' ? cat.zh : cat.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bug-report-title"
                    className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    {lang === 'zh' ? '問題簡述（必填）' : 'Short Title (Required)'}
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">
                    {title.length}/80
                  </span>
                </div>
                <input
                  id="bug-report-title"
                  type="text"
                  maxLength={80}
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    lang === 'zh'
                      ? '例如：酷企鵝寵物眨眼偏移、第 3-5 關卡住...'
                      : 'e.g. Character blink offset, stage 3-5 stuck...'
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              {/* Detailed Description */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bug-report-desc"
                    className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    {lang === 'zh' ? '詳細狀況與重現步驟（必填）' : 'Details & Steps to Reproduce (Required)'}
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">
                    {description.length}/1200
                  </span>
                </div>
                <textarea
                  id="bug-report-desc"
                  rows={4}
                  maxLength={1200}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    lang === 'zh'
                      ? '請說明發生在手機或電腦、哪個主題或關卡，以及做了什麼操作觸發異常...'
                      : 'Describe device, active theme/stage, and what happened...'
                  }
                  className="w-full p-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/15 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 resize-y"
                />
              </div>

              {/* Optional Contact */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="bug-report-contact"
                  className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  {lang === 'zh' ? '聯絡方式（選填，例如 Discord / Email）' : 'Contact (Optional: Discord / Email)'}
                </label>
                <input
                  id="bug-report-contact"
                  type="text"
                  maxLength={80}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={lang === 'zh' ? '若需開發者回覆可填寫' : 'Optional if you want a reply'}
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/15 text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              {/* Transparent Auto-Captured Diagnostics Preview */}
              <div className={`p-3 rounded-2xl text-[11px] flex flex-col gap-1 ${themeCls.subSurface}`}>
                <div className="font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Info size={13} className="text-sky-500" />
                  <span>{lang === 'zh' ? '自動附帶環境診斷資訊（不含隱私個資）' : 'Auto-Attached Environment Info (Non-PII)'}</span>
                </div>
                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 break-all leading-relaxed">
                  {diagnostics.appVersion} · {diagnostics.view} · {diagnostics.viewport} ·{' '}
                  {profile ? `${profile.nickname} (${profile.playerCode})` : 'GUEST'} ·{' '}
                  {diagnostics.styleSummary}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full min-h-[50px] rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-60 transition-all ${themeCls.primaryBtn}`}
              >
                {submitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={17} />
                )}
                <span>
                  {submitting
                    ? lang === 'zh'
                      ? '傳送中...'
                      : 'Sending...'
                    : lang === 'zh'
                    ? '送出問題回報'
                    : 'Submit Bug Report'}
                </span>
              </button>
            </form>
          ) : (
            /* Developer Admin Backend Inbox (strictly accessible only to verified developer account!) */
            <div className="flex flex-col gap-3.5">
              {/* Filter + Refresh Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', lang === 'zh' ? '全部' : 'All', counts.all],
                      ['open', lang === 'zh' ? '待處理' : 'Open', counts.open],
                      ['in_progress', lang === 'zh' ? '處理中' : 'In Progress', counts.in_progress],
                      ['resolved', lang === 'zh' ? '已修復' : 'Resolved', counts.resolved],
                    ] as const
                  ).map(([key, label, count]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                        statusFilter === key
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                          : `${themeCls.subSurface} text-slate-600 dark:text-slate-300`
                      }`}
                    >
                      <span>{label}</span>
                      <span className="font-mono text-[10px] opacity-80">({count})</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void loadAdminReports()}
                  disabled={loadingAdmin}
                  className={`h-9 px-3 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${themeCls.iconBtn}`}
                >
                  <RefreshCw size={13} className={loadingAdmin ? 'animate-spin' : ''} />
                  <span>{lang === 'zh' ? '重新整理' : 'Refresh'}</span>
                </button>
              </div>

              {adminPermissionPending && (
                <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/45 text-xs text-amber-800 dark:text-amber-200 leading-relaxed flex items-start gap-2.5">
                  <AlertTriangle size={17} className="shrink-0 mt-0.5 text-amber-500" />
                  <div>
                    <div className="font-extrabold">
                      {lang === 'zh'
                        ? '尚待發布最新 firestore.rules 至 Firebase Console'
                        : 'Updated firestore.rules not yet published to Firebase Console'}
                    </div>
                    <div className="mt-0.5 opacity-90">
                      {lang === 'zh'
                        ? '目前顯示本機暫存的回報紀錄；將專案根目錄最新 firestore.rules 貼上並發布至 Firebase Firestore 規則頁，即可跨裝置即時讀取所有玩家回報！'
                        : 'Showing locally cached reports for now. Publish the updated firestore.rules in Firebase Console to read live reports across all players.'}
                    </div>
                  </div>
                </div>
              )}

              {adminError && !adminPermissionPending && (
                <div className="p-3 rounded-2xl bg-rose-500/12 border border-rose-400/40 text-xs font-bold text-rose-600 dark:text-rose-300">
                  {adminError}
                </div>
              )}

              {loadingAdmin && reports.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <Loader2 size={24} className="animate-spin text-amber-500" />
                  <span className="text-xs font-bold">
                    {lang === 'zh' ? '正在讀取玩家回報清單...' : 'Loading bug reports...'}
                  </span>
                </div>
              ) : filteredReports.length === 0 ? (
                <div className={`py-12 rounded-2xl flex flex-col items-center justify-center gap-2 text-slate-400 ${themeCls.subSurface}`}>
                  <Sparkles size={24} className="text-emerald-500" />
                  <span className="text-sm font-extrabold text-slate-600 dark:text-slate-300">
                    {lang === 'zh' ? '目前沒有符合條件的回報紀錄！' : 'No bug reports match this filter!'}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredReports.map((entry) => {
                    const catMeta =
                      CATEGORIES.find((c) => c.id === entry.category) || CATEGORIES[0];
                    const stMeta = STATUS_META[entry.status] || STATUS_META.open;
                    const diagOpen = expandedDiagId === entry.id;
                    const isSaving = savingId === entry.id;

                    return (
                      <div
                        key={entry.id}
                        className={`p-4 rounded-2xl border flex flex-col gap-2.5 ${themeCls.subSurface} border-slate-200/80 dark:border-white/10`}
                      >
                        {/* Top Metadata Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-black border ${stMeta.cls}`}
                            >
                              {lang === 'zh' ? stMeta.zh : stMeta.en}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ${catMeta.badgeCls}`}
                            >
                              {lang === 'zh' ? catMeta.zh : catMeta.en}
                            </span>
                            {entry.localOnly && (
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-500/15 text-slate-500 dark:text-slate-300">
                                LOCAL
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Clock size={11} />
                            <span>{formatReportTime(entry.createdAtMs, lang)}</span>
                          </div>
                        </div>

                        {/* Title + Body */}
                        <div>
                          <div className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                            {entry.title}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed mt-1">
                            {entry.description}
                          </p>
                        </div>

                        {/* Reporter + Contact */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          <span>
                            {lang === 'zh' ? '回報者' : 'By'}:{' '}
                            <strong className="text-slate-700 dark:text-slate-200">
                              {entry.reporterNickname}
                            </strong>{' '}
                            ({entry.reporterCode})
                          </span>
                          {entry.contact && (
                            <span>
                              {lang === 'zh' ? '聯絡' : 'Contact'}:{' '}
                              <strong className="text-sky-600 dark:text-sky-400">
                                {entry.contact}
                              </strong>
                            </span>
                          )}
                        </div>

                        {/* Collapsible Diagnostics */}
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedDiagId((cur) => (cur === entry.id ? null : entry.id))
                            }
                            className="text-[11px] font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1 hover:underline"
                          >
                            {diagOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            <span>
                              {lang === 'zh' ? '檢視裝置與主題診斷參數' : 'Inspect Diagnostics'}
                            </span>
                          </button>
                          {diagOpen && (
                            <div className="mt-1.5 p-2.5 rounded-xl bg-slate-900/5 dark:bg-black/30 font-mono text-[10px] text-slate-600 dark:text-slate-300 space-y-0.5 break-all">
                              <div>Ver: {entry.diagnostics.appVersion} | View: {entry.diagnostics.view} | Screen: {entry.diagnostics.viewport}</div>
                              <div>Loadout: {entry.diagnostics.styleSummary}</div>
                              <div>UA: {entry.diagnostics.userAgent}</div>
                            </div>
                          )}
                        </div>

                        {/* Developer Note + Status Actions */}
                        <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 flex flex-col gap-2">
                          <input
                            type="text"
                            maxLength={500}
                            value={noteDrafts[entry.id] ?? entry.devNote ?? ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [entry.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              lang === 'zh'
                                ? '開發者處理備註（例如：已於 v0.5.8 修正）...'
                                : 'Developer note (e.g. Fixed in next patch)...'
                            }
                            className="w-full h-9 px-3 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {(
                                [
                                  ['open', lang === 'zh' ? '待處理' : 'Open'],
                                  ['in_progress', lang === 'zh' ? '處理中' : 'WIP'],
                                  ['resolved', lang === 'zh' ? '標記已修' : 'Resolved'],
                                ] as const
                              ).map(([st, lbl]) => (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() => void handleUpdateStatus(entry, st)}
                                  className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition-all disabled:opacity-50 ${
                                    entry.status === st
                                      ? st === 'resolved'
                                        ? 'bg-emerald-600 text-white'
                                        : st === 'in_progress'
                                        ? 'bg-amber-500 text-amber-950'
                                        : 'bg-rose-600 text-white'
                                      : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:brightness-95'
                                  }`}
                                >
                                  <Wrench size={11} />
                                  <span>{lbl}</span>
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void handleDeleteReport(entry)}
                              className="h-8 px-2.5 rounded-lg text-[11px] font-extrabold bg-rose-500/12 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 flex items-center gap-1 transition-colors disabled:opacity-50"
                            >
                              <Trash2 size={12} />
                              <span>{lang === 'zh' ? '刪除' : 'Delete'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BugReportModal;
