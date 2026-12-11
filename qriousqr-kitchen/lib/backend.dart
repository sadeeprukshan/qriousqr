import 'dart:convert';

import 'package:http/http.dart' as http;

// Public project URL + publishable key (same ones the website and Counter app ship with).
const _supabaseUrl = 'https://snqsgqdovqrjsikcbaia.supabase.co';
const _publishableKey = 'sb_publishable_YqlmeBIQoALyCafbmc1btA_6cFsMEHt';

class DisplayRevoked implements Exception {}

class WrongDisplayKind implements Exception {}

class RateLimited implements Exception {}

class InvalidStatusTransition implements Exception {}

Future<dynamic> _rpc(String fn, Map<String, dynamic> params) async {
  final res = await http
      .post(
        Uri.parse('$_supabaseUrl/rest/v1/rpc/$fn'),
        headers: {'apikey': _publishableKey, 'Content-Type': 'application/json'},
        body: jsonEncode(params),
      )
      .timeout(const Duration(seconds: 20));
  final body = res.body.isEmpty ? null : jsonDecode(res.body);
  if (res.statusCode >= 400) {
    final msg = body is Map
        ? '${body['message'] ?? ''} ${body['details'] ?? ''}'.trim()
        : res.body;
    throw Exception(msg);
  }
  return body;
}

/// Pair with a 6-digit KDS code from Dashboard > Counter & POS. Returns the device token.
Future<String> pairKdsDisplay(String code) async {
  try {
    final r = await _rpc('display_pair', {'p_code': code, 'p_kind': 'kds'});
    final row = (r is List ? r.first : r) as Map;
    return row['device_token'] as String;
  } catch (e) {
    final m = '$e'.toLowerCase();
    if (m.contains('wrong_display_kind')) throw WrongDisplayKind();
    if (m.contains('rate_limited')) throw RateLimited();
    rethrow;
  }
}

/// Fetch full KDS board state (branding, settings, server_now, orders with tickets metadata).
Future<Map<String, dynamic>> fetchKdsState(String deviceToken) async {
  try {
    final r = await _rpc('kds_state', {'p_device_token': deviceToken});
    return Map<String, dynamic>.from(r as Map);
  } catch (e) {
    final m = '$e'.toLowerCase();
    if (m.contains('display_revoked') || m.contains('wrong_display_kind')) {
      throw DisplayRevoked();
    }
    rethrow;
  }
}

/// Update an order status from KDS: 'preparing' (Start/Recall), 'pending' (Undo), 'ready' (Ready).
Future<Map<String, dynamic>> kdsSetStatus({
  required String deviceToken,
  required String orderId,
  required String status,
}) async {
  try {
    final r = await _rpc('kds_set_status', {
      'p_device_token': deviceToken,
      'p_order_id': orderId,
      'p_status': status,
    });
    final row = r is List ? r.first : r;
    return Map<String, dynamic>.from(row as Map);
  } catch (e) {
    final m = '$e'.toLowerCase();
    if (m.contains('display_revoked') || m.contains('wrong_display_kind')) {
      throw DisplayRevoked();
    }
    if (m.contains('invalid_status_transition')) {
      throw InvalidStatusTransition();
    }
    rethrow;
  }
}

/// Ingest one printed kitchen ticket (text and/or original-size 1-bit PNG base64).
Future<Map<String, dynamic>> kdsIngestTicket({
  required String deviceToken,
  required String? orderNumber,
  required String text,
  String? imageBase64,
  String? printerIp,
}) async {
  try {
    final r = await _rpc('kds_ingest_ticket', {
      'p_device_token': deviceToken,
      'p_order_number': orderNumber,
      'p_text': text,
      'p_image_base64': imageBase64,
      'p_printer_ip': printerIp,
    });
    return Map<String, dynamic>.from(r as Map);
  } catch (e) {
    final m = '$e'.toLowerCase();
    if (m.contains('display_revoked') || m.contains('wrong_display_kind')) {
      throw DisplayRevoked();
    }
    rethrow;
  }
}

/// Fetch base64 PNG image for one ticket id (call once and cache by ticket id).
Future<String?> fetchKdsTicketImage(String deviceToken, String ticketId) async {
  try {
    final r = await _rpc('kds_ticket_image', {
      'p_device_token': deviceToken,
      'p_ticket_id': ticketId,
    });
    return r is String && r.isNotEmpty ? r : null;
  } catch (e) {
    final m = '$e'.toLowerCase();
    if (m.contains('display_revoked') || m.contains('wrong_display_kind')) {
      throw DisplayRevoked();
    }
    rethrow;
  }
}

/// Optional custom order-number label set in the Dashboard (works for KDS tokens too).
Future<String?> fetchReceiptLabel(String deviceToken) async {
  final r = await _rpc('display_receipt_label', {'p_device_token': deviceToken});
  return r is String && r.trim().isNotEmpty ? r : null;
}
