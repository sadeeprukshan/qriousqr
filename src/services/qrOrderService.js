import { supabase, isMockMode } from '../supabaseClient.js';

// QR menu ordering (ERP Phase 5G). Orders are sent by diners from the public menu and land in the
// restaurant's ERP POS "QR orders" queue. Every call is safe to make when ordering is not set up:
// getOrderConfig() then answers { enabled: false } and the menu shows no cart.

const DISABLED = { enabled: false, dine_in: false, takeaway: false };

export async function getOrderConfig(branchId) {
  if (isMockMode || !branchId) return DISABLED;
  try {
    const { data, error } = await supabase.rpc('qr_order_config', { p_branch_id: branchId });
    if (error || !data) return DISABLED;
    return { ...DISABLED, ...data };
  } catch {
    return DISABLED;
  }
}

function errorCode(error) {
  const msg = `${error?.message || ''}`;
  const known = [
    'ordering_disabled', 'order_type_not_allowed', 'name_required', 'invalid_phone', 'table_required',
    'invalid_items', 'invalid_qty', 'product_unavailable', 'too_many_orders', 'branch_not_found', 'order_not_found',
  ];
  return known.find((k) => msg.includes(k)) || 'unknown';
}

export async function placeOrder({ branchId, orderType, items, name, phone, table, note }) {
  const { data, error } = await supabase.rpc('qr_place_order', {
    p_branch_id: branchId,
    p_order_type: orderType,
    p_items: items.map((i) => ({ product_id: i.product_id, qty: i.qty, note: i.note || null })),
    p_customer_name: name,
    p_customer_phone: phone || null,
    p_table: table || null,
    p_note: note || null,
  });
  if (error) {
    const e = new Error(errorCode(error));
    e.detail = error.details || null;
    throw e;
  }
  return data; // { ok, token, ref }
}

export async function getOrderStatus(token) {
  const { data, error } = await supabase.rpc('qr_order_status', { p_token: token });
  if (error) throw new Error(errorCode(error));
  return data; // null when the token is unknown
}

export async function cancelOrder(token) {
  const { data, error } = await supabase.rpc('qr_cancel_order', { p_token: token });
  if (error) throw new Error(errorCode(error));
  return data;
}

// Orders this device placed, so the menu can show "Your order" after leaving the status page.
const MY_ORDERS_KEY = 'qriousqr:my_qr_orders';

export function rememberMyOrder(branchId, token, ref) {
  try {
    const list = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || '[]').filter((o) => o.token !== token);
    list.unshift({ branchId, token, ref, at: Date.now() });
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(list.slice(0, 10)));
  } catch { /* storage full or blocked */ }
}

export function lastOrderForBranch(branchId, maxAgeMs = 6 * 60 * 60 * 1000) {
  try {
    const list = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || '[]');
    return list.find((o) => o.branchId === branchId && Date.now() - o.at < maxAgeMs) || null;
  } catch {
    return null;
  }
}
