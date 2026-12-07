// POS order intake: any POS (or automation tool like Make/Zapier) posts a new order here
// and QriousQR creates the Quick Order, which appears instantly on the counter tablet and the kitchen display (KDS).
//
// Auth (any one): header `Authorization: Bearer qpos_...`, header `x-api-key: qpos_...`,
// or query `?key=qpos_...` (for POS webhook screens that can't set headers).
//
// Body (JSON or form). Order number is read from the first field found:
//   order_number | orderNumber | number | order_no | orderNo | reference | ref | ticket | receipt_number
// also inside a nested `order` or `data` object (common in POS webhooks).
// Optional: external_id / order_id / id (POS order id, makes retries safe),
//           action: create (default) | preparing | ready | delivered | cancelled, note,
//           items: [{ name, qty, note, modifiers: [...] }]  (also read from lines / order_items / line_items / products;
//           name may also be title / product_name / item_name, qty may be quantity / count). Sending items again replaces them
//           while the order is still waiting or being prepared.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-api-key, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const NUMBER_KEYS = ['order_number', 'orderNumber', 'number', 'order_no', 'orderNo', 'reference', 'ref', 'ticket', 'receipt_number', 'receiptNumber'];
const ID_KEYS = ['external_id', 'externalId', 'order_id', 'orderId', 'id', 'uuid'];
const ITEM_KEYS = ['items', 'lines', 'order_items', 'orderItems', 'line_items', 'lineItems', 'products'];
const ACTIONS = ['create', 'preparing', 'ready', 'delivered', 'cancelled'];

function pick(obj: any, keys: string[]): string | null {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && typeof v !== 'object' && String(v).trim() !== '') return String(v);
  }
  return null;
}
function pickDeep(body: any, keys: string[]): string | null {
  return pick(body, keys) ?? pick(body?.order, keys) ?? pick(body?.data, keys) ?? pick(body?.data?.order, keys);
}
function pickItems(body: any): unknown[] | null {
  for (const src of [body, body?.order, body?.data, body?.data?.order]) {
    if (!src || typeof src !== 'object') continue;
    for (const k of ITEM_KEYS) {
      let v = src[k];
      if (typeof v === 'string') { try { v = JSON.parse(v); } catch { v = null; } }   // form posts may send items as a JSON string
      if (Array.isArray(v) && v.length) return v.slice(0, 50);
    }
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed', hint: 'Use POST' }, 405);

  const url = new URL(req.url);
  const auth = req.headers.get('authorization') ?? '';
  const apiKey = (auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '')
    || req.headers.get('x-api-key')?.trim()
    || url.searchParams.get('key')?.trim()
    || '';
  if (!apiKey.startsWith('qpos_')) return json({ ok: false, error: 'invalid_key' }, 401);

  let body: any = {};
  const ctype = req.headers.get('content-type') ?? '';
  try {
    if (ctype.includes('application/json')) body = await req.json();
    else if (ctype.includes('form')) body = Object.fromEntries((await req.formData()).entries());
    else { const t = await req.text(); body = t ? JSON.parse(t) : {}; }
  } catch { body = {}; }
  for (const [k, v] of url.searchParams.entries()) if (k !== 'key' && body[k] === undefined) body[k] = v;

  const orderNumber = pickDeep(body, NUMBER_KEYS);
  const externalId = pickDeep(body, ID_KEYS);
  const action = (pick(body, ['action']) ?? pick(body, ['status']) ?? 'create').toLowerCase();
  const note = pick(body, ['note', 'notes', 'customer_name', 'customerName']);
  const items = pickItems(body);

  if (!orderNumber) {
    return json({ ok: false, error: 'order_number_required', hint: `Send one of: ${NUMBER_KEYS.join(', ')}` }, 400);
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await supabase.rpc('pos_intake_order', {
    p_api_key: apiKey,
    p_order_number: orderNumber,
    p_external_id: externalId,
    p_action: ACTIONS.includes(action) ? action : 'create',
    p_note: note,
    p_items: items,
  });

  if (error) {
    const msg = error.message || '';
    if (msg.includes('invalid_key')) return json({ ok: false, error: 'invalid_key' }, 401);
    if (msg.includes('order_number_required')) return json({ ok: false, error: 'order_number_required' }, 400);
    if (msg.includes('invalid_action')) return json({ ok: false, error: 'invalid_action' }, 400);
    console.error('pos_intake_order failed', error);
    return json({ ok: false, error: 'internal_error' }, 500);
  }

  const appBase = Deno.env.get('APP_BASE_URL') || 'https://qriousqr.com';
  return json({ ...data, tracker_url: data?.qr_token ? `${appBase}/track/${data.qr_token}` : null });
});
