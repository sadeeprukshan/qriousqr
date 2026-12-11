import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../context/LanguageContext.jsx';
import {
  pairKdsDisplay,
  getKdsState,
  getKdsTicketImage,
  kdsSetStatus,
  getKdsToken,
  clearKdsToken,
} from '../services/counterService.js';
import './KdsDisplay.css';

// Kitchen Display System (KDS) tablet screen at /kds.
// Paired once with a 6-digit code from Dashboard > Counter & POS (kind = 'kds').

const POLL_MS = 3000;

const T = {
  en: {
    pageTitle: 'QriousQR Kitchen Display',
    pairTitle: 'Pair this kitchen display',
    pairDesc: 'In the QriousQR Dashboard, open Counter & POS, add a Kitchen display, and enter the 6-digit code here.',
    pairPlaceholder: '000000',
    pairButton: 'Pair kitchen display',
    pairing: 'Pairing...',
    errWrongKind: 'This code is for a counter display. Open qriousqr.com/counter on that tablet.',
    errRateLimited: 'Too many attempts. Wait a minute and try again.',
    errInvalidCode: 'That code is wrong or expired. Create a new one in the Dashboard.',
    errRevoked: 'This kitchen display was removed. Pair it again.',
    errActionFailed: 'Could not update order. Please try again.',
    loading: 'Loading kitchen display...',
    connecting: 'Connecting...',
    laneNew: 'New',
    lanePreparing: 'Preparing',
    laneReady: 'Ready',
    emptyNew: 'No new orders',
    emptyPreparing: 'Nothing cooking right now',
    emptyReady: 'No recent ready orders',
    sourcePos: 'POS',
    sourcePrinter: 'Printer',
    sourceManual: 'Staff',
    sourceSelf: 'Self',
    noItems: 'No item details',
    readyFor: (dur) => `Ready for ${dur}`,
    btnStart: 'Start',
    btnReady: 'Ready',
    btnUndo: 'Undo',
    btnRecall: 'Recall',
    soundBanner: 'Tap to enable sound for new orders',
    offlineBanner: 'Offline, retrying',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    unpair: 'Unpair this display',
    unpairConfirm: 'Unpair this kitchen display? You will need a new code from the Dashboard.',
    allBranches: 'All branches',
    langSwitch: 'عربي',
    displayMenu: 'Display menu',
    showText: 'Text',
    showPicture: 'Picture',
    loadingTicketImage: 'Loading ticket picture...',
    tapToZoom: 'Tap to zoom',
    close: 'Close',
  },
  ar: {
    pageTitle: 'شاشة المطبخ - QriousQR',
    pairTitle: 'إقران شاشة المطبخ',
    pairDesc: 'في لوحة تحكم QriousQR، افتح الكاونتر ونقطة البيع، أضف شاشة مطبخ، وأدخل الرمز المكون من 6 أرقام هنا.',
    pairPlaceholder: '000000',
    pairButton: 'إقران شاشة المطبخ',
    pairing: 'جاري الإقران...',
    errWrongKind: 'هذا الرمز لشاشة الكاونتر. افتح qriousqr.com/counter على ذلك الجهاز.',
    errRateLimited: 'محاولات كثيرة جداً. انتظر دقيقة ثم حاول مجدداً.',
    errInvalidCode: 'هذا الرمز غير صحيح أو منتهي الصلاحية. أنشئ رمزاً جديداً من لوحة التحكم.',
    errRevoked: 'تمت إزالة شاشة المطبخ هذه. قم بإقرانها مجدداً.',
    errActionFailed: 'تعذر تحديث الطلب. يرجى المحاولة مجدداً.',
    loading: 'جاري تحميل شاشة المطبخ...',
    connecting: 'جاري الاتصال...',
    laneNew: 'جديد',
    lanePreparing: 'قيد التحضير',
    laneReady: 'جاهز',
    emptyNew: 'لا توجد طلبات جديدة',
    emptyPreparing: 'لا توجد طلبات قيد التحضير حالياً',
    emptyReady: 'لا توجد طلبات جاهزة مؤخراً',
    sourcePos: 'نقطة بيع',
    sourcePrinter: 'طابعة',
    sourceManual: 'موظف',
    sourceSelf: 'ذاتي',
    noItems: 'لا توجد تفاصيل للأصناف',
    readyFor: (dur) => `جاهز منذ ${dur}`,
    btnStart: 'بدء التحضير',
    btnReady: 'جاهز',
    btnUndo: 'تراجع',
    btnRecall: 'استرجاع',
    soundBanner: 'اضغط لتفعيل الصوت للطلبات الجديدة',
    offlineBanner: 'غير متصل، جاري إعادة المحاولة',
    soundOn: 'الصوت مفعل',
    soundOff: 'الصوت مكتوم',
    fullscreen: 'ملء الشاشة',
    exitFullscreen: 'إنهاء ملء الشاشة',
    unpair: 'إلغاء إقران الشاشة',
    unpairConfirm: 'هل تريد إلغاء إقران شاشة المطبخ؟ ستحتاج إلى رمز جديد من لوحة التحكم.',
    allBranches: 'جميع الفروع',
    langSwitch: 'EN',
    displayMenu: 'قائمة الشاشة',
    showText: 'النص',
    showPicture: 'الصورة',
    loadingTicketImage: 'جاري تحميل صورة التذكرة...',
    tapToZoom: 'اضغط للتكبير',
    close: 'إغلاق',
  },
};

function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock = null;
    let released = false;
    const acquire = async () => {
      if (released) return;
      try {
        lock = await navigator.wakeLock.request('screen');
      } catch {}
    };
    acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVis);
      try { lock && lock.release(); } catch {}
    };
  }, [active]);
}

let kdsAudioCtx = null;

function ensureAudioUnlocked() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!kdsAudioCtx) kdsAudioCtx = new AudioCtx();
    if (kdsAudioCtx.state === 'suspended') {
      kdsAudioCtx.resume().catch(() => {});
    }
    const buf = kdsAudioCtx.createBuffer(1, 1, 22050);
    const src = kdsAudioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(kdsAudioCtx.destination);
    src.start(0);
    return true;
  } catch {
    return false;
  }
}

function playNewOrderChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!kdsAudioCtx) kdsAudioCtx = new AudioCtx();
    if (kdsAudioCtx.state === 'suspended') {
      kdsAudioCtx.resume().catch(() => {});
    }
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = kdsAudioCtx.createOscillator();
      const gain = kdsAudioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = kdsAudioCtx.currentTime + idx * 0.11;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.32, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain);
      gain.connect(kdsAudioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  } catch {}
}

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs >= 1) {
    return `${hrs}:${String(mins).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatClock(ms, lang) {
  try {
    return new Date(ms).toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function KdsPairingScreen({ onPaired, notice, lang, toggleLang, isRTL }) {
  const t = T[lang] || T.en;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (code.length !== 6) return;
    setBusy(true);
    setError('');
    try {
      await pairKdsDisplay(code);
      onPaired();
    } catch (err) {
      const m = `${err.message || ''} ${err.details || ''}`.toLowerCase();
      if (m.includes('wrong_display_kind')) {
        setError(t.errWrongKind);
      } else if (m.includes('rate_limited')) {
        setError(t.errRateLimited);
      } else {
        setError(t.errInvalidCode);
      }
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="kds-root" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="kds-pair-screen">
        <form onSubmit={submit} className="kds-pair-card">
          <div className="kds-pair-icon" aria-hidden="true">🍳</div>
          <h1 className="kds-pair-title">{t.pairTitle}</h1>
          <p className="kds-pair-desc">{t.pairDesc}</p>
          {notice && <div className="kds-pair-notice" role="alert">{notice}</div>}
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            value={code}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }}
            placeholder={t.pairPlaceholder}
            aria-label={t.pairTitle}
            className="kds-pair-input"
          />
          {error && <p className="kds-pair-error" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="kds-pair-submit"
          >
            {busy ? t.pairing : t.pairButton}
          </button>
        </form>
        <button type="button" className="kds-ctrl-btn" onClick={toggleLang}>
          {t.langSwitch}
        </button>
      </div>
    </div>
  );
}

function sourceInfo(source, t) {
  switch (source) {
    case 'pos':
      return { label: t.sourcePos, cls: 'kds-source-chip--pos' };
    case 'printer':
      return { label: t.sourcePrinter, cls: 'kds-source-chip--printer' };
    case 'self':
      return { label: t.sourceSelf, cls: 'kds-source-chip--self' };
    case 'manual':
    default:
      return { label: t.sourceManual, cls: '' };
  }
}

function toPngDataUrl(b64) {
  if (!b64) return null;
  return b64.startsWith('data:') ? b64 : `data:image/png;base64,${b64}`;
}

function KdsOrderCard({
  order,
  nowMs,
  settings,
  isFlashing,
  offline,
  busyId,
  lang,
  onAction,
  ticketImages,
  onEnsureTicketImage,
  onZoomImage,
}) {
  const t = T[lang] || T.en;
  const [showTextMode, setShowTextMode] = useState(false);

  const createdMs = new Date(order.created_at).getTime();
  const elapsedMs = Math.max(0, nowMs - createdMs);
  const elapsedMins = elapsedMs / 60000;

  const warnMinutes = Number(settings?.warn_minutes ?? 8);
  const lateMinutes = Number(settings?.late_minutes ?? 15);

  let ageClass = '';
  if (order.status === 'ready') {
    ageClass = 'kds-card--ready';
  } else if (elapsedMins >= lateMinutes) {
    ageClass = 'kds-card--late';
  } else if (elapsedMins >= warnMinutes) {
    ageClass = 'kds-card--warn';
  }

  const readyMs = order.ready_at ? Math.max(0, nowMs - new Date(order.ready_at).getTime()) : 0;
  const src = sourceInfo(order.source, t);
  const noteText = order.note || order.operator_note || '';
  const items = Array.isArray(order.items) && order.items.length > 0 ? order.items : null;
  const itemsText = !items && order.items_text ? String(order.items_text).trim() : '';
  const imageTickets = useMemo(
    () =>
      Array.isArray(order.tickets)
        ? order.tickets.filter((tk) => tk && tk.has_image && tk.id)
        : [],
    [order.tickets]
  );
  const hasPictures = !items && imageTickets.length > 0;
  const hasBothPicAndText = hasPictures && Boolean(itemsText);
  const isBusy = busyId === order.id;

  useEffect(() => {
    if (!hasPictures) return;
    imageTickets.forEach((tk) => {
      if (ticketImages[tk.id] === undefined) {
        onEnsureTicketImage(tk.id);
      }
    });
  }, [hasPictures, imageTickets, ticketImages, onEnsureTicketImage]);

  return (
    <article
      className={`kds-card ${ageClass} ${isFlashing ? 'kds-card--flash' : ''}`}
      data-order-id={order.id}
      data-order-number={order.order_number}
      data-status={order.status}
      data-age-state={
        order.status === 'ready'
          ? 'ready'
          : elapsedMins >= lateMinutes
            ? 'late'
            : elapsedMins >= warnMinutes
              ? 'warn'
              : 'normal'
      }
    >
      <div className="kds-card-top">
        <div className="kds-order-num-wrap">
          <div className="kds-order-num">#{order.order_number}</div>
        </div>
        <div className="kds-card-meta-right">
          <span className={`kds-source-chip ${src.cls}`}>{src.label}</span>
          <span className="kds-timer">
            {order.status === 'ready'
              ? t.readyFor(formatDuration(readyMs))
              : formatDuration(elapsedMs)}
          </span>
        </div>
      </div>

      {noteText && <div className="kds-note">{noteText}</div>}

      {items ? (
        <ul className="kds-items-list">
          {items.map((item, idx) => {
            const qty = item.qty ?? item.quantity ?? 1;
            const itemName =
              lang === 'ar'
                ? item.name_ar || item.name || ''
                : item.name || item.name_ar || '';
            const modifiers = Array.isArray(item.modifiers) ? item.modifiers.filter(Boolean) : [];
            return (
              <li key={idx} className="kds-item">
                <div className="kds-item-main">
                  <span className="kds-item-qty">{qty} x</span>
                  <span>{itemName}</span>
                </div>
                {modifiers.length > 0 && (
                  <ul className="kds-item-mods">
                    {modifiers.map((mod, mIdx) => (
                      <li key={mIdx} className="kds-item-mod">+ {String(mod)}</li>
                    ))}
                  </ul>
                )}
                {item.note && <div className="kds-item-note">{item.note}</div>}
              </li>
            );
          })}
        </ul>
      ) : hasPictures && !showTextMode ? (
        <div className="kds-tickets-wrap">
          {hasBothPicAndText && (
            <div className="kds-ticket-toggle-row">
              <button
                type="button"
                className="kds-ticket-toggle-btn"
                onClick={() => setShowTextMode(true)}
              >
                {t.showText}
              </button>
            </div>
          )}
          {imageTickets.map((tk) => {
            const srcUrl = ticketImages[tk.id];
            if (!srcUrl) {
              return (
                <div key={tk.id} className="kds-ticket-img-loading">
                  {t.loadingTicketImage}
                </div>
              );
            }
            return (
              <button
                key={tk.id}
                type="button"
                className="kds-ticket-img-btn"
                onClick={() => onZoomImage({ src: srcUrl, orderNumber: order.order_number })}
                title={t.tapToZoom}
              >
                <img
                  src={srcUrl}
                  alt={`Ticket #${order.order_number}`}
                  className="kds-ticket-img"
                />
                <span className="kds-ticket-zoom-pill">{t.tapToZoom}</span>
              </button>
            );
          })}
        </div>
      ) : itemsText ? (
        <div className="kds-tickets-wrap">
          {hasBothPicAndText && (
            <div className="kds-ticket-toggle-row">
              <button
                type="button"
                className="kds-ticket-toggle-btn"
                onClick={() => setShowTextMode(false)}
              >
                {t.showPicture}
              </button>
            </div>
          )}
          <pre className="kds-items-text">{itemsText}</pre>
        </div>
      ) : (
        <div className="kds-no-items">{t.noItems}</div>
      )}

      <div className="kds-actions">
        {order.status === 'pending' && (
          <>
            <button
              type="button"
              className="kds-btn kds-btn--primary"
              disabled={offline || isBusy}
              onClick={() => onAction(order, 'preparing')}
            >
              {t.btnStart}
            </button>
            <div className="kds-btn--secondary-row">
              <button
                type="button"
                className="kds-btn kds-btn--secondary"
                disabled={offline || isBusy}
                onClick={() => onAction(order, 'ready')}
              >
                {t.btnReady}
              </button>
            </div>
          </>
        )}

        {order.status === 'preparing' && (
          <>
            <button
              type="button"
              className="kds-btn kds-btn--ready"
              disabled={offline || isBusy}
              onClick={() => onAction(order, 'ready')}
            >
              {t.btnReady}
            </button>
            <div className="kds-btn--secondary-row">
              <button
                type="button"
                className="kds-btn kds-btn--secondary"
                disabled={offline || isBusy}
                onClick={() => onAction(order, 'pending')}
              >
                {t.btnUndo}
              </button>
            </div>
          </>
        )}

        {order.status === 'ready' && (
          <button
            type="button"
            className="kds-btn kds-btn--recall"
            disabled={offline || isBusy}
            onClick={() => onAction(order, 'preparing')}
          >
            {t.btnRecall}
          </button>
        )}
      </div>
    </article>
  );
}

export default function KdsDisplay() {
  const { lang, toggleLang, isRTL } = useLang();
  const t = T[lang] || T.en;

  const [token, setToken] = useState(() => getKdsToken());
  const [revokedNotice, setRevokedNotice] = useState('');
  const [state, setState] = useState(null);
  const [offline, setOffline] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState('');
  const [flashIds, setFlashIds] = useState({});
  const [soundOverride, setSoundOverride] = useState(null); // null -> follow settings.sound
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ticketImages, setTicketImages] = useState({});
  const [zoomedTicket, setZoomedTicket] = useState(null);

  const clockOffsetRef = useRef(0);
  const seenOrderIdsRef = useRef(null);
  const toastTimerRef = useRef(null);
  const menuRef = useRef(null);
  const fetchedTicketsRef = useRef(new Set());

  useWakeLock(!!token);

  const settingsSound = state?.settings?.sound !== false;
  const soundEnabled = soundOverride !== null ? soundOverride : settingsSound;

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 4000);
  }, []);

  const unlockSound = useCallback(() => {
    ensureAudioUnlocked();
    setAudioUnlocked(true);
  }, []);

  const handleRevoked = useCallback(() => {
    clearKdsToken();
    setToken(null);
    setState(null);
    seenOrderIdsRef.current = null;
    fetchedTicketsRef.current.clear();
    setTicketImages({});
    setRevokedNotice((T[lang] || T.en).errRevoked);
  }, [lang]);

  const ensureTicketImage = useCallback(
    async (ticketId) => {
      if (!token || !ticketId || fetchedTicketsRef.current.has(ticketId)) return;
      fetchedTicketsRef.current.add(ticketId);
      try {
        const b64 = await getKdsTicketImage(token, ticketId);
        const url = toPngDataUrl(b64);
        if (url) {
          setTicketImages((prev) => ({ ...prev, [ticketId]: url }));
        } else {
          setTicketImages((prev) => ({ ...prev, [ticketId]: null }));
        }
      } catch (err) {
        fetchedTicketsRef.current.delete(ticketId);
        const m = `${err.message || ''} ${err.details || ''}`.toLowerCase();
        if (m.includes('display_revoked') || m.includes('wrong_display_kind')) {
          handleRevoked();
        }
      }
    },
    [token, handleRevoked]
  );

  const load = useCallback(async () => {
    if (!token) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setOffline(true);
      return;
    }
    try {
      const next = await getKdsState(token);
      if (next?.server_now) {
        clockOffsetRef.current = new Date(next.server_now).getTime() - Date.now();
        setNowMs(Date.now() + clockOffsetRef.current);
      }

      const incomingOrders = next?.orders || [];
      if (seenOrderIdsRef.current === null) {
        // First load: seed seen IDs without chime or flash
        seenOrderIdsRef.current = new Set(incomingOrders.map((o) => o.id));
      } else {
        const newlyArrived = incomingOrders.filter(
          (o) => !seenOrderIdsRef.current.has(o.id) && (o.status === 'pending' || o.status === 'preparing')
        );
        incomingOrders.forEach((o) => seenOrderIdsRef.current.add(o.id));
        if (newlyArrived.length > 0) {
          const addedMap = {};
          newlyArrived.forEach((o) => { addedMap[o.id] = true; });
          setFlashIds((prev) => ({ ...prev, ...addedMap }));
          setTimeout(() => {
            setFlashIds((prev) => {
              const copy = { ...prev };
              newlyArrived.forEach((o) => { delete copy[o.id]; });
              return copy;
            });
          }, 2600);

          const effectiveSound = soundOverride !== null ? soundOverride : next?.settings?.sound !== false;
          if (effectiveSound) {
            playNewOrderChime();
          }
        }
      }

      setState(next);
      setOffline(false);
    } catch (err) {
      const m = `${err.message || ''} ${err.details || ''}`.toLowerCase();
      if (m.includes('display_revoked') || m.includes('wrong_display_kind')) {
        handleRevoked();
      } else {
        setOffline(true);
      }
    }
  }, [token, soundOverride, handleRevoked]);

  // 3s polling paused when tab is hidden; immediately resume on visible or online
  useEffect(() => {
    if (!token) return;
    let timer = null;

    const startPolling = () => {
      if (timer) clearInterval(timer);
      if (document.visibilityState === 'hidden') return;
      load();
      timer = setInterval(load, POLL_MS);
    };

    const stopPolling = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    startPolling();

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        startPolling();
      } else {
        stopPolling();
      }
    };
    const onOffline = () => setOffline(true);
    const onOnline = () => load();

    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [token, load]);

  // 1s local tick anchored to server_now
  useEffect(() => {
    if (!token) return;
    const id = setInterval(() => {
      setNowMs(Date.now() + clockOffsetRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, [token]);

  // Document title
  useEffect(() => {
    const prev = document.title;
    document.title = t.pageTitle;
    return () => { document.title = prev; };
  }, [t.pageTitle]);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Outside click to close header menu
  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleAction = async (order, nextStatus) => {
    if (offline) return;
    if (!audioUnlocked && soundEnabled) unlockSound();

    const prevState = state;
    const serverIso = new Date(Date.now() + clockOffsetRef.current).toISOString();

    // Optimistic update
    setState((curr) => {
      if (!curr) return curr;
      return {
        ...curr,
        orders: (curr.orders || []).map((o) => {
          if (o.id !== order.id) return o;
          return {
            ...o,
            status: nextStatus,
            preparing_at: nextStatus === 'preparing' ? (o.preparing_at || serverIso) : o.preparing_at,
            ready_at: nextStatus === 'ready' ? serverIso : nextStatus === 'preparing' ? null : o.ready_at,
          };
        }),
      };
    });

    setBusyId(order.id);
    try {
      const updated = await kdsSetStatus(token, order.id, nextStatus);
      if (updated) {
        setState((curr) => {
          if (!curr) return curr;
          return {
            ...curr,
            orders: (curr.orders || []).map((o) =>
              o.id === order.id
                ? {
                    ...o,
                    status: updated.status ?? nextStatus,
                    preparing_at: updated.preparing_at ?? o.preparing_at,
                    ready_at: updated.ready_at ?? null,
                  }
                : o
            ),
          };
        });
      }
      load();
    } catch (err) {
      const m = `${err.message || ''} ${err.details || ''}`.toLowerCase();
      if (m.includes('display_revoked') || m.includes('wrong_display_kind')) {
        handleRevoked();
      } else if (m.includes('invalid_status_transition')) {
        // Another tablet probably acted: just refresh silently
        load();
      } else {
        setState(prevState);
        showToast(t.errActionFailed);
      }
    } finally {
      setBusyId(null);
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundOverride(next);
    if (next) {
      unlockSound();
      playNewOrderChime();
    }
  };

  const handleUnpair = () => {
    if (window.confirm(t.unpairConfirm)) {
      clearKdsToken();
      setToken(null);
      setState(null);
      seenOrderIdsRef.current = null;
      setRevokedNotice('');
      setMenuOpen(false);
    }
  };

  const { newOrders, preparingOrders, readyOrders } = useMemo(() => {
    const all = state?.orders || [];
    const byCreated = (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    const byReadyDesc = (a, b) =>
      new Date(b.ready_at || b.created_at).getTime() - new Date(a.ready_at || a.created_at).getTime();
    return {
      newOrders: all.filter((o) => o.status === 'pending').sort(byCreated),
      preparingOrders: all.filter((o) => o.status === 'preparing').sort(byCreated),
      readyOrders: all.filter((o) => o.status === 'ready').sort(byReadyDesc),
    };
  }, [state?.orders]);

  if (!token) {
    return (
      <KdsPairingScreen
        onPaired={() => {
          setRevokedNotice('');
          seenOrderIdsRef.current = null;
          setToken(getKdsToken());
        }}
        notice={revokedNotice}
        lang={lang}
        toggleLang={toggleLang}
        isRTL={isRTL}
      />
    );
  }

  if (!state) {
    return (
      <div className="kds-root" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="kds-loading-screen">
          {offline ? t.connecting : t.loading}
        </div>
      </div>
    );
  }

  const companyName = isRTL
    ? state.company?.name_ar || state.company?.name_en || 'QriousQR'
    : state.company?.name_en || state.company?.name_ar || 'QriousQR';

  const branchName = state.branch
    ? (isRTL ? state.branch.name_ar || state.branch.name_en : state.branch.name_en || state.branch.name_ar)
    : t.allBranches;

  const accentStyle = state.company?.primary_color
    ? { '--kds-accent': state.company.primary_color }
    : undefined;

  return (
    <div
      className="kds-root"
      dir={isRTL ? 'rtl' : 'ltr'}
      style={accentStyle}
      onPointerDown={() => {
        if (soundEnabled && !audioUnlocked) unlockSound();
      }}
    >
      {/* Header */}
      <header className="kds-header">
        <div className="kds-brand">
          {state.company?.logo_url ? (
            <img src={state.company.logo_url} alt={companyName} className="kds-logo" />
          ) : (
            <div className="kds-logo-fallback" aria-hidden="true">
              {companyName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="kds-brand-text">
            <div className="kds-company-name">{companyName}</div>
            <div className="kds-display-meta">
              {state.display_name} - {branchName}
            </div>
          </div>
        </div>

        <div className="kds-counts" aria-label="Order counts">
          <span className="kds-count-pill kds-count-pill--new">
            <span>{t.laneNew}</span>
            <span className="kds-count-num">{newOrders.length}</span>
          </span>
          <span className="kds-count-pill kds-count-pill--preparing">
            <span>{t.lanePreparing}</span>
            <span className="kds-count-num">{preparingOrders.length}</span>
          </span>
          <span className="kds-count-pill kds-count-pill--ready">
            <span>{t.laneReady}</span>
            <span className="kds-count-num">{readyOrders.length}</span>
          </span>
        </div>

        <div className="kds-header-controls">
          <div className="kds-clock" aria-label="Live clock">{formatClock(nowMs, lang)}</div>
          <button
            type="button"
            className={`kds-ctrl-btn ${soundEnabled ? 'kds-ctrl-btn--active' : ''}`}
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            title={soundEnabled ? t.soundOn : t.soundOff}
          >
            <span aria-hidden="true">{soundEnabled ? '🔊' : '🔇'}</span>
            <span>{soundEnabled ? t.soundOn : t.soundOff}</span>
          </button>
          <button
            type="button"
            className="kds-ctrl-btn"
            onClick={toggleFullscreen}
            title={isFullscreen ? t.exitFullscreen : t.fullscreen}
          >
            <span aria-hidden="true">⛶</span>
          </button>
          <button
            type="button"
            className="kds-ctrl-btn"
            onClick={toggleLang}
          >
            {t.langSwitch}
          </button>
          <div className="kds-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="kds-ctrl-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={t.displayMenu}
              aria-expanded={menuOpen}
            >
              ⚙
            </button>
            {menuOpen && (
              <div className="kds-menu-popover">
                <button
                  type="button"
                  className="kds-menu-item kds-menu-item--danger"
                  onClick={handleUnpair}
                >
                  {t.unpair}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Banners */}
      {offline && (
        <div className="kds-banner kds-banner--offline" role="status">
          <span>{t.offlineBanner}</span>
        </div>
      )}

      {!offline && soundEnabled && !audioUnlocked && (
        <button
          type="button"
          className="kds-banner kds-banner--sound"
          onClick={unlockSound}
        >
          <span aria-hidden="true">🔔</span>
          <span>{t.soundBanner}</span>
        </button>
      )}

      {/* 3-Lane Board */}
      <main className="kds-board">
        {/* New Lane */}
        <section className="kds-lane kds-lane--new" aria-label={t.laneNew}>
          <div className="kds-lane-head">
            <h2 className="kds-lane-title">{t.laneNew}</h2>
            <span className="kds-lane-count">{newOrders.length}</span>
          </div>
          <div className="kds-lane-list">
            {newOrders.length === 0 ? (
              <div className="kds-lane-empty">{t.emptyNew}</div>
            ) : (
              newOrders.map((order) => (
                <KdsOrderCard
                  key={order.id}
                  order={order}
                  nowMs={nowMs}
                  settings={state.settings}
                  isFlashing={!!flashIds[order.id]}
                  offline={offline}
                  busyId={busyId}
                  lang={lang}
                  onAction={handleAction}
                  ticketImages={ticketImages}
                  onEnsureTicketImage={ensureTicketImage}
                  onZoomImage={setZoomedTicket}
                />
              ))
            )}
          </div>
        </section>

        {/* Preparing Lane */}
        <section className="kds-lane kds-lane--preparing" aria-label={t.lanePreparing}>
          <div className="kds-lane-head">
            <h2 className="kds-lane-title">{t.lanePreparing}</h2>
            <span className="kds-lane-count">{preparingOrders.length}</span>
          </div>
          <div className="kds-lane-list">
            {preparingOrders.length === 0 ? (
              <div className="kds-lane-empty">{t.emptyPreparing}</div>
            ) : (
              preparingOrders.map((order) => (
                <KdsOrderCard
                  key={order.id}
                  order={order}
                  nowMs={nowMs}
                  settings={state.settings}
                  isFlashing={!!flashIds[order.id]}
                  offline={offline}
                  busyId={busyId}
                  lang={lang}
                  onAction={handleAction}
                  ticketImages={ticketImages}
                  onEnsureTicketImage={ensureTicketImage}
                  onZoomImage={setZoomedTicket}
                />
              ))
            )}
          </div>
        </section>

        {/* Ready Lane (narrower, on end side) */}
        <section className="kds-lane kds-lane--ready" aria-label={t.laneReady}>
          <div className="kds-lane-head">
            <h2 className="kds-lane-title">{t.laneReady}</h2>
            <span className="kds-lane-count">{readyOrders.length}</span>
          </div>
          <div className="kds-lane-list">
            {readyOrders.length === 0 ? (
              <div className="kds-lane-empty">{t.emptyReady}</div>
            ) : (
              readyOrders.map((order) => (
                <KdsOrderCard
                  key={order.id}
                  order={order}
                  nowMs={nowMs}
                  settings={state.settings}
                  isFlashing={false}
                  offline={offline}
                  busyId={busyId}
                  lang={lang}
                  onAction={handleAction}
                  ticketImages={ticketImages}
                  onEnsureTicketImage={ensureTicketImage}
                  onZoomImage={setZoomedTicket}
                />
              ))
            )}
          </div>
        </section>
      </main>

      {toast && (
        <div className="kds-toast" role="alert">
          {toast}
        </div>
      )}

      {zoomedTicket && (
        <div
          className="kds-zoom-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedTicket(null)}
        >
          <div className="kds-zoom-bar" onClick={(e) => e.stopPropagation()}>
            <span className="kds-zoom-title">#{zoomedTicket.orderNumber}</span>
            <button
              type="button"
              className="kds-ctrl-btn"
              onClick={() => setZoomedTicket(null)}
            >
              {t.close}
            </button>
          </div>
          <div className="kds-zoom-stage" onClick={(e) => e.stopPropagation()}>
            <img
              src={zoomedTicket.src}
              alt={`Ticket #${zoomedTicket.orderNumber}`}
              className="kds-zoom-img"
            />
          </div>
        </div>
      )}
    </div>
  );
}
