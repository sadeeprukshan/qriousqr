import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import 'backend.dart';
import 'counter_view.dart';
import 'printer/print_server.dart';
import 'receipt/escpos_parser.dart';
import 'receipt/receipt_reader.dart';

// QriousQR Counter: the counter display (pairing, order QR, pickup board), drawn natively,
// plus a network receipt printer (default port 9100, configurable 9100-9109), so a POS on
// the same Wi-Fi can "print" to it. The order number is read from the receipt and appears on screen.

const defaultBaseUrl = 'https://qriousqr.com';
const brandOrange = Color(0xFFFF5722);
const _appVersion = '1.0.2 (3)';
const _tokenKey = 'device_token';
const _portKey = 'printer_port';
const _langKey = 'counter_lang';
const _pollEvery = Duration(seconds: 3);
const _retryPrinterEvery = Duration(seconds: 5);
const _freshFor = Duration(seconds: 15);

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const CounterApp());
}

class CounterApp extends StatelessWidget {
  const CounterApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'QriousQR Counter',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorSchemeSeed: brandOrange, useMaterial3: true),
      home: const CounterHome(),
    );
  }
}

class LastReceipt {
  final DateTime at;
  final String? orderNumber;
  final String excerpt;
  final bool fromImage;
  final String? error;
  LastReceipt(this.at, this.orderNumber, this.excerpt, this.fromImage, this.error);
}

class PrinterBindError {
  final int port;
  final bool addressInUse;
  final String rawError;
  const PrinterBindError({
    required this.port,
    required this.addressInUse,
    required this.rawError,
  });
}

/// Bilingual EN / AR strings for the Counter printer sheet and Advanced settings.
class _CounterSheetStrings {
  final bool isAr;
  const _CounterSheetStrings(this.isAr);

  String get langSwitch => isAr ? 'EN' : 'عربي';
  String get printerModeTitle => isAr ? 'وضع الطابعة' : 'Printer mode';
  String get printerIntro => isAr
      ? 'يعمل هذا الجهاز اللوحي كطابعة إيصالات عبر الشبكة. أضف طابعة في نقطة البيع بهذه الإعدادات:'
      : 'This tablet works as a network receipt printer. In your POS, add a printer with:';
  String get printerTypeLabel => isAr ? 'نوع الطابعة' : 'Printer type';
  String get printerTypeValue => isAr
      ? 'شبكة / إيثرنت، ESC/POS (متوافق مع Epson)'
      : 'Network / Ethernet, ESC/POS (Epson-compatible)';
  String get addressLabel => isAr ? 'العنوان والمنفذ' : 'Address';
  String get portLabel => isAr ? 'المنفذ' : 'Port';
  String get notConnectedWifi => isAr ? 'غير متصل بالواي فاي' : 'Not connected to Wi-Fi';
  String get tipText => isAr
      ? 'نصيحة: أضفها كطابعة إضافية حتى تستمر الفاتورة الورقية في الطباعة. اطلب من مسؤول الشبكة حجز عنوان IP ثابت لهذا الجهاز اللوحي.'
      : 'Tip: add it as an extra printer (like a kitchen printer) so the paper receipt still prints. '
          'Ask your network admin to reserve this IP address for the tablet so it never changes.';

  String friendlyBindError(PrinterBindError err) {
    if (err.addressInUse) {
      return isAr
          ? 'المنفذ ${err.port} مستخدم بالفعل من قِبل تطبيق آخر على هذا الجهاز اللوحي (مثلاً QriousQR Kitchen). أغلق ذلك التطبيق، أو اختر منفذاً آخر من الإعدادات المتقدمة واضبط نفس المنفذ في نقطة البيع.'
          : 'Port ${err.port} is already used by another app on this tablet (for example QriousQR Kitchen). Close that app, or choose another port in Advanced and set the same port in the POS.';
    }
    return isAr
        ? 'تعذر تشغيل الطابعة على المنفذ ${err.port}. تحقق من الواي فاي واضغط تحديث، أو اختر منفذاً آخر من الإعدادات المتقدمة.'
        : 'Could not start the printer on port ${err.port}. Check Wi-Fi and tap Refresh, or choose another port in Advanced.';
  }

  String get retryingNote => isAr
      ? 'تتم إعادة المحاولة تلقائياً كل 5 ثوانٍ...'
      : 'Retrying automatically every 5 seconds...';
  String get detailsLabel => isAr ? 'التفاصيل' : 'Details';

  String get lastReceiptTitle => isAr ? 'آخر إيصال' : 'Last receipt';
  String get nothingReceivedYet => isAr
      ? 'لم يتم استلام أي إيصال بعد. اطبع إيصالاً تجريبياً من نقطة البيع.'
      : 'Nothing received yet. Print a test receipt from the POS.';
  String get noOrderNumberFound => isAr
      ? 'لم يتم العثور على رقم الطلب. اضبط التسمية المطبوعة قبل الرقم في لوحة التحكم > الكاونتر ونقطة البيع.'
      : 'No order number found. Set the label printed before the number in Dashboard > Counter & POS.';
  String get displayLabel => isAr ? 'الشاشة' : 'Display';
  String get versionLabel => isAr ? 'الإصدار' : 'Version';

  String get refreshBtn => isAr ? 'تحديث' : 'Refresh';
  String get unpairBtn => isAr ? 'إلغاء الإقران' : 'Unpair';
  String get advancedBtn => isAr ? 'متقدم' : 'Advanced';
  String get cancelBtn => isAr ? 'إلغاء' : 'Cancel';
  String get saveBtn => isAr ? 'حفظ' : 'Save';
  String get resetBtn => isAr ? 'إعادة تعيين' : 'Reset';

  String get advancedTitle => isAr ? 'إعدادات متقدمة' : 'Advanced settings';
  String get printerPortField => isAr ? 'منفذ الطابعة (9100-9109)' : 'Printer port (9100-9109)';
  String get defaultPortTag => isAr ? '(افتراضي)' : '(default)';
  String get serverAddressField => isAr ? 'عنوان الخادم' : 'Server address';
  String get unpairConfirmTitle => isAr ? 'إلغاء إقران هذه الشاشة؟' : 'Unpair this display?';
  String get unpairConfirmBody => isAr
      ? 'ستحتاج إلى رمز جديد من 6 أرقام من لوحة التحكم لإعادة إقرانها.'
      : 'You will need a new 6-digit code from the Dashboard to pair it again.';
}

class CounterHome extends StatefulWidget {
  const CounterHome({super.key});

  @override
  State<CounterHome> createState() => _CounterHomeState();
}

class _CounterHomeState extends State<CounterHome> with WidgetsBindingObserver {
  late final PrintServer _printer;
  final _reader = ReceiptReader();
  // Notifies open bottom sheets whenever IP, port, error, language, or last receipt changes.
  final ValueNotifier<int> _panelRevision = ValueNotifier<int>(0);

  bool _loaded = false;
  bool _isAr = false;
  String _baseUrl = defaultBaseUrl;
  String? _token;
  Map<String, dynamic>? _state;
  bool _offline = false;
  final Map<String, DateTime> _readySeen = {}; // qr_token -> first time seen ready

  int _printerPort = defaultCounterPort;
  String? _ip;
  PrinterBindError? _printerError;
  LastReceipt? _last;
  String? _banner;
  Timer? _bannerTimer;
  Timer? _ipTimer;
  Timer? _pollTimer;
  Timer? _printerRetryTimer;
  bool _polling = false;
  bool _startingPrinter = false;
  final List<Uint8List> _queue = [];
  bool _processing = false;

  String get _fullPrinterAddress =>
      _ip != null ? '$_ip : $_printerPort' : 'Port $_printerPort';

  String? get _diagnosticPrinterIp =>
      _ip != null ? '$_ip:$_printerPort' : null;

  void _bumpPanel() {
    _panelRevision.value = _panelRevision.value + 1;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WakelockPlus.enable();
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    _printer = PrintServer(
      port: _printerPort,
      onJob: (job, _) {
        _queue.add(job);
        _drainQueue();
      },
    );
    _init();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      WakelockPlus.enable();
      _refreshIp();
      if (!_printer.running) {
        _startPrinter();
      }
      _poll();
    } else if (state == AppLifecycleState.detached) {
      // Clean shutdown when the process is terminating; keep running on paused.
      _cancelPrinterRetry();
      _printer.stop();
    }
  }

  Future<void> _init() async {
    final prefs = await SharedPreferences.getInstance();
    _baseUrl = prefs.getString('base_url') ?? defaultBaseUrl;
    final savedLang = prefs.getString(_langKey);
    final savedPort = prefs.getInt(_portKey);
    _printerPort = resolveCounterPort(savedPort);
    final t = prefs.getString(_tokenKey);
    if (mounted) {
      setState(() {
        _isAr = savedLang == 'ar';
        _token = t != null && t.startsWith('qdsp_') ? t : null;
        _loaded = true;
      });
      _bumpPanel();
    }
    _pollTimer = Timer.periodic(_pollEvery, (_) => _poll());
    _poll();
    await _startPrinter();
    await _refreshIp();
    // Wi-Fi address can change (DHCP); keep the shown address current
    _ipTimer = Timer.periodic(const Duration(minutes: 1), (_) => _refreshIp());
  }

  Future<void> _toggleLang() async {
    final next = !_isAr;
    setState(() => _isAr = next);
    _bumpPanel();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_langKey, next ? 'ar' : 'en');
  }

  // ---------- Display state ----------

  Future<void> _poll() async {
    final token = _token;
    if (token == null || _polling) return;
    _polling = true;
    try {
      final s = await displayState(token);
      if (!mounted || token != _token) return;
      final now = DateTime.now();
      final readyTokens = <String>{};
      for (final o in (s['orders'] as List? ?? [])) {
        if (o is Map && o['status'] == 'ready') readyTokens.add('${o['qr_token']}');
      }
      _readySeen.removeWhere((k, _) => !readyTokens.contains(k));
      // Orders already ready when the screen first loads are not "fresh"
      final firstLoad = _state == null;
      for (final k in readyTokens) {
        _readySeen.putIfAbsent(k, () => firstLoad ? now.subtract(_freshFor) : now);
      }
      setState(() {
        _state = s;
        _offline = false;
      });
      _bumpPanel();
    } on DisplayRevoked {
      await _clearToken();
    } catch (_) {
      if (mounted) setState(() => _offline = true); // network blip: keep showing the last screen
    } finally {
      _polling = false;
    }
  }

  Future<void> _clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    if (!mounted) return;
    setState(() {
      _token = null;
      _state = null;
      _readySeen.clear();
    });
    _bumpPanel();
  }

  Future<String?> _pair(String code) async {
    try {
      final token = await pairDisplay(code);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_tokenKey, token);
      setState(() => _token = token);
      _bumpPanel();
      _poll();
      return null;
    } catch (e) {
      return '$e'.toLowerCase().contains('rate_limited')
          ? 'Too many attempts. Wait a minute and try again.'
          : 'That code is wrong or expired. Create a new one in the Dashboard.';
    }
  }

  // ---------- Printer ----------

  void _schedulePrinterRetry() {
    if (_printerRetryTimer != null) return;
    _printerRetryTimer = Timer.periodic(_retryPrinterEvery, (_) {
      if (!mounted || _printer.running) {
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
    try {
      await _printer.start(port: _printerPort);
      _cancelPrinterRetry();
      if (mounted) {
        setState(() => _printerError = null);
        _bumpPanel();
      }
    } catch (e) {
      final err = PrinterBindError(
        port: _printerPort,
        addressInUse: isAddressInUseError(e),
        rawError: '$e',
      );
      if (mounted) {
        setState(() => _printerError = err);
        _bumpPanel();
      }
      _schedulePrinterRetry();
    } finally {
      _startingPrinter = false;
    }
  }

  Future<void> _changePrinterPort(int newPort) async {
    final clamped = resolveCounterPort(newPort);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_portKey, clamped);
    _cancelPrinterRetry();
    await _printer.stop();
    if (mounted) {
      setState(() {
        _printerPort = clamped;
        _printerError = null;
      });
      _bumpPanel();
    }
    await _startPrinter();
  }

  Future<void> _refreshIp() async {
    final ip = await localIpAddress();
    if (mounted && ip != _ip) {
      setState(() => _ip = ip);
      _bumpPanel();
    }
  }

  // Process print jobs one at a time, in order
  Future<void> _drainQueue() async {
    if (_processing) return;
    _processing = true;
    while (_queue.isNotEmpty) {
      await _handleJob(_queue.removeAt(0));
    }
    _processing = false;
  }

  Future<void> _handleJob(Uint8List job) async {
    if (isEmptyJob(job)) return; // status check / init only: nothing was printed
    final token = _token;
    if (token == null) {
      _record(LastReceipt(DateTime.now(), null, '', false, 'This display is not paired yet. Pair it first.'));
      _showBanner('Receipt received, but this display is not paired yet');
      return;
    }
    try {
      String? label;
      try {
        label = await fetchReceiptLabel(token);
      } catch (_) {}
      final result = await _reader.read(job, customLabel: label);
      if (result == null) return;
      final ip = _ip ?? await localIpAddress();
      if (mounted && ip != _ip) {
        setState(() => _ip = ip);
        _bumpPanel();
      }
      final resp = await ingestReceipt(
        deviceToken: token,
        orderNumber: result.orderNumber,
        excerpt: result.excerpt,
        printerIp: _diagnosticPrinterIp,
      );
      _record(LastReceipt(DateTime.now(), result.orderNumber, result.excerpt, result.fromImage, null));
      if (resp['ok'] == true) {
        _showBanner('Order #${resp['order_number']} received');
        _poll(); // show it right away instead of waiting for the next poll
      } else {
        _showBanner('Receipt received, but no order number was found');
      }
    } on DisplayRevoked {
      await _clearToken();
    } catch (e) {
      _record(LastReceipt(DateTime.now(), null, '', false, '$e'));
      _showBanner('Receipt could not be processed');
    }
  }

  void _record(LastReceipt r) {
    if (mounted) {
      setState(() => _last = r);
      _bumpPanel();
    }
  }

  void _showBanner(String text) {
    if (!mounted) return;
    _bannerTimer?.cancel();
    setState(() => _banner = text);
    _bannerTimer = Timer(const Duration(seconds: 4), () {
      if (mounted) setState(() => _banner = null);
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _bannerTimer?.cancel();
    _ipTimer?.cancel();
    _pollTimer?.cancel();
    _cancelPrinterRetry();
    _printer.stop();
    _reader.dispose();
    _panelRevision.dispose();
    WakelockPlus.disable();
    super.dispose();
  }

  // ---------- UI ----------

  @override
  Widget build(BuildContext context) {
    Widget body;
    if (!_loaded) {
      body = const Center(child: CircularProgressIndicator());
    } else if (_token == null) {
      body = PairingView(onPair: _pair);
    } else if (_state == null) {
      body = Center(
        child: Text(_offline ? 'Connecting... check the Wi-Fi' : 'Loading...',
            style: const TextStyle(fontSize: 18, color: Colors.black54)),
      );
    } else {
      final now = DateTime.now();
      final fresh = {
        for (final e in _readySeen.entries)
          if (now.difference(e.value) < _freshFor) e.key,
      };
      body = CounterView(
        state: _state!,
        baseUrl: _baseUrl,
        freshReady: fresh,
        offline: _offline,
        onMenu: _openPanel,
      );
    }

    return Scaffold(
      backgroundColor: const Color(0xFFFAF8F5),
      body: Stack(
        children: [
          Positioned.fill(child: SafeArea(child: body)),
          if (_banner != null)
            Positioned(
              top: 12,
              left: 0,
              right: 0,
              child: Center(
                child: Material(
                  color: Colors.black87,
                  borderRadius: BorderRadius.circular(999),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                    child: Text(_banner!, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                  ),
                ),
              ),
            ),
          // Small staff button: printer status and setup details
          Positioned(
            left: 10,
            bottom: 10,
            child: Opacity(
              opacity: _printerError != null ? 0.95 : 0.55,
              child: FloatingActionButton.small(
                heroTag: 'printer',
                backgroundColor: _printerError != null ? Colors.red : Colors.white,
                foregroundColor: _printerError != null ? Colors.white : Colors.black87,
                onPressed: _openPanel,
                tooltip: 'Printer setup',
                child: const Icon(Icons.print),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _openPanel() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) {
        return ValueListenableBuilder<int>(
          valueListenable: _panelRevision,
          builder: (ctx, _, _) {
            final s = _CounterSheetStrings(_isAr);
            final last = _last;
            final displayName = _state?['display_name'];
            final err = _printerError;

            return Directionality(
              textDirection: _isAr ? TextDirection.rtl : TextDirection.ltr,
              child: Padding(
                padding: EdgeInsets.fromLTRB(24, 0, 24, 24 + MediaQuery.of(ctx).viewInsets.bottom),
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              s.printerModeTitle,
                              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
                            ),
                          ),
                          OutlinedButton(
                            onPressed: _toggleLang,
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size(56, 36),
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                            ),
                            child: Text(s.langSwitch, style: const TextStyle(fontWeight: FontWeight.w800)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      if (err != null) ...[
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEF2F2),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: const Color(0xFFFCA5A5)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Icon(Icons.error_outline_rounded, color: Color(0xFFDC2626), size: 22),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Text(
                                      s.friendlyBindError(err),
                                      style: const TextStyle(
                                        color: Color(0xFF991B1B),
                                        fontWeight: FontWeight.w700,
                                        fontSize: 14,
                                        height: 1.45,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                s.retryingNote,
                                style: const TextStyle(color: Color(0xFFB91C1C), fontSize: 12.5),
                              ),
                              const SizedBox(height: 4),
                              Theme(
                                data: Theme.of(ctx).copyWith(dividerColor: Colors.transparent),
                                child: ExpansionTile(
                                  tilePadding: EdgeInsets.zero,
                                  childrenPadding: const EdgeInsets.only(top: 4),
                                  dense: true,
                                  title: Text(
                                    s.detailsLabel,
                                    style: const TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: Color(0xFF7F1D1D),
                                    ),
                                  ),
                                  children: [
                                    Directionality(
                                      textDirection: TextDirection.ltr,
                                      child: Container(
                                        width: double.infinity,
                                        padding: const EdgeInsets.all(8),
                                        decoration: BoxDecoration(
                                          color: Colors.white,
                                          borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: SelectableText(
                                          err.rawError,
                                          style: const TextStyle(
                                            fontFamily: 'monospace',
                                            fontSize: 11.5,
                                            color: Colors.black87,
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
                      ] else ...[
                        Text(s.printerIntro),
                        const SizedBox(height: 12),
                        _infoRow(s.printerTypeLabel, s.printerTypeValue),
                        _infoRow(
                          s.addressLabel,
                          _ip != null ? _fullPrinterAddress : s.notConnectedWifi,
                          ltr: _ip != null,
                        ),
                        _infoRow(s.portLabel, '$_printerPort', ltr: true),
                        const SizedBox(height: 6),
                        Text(
                          s.tipText,
                          style: const TextStyle(color: Colors.black54, fontSize: 13),
                        ),
                      ],
                      const Divider(height: 32),
                      Text(s.lastReceiptTitle, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 6),
                      if (last == null)
                        Text(s.nothingReceivedYet, style: const TextStyle(color: Colors.black54))
                      else ...[
                        Text(
                          last.error != null
                              ? last.error!
                              : last.orderNumber != null
                                  ? 'Order #${last.orderNumber}${last.fromImage ? ' (read from image)' : ''}'
                                  : s.noOrderNumberFound,
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        Text(TimeOfDay.fromDateTime(last.at).format(ctx), style: const TextStyle(color: Colors.black54)),
                        if (last.excerpt.isNotEmpty)
                          Directionality(
                            textDirection: TextDirection.ltr,
                            child: Container(
                              margin: const EdgeInsets.only(top: 8),
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF3F4F6),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                last.excerpt.length > 600 ? '${last.excerpt.substring(0, 600)}...' : last.excerpt,
                                style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                              ),
                            ),
                          ),
                      ],
                      const Divider(height: 32),
                      if (displayName != null) ...[
                        _infoRow(s.displayLabel, '$displayName'),
                        const SizedBox(height: 4),
                      ],
                      _infoRow(s.versionLabel, 'QriousQR Counter $_appVersion', ltr: true),
                      const SizedBox(height: 8),
                      Wrap(spacing: 8, runSpacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [
                        TextButton.icon(
                          onPressed: () async {
                            await _refreshIp();
                            if (!_printer.running) {
                              await _startPrinter();
                            }
                            _poll();
                          },
                          icon: const Icon(Icons.refresh),
                          label: Text(s.refreshBtn),
                        ),
                        if (_token != null)
                          TextButton.icon(
                            onPressed: () => _confirmUnpair(ctx, s),
                            icon: const Icon(Icons.link_off),
                            label: Text(s.unpairBtn),
                          ),
                        TextButton.icon(
                          onPressed: () => _openAdvancedDialog(ctx, s),
                          icon: const Icon(Icons.tune),
                          label: Text(s.advancedBtn),
                        ),
                      ]),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }

  Future<void> _confirmUnpair(BuildContext ctx, _CounterSheetStrings s) async {
    final ok = await showDialog<bool>(
      context: ctx,
      builder: (d) => Directionality(
        textDirection: _isAr ? TextDirection.rtl : TextDirection.ltr,
        child: AlertDialog(
          title: Text(s.unpairConfirmTitle),
          content: Text(s.unpairConfirmBody),
          actions: [
            TextButton(onPressed: () => Navigator.pop(d, false), child: Text(s.cancelBtn)),
            FilledButton(onPressed: () => Navigator.pop(d, true), child: Text(s.unpairBtn)),
          ],
        ),
      ),
    );
    if (ok != true) return;
    if (ctx.mounted) Navigator.pop(ctx);
    await _clearToken();
  }

  Widget _infoRow(String label, String value, {bool ltr = false}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(children: [
          SizedBox(width: 118, child: Text(label, style: const TextStyle(color: Colors.black54))),
          Expanded(
            child: ltr
                ? Directionality(
                    textDirection: TextDirection.ltr,
                    child: SelectableText(
                      value,
                      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, fontFamily: 'monospace'),
                    ),
                  )
                : SelectableText(value, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
          ),
        ]),
      );

  Future<void> _openAdvancedDialog(BuildContext ctx, _CounterSheetStrings s) async {
    final controller = TextEditingController(text: _baseUrl);
    var selectedPort = _printerPort;

    final result = await showDialog<({int port, String baseUrl})>(
      context: ctx,
      builder: (d) => StatefulBuilder(
        builder: (d, setDlgState) => Directionality(
          textDirection: _isAr ? TextDirection.rtl : TextDirection.ltr,
          child: AlertDialog(
            title: Text(s.advancedTitle),
            content: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(s.printerPortField, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<int>(
                    initialValue: selectedPort,
                    decoration: const InputDecoration(
                      border: OutlineInputBorder(),
                      contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    ),
                    items: [
                      for (var p = minPrinterPort; p <= maxPrinterPort; p++)
                        DropdownMenuItem<int>(
                          value: p,
                          child: Text(
                            p == defaultCounterPort ? '$p ${s.defaultPortTag}' : '$p',
                            style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w700),
                          ),
                        ),
                    ],
                    onChanged: (v) {
                      if (v != null) setDlgState(() => selectedPort = v);
                    },
                  ),
                  const SizedBox(height: 16),
                  Text(s.serverAddressField, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  const SizedBox(height: 6),
                  Directionality(
                    textDirection: TextDirection.ltr,
                    child: TextField(
                      controller: controller,
                      keyboardType: TextInputType.url,
                      decoration: const InputDecoration(border: OutlineInputBorder()),
                    ),
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(d, (port: defaultCounterPort, baseUrl: defaultBaseUrl)),
                child: Text(s.resetBtn),
              ),
              TextButton(onPressed: () => Navigator.pop(d, null), child: Text(s.cancelBtn)),
              FilledButton(
                onPressed: () => Navigator.pop(
                  d,
                  (port: selectedPort, baseUrl: controller.text.trim()),
                ),
                child: Text(s.saveBtn),
              ),
            ],
          ),
        ),
      ),
    );

    controller.dispose();
    if (result == null) return;

    final prefs = await SharedPreferences.getInstance();
    if (result.baseUrl.isNotEmpty) {
      final cleanUrl = result.baseUrl.replaceAll(RegExp(r'/+$'), '');
      await prefs.setString('base_url', cleanUrl);
      if (mounted) setState(() => _baseUrl = cleanUrl);
    }

    if (result.port != _printerPort || !_printer.running) {
      await _changePrinterPort(result.port);
    }
  }
}
