import { useCallback, useEffect, useState } from 'react';

// Diner cart for QR menu ordering, kept per branch in localStorage so it survives moving between the
// menu and product pages (and a reload). Shared between components through a window event.

const KEY = (branchId) => `qriousqr:cart:${branchId}`;
const EVENT = 'qriousqr:cart-changed';
const MAX_QTY = 20;
const MAX_LINES = 30;

function read(branchId) {
  if (!branchId) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY(branchId)) || '[]');
    return Array.isArray(parsed) ? parsed.filter((l) => l && l.product_id && l.qty > 0) : [];
  } catch {
    return [];
  }
}

function write(branchId, lines) {
  try {
    if (lines.length) localStorage.setItem(KEY(branchId), JSON.stringify(lines));
    else localStorage.removeItem(KEY(branchId));
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { branchId } }));
}

export function useQrCart(branchId) {
  const [lines, setLines] = useState(() => read(branchId));

  useEffect(() => {
    setLines(read(branchId));
    const onChange = (e) => {
      if (!e.detail || e.detail.branchId === branchId) setLines(read(branchId));
    };
    const onStorage = (e) => {
      if (e.key === KEY(branchId)) setLines(read(branchId));
    };
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [branchId]);

  const update = useCallback((fn) => {
    const next = fn(read(branchId));
    write(branchId, next);
    setLines(next);
  }, [branchId]);

  // product: { id, name_en, name_ar, price, image_url }
  const add = useCallback((product, qty = 1) => update((cur) => {
    const i = cur.findIndex((l) => l.product_id === product.id && !l.note);
    if (i >= 0) {
      const copy = [...cur];
      copy[i] = { ...copy[i], qty: Math.min(MAX_QTY, copy[i].qty + qty), price: product.price };
      return copy;
    }
    if (cur.length >= MAX_LINES) return cur;
    return [...cur, {
      key: `${product.id}-${Date.now()}`,
      product_id: product.id,
      name_en: product.name_en,
      name_ar: product.name_ar,
      price: Number(product.price) || 0,
      image_url: product.image_url || null,
      qty: Math.min(MAX_QTY, qty),
      note: '',
    }];
  }), [update]);

  const setQty = useCallback((key, qty) => update((cur) => (
    qty <= 0 ? cur.filter((l) => l.key !== key) : cur.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l))
  )), [update]);

  const setNote = useCallback((key, note) => update((cur) => cur.map((l) => (l.key === key ? { ...l, note: note.slice(0, 140) } : l))), [update]);

  const remove = useCallback((key) => update((cur) => cur.filter((l) => l.key !== key)), [update]);

  const removeProduct = useCallback((productId) => update((cur) => cur.filter((l) => l.product_id !== productId)), [update]);

  const clear = useCallback(() => update(() => []), [update]);

  const qtyOf = useCallback((productId) => lines.filter((l) => l.product_id === productId).reduce((s, l) => s + l.qty, 0), [lines]);

  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * (Number(l.price) || 0), 0);

  return { lines, count, total, add, setQty, setNote, remove, removeProduct, clear, qtyOf };
}
