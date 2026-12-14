import React from 'react';
import {
  X,
  Mail,
  MailOpen,
  Ticket,
  Gift,
  Check,
  Sparkles,
  CheckCheck,
  Crown,
} from 'lucide-react';
import { MailItem, StyleThemeId } from '../types';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';
import GoldCoinIcon from './GoldCoinIcon';
import PlayerTitleBadge from './PlayerTitleBadge';

interface MailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'zh' | 'en';
  uiMode?: 'light' | 'dark';
  styleTheme: StyleThemeId;
  isSignedIn: boolean;
  mails: MailItem[];
  onClaimMail: (mailId: string) => void;
  onClaimAll: () => void;
  onOpenAccount: () => void;
}

const MailboxModal: React.FC<MailboxModalProps> = ({
  isOpen,
  onClose,
  lang,
  uiMode,
  styleTheme,
  isSignedIn,
  mails,
  onClaimMail,
  onClaimAll,
  onOpenAccount,
}) => {
  if (!isOpen) return null;

  const themeCls = getThemeClasses(styleTheme, uiMode);
  const unclaimed = mails.filter((m) => !m.claimed);

  const renderRewardChips = (mail: MailItem) => {
    const r = mail.rewards;
    const chips: React.ReactNode[] = [];

    if (r.titleId) {
      chips.push(
        <div key="title" className="inline-flex items-center">
          <PlayerTitleBadge titleId={r.titleId} lang={lang} size="sm" />
        </div>
      );
    }
    if (r.collectorThemeId) {
      chips.push(
        <span
          key="col"
          className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-sky-500/15 via-pink-500/15 to-amber-500/15 border border-pink-400/45 text-rose-700 dark:text-pink-200 text-[11px] font-black inline-flex items-center gap-1"
        >
          <Crown size={12} className="text-amber-500" />
          <span>{lang === 'zh' ? '全明星典藏外觀 3 件套' : 'All-Stars 3-Piece Set'}</span>
        </span>
      );
    }
    if (r.tickets) {
      chips.push(
        <span
          key="tix"
          className="px-2.5 py-1 rounded-xl bg-pink-500/15 border border-pink-400/45 text-pink-700 dark:text-pink-200 text-xs font-mono font-black inline-flex items-center gap-1"
        >
          <Ticket size={13} className="text-pink-500" />
          <span>
            {lang === 'zh' ? '星願券' : 'Tickets'} ×{r.tickets}
          </span>
        </span>
      );
    }
    if (r.coins) {
      chips.push(
        <span
          key="coins"
          className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-800 dark:text-amber-200 text-xs font-mono font-black inline-flex items-center gap-1"
        >
          <GoldCoinIcon size={13} />
          <span>+{r.coins.toLocaleString()}</span>
        </span>
      );
    }
    if (r.hints && r.undos && r.refreshes && r.rotators && r.revives) {
      chips.push(
        <span
          key="tools"
          className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-800 dark:text-sky-200 text-xs font-black inline-flex items-center gap-1"
        >
          <Gift size={13} className="text-sky-500" />
          <span>
            {lang === 'zh' ? `全 5 種道具各 ×${r.hints}` : `All 5 Tools ×${r.hints}`}
          </span>
        </span>
      );
    }

    return chips;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 md:backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-2xl max-h-[90dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prominent Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close', lang)}
          className={`absolute top-3 right-3 sm:top-4 sm:right-4 z-30 w-12 h-12 rounded-2xl flex items-center justify-center shadow-md transition-all ${themeCls.iconBtn}`}
        >
          <X size={24} strokeWidth={2.5} />
        </button>

        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 pr-20 sm:pr-24 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-sky-500">
                <Mail size={13} />
                <span>{lang === 'zh' ? 'Block10 官方獎勵信箱' : 'Official Reward Mailbox'}</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black flex items-center gap-2">
                <span>{lang === 'zh' ? '玩家信箱' : 'Mailbox'}</span>
                {unclaimed.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-xs font-mono font-black">
                    {unclaimed.length} {lang === 'zh' ? '未領' : 'NEW'}
                  </span>
                )}
              </h2>
            </div>

            {isSignedIn && unclaimed.length > 0 && (
              <button
                type="button"
                onClick={onClaimAll}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white text-xs sm:text-sm font-black shadow-md hover:brightness-110 active:scale-95 transition-all inline-flex items-center gap-1.5"
              >
                <CheckCheck size={16} />
                <span>
                  {lang === 'zh'
                    ? `一鍵全部領取 (${unclaimed.length})`
                    : `Claim All (${unclaimed.length})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto visible-scrollbar p-4 sm:p-6 space-y-3">
          {!isSignedIn ? (
            <div className={`p-6 rounded-3xl text-center space-y-3 ${themeCls.subSurface}`}>
              <Mail size={36} className="mx-auto text-sky-500" />
              <h3 className="text-base font-black">
                {lang === 'zh' ? '登入 Google 帳號即可接收官方信件' : 'Sign in to Receive Official Rewards'}
              </h3>
              <p className="text-xs opacity-80 leading-relaxed max-w-md mx-auto">
                {lang === 'zh'
                  ? '世界一～三全通關豪華獎勵與創世限定稱號皆會透過信箱安全派發並同步雲端。'
                  : 'World clear jackpots and exclusive founder gifts are delivered straight to your account mailbox.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccount();
                }}
                className={`px-5 py-2.5 rounded-xl text-sm font-black ${themeCls.primaryBtn}`}
              >
                {lang === 'zh' ? '前往登入帳號' : 'Sign In Now'}
              </button>
            </div>
          ) : mails.length === 0 ? (
            <div className={`p-6 rounded-3xl text-center space-y-2 ${themeCls.subSurface}`}>
              <MailOpen size={36} className="mx-auto text-slate-400" />
              <h3 className="text-base font-black">
                {lang === 'zh' ? '目前尚無信件' : 'Your Mailbox is Empty'}
              </h3>
              <p className="text-xs opacity-75">
                {lang === 'zh'
                  ? '完成「世界一、世界二、世界三」全關卡或集齊三麗鷗 8 大轉蛋池後，官方大獎將立即送達此處！'
                  : 'Complete Worlds 1–3 or collect all 8 Sanrio pools to receive milestone rewards here!'}
              </p>
            </div>
          ) : (
            mails.map((mail) => (
              <div
                key={mail.id}
                className={`rounded-3xl p-4 sm:p-5 border-2 flex flex-col gap-3 transition-all ${
                  mail.claimed
                    ? `opacity-70 ${themeCls.card}`
                    : `border-amber-400/75 ring-1 ring-amber-300/35 ${themeCls.card}`
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border"
                      style={{
                        backgroundColor: `${mail.accentHex}1c`,
                        borderColor: `${mail.accentHex}55`,
                        color: mail.accentHex,
                      }}
                    >
                      <Sparkles size={11} />
                      <span>{lang === 'zh' ? mail.badgeZh : mail.badgeEn}</span>
                    </span>
                    <h3 className="text-base font-black">
                      {lang === 'zh' ? mail.titleZh : mail.titleEn}
                    </h3>
                    <p className="text-xs opacity-80 leading-relaxed">
                      {lang === 'zh' ? mail.bodyZh : mail.bodyEn}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {mail.claimed ? (
                      <span className="px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-black inline-flex items-center gap-1">
                        <Check size={14} />
                        <span>{lang === 'zh' ? '已領取' : 'Claimed'}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onClaimMail(mail.id)}
                        className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black inline-flex items-center gap-1.5 ${themeCls.primaryBtn}`}
                      >
                        <Gift size={14} />
                        <span>{lang === 'zh' ? '立即領取' : 'Claim'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Reward Preview Pills */}
                <div className={`p-3 rounded-2xl flex flex-wrap items-center gap-2 ${themeCls.subSurface}`}>
                  <span className="text-[11px] font-extrabold opacity-70 mr-1">
                    {lang === 'zh' ? '內附獎勵：' : 'Rewards:'}
                  </span>
                  {renderRewardChips(mail)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default MailboxModal;
