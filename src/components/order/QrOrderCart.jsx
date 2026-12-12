import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { placeOrder, rememberMyOrder, lastOrderForBranch } from '../../services/qrOrderService.js';
import './qrOrder.css';

export const ORDER_T = {
  en: {
    add: 'Add',
    addToOrder: 'Add to order',
    inOrder: 'in your order',
    viewOrder: 'View order',
    items: (n) => (n === 1 ? '1 item' : `${n} items`),
    yourOrder: 'Your order',
    close: 'Close',
    empty: 'Your order is empty. Tap Add on any dish.',
    notePh: 'Note for this item (optional)',
    addNote: 'Add note',
    howToGet: 'How would you like it?',
    dineIn: 'Dine in',
    takeaway: 'Takeaway',
    table: 'Table number',
    tablePh: 'e.g. 12',
    name: 'Your name',
    namePh: 'So we can call you',
    phone: 'Phone (optional)',
    orderNote: 'Note for the restaurant (optional)',
    subtotal: 'Total',
    payNote: 'You pay at the counter. Prices are confirmed by the restaurant.',
    send: 'Send order',
    sending: 'Sending...',
    trackLast: 'Your order',
    errors: {
      ordering_disabled: 'This restaurant is not taking orders right now.',
      order_type_not_allowed: 'This option is not available. Please choose another.',
      name_required: 'Please enter your name.',
      invalid_phone: 'Please check the phone number.',
      table_required: 'Please enter your table number.',
      invalid_items: 'Something is wrong with your order. Please try again.',
      invalid_qty: 'Please check the quantities.',
      product_unavailable: 'One of the dishes is no longer available. It was removed from your order.',
      too_many_orders: 'Too many orders from this phone. Please wait a few minutes.',
      branch_not_found: 'This branch is not available.',
      unknown: 'Could not send your order. Please try again.',
    },
  },
  ar: {
    add: 'إضافة',
    addToOrder: 'أضف إلى الطلب',
    inOrder: 'في طلبك',
    viewOrder: 'عرض الطلب',
    items: (n) => (n === 1 ? 'صنف واحد' : `${n} أصناف`),
    yourOrder: 'طلبك',
    close: 'إغلاق',
    empty: 'طلبك فارغ. اضغط إضافة على أي طبق.',
    notePh: 'ملاحظة لهذا الصنف (اختياري)',
    addNote: 'إضافة ملاحظة',
    howToGet: 'كيف تريد طلبك؟',
    dineIn: 'في المطعم',
    takeaway: 'سفري',
    table: 'رقم الطاولة',
    tablePh: 'مثال 12',
    name: 'اسمك',
    namePh: 'لننادي عليك',
    phone: 'رقم الجوال (اختياري)',
    orderNote: 'ملاحظة للمطعم (اختياري)',
    subtotal: 'المجموع',
    payNote: 'الدفع عند الكاشير. يؤكد المطعم الأسعار.',
    send: 'أرسل الطلب',
    sending: 'جارٍ الإرسال...',
    trackLast: 'طلبك',
    errors: {
      ordering_disabled: 'المطعم لا يستقبل الطلبات الآن.',
      order_type_not_allowed: 'هذا الخيار غير متاح. اختر خيارًا آخر.',
      name_required: 'يرجى كتابة اسمك.',
      invalid_phone: 'يرجى التحقق من رقم الجوال.',
      table_required: 'يرجى كتابة رقم الطاولة.',
      invalid_items: 'حدث خطأ في طلبك. حاول مرة أخرى.',
      invalid_qty: 'يرجى التحقق من الكميات.',
      product_unavailable: 'أحد الأطباق لم يعد متاحًا وتمت إزالته من طلبك.',
      too_many_orders: 'طلبات كثيرة من هذا الجهاز. انتظر بضع دقائق.',
      branch_not_found: 'هذا الفرع غير متاح.',
      unknown: 'تعذر إرسال طلبك. حاول مرة أخرى.',
    },
  },
};

export function formatMoney(amount, currencyCode, isRtl) {
  try {
    return new Intl.NumberFormat(isRtl ? 'ar-LB' : 'en-US', { style: 'currency', currency: currencyCode || 'USD' }).format(amount);
  } catch {
    return `${currencyCode || ''} ${Number(amount).toFixed(2)}`;
  }
}

const DETAILS_KEY = 'qriousqr:order_details';

function loadDetails() {
  try { return JSON.parse(localStorage.getItem(DETAILS_KEY) || '{}'); } catch { return {}; }
}

/** Plus button on a product card. Stops the click from opening the product page. */
export function AddToOrderButton({ product, cart, lang, disabled }) {
  const t = ORDER_T[lang] || ORDER_T.en;
  const qty = cart.qtyOf(product.id);
  if (disabled) return null;
  return (
    <button
      type="button"
      className={`qro-add-btn ${qty > 0 ? 'has-qty' : ''}`}
      aria-label={`${t.add} ${lang === 'ar' ? product.name_ar || product.name_en : product.name_en}`}
      onClick={(e) => { e.stopPropagation(); cart.add(product, 1); }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {qty > 0 ? <span className="qro-add-qty">{qty}</span> : null}
      <span aria-hidden="true">+</span>
    </button>
  );
}

/** Sticky bar + full checkout sheet. Render once per page when ordering is enabled. */
export function QrOrderCart({ cart, config, branchId, currency, lang, onUnavailable }) {
  const t = ORDER_T[lang] || ORDER_T.en;
  const isRtl = lang === 'ar';
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState({});
  const saved = loadDetails();
  const defaultType = config.takeaway ? 'takeaway' : 'dine_in';
  const [orderType, setOrderType] = useState(saved.orderType && config[saved.orderType] ? saved.orderType : defaultType);
  const [table, setTable] = useState('');
  const [name, setName] = useState(saved.name || '');
  const [phone, setPhone] = useState(saved.phone || '');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const last = lastOrderForBranch(branchId);

  // The Android / browser back button closes the sheet instead of leaving the menu.
  useEffect(() => {
    if (!open) return undefined;
    window.history.pushState({ qroSheet: true }, '');
    const onPop = () => setOpen(false);
    window.addEventListener('popstate', onPop);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('popstate', onPop);
      document.body.style.overflow = '';
    };
  }, [open]);

  const closeSheet = () => {
    if (window.history.state?.qroSheet) window.history.back();
    else setOpen(false);
  };

  const submit = async () => {
    setError('');
    if (!name.trim()) { setError(t.errors.name_required); return; }
    if (orderType === 'dine_in' && !table.trim()) { setError(t.errors.table_required); return; }
    setSending(true);
    try {
      const res = await placeOrder({
        branchId, orderType, items: cart.lines, name: name.trim(), phone: phone.trim(),
        table: orderType === 'dine_in' ? table.trim() : null, note: note.trim(),
      });
      try { localStorage.setItem(DETAILS_KEY, JSON.stringify({ name: name.trim(), phone: phone.trim(), orderType })); } catch { /* ignore */ }
      rememberMyOrder(branchId, res.token, res.ref);
      cart.clear();
      setNote('');
      setOpen(false);
      navigate(`/order/${res.token}`);
    } catch (e) {
      const code = e.message || 'unknown';
      if (code === 'product_unavailable' && e.detail) {
        cart.removeProduct(e.detail);
        onUnavailable?.(e.detail);
      }
      setError(t.errors[code] || t.errors.unknown);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {cart.count > 0 && !open && (
        <div className="qro-bar-wrap">
          <button type="button" className="qro-bar" onClick={() => setOpen(true)}>
            <span className="qro-bar-count">{t.items(cart.count)}</span>
            <span className="qro-bar-total">{formatMoney(cart.total, currency, isRtl)}</span>
            <span className="qro-bar-cta">{t.viewOrder} {isRtl ? '←' : '→'}</span>
          </button>
        </div>
      )}
      {cart.count === 0 && last && !open && (
        <div className="qro-bar-wrap">
          <button type="button" className="qro-bar qro-bar-soft" onClick={() => navigate(`/order/${last.token}`)}>
            <span className="qro-bar-count">{t.trackLast} {last.ref}</span>
            <span className="qro-bar-cta">{isRtl ? '←' : '→'}</span>
          </button>
        </div>
      )}

      {open && (
        <div className="qro-sheet-backdrop" onClick={closeSheet}>
          <div
            className="qro-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t.yourOrder}
            dir={isRtl ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="qro-sheet-head">
              <h2>{t.yourOrder}</h2>
              <button type="button" className="qro-icon-btn" onClick={closeSheet} aria-label={t.close}>✕</button>
            </div>

            <div className="qro-sheet-body">
              {cart.lines.length === 0 ? (
                <p className="qro-empty">{t.empty}</p>
              ) : (
                <ul className="qro-lines">
                  {cart.lines.map((l) => (
                    <li key={l.key} className="qro-line">
                      <div className="qro-line-main">
                        <div className="qro-line-name">{isRtl ? l.name_ar || l.name_en : l.name_en}</div>
                        <div className="qro-line-price">{formatMoney(l.price * l.qty, currency, isRtl)}</div>
                      </div>
                      <div className="qro-line-row">
                        <div className="qro-stepper">
                          <button type="button" aria-label="-" onClick={() => cart.setQty(l.key, l.qty - 1)}>−</button>
                          <span>{l.qty}</span>
                          <button type="button" aria-label="+" onClick={() => cart.setQty(l.key, l.qty + 1)}>+</button>
                        </div>
                        {!noteOpen[l.key] && !l.note && (
                          <button type="button" className="qro-link" onClick={() => setNoteOpen((s) => ({ ...s, [l.key]: true }))}>
                            {t.addNote}
                          </button>
                        )}
                      </div>
                      {(noteOpen[l.key] || l.note) && (
                        <input
                          className="qro-input qro-line-note"
                          value={l.note}
                          maxLength={140}
                          placeholder={t.notePh}
                          onChange={(e) => cart.setNote(l.key, e.target.value)}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {cart.lines.length > 0 && (
                <div className="qro-form">
                  {config.dine_in && config.takeaway && (
                    <>
                      <div className="qro-label">{t.howToGet}</div>
                      <div className="qro-seg">
                        <button type="button" className={orderType === 'dine_in' ? 'active' : ''} onClick={() => { setOrderType('dine_in'); setError(''); }}>{t.dineIn}</button>
                        <button type="button" className={orderType === 'takeaway' ? 'active' : ''} onClick={() => { setOrderType('takeaway'); setError(''); }}>{t.takeaway}</button>
                      </div>
                    </>
                  )}
                  {orderType === 'dine_in' && (
                    <label className="qro-field">
                      <span className="qro-label">{t.table}</span>
                      <input className="qro-input" value={table} maxLength={20} inputMode="text" placeholder={t.tablePh} onChange={(e) => { setTable(e.target.value); setError(''); }} />
                    </label>
                  )}
                  <label className="qro-field">
                    <span className="qro-label">{t.name}</span>
                    <input className="qro-input" value={name} maxLength={40} autoComplete="given-name" placeholder={t.namePh} onChange={(e) => { setName(e.target.value); setError(''); }} />
                  </label>
                  <label className="qro-field">
                    <span className="qro-label">{t.phone}</span>
                    <input className="qro-input" value={phone} maxLength={20} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" onChange={(e) => { setPhone(e.target.value); setError(''); }} />
                  </label>
                  <label className="qro-field">
                    <span className="qro-label">{t.orderNote}</span>
                    <textarea className="qro-input" rows={2} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
                  </label>
                </div>
              )}
            </div>

            {cart.lines.length > 0 && (
              <div className="qro-sheet-foot">
                {error && <div className="qro-error" role="alert">{error}</div>}
                <div className="qro-total-row">
                  <span>{t.subtotal}</span>
                  <strong>{formatMoney(cart.total, currency, isRtl)}</strong>
                </div>
                <p className="qro-paynote">{t.payNote}</p>
                <button type="button" className="qro-send" disabled={sending} onClick={submit}>
                  {sending ? t.sending : t.send}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
