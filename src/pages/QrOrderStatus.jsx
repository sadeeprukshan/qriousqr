import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useLang } from '../context/LanguageContext.jsx';
import { getOrderStatus, cancelOrder } from '../services/qrOrderService.js';
import { formatMoney } from '../components/order/QrOrderCart.jsx';
import '../components/order/qrOrder.css';

// Diner's page after sending a QR menu order (ERP Phase 5G). Polls the order until the restaurant
// rings it up, then opens the normal tracking page of that sale (/track/:token).

const T = {
  en: {
    loading: 'Loading your order...',
    notFound: 'Order not found',
    notFoundDesc: 'This order link is not valid.',
    order: 'Order',
    new: { icon: '⏳', title: 'Order sent', desc: 'Waiting for the restaurant to confirm. Please pay at the counter.' },
    accepted: { icon: '🧾', title: 'Confirmed', desc: 'The cashier has your order. Please pay at the counter to start it.' },
    completed: { icon: '✅', title: 'Paid', desc: 'Opening your order tracking...' },
    rejected: { icon: '⚠️', title: 'Order not accepted', desc: 'The restaurant could not take this order.' },
    cancelled: { icon: '✖️', title: 'Order cancelled', desc: 'You cancelled this order.' },
    expired: { icon: '⌛', title: 'Order expired', desc: 'The restaurant did not confirm this order in time. Please order again or ask the staff.' },
    reason: 'Reason',
    track: 'Track your order',
    paidNoTrack: 'Thank you! Your order is being prepared. Listen for your number.',
    yourNumber: 'Your order number',
    cancel: 'Cancel order',
    cancelConfirm: 'Cancel this order?',
    backToMenu: 'Back to menu',
    orderAgain: 'Order again',
    summary: 'Order summary',
    total: 'Total',
    dineIn: 'Dine in',
    takeaway: 'Takeaway',
    table: 'Table',
    payNote: 'Prices are confirmed by the restaurant at the counter.',
  },
  ar: {
    loading: 'جارٍ تحميل طلبك...',
    notFound: 'الطلب غير موجود',
    notFoundDesc: 'رابط الطلب غير صالح.',
    order: 'طلب',
    new: { icon: '⏳', title: 'تم إرسال الطلب', desc: 'بانتظار تأكيد المطعم. الدفع عند الكاشير.' },
    accepted: { icon: '🧾', title: 'تم التأكيد', desc: 'طلبك لدى الكاشير. ادفع عند الكاشير لبدء التحضير.' },
    completed: { icon: '✅', title: 'تم الدفع', desc: 'جارٍ فتح صفحة تتبع طلبك...' },
    rejected: { icon: '⚠️', title: 'لم يُقبل الطلب', desc: 'لم يتمكن المطعم من قبول هذا الطلب.' },
    cancelled: { icon: '✖️', title: 'تم إلغاء الطلب', desc: 'لقد ألغيت هذا الطلب.' },
    expired: { icon: '⌛', title: 'انتهت صلاحية الطلب', desc: 'لم يؤكد المطعم الطلب في الوقت المناسب. اطلب مرة أخرى أو اسأل الموظفين.' },
    reason: 'السبب',
    track: 'تتبع طلبك',
    paidNoTrack: 'شكراً لك! طلبك قيد التحضير. انتبه لرقم طلبك.',
    yourNumber: 'رقم طلبك',
    cancel: 'إلغاء الطلب',
    cancelConfirm: 'هل تريد إلغاء هذا الطلب؟',
    backToMenu: 'العودة للقائمة',
    orderAgain: 'اطلب مرة أخرى',
    summary: 'ملخص الطلب',
    total: 'المجموع',
    dineIn: 'في المطعم',
    takeaway: 'سفري',
    table: 'طاولة',
    payNote: 'يؤكد المطعم الأسعار عند الكاشير.',
  },
};

const OPEN = ['new', 'accepted'];

export default function QrOrderStatus() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { lang, setLang } = useLang();
  const isRtl = lang === 'ar';
  const t = T[lang] || T.en;
  const [order, setOrder] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | missing
  const [cancelling, setCancelling] = useState(false);
  const redirected = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await getOrderStatus(token);
      if (!data) { setState('missing'); return; }
      setOrder(data);
      setState('ready');
    } catch {
      setState((s) => (s === 'loading' ? 'missing' : s));
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  // Poll while the order is open; faster at first, then every 8 s.
  useEffect(() => {
    if (!order || !OPEN.includes(order.status)) return undefined;
    const id = window.setInterval(load, 5000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, [order, load]);

  // Brand colour of the restaurant
  useEffect(() => {
    const color = order?.company?.theme_color;
    if (color) document.documentElement.style.setProperty('--primary-color', color);
    document.body.dir = isRtl ? 'rtl' : 'ltr';
  }, [order?.company?.theme_color, isRtl]);

  // Once paid, hand over to the normal order tracking page.
  useEffect(() => {
    if (order?.status === 'completed' && order.tracking_token && !redirected.current) {
      redirected.current = true;
      const id = window.setTimeout(() => navigate(`/track/${order.tracking_token}`, { replace: true }), 1500);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [order, navigate]);

  const doCancel = async () => {
    if (!window.confirm(t.cancelConfirm)) return;
    setCancelling(true);
    try { await cancelOrder(token); } catch { /* status reload shows the truth */ }
    await load();
    setCancelling(false);
  };

  if (state === 'loading') {
    return <div className="app-shell"><div className="empty"><h2>{t.loading}</h2></div></div>;
  }
  if (state === 'missing' || !order) {
    return (
      <div className="app-shell">
        <div className="empty">
          <h2>{t.notFound}</h2>
          <p>{t.notFoundDesc}</p>
        </div>
      </div>
    );
  }

  const s = t[order.status] || t.new;
  const company = order.company || {};
  const branch = order.branch || {};
  const menuUrl = company.slug && branch.slug ? `/menu/${company.slug}/${branch.slug}` : '/';
  const companyName = isRtl ? company.name_ar || company.name_en : company.name_en;
  const branchName = isRtl ? branch.name_ar || branch.name_en : branch.name_en;

  return (
    <div className="app-shell" dir={isRtl ? 'rtl' : 'ltr'} style={{ background: 'var(--bg, #faf8f5)', color: '#14110f' }}>
      <div className="qro-status-page">
        <div className="qro-status-head">
          {company.logo_url ? <img src={company.logo_url} alt="" /> : null}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1>{companyName}</h1>
            {branchName ? <p>{branchName}</p> : null}
          </div>
          <div className="qro-lang">
            <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>EN</button>
            <button className={lang === 'ar' ? 'active' : ''} onClick={() => setLang('ar')}>ع</button>
          </div>
        </div>

        <div className="qro-status-card" aria-live="polite">
          <div className="qro-status-ref">{t.order} {order.ref}</div>
          <div className={`qro-status-icon ${OPEN.includes(order.status) ? 'qro-pulse' : ''}`}>{s.icon}</div>
          <div className="qro-status-title">{s.title}</div>
          <p className="qro-status-desc">{order.status === 'completed' && !order.tracking_token ? t.paidNoTrack : s.desc}</p>
          {order.status === 'rejected' && order.reject_reason && (
            <p className="qro-status-desc"><strong>{t.reason}:</strong> {order.reject_reason}</p>
          )}
          {order.status === 'completed' && order.pos_order_number && (
            <p className="qro-status-desc">{t.yourNumber}: <strong>#{order.pos_order_number}</strong></p>
          )}

          <div className="qro-status-actions">
            {order.status === 'completed' && order.tracking_token && (
              <button type="button" className="qro-send" onClick={() => navigate(`/track/${order.tracking_token}`)}>{t.track}</button>
            )}
            {order.status === 'new' && (
              <button type="button" className="qro-btn-secondary" disabled={cancelling} onClick={doCancel}>{t.cancel}</button>
            )}
            {['rejected', 'cancelled', 'expired'].includes(order.status) && (
              <Link to={menuUrl} className="qro-send" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                {t.orderAgain}
              </Link>
            )}
            {OPEN.includes(order.status) && (
              <Link to={menuUrl} className="qro-btn-secondary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                {t.backToMenu}
              </Link>
            )}
          </div>
        </div>

        <div className="qro-summary">
          <h2>{t.summary}</h2>
          {(order.items || []).map((it, i) => (
            <div className="qro-summary-line" key={`${it.product_id}-${i}`}>
              <div>
                {it.qty} × {isRtl ? it.name_ar || it.name_en : it.name_en}
                {it.note ? <small>{it.note}</small> : null}
              </div>
              <div style={{ whiteSpace: 'nowrap' }}>{formatMoney(it.unit_price * it.qty, order.currency_code, isRtl)}</div>
            </div>
          ))}
          <div className="qro-summary-line" style={{ borderTop: '1px solid #eee', marginTop: 6, paddingTop: 10, fontWeight: 800 }}>
            <div>{t.total}</div>
            <div>{formatMoney(order.subtotal, order.currency_code, isRtl)}</div>
          </div>
          <div className="qro-summary-meta">
            {order.order_type === 'dine_in' ? t.dineIn : t.takeaway}
            {order.table_label ? ` - ${t.table} ${order.table_label}` : ''}
            {' - '}{order.customer_name}
          </div>
          <div className="qro-summary-meta">{t.payNote}</div>
        </div>
      </div>
    </div>
  );
}
