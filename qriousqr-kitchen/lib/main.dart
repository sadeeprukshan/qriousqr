import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import 'backend.dart';
import 'kds_board_view.dart';
import 'kds_strings.dart';
import 'printer/print_server.dart';
import 'receipt/receipt_reader.dart';

const _appVersion = '1.0.2 (3)';
const _prefToken = 'kds_device_token';
const _prefLang = 'kds_lang';
const _prefPort = 'kds_printer_port';
const _prefHasPrinted = 'kds_has_printed';
const _pollInterval = Duration(seconds: 3);
const _printerRetryInterval = Duration(seconds: 5);
const _maxOfflineQueue = 20;

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const KitchenApp());
}

class KitchenApp extends StatefulWidget {
  const KitchenApp({super.key});

  @override
  State<KitchenApp> createState() => _KitchenAppState();
}

class _KitchenAppState extends State<KitchenApp> {
  bool _isAr = false;

  @override
  void initState() {
    super.initState();
    _loadLang();
  }

  Future<void> _loadLang() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_prefLang);
    if (saved == 'ar' && mounted) {
      setState(() => _isAr = true);
    }
  }

  Future<void> _toggleLang() async {
    final next = !_isAr;
    setState(() => _isAr = next);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_prefLang, next ? 'ar' : 'en');
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'QriousQR Kitchen',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(useMaterial3: true).copyWith(
        scaffoldBackgroundColor: KdsColors.bg,
        colorScheme: const ColorScheme.dark(
          primary: KdsColors.defaultAccent,
          surface: KdsColors.surface,
        ),
      ),
      builder: (context, child) => Directionality(
        textDirection: _isAr ? TextDirection.rtl : TextDirection.ltr,
        child: child ?? const SizedBox.shrink(),
      ),
      home: KitchenHome(
        isAr: _isAr,
        onToggleLang: _toggleLang,
      ),
    );
  }
}

class _KitchenPrinterBindError {
  final int port;
  final bool addressInUse;
  final String rawError;
  const _KitchenPrinterBindError({
    required this.port,
    required this.addressInUse,
    required this.rawError,
  });
}

class _QueuedTicket {
  final String? orderNumber;
  final String text;
  final String? imageBase64;
  final String? printerIp;
  final DateTime receivedAt;

  _QueuedTicket({
    required this.orderNumber,
    required this.text,
    required this.imageBase64,
    required this.printerIp,
    required this.receivedAt,
  });
}

class KitchenHome extends StatefulWidget {
  final bool isAr;
  final VoidCallback onToggleLang;

  const KitchenHome({
    super.key,
    required this.isAr,
    required this.onToggleLang,
  });

  @override
  State<KitchenHome> createState() => _KitchenHomeState();
}

class _KitchenHomeState extends State<KitchenHome> with WidgetsBindingObserver {
  String? _token;
  bool _booting = true;
  String? _revokedNotice;

  Map<String, dynamic>? _state;
  bool _offline = false;
  String? _busyOrderId;
  bool? _soundOverride; // null -> follow state['settings']['sound']

  Duration _clockOffset = Duration.zero;
  DateTime _serverNow = DateTime.now();

  final Set<String> _seenOrderIds = {};
  bool _seededSeenIds = false;
  final Set<String> _flashingOrderIds = {};

  final Map<String, Uint8List> _ticketImages = {};
  final Set<String> _loadingTicketImages = {};

  late final PrintServer _printer = PrintServer(onJob: _onPrintJob, port: _printerPort);
  final ReceiptReader _reader = ReceiptReader();
  final AudioPlayer _audioPlayer = AudioPlayer();
  final ValueNotifier<int> _settingsRevision = ValueNotifier<int>(0);

  int _printerPort = defaultKitchenNewPort;
  String? _printerIp;
  bool _printerRunning = false;
  bool _startingPrinter = false;
  _KitchenPrinterBindError? _printerError;
  String? _customLabel;
  DateTime? _lastLabelFetch;
  LastTicketStatus? _lastTicket;

  final List<_QueuedTicket> _offlineQueue = [];
  bool _flushingQueue = false;

  Timer? _pollTimer;
  Timer? _clockTimer;
  Timer? _toastTimer;
  Timer? _printerRetryTimer;
  bool _inBackground = false;
  bool _pollingInFlight = false;

  String? _toastMessage;
  bool _toastIsError = false;

  KdsStrings get _s => KdsStrings(widget.isAr);

  bool get _soundEnabled {
    if (_soundOverride != null) return _soundOverride!;
    final settings = _state?['settings'];
    if (settings is Map && settings['sound'] == false) return false;
    return true;
  }

  void _bumpSettings() {
    _settingsRevision.value = _settingsRevision.value + 1;
  }

  String? _friendlyPrinterError(KdsStrings s) {
    final err = _printerError;
    if (err == null) return null;
    return err.addressInUse
        ? s.printerPortInUseError(err.port)
        : s.printerGenericError(err.port);
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WakelockPlus.enable().ignore();
    _boot();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _pollTimer?.cancel();
    _clockTimer?.cancel();
    _toastTimer?.cancel();
    _cancelPrinterRetry();
    _printer.stop();
    _reader.dispose();
    _audioPlayer.dispose();
    _settingsRevision.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _inBackground = false;
      WakelockPlus.enable().ignore();
      if (_token != null) {
        _startPolling();
        _refreshIp();
        if (!_printer.running) {
          _startPrinter();
        }
      }
    } else if (state == AppLifecycleState.detached) {
      // Clean shutdown when the process is being destroyed.
      _inBackground = true;
      _stopPolling();
      _cancelPrinterRetry();
      _printer.stop();
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.hidden) {
      // Keep the print server running in the background; only pause UI polling.
      _inBackground = true;
      _stopPolling();
    }
  }

  Future<void> _boot() async {
    final prefs = await SharedPreferences.getInstance();
    final savedToken = prefs.getString(_prefToken);
    final savedPort = prefs.getInt(_prefPort);
    final hasExistingState = savedToken != null ||
        prefs.containsKey(_prefLang) ||
        prefs.getBool(_prefHasPrinted) == true;
    final resolvedPort = resolveKitchenPort(
      savedPort: savedPort,
      hasExistingInstallState: hasExistingState,
    );
    if (savedPort != resolvedPort) {
      await prefs.setInt(_prefPort, resolvedPort);
    }
    if (!mounted) return;
    setState(() {
      _printerPort = resolvedPort;
      _token = savedToken;
      _booting = false;
    });
    _bumpSettings();
    if (savedToken != null) {
      await _startPairedSession();
    }
  }

  Future<void> _startPairedSession() async {
    _seededSeenIds = false;
    _seenOrderIds.clear();
    _startClockTicker();
    await _startPrinter();
    await _refreshCustomLabel(force: true);
    _startPolling();
  }

  Future<void> _stopPairedSession() async {
    _stopPolling();
    _clockTimer?.cancel();
    _clockTimer = null;
    _cancelPrinterRetry();
    await _printer.stop();
    if (mounted) {
      setState(() {
        _printerRunning = false;
        _printerError = null;
      });
      _bumpSettings();
    }
  }

  void _startClockTicker() {
    _clockTimer?.cancel();
    _clockTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() {
        _serverNow = DateTime.now().add(_clockOffset);
      });
    });
  }

  void _startPolling() {
    _stopPolling();
    if (_token == null || _inBackground) return;
    _pollState();
    _pollTimer = Timer.periodic(_pollInterval, (_) => _pollState());
  }

  void _stopPolling() {
    _pollTimer?.cancel();
    _pollTimer = null;
  }

  Future<void> _refreshIp() async {
    final ip = await localIpAddress();
    if (mounted && ip != _printerIp) {
      setState(() => _printerIp = ip);
      _bumpSettings();
    }
  }

  void _schedulePrinterRetry() {
    if (_printerRetryTimer != null) return;
    _printerRetryTimer = Timer.periodic(_printerRetryInterval, (_) {
      if (!mounted || _token == null || _printer.running) {
        _cancelPrinterRetry();
        return;
      }
      _startPrinter();
    });
  }

  void _cancelPrinterRetry() {
    _printerRetryTimer?.cancel();
    _printerRetryTimer = null;
  }

  Future<void> _startPrinter() async {
    if (_startingPrinter) return;
    _startingPrinter = true;
    await _refreshIp();
    try {
      await _printer.start(port: _printerPort);
      _cancelPrinterRetry();
      if (mounted) {
        setState(() {
          _printerRunning = true;
          _printerError = null;
        });
        _bumpSettings();
      }
    } catch (e) {
      final err = _KitchenPrinterBindError(
        port: _printerPort,
        addressInUse: isAddressInUseError(e),
        rawError: '$e',
      );
      if (mounted) {
        setState(() {
          _printerRunning = false;
          _printerError = err;
        });
        _bumpSettings();
      }
      _schedulePrinterRetry();
    } finally {
      _startingPrinter = false;
    }
  }

  Future<void> _changePrinterPort(int newPort) async {
    final clamped = resolveKitchenPort(
      savedPort: newPort,
      hasExistingInstallState: false,
    );
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_prefPort, clamped);
    _cancelPrinterRetry();
    await _printer.stop();
    if (mounted) {
      setState(() {
        _printerPort = clamped;
        _printerRunning = false;
        _printerError = null;
      });
      _bumpSettings();
    }
    if (_token != null) {
      await _startPrinter();
    }
  }

  Future<void> _refreshCustomLabel({bool force = false}) async {
    final token = _token;
    if (token == null) return;
    final now = DateTime.now();
    if (!force &&
        _lastLabelFetch != null &&
        now.difference(_lastLabelFetch!) < const Duration(seconds: 10)) {
      return;
    }
    try {
      final label = await fetchReceiptLabel(token);
      _lastLabelFetch = DateTime.now();
      if (mounted && label != _customLabel) {
        setState(() => _customLabel = label);
      }
    } catch (_) {
      // Keep last known label if offline
    }
  }

  void _showToast(String msg, {bool isError = false}) {
    if (!mounted) return;
    _toastTimer?.cancel();
    setState(() {
      _toastMessage = msg;
      _toastIsError = isError;
    });
    _toastTimer = Timer(const Duration(seconds: 4), () {
      if (mounted) setState(() => _toastMessage = null);
    });
  }

  void _flashOrders(Iterable<String> ids) {
    final list = ids.where((e) => e.isNotEmpty).toList();
    if (list.isEmpty || !mounted) return;
    setState(() => _flashingOrderIds.addAll(list));
    Timer(const Duration(milliseconds: 2600), () {
      if (!mounted) return;
      setState(() => _flashingOrderIds.removeAll(list));
    });
  }

  Future<void> _playChime() async {
    if (!_soundEnabled) return;
    try {
      await _audioPlayer.stop();
      await _audioPlayer.play(AssetSource('sounds/new_order.wav'));
    } catch (_) {}
  }

  Future<void> _handleRevoked() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_prefToken);
    await _stopPairedSession();
    _offlineQueue.clear();
    _ticketImages.clear();
    _loadingTicketImages.clear();
    if (!mounted) return;
    setState(() {
      _token = null;
      _state = null;
      _offline = false;
      _revokedNotice = _s.errRevoked;
    });
  }

  Future<void> _handleUnpair() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_prefToken);
    await _stopPairedSession();
    _offlineQueue.clear();
    _ticketImages.clear();
    _loadingTicketImages.clear();
    if (!mounted) return;
    setState(() {
      _token = null;
      _state = null;
      _offline = false;
      _revokedNotice = null;
      _lastTicket = null;
    });
  }

  Future<String?> _onSubmitPairCode(String code) async {
    try {
      final token = await pairKdsDisplay(code);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefToken, token);
      if (!mounted) return null;
      setState(() {
        _token = token;
        _revokedNotice = null;
      });
      await _startPairedSession();
      return null;
    } on WrongDisplayKind {
      return _s.errWrongKind;
    } on RateLimited {
      return _s.errRateLimited;
    } catch (_) {
      return _s.errInvalidCode;
    }
  }

  Future<void> _pollState() async {
    final token = _token;
    if (token == null || _pollingInFlight) return;
    _pollingInFlight = true;
    try {
      final next = await fetchKdsState(token);
      if (!mounted || _token != token) return;

      final serverNowStr = next['server_now'] as String?;
      if (serverNowStr != null) {
        final parsed = DateTime.tryParse(serverNowStr)?.toLocal();
        if (parsed != null) {
          _clockOffset = parsed.difference(DateTime.now());
          _serverNow = DateTime.now().add(_clockOffset);
        }
      }

      final rawOrders = (next['orders'] as List?) ?? const [];
      final orders = rawOrders
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();

      if (!_seededSeenIds) {
        _seededSeenIds = true;
        for (final o in orders) {
          final id = o['id'] as String?;
          if (id != null) _seenOrderIds.add(id);
        }
      } else {
        final newlyArrived = <String>[];
        for (final o in orders) {
          final id = o['id'] as String?;
          final status = o['status'] as String?;
          if (id != null && !_seenOrderIds.contains(id)) {
            _seenOrderIds.add(id);
            if (status == 'pending' || status == 'preparing') {
              newlyArrived.add(id);
            }
          }
        }
        if (newlyArrived.isNotEmpty) {
          _flashOrders(newlyArrived);
          final nextSettings = next['settings'];
          final effectiveSound = _soundOverride ??
              !(nextSettings is Map && nextSettings['sound'] == false);
          if (effectiveSound) {
            _playChime();
          }
        }
      }

      final wasOffline = _offline;
      setState(() {
        _state = next;
        _offline = false;
      });

      // Refresh custom label every ~60s and IP if missing
      if (_printerIp == null) _refreshIp();
      if (_lastLabelFetch == null ||
          DateTime.now().difference(_lastLabelFetch!) > const Duration(seconds: 60)) {
        _refreshCustomLabel(force: true);
      }

      // If back online and we have queued tickets, flush them!
      if ((wasOffline || _offlineQueue.isNotEmpty) && _offlineQueue.isNotEmpty) {
        _flushOfflineQueue();
      }
    } on DisplayRevoked {
      await _handleRevoked();
    } catch (_) {
      if (mounted) setState(() => _offline = true);
    } finally {
      _pollingInFlight = false;
    }
  }

  Future<void> _ensureTicketImage(String ticketId) async {
    final token = _token;
    if (token == null) return;
    if (_ticketImages.containsKey(ticketId) || _loadingTicketImages.contains(ticketId)) {
      return;
    }
    setState(() => _loadingTicketImages.add(ticketId));
    try {
      final b64 = await fetchKdsTicketImage(token, ticketId);
      if (!mounted) return;
      if (b64 != null && b64.isNotEmpty) {
        final cleaned = b64.contains(',') ? b64.split(',').last : b64;
        final bytes = base64Decode(cleaned);
        setState(() {
          _ticketImages[ticketId] = bytes;
        });
      }
    } on DisplayRevoked {
      await _handleRevoked();
    } catch (_) {
      // Allow retry later if offline
    } finally {
      if (mounted) {
        setState(() => _loadingTicketImages.remove(ticketId));
      }
    }
  }

  Future<void> _onOrderAction(Map<String, dynamic> order, String nextStatus) async {
    final token = _token;
    if (token == null || _offline) return;
    final orderId = order['id'] as String?;
    if (orderId == null) return;

    final prevState = _state == null
        ? null
        : Map<String, dynamic>.from(_state!)
      ?..['orders'] = ((_state?['orders'] as List?) ?? const [])
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();

    final serverIso = DateTime.now().add(_clockOffset).toUtc().toIso8601String();

    // Optimistic update
    setState(() {
      _busyOrderId = orderId;
      if (_state != null) {
        final updatedOrders = ((_state!['orders'] as List?) ?? const [])
            .whereType<Map>()
            .map((raw) {
          final m = Map<String, dynamic>.from(raw);
          if (m['id'] != orderId) return m;
          m['status'] = nextStatus;
          if (nextStatus == 'preparing') {
            m['preparing_at'] = m['preparing_at'] ?? serverIso;
            m['ready_at'] = null;
          } else if (nextStatus == 'ready') {
            m['ready_at'] = serverIso;
          } else if (nextStatus == 'pending') {
            m['ready_at'] = null;
          }
          return m;
        }).toList();
        _state = {..._state!, 'orders': updatedOrders};
      }
    });

    try {
      await kdsSetStatus(deviceToken: token, orderId: orderId, status: nextStatus);
      await _pollState();
    } on DisplayRevoked {
      await _handleRevoked();
    } on InvalidStatusTransition {
      // Repeated status or acted on by another tablet -> silent refresh
      await _pollState();
    } catch (_) {
      if (mounted) {
        setState(() => _state = prevState);
        _showToast(_s.errActionFailed, isError: true);
      }
    } finally {
      if (mounted) setState(() => _busyOrderId = null);
    }
  }

  /// Called by PrintServer whenever a POS sends a kitchen ticket on port 9100.
  Future<void> _onPrintJob(Uint8List job, String fromAddress) async {
    final token = _token;
    if (token == null) return;

    // Fetch latest custom label quickly if we are online (makes Dashboard Receipt label edits immediate)
    if (!_offline) {
      await _refreshCustomLabel();
    }

    final result = await _reader.read(job, customLabel: _customLabel);
    if (result == null) return; // empty ping / status-only job

    final ip = _printerIp ?? await localIpAddress();
    if (mounted && ip != _printerIp) {
      setState(() => _printerIp = ip);
      _bumpSettings();
    }

    // Remember that this tablet has received at least one print job.
    SharedPreferences.getInstance().then((p) => p.setBool(_prefHasPrinted, true)).ignore();

    final ticket = _QueuedTicket(
      orderNumber: result.orderNumber,
      text: result.text,
      imageBase64: result.imageBase64,
      printerIp: ip != null ? '$ip:$_printerPort' : null,
      receivedAt: DateTime.now(),
    );

    if (_offline) {
      _enqueueOfflineTicket(ticket);
      return;
    }

    await _sendTicket(ticket, queueOnNetworkError: true);
  }

  void _enqueueOfflineTicket(_QueuedTicket ticket) {
    bool dropped = false;
    if (_offlineQueue.length >= _maxOfflineQueue) {
      _offlineQueue.removeAt(0);
      dropped = true;
    }
    _offlineQueue.add(ticket);
    if (mounted) {
      setState(() {
        _lastTicket = LastTicketStatus(
          receivedAt: ticket.receivedAt,
          orderNumber: ticket.orderNumber,
          noNumberWarning: ticket.orderNumber == null,
          excerpt: _makeExcerpt(ticket.text),
        );
      });
    }
    if (dropped) {
      _showToast(_s.ticketQueueOverflow, isError: true);
    } else {
      _showToast(_s.ticketQueued(_offlineQueue.length));
    }
  }

  bool _isNetworkError(Object e) {
    if (e is SocketException || e is TimeoutException || e is HandshakeException) {
      return true;
    }
    final m = '$e'.toLowerCase();
    return m.contains('socketexception') ||
        m.contains('failed host lookup') ||
        m.contains('network is unreachable') ||
        m.contains('connection closed') ||
        m.contains('timed out') ||
        m.contains('clientexception');
  }

  String _makeExcerpt(String text) {
    final clean = text.replaceAll(RegExp(r'\s+'), ' ').trim();
    if (clean.length <= 120) return clean;
    return '${clean.substring(0, 120)}...';
  }

  Future<bool> _sendTicket(_QueuedTicket ticket, {required bool queueOnNetworkError}) async {
    final token = _token;
    if (token == null) return false;
    try {
      final resp = await kdsIngestTicket(
        deviceToken: token,
        orderNumber: ticket.orderNumber,
        text: ticket.text,
        imageBase64: ticket.imageBase64,
        printerIp: ticket.printerIp,
      );
      if (!mounted) return true;

      final ok = resp['ok'] == true;
      if (ok) {
        final numStr = '${resp['order_number'] ?? ticket.orderNumber ?? ''}';
        final orderId = resp['order_id'] as String?;
        final isDup = resp['duplicate'] == true;
        setState(() {
          _lastTicket = LastTicketStatus(
            receivedAt: ticket.receivedAt,
            orderNumber: numStr.isNotEmpty ? numStr : ticket.orderNumber,
            noNumberWarning: false,
            excerpt: _makeExcerpt(ticket.text),
          );
        });
        _showToast(isDup ? _s.ticketDuplicate(numStr) : _s.ticketReceived(numStr));
        await _pollState();
        if (orderId != null) {
          _flashOrders([orderId]);
        }
      } else {
        final err = '${resp['error'] ?? ''}';
        if (err == 'number_not_found') {
          setState(() {
            _lastTicket = LastTicketStatus(
              receivedAt: ticket.receivedAt,
              orderNumber: null,
              noNumberWarning: true,
              excerpt: _makeExcerpt(ticket.text),
            );
          });
          _showToast(_s.ticketNoNumber, isError: true);
        } else if (err == 'empty_ticket') {
          _showToast(_s.ticketEmpty, isError: true);
        } else {
          _showToast(err.isNotEmpty ? err : _s.errActionFailed, isError: true);
        }
      }
      return true;
    } on DisplayRevoked {
      await _handleRevoked();
      return false;
    } catch (e) {
      final m = '$e'.toLowerCase();
      if (m.contains('image_too_large')) {
        _showToast(_s.ticketImageTooLarge, isError: true);
        return true; // don't keep retrying an oversized image
      }
      if (queueOnNetworkError && _isNetworkError(e)) {
        if (mounted) setState(() => _offline = true);
        _enqueueOfflineTicket(ticket);
        return false;
      }
      _showToast(_s.errActionFailed, isError: true);
      return false;
    }
  }

  Future<void> _flushOfflineQueue() async {
    if (_flushingQueue || _offlineQueue.isEmpty || _offline || _token == null) return;
    _flushingQueue = true;
    try {
      while (_offlineQueue.isNotEmpty && !_offline && _token != null) {
        final next = _offlineQueue.first;
        final handled = await _sendTicket(next, queueOnNetworkError: false);
        if (handled) {
          if (_offlineQueue.isNotEmpty) {
            _offlineQueue.removeAt(0);
          }
          if (mounted) setState(() {});
        } else {
          // Stop flushing if network dropped again
          break;
        }
      }
    } finally {
      _flushingQueue = false;
    }
  }

  void _openSettingsSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: KdsColors.surface,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => ValueListenableBuilder<int>(
        valueListenable: _settingsRevision,
        builder: (ctx, _, _) => StatefulBuilder(
          builder: (ctx, setSheetState) {
            final sheetStrings = KdsStrings(widget.isAr);
            final bindErr = _printerError;
            final friendlyErr = _friendlyPrinterError(sheetStrings);
            return Directionality(
              textDirection: widget.isAr ? TextDirection.rtl : TextDirection.ltr,
              child: SafeArea(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
                  child: SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              sheetStrings.settingsTitle,
                              style: const TextStyle(
                                color: KdsColors.text,
                                fontSize: 20,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                            IconButton(
                              onPressed: () => Navigator.of(ctx).pop(),
                              icon: const Icon(Icons.close_rounded, color: KdsColors.textMuted),
                            ),
                          ],
                        ),
                        const Divider(color: KdsColors.border),
                        const SizedBox(height: 6),

                        // Printer bind error box (friendly message + collapsed Details expander)
                        if (bindErr != null && friendlyErr != null) ...[
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: const Color(0xFF331416),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: KdsColors.late),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Icon(Icons.error_outline_rounded, color: KdsColors.late, size: 22),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: Text(
                                        friendlyErr,
                                        style: const TextStyle(
                                          color: Color(0xFFFECACA),
                                          fontSize: 13.5,
                                          fontWeight: FontWeight.w700,
                                          height: 1.45,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  sheetStrings.printerRetryingNote,
                                  style: const TextStyle(color: Color(0xFFFCA5A5), fontSize: 12),
                                ),
                                Theme(
                                  data: Theme.of(ctx).copyWith(dividerColor: Colors.transparent),
                                  child: ExpansionTile(
                                    tilePadding: EdgeInsets.zero,
                                    childrenPadding: const EdgeInsets.only(top: 4),
                                    dense: true,
                                    iconColor: const Color(0xFFFCA5A5),
                                    collapsedIconColor: const Color(0xFFFCA5A5),
                                    title: Text(
                                      sheetStrings.detailsLabel,
                                      style: const TextStyle(
                                        color: Color(0xFFFCA5A5),
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    children: [
                                      Directionality(
                                        textDirection: TextDirection.ltr,
                                        child: Container(
                                          width: double.infinity,
                                          padding: const EdgeInsets.all(8),
                                          decoration: BoxDecoration(
                                            color: KdsColors.bg,
                                            borderRadius: BorderRadius.circular(8),
                                          ),
                                          child: SelectableText(
                                            bindErr.rawError,
                                            style: const TextStyle(
                                              fontFamily: 'monospace',
                                              fontSize: 11.5,
                                              color: KdsColors.textMuted,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 10),
                        ],

                        // Language
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.translate_rounded, color: KdsColors.textMuted),
                          title: Text(
                            sheetStrings.languageLabel,
                            style: const TextStyle(color: KdsColors.text, fontWeight: FontWeight.w700),
                          ),
                          trailing: OutlinedButton(
                            onPressed: () {
                              widget.onToggleLang();
                              Navigator.of(ctx).pop();
                            },
                            style: OutlinedButton.styleFrom(
                              foregroundColor: KdsColors.text,
                              side: const BorderSide(color: KdsColors.borderStrong),
                            ),
                            child: Text(sheetStrings.langSwitch),
                          ),
                        ),

                        // Sound
                        SwitchListTile(
                          contentPadding: EdgeInsets.zero,
                          secondary: Icon(
                            _soundEnabled ? Icons.volume_up_rounded : Icons.volume_off_rounded,
                            color: KdsColors.textMuted,
                          ),
                          title: Text(
                            sheetStrings.soundSettingLabel,
                            style: const TextStyle(color: KdsColors.text, fontWeight: FontWeight.w700),
                          ),
                          value: _soundEnabled,
                          activeThumbColor: KdsColors.defaultAccent,
                          onChanged: (val) {
                            setState(() => _soundOverride = val);
                            setSheetState(() {});
                            if (val) _playChime();
                          },
                        ),

                        const Divider(color: KdsColors.border),

                        // Tablet IP : port
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(
                            Icons.print_rounded,
                            color: _printerRunning ? KdsColors.ready : KdsColors.late,
                          ),
                          title: Text(
                            sheetStrings.tabletIpLabel,
                            style: const TextStyle(color: KdsColors.textMuted, fontSize: 13),
                          ),
                          subtitle: Directionality(
                            textDirection: TextDirection.ltr,
                            child: Text(
                              _printerIp != null
                                  ? '$_printerIp : $_printerPort'
                                  : 'Port $_printerPort (waiting for Wi-Fi)',
                              style: const TextStyle(
                                color: KdsColors.text,
                                fontFamily: 'monospace',
                                fontSize: 17,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          ),
                          trailing: IconButton(
                            tooltip: sheetStrings.refreshButton,
                            onPressed: () async {
                              await _refreshIp();
                              if (!_printer.running) {
                                await _startPrinter();
                              }
                              _pollState();
                            },
                            icon: const Icon(Icons.refresh_rounded, color: KdsColors.textMuted),
                          ),
                        ),

                        // Printer port selector (9100-9109)
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.settings_ethernet_rounded, color: KdsColors.textMuted),
                          title: Text(
                            sheetStrings.printerPortLabel,
                            style: const TextStyle(color: KdsColors.textMuted, fontSize: 13),
                          ),
                          trailing: DropdownButton<int>(
                            value: _printerPort,
                            dropdownColor: KdsColors.surface2,
                            style: const TextStyle(
                              color: KdsColors.text,
                              fontFamily: 'monospace',
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                            items: [
                              for (var p = minPrinterPort; p <= maxPrinterPort; p++)
                                DropdownMenuItem<int>(
                                  value: p,
                                  child: Text(
                                    p == defaultKitchenNewPort
                                        ? '$p ${sheetStrings.defaultPortTag}'
                                        : '$p',
                                  ),
                                ),
                            ],
                            onChanged: (val) async {
                              if (val != null && val != _printerPort) {
                                await _changePrinterPort(val);
                              }
                            },
                          ),
                        ),

                        // Receipt label
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.label_outline_rounded, color: KdsColors.textMuted),
                          title: Text(
                            sheetStrings.customLabelTitle,
                            style: const TextStyle(color: KdsColors.textMuted, fontSize: 13),
                          ),
                          subtitle: Text(
                            _customLabel ?? sheetStrings.customLabelDefault,
                            style: const TextStyle(
                              color: KdsColors.text,
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),

                        // Last ticket diagnostics
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.receipt_long_rounded, color: KdsColors.textMuted),
                          title: Text(
                            sheetStrings.lastTicketDiagnostics,
                            style: const TextStyle(color: KdsColors.textMuted, fontSize: 13),
                          ),
                          subtitle: Text(
                            _lastTicket == null
                                ? sheetStrings.noTicketsYet
                                : '${_lastTicket!.orderNumber != null ? '#${_lastTicket!.orderNumber}' : 'No number'} (${formatClock(_lastTicket!.receivedAt)})${_lastTicket!.excerpt.isNotEmpty ? '\n${_lastTicket!.excerpt}' : ''}',
                            style: const TextStyle(
                              color: KdsColors.text,
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),

                        // App version
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.info_outline_rounded, color: KdsColors.textMuted),
                          title: Text(
                            sheetStrings.appVersionLabel,
                            style: const TextStyle(color: KdsColors.textMuted, fontSize: 13),
                          ),
                          subtitle: const Text(
                            'QriousQR Kitchen $_appVersion',
                            style: TextStyle(color: KdsColors.text, fontWeight: FontWeight.w700),
                          ),
                        ),

                        const SizedBox(height: 12),

                        // Unpair button
                        OutlinedButton.icon(
                          onPressed: () async {
                            final confirm = await showDialog<bool>(
                              context: ctx,
                              builder: (dCtx) => AlertDialog(
                                backgroundColor: KdsColors.surface2,
                                title: Text(sheetStrings.unpairConfirmTitle),
                                content: Text(sheetStrings.unpairConfirmBody),
                                actions: [
                                  TextButton(
                                    onPressed: () => Navigator.of(dCtx).pop(false),
                                    child: Text(sheetStrings.cancel),
                                  ),
                                  ElevatedButton(
                                    onPressed: () => Navigator.of(dCtx).pop(true),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: KdsColors.late,
                                      foregroundColor: Colors.white,
                                    ),
                                    child: Text(sheetStrings.confirmUnpair),
                                  ),
                                ],
                              ),
                            );
                            if (confirm == true && ctx.mounted) {
                              Navigator.of(ctx).pop();
                              await _handleUnpair();
                            }
                          },
                          icon: const Icon(Icons.link_off_rounded),
                          label: Text(sheetStrings.unpairButton),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: KdsColors.late,
                            side: const BorderSide(color: KdsColors.late),
                            minimumSize: const Size(double.infinity, 48),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_booting) {
      return const Scaffold(
        backgroundColor: KdsColors.bg,
        body: Center(child: CircularProgressIndicator(color: KdsColors.defaultAccent)),
      );
    }

    if (_token == null) {
      return KdsPairingScreen(
        isAr: widget.isAr,
        revokedNotice: _revokedNotice,
        onToggleLang: widget.onToggleLang,
        onSubmitCode: _onSubmitPairCode,
      );
    }

    if (_state == null) {
      return Scaffold(
        backgroundColor: KdsColors.bg,
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircularProgressIndicator(color: KdsColors.defaultAccent),
              const SizedBox(height: 16),
              Text(
                _offline ? _s.connecting : _s.loading,
                style: const TextStyle(
                  color: KdsColors.textMuted,
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return KdsBoardView(
      isAr: widget.isAr,
      state: _state!,
      serverNow: _serverNow,
      offline: _offline,
      busyOrderId: _busyOrderId,
      flashingOrderIds: _flashingOrderIds,
      soundEnabled: _soundEnabled,
      printerIp: _printerIp,
      printerPort: _printerPort,
      printerRunning: _printerRunning,
      printerErrorMessage: _friendlyPrinterError(_s),
      lastTicket: _lastTicket,
      queuedTicketCount: _offlineQueue.length,
      ticketImages: _ticketImages,
      loadingTicketImages: _loadingTicketImages,
      onEnsureTicketImage: _ensureTicketImage,
      onOrderAction: _onOrderAction,
      onToggleSound: () {
        final next = !_soundEnabled;
        setState(() => _soundOverride = next);
        if (next) _playChime();
      },
      onToggleLang: widget.onToggleLang,
      onOpenSettings: _openSettingsSheet,
      toastMessage: _toastMessage,
      toastIsError: _toastIsError,
    );
  }
}
