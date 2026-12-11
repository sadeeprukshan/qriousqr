import { supabase, isMockMode } from '../supabaseClient.js';

// Counter & KDS displays (paired tablets), POS integration keys and customer check-in.
// All backend logic lives in Supabase RPCs; these are thin wrappers.

const one = (data) => (Array.isArray(data) ? data[0] : data);

async function rpc(name, params) {
  if (isMockMode) throw new Error('not_available_in_mock_mode');
  const { data, error } = await supabase.rpc(name, params);
  if (error) {
    const err = new Error(error.message);
    err.details = error.details || '';
    err.hint = error.hint || '';
    err.code = error.code || '';
    throw err;
  }
  return data;
}

export const POS_INTAKE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pos-order-intake`;

// ---------- Operator (owner/manager) ----------
export const createPosKey = async (name, branchId = null) =>
  one(await rpc('operator_create_pos_key', { p_name: name, p_branch_id: branchId }));
export const listPosKeys = async () => (await rpc('operator_list_pos_keys')) || [];
export const revokePosKey = (id) => rpc('operator_revoke_pos_key', { p_id: id });

export const createDisplay = async (name, branchId = null, kind = 'counter') =>
  one(await rpc('operator_create_display', { p_name: name, p_branch_id: branchId, p_kind: kind }));
export const newPairingCode = async (id) => one(await rpc('operator_new_pairing_code', { p_id: id }));
export const listDisplays = async () => (await rpc('operator_list_displays')) || [];
export const revokeDisplay = (id) => rpc('operator_revoke_display', { p_id: id });
export const setDisplayReceiptLabel = (id, label) =>
  rpc('operator_set_display_receipt_label', { p_id: id, p_label: label });
export const setKdsSettings = async (id, settings) =>
  one(await rpc('operator_set_kds_settings', { p_id: id, p_settings: settings }));

export const getKitchenReport = ({
  from,
  to,
  branchId = null,
  tz = null,
  lateMinutes = null,
  limit = 5000,
}) =>
  rpc('operator_kitchen_report', {
    p_from: from,
    p_to: to,
    p_branch_id: branchId || null,
    p_tz: tz || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh',
    p_late_minutes:
      lateMinutes === '' || lateMinutes === null || lateMinutes === undefined
        ? null
        : Number(lateMinutes),
    p_limit: limit,
  });

// Android apps for printer mode (served from the website's public/downloads folder)
export const COUNTER_APK_URL = '/downloads/qriousqr-counter.apk';
// For older 32-bit Android tablets that say "App not installed" with the main APK
export const COUNTER_APK_ARMV7_URL = '/downloads/qriousqr-counter-armv7.apk';
export const KITCHEN_APK_URL = '/downloads/qriousqr-kitchen.apk';
export const KITCHEN_APK_ARMV7_URL = '/downloads/qriousqr-kitchen-armv7.apk';

// ---------- Counter tablet (anonymous, uses its device token) ----------
const TOKEN_KEY = 'qriousqr:counter_device_token';

export function getDeviceToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function clearDeviceToken() {
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
}
export async function pairDisplay(code) {
  const row = one(await rpc('display_pair', { p_code: code, p_kind: 'counter' }));
  try { localStorage.setItem(TOKEN_KEY, row.device_token); } catch {}
  return row;
}
export const getDisplayState = (token) => rpc('display_state', { p_device_token: token });

// ---------- Kitchen Display System / KDS tablet (anonymous, separate token) ----------
const KDS_TOKEN_KEY = 'qriousqr:kds_token';

export function getKdsToken() {
  try { return localStorage.getItem(KDS_TOKEN_KEY); } catch { return null; }
}
export function clearKdsToken() {
  try { localStorage.removeItem(KDS_TOKEN_KEY); } catch {}
}
export async function pairKdsDisplay(code) {
  const row = one(await rpc('display_pair', { p_code: code, p_kind: 'kds' }));
  try { localStorage.setItem(KDS_TOKEN_KEY, row.device_token); } catch {}
  return row;
}
export const getKdsState = (token) => rpc('kds_state', { p_device_token: token });
export const getKdsTicketImage = (token, ticketId) =>
  rpc('kds_ticket_image', { p_device_token: token, p_ticket_id: ticketId });
export const kdsSetStatus = async (token, orderId, status) =>
  one(await rpc('kds_set_status', {
    p_device_token: token,
    p_order_id: orderId,
    p_status: status,
  }));

// ---------- Customer ----------
// .then() is required: Supabase queries are lazy and only send once awaited/then'd
export const markOrderViewed = (qrToken) =>
  isMockMode ? Promise.resolve() : supabase.rpc('quick_order_mark_viewed', { p_qr_token: qrToken }).then(() => {}, () => {});
export const getCheckinInfo = async (code) => one(await rpc('checkin_info', { p_checkin_code: code }));
export const checkinOrder = async (code, orderNumber) =>
  one(await rpc('checkin_quick_order', { p_checkin_code: code, p_order_number: orderNumber }));
