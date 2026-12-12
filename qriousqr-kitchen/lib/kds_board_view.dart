import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'kds_strings.dart';

/// Dark kitchen theme tokens matching web `/kds` (KdsDisplay.css).
class KdsColors {
  static const bg = Color(0xFF101319);
  static const surface = Color(0xFF1B202A);
  static const surface2 = Color(0xFF262C39);
  static const surface3 = Color(0xFF323949);
  static const border = Color(0xFF343C4B);
  static const borderStrong = Color(0xFF4B5569);
  static const text = Color(0xFFFAFAFA);
  static const textMuted = Color(0xFFA7B1BE);
  static const textSoft = Color(0xFF818D9D);
  static const defaultAccent = Color(0xFFF97316);
  static const warn = Color(0xFFF59E0B);
  static const warnSoft = Color(0x24F59E0B);
  static const late = Color(0xFFEF4444);
  static const lateSoft = Color(0x29EF4444);
  static const ready = Color(0xFF22B573);
  static const readySoft = Color(0x2922B573);
  static const preparing = Color(0xFF2EA5F0);
  static const preparingSoft = Color(0x292EA5F0);
}

Color parseAccentColor(String? hex) {
  if (hex == null || hex.trim().isEmpty) return KdsColors.defaultAccent;
  final clean = hex.trim().replaceFirst('#', '');
  if (clean.length == 6) {
    final val = int.tryParse('FF$clean', radix: 16);
    if (val != null) return Color(val);
  }
  return KdsColors.defaultAccent;
}

String formatDuration(Duration d) {
  final totalSec = d.inSeconds < 0 ? 0 : d.inSeconds;
  final hrs = totalSec ~/ 3600;
  final mins = (totalSec % 3600) ~/ 60;
  final secs = totalSec % 60;
  if (hrs >= 1) {
    return '$hrs:${mins.toString().padLeft(2, '0')}';
  }
  return '${mins.toString().padLeft(2, '0')}:${secs.toString().padLeft(2, '0')}';
}

String formatClock(DateTime dt) {
  final h = dt.hour.toString().padLeft(2, '0');
  final m = dt.minute.toString().padLeft(2, '0');
  final s = dt.second.toString().padLeft(2, '0');
  return '$h:$m:$s';
}

class LastTicketStatus {
  final DateTime receivedAt;
  final String? orderNumber;
  final bool noNumberWarning;
  final String excerpt;

  LastTicketStatus({
    required this.receivedAt,
    required this.orderNumber,
    required this.noNumberWarning,
    required this.excerpt,
  });
}

/// 6-digit KDS pairing screen.
class KdsPairingScreen extends StatefulWidget {
  final bool isAr;
  final String? revokedNotice;
  final VoidCallback onToggleLang;
  final Future<String?> Function(String code) onSubmitCode;

  const KdsPairingScreen({
    super.key,
    required this.isAr,
    required this.revokedNotice,
    required this.onToggleLang,
    required this.onSubmitCode,
  });

  @override
  State<KdsPairingScreen> createState() => _KdsPairingScreenState();
}

class _KdsPairingScreenState extends State<KdsPairingScreen> {
  final _ctrl = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final code = _ctrl.text.trim();
    if (code.length != 6 || _busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final err = await widget.onSubmitCode(code);
    if (!mounted) return;
    setState(() {
      _busy = false;
      _error = err;
      if (err != null) _ctrl.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    final s = KdsStrings(widget.isAr);
    return Scaffold(
      backgroundColor: KdsColors.bg,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 460),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 34),
                    decoration: BoxDecoration(
                      color: KdsColors.surface,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: KdsColors.border),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x6B000000),
                          blurRadius: 32,
                          offset: Offset(0, 12),
                        ),
                      ],
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(16),
                          child: Image.asset(
                            'assets/images/qriousqr_logo.png',
                            width: 72,
                            height: 72,
                            fit: BoxFit.cover,
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          s.pairTitle,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: KdsColors.text,
                            fontSize: 24,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          s.pairDesc,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: KdsColors.textMuted,
                            fontSize: 14,
                            height: 1.5,
                          ),
                        ),
                        if (widget.revokedNotice != null && widget.revokedNotice!.isNotEmpty) ...[
                          const SizedBox(height: 16),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: KdsColors.warnSoft,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: KdsColors.warn),
                            ),
                            child: Text(
                              widget.revokedNotice!,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                color: KdsColors.warn,
                                fontWeight: FontWeight.w700,
                                fontSize: 13.5,
                              ),
                            ),
                          ),
                        ],
                        const SizedBox(height: 22),
                        Directionality(
                          textDirection: TextDirection.ltr,
                          child: TextField(
                            controller: _ctrl,
                            autofocus: false,
                            keyboardType: TextInputType.number,
                            maxLength: 6,
                            textAlign: TextAlign.center,
                            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                            style: const TextStyle(
                              color: KdsColors.text,
                              fontSize: 34,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 12,
                              fontFamily: 'monospace',
                            ),
                            decoration: InputDecoration(
                              counterText: '',
                              hintText: '000000',
                              hintStyle: const TextStyle(
                                color: KdsColors.textSoft,
                                fontSize: 34,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 12,
                                fontFamily: 'monospace',
                              ),
                              filled: true,
                              fillColor: KdsColors.bg,
                              contentPadding: const EdgeInsets.symmetric(vertical: 16, horizontal: 12),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: KdsColors.borderStrong, width: 2),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: KdsColors.borderStrong, width: 2),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: KdsColors.defaultAccent, width: 2),
                              ),
                            ),
                            onChanged: (_) => setState(() => _error = null),
                            onSubmitted: (_) => _submit(),
                          ),
                        ),
                        if (_error != null) ...[
                          const SizedBox(height: 14),
                          Text(
                            _error!,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              color: KdsColors.late,
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                        const SizedBox(height: 18),
                        SizedBox(
                          width: double.infinity,
                          height: 56,
                          child: ElevatedButton(
                            onPressed: (_busy || _ctrl.text.trim().length != 6) ? null : _submit,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: KdsColors.defaultAccent,
                              disabledBackgroundColor: KdsColors.defaultAccent.withValues(alpha: 0.35),
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900),
                            ),
                            child: Text(_busy ? s.pairing : s.pairButton),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                OutlinedButton(
                  onPressed: widget.onToggleLang,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: KdsColors.text,
                    backgroundColor: KdsColors.surface2,
                    side: const BorderSide(color: KdsColors.border),
                    minimumSize: const Size(84, 44),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: Text(s.langSwitch, style: const TextStyle(fontWeight: FontWeight.w800)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Main 3-lane Kitchen Display board + printer status strip.
class KdsBoardView extends StatelessWidget {
  final bool isAr;
  final Map<String, dynamic> state;
  final DateTime serverNow;
  final bool offline;
  final String? busyOrderId;
  final Set<String> flashingOrderIds;
  final bool soundEnabled;
  final String? printerIp;
  final int printerPort;
  final bool printerRunning;
  final String? printerErrorMessage;
  final LastTicketStatus? lastTicket;
  final int queuedTicketCount;
  final Map<String, Uint8List> ticketImages;
  final Set<String> loadingTicketImages;
  final void Function(String ticketId) onEnsureTicketImage;
  final void Function(Map<String, dynamic> order, String nextStatus) onOrderAction;
  final VoidCallback onToggleSound;
  final VoidCallback onToggleLang;
  final VoidCallback onOpenSettings;
  final String? toastMessage;
  final bool toastIsError;

  const KdsBoardView({
    super.key,
    required this.isAr,
    required this.state,
    required this.serverNow,
    required this.offline,
    required this.busyOrderId,
    required this.flashingOrderIds,
    required this.soundEnabled,
    required this.printerIp,
    required this.printerPort,
    required this.printerRunning,
    required this.printerErrorMessage,
    required this.lastTicket,
    required this.queuedTicketCount,
    required this.ticketImages,
    required this.loadingTicketImages,
    required this.onEnsureTicketImage,
    required this.onOrderAction,
    required this.onToggleSound,
    required this.onToggleLang,
    required this.onOpenSettings,
    required this.toastMessage,
    required this.toastIsError,
  });

  DateTime _parseDate(dynamic v) {
    if (v is String && v.isNotEmpty) {
      return DateTime.tryParse(v)?.toLocal() ?? serverNow;
    }
    return serverNow;
  }

  @override
  Widget build(BuildContext context) {
    final s = KdsStrings(isAr);
    final company = (state['company'] as Map?)?.cast<String, dynamic>();
    final branch = (state['branch'] as Map?)?.cast<String, dynamic>();
    final settings = (state['settings'] as Map?)?.cast<String, dynamic>() ?? const {};
    final accent = parseAccentColor(company?['primary_color'] as String?);

    final companyName = isAr
        ? ((company?['name_ar'] as String?)?.trim().isNotEmpty == true
            ? company!['name_ar'] as String
            : (company?['name_en'] as String? ?? 'QriousQR'))
        : ((company?['name_en'] as String?)?.trim().isNotEmpty == true
            ? company!['name_en'] as String
            : (company?['name_ar'] as String? ?? 'QriousQR'));

    final branchName = branch == null
        ? s.allBranches
        : (isAr
            ? ((branch['name_ar'] as String?)?.trim().isNotEmpty == true
                ? branch['name_ar'] as String
                : (branch['name_en'] as String? ?? s.allBranches))
            : ((branch['name_en'] as String?)?.trim().isNotEmpty == true
                ? branch['name_en'] as String
                : (branch['name_ar'] as String? ?? s.allBranches)));

    final displayName = (state['display_name'] as String?) ?? 'Kitchen';
    final logoUrl = company?['logo_url'] as String?;

    final rawOrders = (state['orders'] as List?) ?? const [];
    final allOrders = rawOrders
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();

    int byCreated(Map<String, dynamic> a, Map<String, dynamic> b) =>
        _parseDate(a['created_at']).compareTo(_parseDate(b['created_at']));
    int byReadyDesc(Map<String, dynamic> a, Map<String, dynamic> b) =>
        _parseDate(b['ready_at'] ?? b['created_at'])
            .compareTo(_parseDate(a['ready_at'] ?? a['created_at']));

    final newOrders = allOrders.where((o) => o['status'] == 'pending').toList()..sort(byCreated);
    final preparingOrders = allOrders.where((o) => o['status'] == 'preparing').toList()..sort(byCreated);
    final readyOrders = allOrders.where((o) => o['status'] == 'ready').toList()..sort(byReadyDesc);

    final warnMinutes = (settings['warn_minutes'] as num?)?.toDouble() ?? 8.0;
    final lateMinutes = (settings['late_minutes'] as num?)?.toDouble() ?? 15.0;

    return Scaffold(
      backgroundColor: KdsColors.bg,
      body: SafeArea(
        child: Stack(
          children: [
            Column(
              children: [
                // Header
                _KdsHeader(
                  s: s,
                  accent: accent,
                  companyName: companyName,
                  displayMeta: '$displayName - $branchName',
                  logoUrl: logoUrl,
                  newCount: newOrders.length,
                  preparingCount: preparingOrders.length,
                  readyCount: readyOrders.length,
                  clockText: formatClock(serverNow),
                  soundEnabled: soundEnabled,
                  onToggleSound: onToggleSound,
                  onToggleLang: onToggleLang,
                  onOpenSettings: onOpenSettings,
                ),

                // Offline banner
                if (offline)
                  Container(
                    width: double.infinity,
                    color: KdsColors.late,
                    padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 16),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.wifi_off_rounded, color: Colors.white, size: 20),
                        const SizedBox(width: 8),
                        Text(
                          s.offlineBanner,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        if (queuedTicketCount > 0) ...[
                          const SizedBox(width: 12),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(
                              color: Colors.black26,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              s.queuedBadge(queuedTicketCount),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),

                // 3-Lane Board (landscape 3 columns; portrait scrollable vertically)
                Expanded(
                  child: LayoutBuilder(
                    builder: (context, constraints) {
                      final isWide = constraints.maxWidth >= 680;
                      final newLane = _KdsLane(
                        title: s.laneNew,
                        count: newOrders.length,
                        emptyText: s.emptyNew,
                        accentColor: accent,
                        orders: newOrders,
                        scrollable: isWide,
                        cardBuilder: (order) => _KdsOrderCard(
                          order: order,
                          s: s,
                          isAr: isAr,
                          accent: accent,
                          serverNow: serverNow,
                          warnMinutes: warnMinutes,
                          lateMinutes: lateMinutes,
                          isFlashing: flashingOrderIds.contains(order['id']),
                          offline: offline,
                          isBusy: busyOrderId == order['id'],
                          ticketImages: ticketImages,
                          loadingTicketImages: loadingTicketImages,
                          onEnsureTicketImage: onEnsureTicketImage,
                          onAction: (next) => onOrderAction(order, next),
                        ),
                      );
                      final preparingLane = _KdsLane(
                        title: s.lanePreparing,
                        count: preparingOrders.length,
                        emptyText: s.emptyPreparing,
                        accentColor: KdsColors.preparing,
                        orders: preparingOrders,
                        scrollable: isWide,
                        cardBuilder: (order) => _KdsOrderCard(
                          order: order,
                          s: s,
                          isAr: isAr,
                          accent: accent,
                          serverNow: serverNow,
                          warnMinutes: warnMinutes,
                          lateMinutes: lateMinutes,
                          isFlashing: flashingOrderIds.contains(order['id']),
                          offline: offline,
                          isBusy: busyOrderId == order['id'],
                          ticketImages: ticketImages,
                          loadingTicketImages: loadingTicketImages,
                          onEnsureTicketImage: onEnsureTicketImage,
                          onAction: (next) => onOrderAction(order, next),
                        ),
                      );
                      final readyLane = _KdsLane(
                        title: s.laneReady,
                        count: readyOrders.length,
                        emptyText: s.emptyReady,
                        accentColor: KdsColors.ready,
                        orders: readyOrders,
                        scrollable: isWide,
                        cardBuilder: (order) => _KdsOrderCard(
                          order: order,
                          s: s,
                          isAr: isAr,
                          accent: accent,
                          serverNow: serverNow,
                          warnMinutes: warnMinutes,
                          lateMinutes: lateMinutes,
                          isFlashing: false,
                          offline: offline,
                          isBusy: busyOrderId == order['id'],
                          ticketImages: ticketImages,
                          loadingTicketImages: loadingTicketImages,
                          onEnsureTicketImage: onEnsureTicketImage,
                          onAction: (next) => onOrderAction(order, next),
                        ),
                      );

                      if (isWide) {
                        return Padding(
                          padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Expanded(flex: 125, child: newLane),
                              const SizedBox(width: 10),
                              Expanded(flex: 125, child: preparingLane),
                              const SizedBox(width: 10),
                              Expanded(flex: 85, child: readyLane),
                            ],
                          ),
                        );
                      }

                      return SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
                        child: Column(
                          children: [
                            newLane,
                            const SizedBox(height: 12),
                            preparingLane,
                            const SizedBox(height: 12),
                            readyLane,
                          ],
                        ),
                      );
                    },
                  ),
                ),

                // Printer status strip
                _PrinterStatusStrip(
                  s: s,
                  printerIp: printerIp,
                  printerPort: printerPort,
                  printerRunning: printerRunning,
                  printerErrorMessage: printerErrorMessage,
                  lastTicket: lastTicket,
                  queuedCount: queuedTicketCount,
                  onTapError: onOpenSettings,
                ),
              ],
            ),

            // Toast notification
            if (toastMessage != null && toastMessage!.isNotEmpty)
              Positioned(
                left: 16,
                right: 16,
                bottom: 54,
                child: IgnorePointer(
                  child: Center(
                    child: Container(
                      constraints: const BoxConstraints(maxWidth: 560),
                      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                      decoration: BoxDecoration(
                        color: toastIsError ? KdsColors.late : KdsColors.surface2,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: toastIsError ? KdsColors.late : accent,
                          width: 1.5,
                        ),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x88000000),
                            blurRadius: 18,
                            offset: Offset(0, 6),
                          ),
                        ],
                      ),
                      child: Text(
                        toastMessage!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _KdsHeader extends StatelessWidget {
  final KdsStrings s;
  final Color accent;
  final String companyName;
  final String displayMeta;
  final String? logoUrl;
  final int newCount;
  final int preparingCount;
  final int readyCount;
  final String clockText;
  final bool soundEnabled;
  final VoidCallback onToggleSound;
  final VoidCallback onToggleLang;
  final VoidCallback onOpenSettings;

  const _KdsHeader({
    required this.s,
    required this.accent,
    required this.companyName,
    required this.displayMeta,
    required this.logoUrl,
    required this.newCount,
    required this.preparingCount,
    required this.readyCount,
    required this.clockText,
    required this.soundEnabled,
    required this.onToggleSound,
    required this.onToggleLang,
    required this.onOpenSettings,
  });

  @override
  Widget build(BuildContext context) {
    final compact = MediaQuery.of(context).size.width < 760;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: const BoxDecoration(
        color: KdsColors.surface,
        border: Border(bottom: BorderSide(color: KdsColors.border)),
      ),
      child: Row(
        children: [
          // Brand
          if (logoUrl != null && logoUrl!.isNotEmpty)
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: Image.network(
                logoUrl!,
                width: 38,
                height: 38,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => _LogoFallback(accent: accent, name: companyName),
              ),
            )
          else
            _LogoFallback(accent: accent, name: companyName),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  companyName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: KdsColors.text,
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                Text(
                  displayMeta,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: KdsColors.textMuted,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),

          if (!compact) ...[
            _CountPill(label: s.laneNew, count: newCount, color: accent),
            const SizedBox(width: 6),
            _CountPill(label: s.lanePreparing, count: preparingCount, color: KdsColors.preparing),
            const SizedBox(width: 6),
            _CountPill(label: s.laneReady, count: readyCount, color: KdsColors.ready),
            const SizedBox(width: 10),
          ],

          // Live clock
          Directionality(
            textDirection: TextDirection.ltr,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: KdsColors.bg,
                borderRadius: BorderRadius.circular(9),
                border: Border.all(color: KdsColors.border),
              ),
              child: Text(
                clockText,
                style: const TextStyle(
                  color: KdsColors.text,
                  fontFamily: 'monospace',
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ),
          ),
          const SizedBox(width: 6),

          // Sound toggle
          _HeaderBtn(
            onTap: onToggleSound,
            active: soundEnabled,
            accent: accent,
            tooltip: soundEnabled ? s.soundOn : s.soundOff,
            child: Icon(
              soundEnabled ? Icons.volume_up_rounded : Icons.volume_off_rounded,
              size: 20,
              color: KdsColors.text,
            ),
          ),
          const SizedBox(width: 6),

          // Lang toggle
          _HeaderBtn(
            onTap: onToggleLang,
            active: false,
            accent: accent,
            tooltip: s.languageLabel,
            child: Text(
              s.langSwitch,
              style: const TextStyle(
                color: KdsColors.text,
                fontSize: 13.5,
                fontWeight: FontWeight.w900,
              ),
            ),
          ),
          const SizedBox(width: 6),

          // Settings gear
          _HeaderBtn(
            onTap: onOpenSettings,
            active: false,
            accent: accent,
            tooltip: s.settingsTitle,
            child: const Icon(Icons.settings_rounded, size: 20, color: KdsColors.text),
          ),
        ],
      ),
    );
  }
}

class _LogoFallback extends StatelessWidget {
  final Color accent;
  final String name;
  const _LogoFallback({required this.accent, required this.name});

  @override
  Widget build(BuildContext context) {
    final letter = name.isNotEmpty ? name.substring(0, 1).toUpperCase() : 'Q';
    return Container(
      width: 38,
      height: 38,
      decoration: BoxDecoration(
        color: accent,
        borderRadius: BorderRadius.circular(10),
      ),
      alignment: Alignment.center,
      child: Text(
        letter,
        style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w900),
      ),
    );
  }
}

class _CountPill extends StatelessWidget {
  final String label;
  final int count;
  final Color color;
  const _CountPill({required this.label, required this.count, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: KdsColors.surface2,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            style: TextStyle(color: color, fontSize: 12.5, fontWeight: FontWeight.w800),
          ),
          const SizedBox(width: 6),
          Text(
            '$count',
            style: const TextStyle(
              color: KdsColors.text,
              fontFamily: 'monospace',
              fontSize: 14,
              fontWeight: FontWeight.w900,
            ),
          ),
        ],
      ),
    );
  }
}

class _HeaderBtn extends StatelessWidget {
  final VoidCallback onTap;
  final bool active;
  final Color accent;
  final String tooltip;
  final Widget child;

  const _HeaderBtn({
    required this.onTap,
    required this.active,
    required this.accent,
    required this.tooltip,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          constraints: const BoxConstraints(minWidth: 42, minHeight: 40),
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: active ? accent.withValues(alpha: 0.22) : KdsColors.surface2,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: active ? accent : KdsColors.border),
          ),
          alignment: Alignment.center,
          child: child,
        ),
      ),
    );
  }
}

class _KdsLane extends StatelessWidget {
  final String title;
  final int count;
  final String emptyText;
  final Color accentColor;
  final List<Map<String, dynamic>> orders;
  final bool scrollable;
  final Widget Function(Map<String, dynamic> order) cardBuilder;

  const _KdsLane({
    required this.title,
    required this.count,
    required this.emptyText,
    required this.accentColor,
    required this.orders,
    required this.scrollable,
    required this.cardBuilder,
  });

  @override
  Widget build(BuildContext context) {
    final content = orders.isEmpty
        ? Padding(
            padding: const EdgeInsets.symmetric(vertical: 34, horizontal: 12),
            child: Text(
              emptyText,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: KdsColors.textSoft,
                fontSize: 15,
                fontWeight: FontWeight.w700,
              ),
            ),
          )
        : Column(
            children: [
              for (var i = 0; i < orders.length; i++) ...[
                if (i > 0) const SizedBox(height: 10),
                cardBuilder(orders[i]),
              ],
            ],
          );

    return Container(
      decoration: BoxDecoration(
        color: KdsColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: KdsColors.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        mainAxisSize: scrollable ? MainAxisSize.max : MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: KdsColors.surface2,
              border: Border(bottom: BorderSide(color: accentColor, width: 2.5)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: KdsColors.text,
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                Container(
                  constraints: const BoxConstraints(minWidth: 32, minHeight: 30),
                  padding: const EdgeInsets.symmetric(horizontal: 9),
                  decoration: BoxDecoration(
                    color: KdsColors.bg,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    '$count',
                    style: const TextStyle(
                      color: KdsColors.text,
                      fontFamily: 'monospace',
                      fontSize: 16,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
              ],
            ),
          ),
          if (scrollable)
            Expanded(
              child: ListView(
                padding: const EdgeInsets.all(10),
                children: [content],
              ),
            )
          else
            Padding(
              padding: const EdgeInsets.all(10),
              child: content,
            ),
        ],
      ),
    );
  }
}

class _KdsOrderCard extends StatefulWidget {
  final Map<String, dynamic> order;
  final KdsStrings s;
  final bool isAr;
  final Color accent;
  final DateTime serverNow;
  final double warnMinutes;
  final double lateMinutes;
  final bool isFlashing;
  final bool offline;
  final bool isBusy;
  final Map<String, Uint8List> ticketImages;
  final Set<String> loadingTicketImages;
  final void Function(String ticketId) onEnsureTicketImage;
  final void Function(String nextStatus) onAction;

  const _KdsOrderCard({
    required this.order,
    required this.s,
    required this.isAr,
    required this.accent,
    required this.serverNow,
    required this.warnMinutes,
    required this.lateMinutes,
    required this.isFlashing,
    required this.offline,
    required this.isBusy,
    required this.ticketImages,
    required this.loadingTicketImages,
    required this.onEnsureTicketImage,
    required this.onAction,
  });

  @override
  State<_KdsOrderCard> createState() => _KdsOrderCardState();
}

class _KdsOrderCardState extends State<_KdsOrderCard> {
  bool _showTextInstead = false;

  @override
  void initState() {
    super.initState();
    _triggerImageLoads();
  }

  @override
  void didUpdateWidget(covariant _KdsOrderCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    _triggerImageLoads();
  }

  List<Map<String, dynamic>> get _imageTickets {
    final raw = widget.order['tickets'];
    if (raw is! List) return const [];
    return raw
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .where((t) => t['has_image'] == true && (t['id'] as String?)?.isNotEmpty == true)
        .toList();
  }

  void _triggerImageLoads() {
    for (final t in _imageTickets) {
      final id = t['id'] as String;
      if (!widget.ticketImages.containsKey(id) && !widget.loadingTicketImages.contains(id)) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) widget.onEnsureTicketImage(id);
        });
      }
    }
  }

  void _openZoomDialog(Uint8List bytes, String orderNumber) {
    showDialog<void>(
      context: context,
      barrierColor: Colors.black87,
      builder: (ctx) => Dialog.fullscreen(
        backgroundColor: Colors.black,
        child: Stack(
          children: [
            Center(
              child: InteractiveViewer(
                minScale: 0.7,
                maxScale: 5.0,
                child: Container(
                  color: Colors.white,
                  padding: const EdgeInsets.all(8),
                  child: Image.memory(bytes, fit: BoxFit.contain),
                ),
              ),
            ),
            Positioned(
              top: 16,
              right: 16,
              left: 16,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    decoration: BoxDecoration(
                      color: Colors.black87,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: KdsColors.borderStrong),
                    ),
                    child: Text(
                      '#$orderNumber',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                  ElevatedButton.icon(
                    onPressed: () => Navigator.of(ctx).pop(),
                    icon: const Icon(Icons.close_rounded),
                    label: Text(widget.s.close),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: KdsColors.surface2,
                      foregroundColor: Colors.white,
                      minimumSize: const Size(96, 46),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final o = widget.order;
    final s = widget.s;
    final status = (o['status'] as String?) ?? 'pending';
    final orderNumber = '${o['order_number'] ?? ''}';
    final createdAt = DateTime.tryParse('${o['created_at'] ?? ''}')?.toLocal() ?? widget.serverNow;
    final elapsed = widget.serverNow.difference(createdAt);
    final elapsedMins = elapsed.inSeconds / 60.0;

    final readyAt = DateTime.tryParse('${o['ready_at'] ?? ''}')?.toLocal();
    final readyElapsed = readyAt != null ? widget.serverNow.difference(readyAt) : Duration.zero;

    Color borderColor = KdsColors.borderStrong;
    Color cardBg = KdsColors.bg;
    Color timerBg = KdsColors.surface2;
    Color timerFg = KdsColors.text;

    if (status == 'ready') {
      borderColor = KdsColors.ready;
      timerBg = KdsColors.readySoft;
      timerFg = KdsColors.ready;
    } else if (elapsedMins >= widget.lateMinutes) {
      borderColor = KdsColors.late;
      cardBg = const Color(0xFF1F1216);
      timerBg = KdsColors.late;
      timerFg = Colors.white;
    } else if (elapsedMins >= widget.warnMinutes) {
      borderColor = KdsColors.warn;
      cardBg = const Color(0xFF1E1910);
      timerBg = KdsColors.warn;
      timerFg = Colors.black;
    }

    if (widget.isFlashing) {
      cardBg = Color.alphaBlend(widget.accent.withValues(alpha: 0.22), cardBg);
      borderColor = widget.accent;
    }

    final noteText = ((o['note'] ?? o['operator_note']) as String?)?.trim() ?? '';
    final rawItems = o['items'];
    final structuredItems = rawItems is List && rawItems.isNotEmpty
        ? rawItems.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
        : null;
    final itemsText = (o['items_text'] as String?)?.trim() ?? '';
    final imageTickets = _imageTickets;
    final hasPictures = imageTickets.isNotEmpty;
    final hasBothPicAndText = structuredItems == null && hasPictures && itemsText.isNotEmpty;

    final source = o['source'] as String?;
    Color sourceColor = KdsColors.textMuted;
    if (source == 'pos') sourceColor = KdsColors.preparing;
    if (source == 'printer') sourceColor = widget.accent;
    if (source == 'self') sourceColor = KdsColors.ready;

    return AnimatedContainer(
      duration: const Duration(milliseconds: 250),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: cardBg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: borderColor, width: 2.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Top row: Big Order Number + Source Chip + Timer
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Directionality(
                  textDirection: TextDirection.ltr,
                  child: Text(
                    '#$orderNumber',
                    style: const TextStyle(
                      color: KdsColors.text,
                      fontSize: 38,
                      height: 1.0,
                      fontWeight: FontWeight.w900,
                      letterSpacing: -0.5,
                    ),
                  ),
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: sourceColor.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: sourceColor.withValues(alpha: 0.65)),
                    ),
                    child: Text(
                      s.sourceLabel(source),
                      style: TextStyle(
                        color: sourceColor,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const SizedBox(height: 5),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: timerBg,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      status == 'ready'
                          ? s.readyFor(formatDuration(readyElapsed))
                          : formatDuration(elapsed),
                      style: TextStyle(
                        color: timerFg,
                        fontFamily: 'monospace',
                        fontSize: 13.5,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),

          if (noteText.isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
              decoration: BoxDecoration(
                color: KdsColors.warnSoft,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: KdsColors.warn.withValues(alpha: 0.7)),
              ),
              child: Text(
                noteText,
                style: const TextStyle(
                  color: KdsColors.warn,
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],

          const SizedBox(height: 10),

          // Card body: structured items -> else ticket pictures (with optional Text toggle) -> else items_text -> else No item details
          if (structuredItems != null)
            _StructuredItemsBody(items: structuredItems, isAr: widget.isAr)
          else if (hasPictures && !_showTextInstead)
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (hasBothPicAndText)
                  Align(
                    alignment: AlignmentDirectional.centerEnd,
                    child: TextButton.icon(
                      onPressed: () => setState(() => _showTextInstead = true),
                      icon: const Icon(Icons.notes_rounded, size: 16),
                      label: Text(s.showText),
                      style: TextButton.styleFrom(
                        foregroundColor: KdsColors.textMuted,
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        minimumSize: const Size(0, 32),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                    ),
                  ),
                for (final t in imageTickets) ...[
                  _TicketImagePreview(
                    ticketId: t['id'] as String,
                    bytes: widget.ticketImages[t['id'] as String],
                    s: s,
                    onTap: (bytes) => _openZoomDialog(bytes, orderNumber),
                  ),
                  const SizedBox(height: 6),
                ],
              ],
            )
          else if (itemsText.isNotEmpty)
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (hasBothPicAndText)
                  Align(
                    alignment: AlignmentDirectional.centerEnd,
                    child: TextButton.icon(
                      onPressed: () => setState(() => _showTextInstead = false),
                      icon: const Icon(Icons.image_rounded, size: 16),
                      label: Text(s.showPicture),
                      style: TextButton.styleFrom(
                        foregroundColor: KdsColors.textMuted,
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        minimumSize: const Size(0, 32),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                    ),
                  ),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: KdsColors.surface,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: KdsColors.border),
                  ),
                  child: Text(
                    itemsText,
                    style: const TextStyle(
                      color: KdsColors.text,
                      fontFamily: 'monospace',
                      fontSize: 14,
                      height: 1.45,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            )
          else
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Text(
                s.noItems,
                style: const TextStyle(
                  color: KdsColors.textSoft,
                  fontSize: 14,
                  fontStyle: FontStyle.italic,
                ),
              ),
            ),

          const SizedBox(height: 12),

          // Action buttons (large >= 52px kitchen touch targets)
          if (status == 'pending') ...[
            _ActionButton(
              label: s.btnStart,
              bg: widget.accent,
              fg: Colors.white,
              disabled: widget.offline || widget.isBusy,
              onPressed: () => widget.onAction('preparing'),
            ),
            const SizedBox(height: 6),
            _ActionButton(
              label: s.btnReady,
              bg: KdsColors.surface2,
              fg: KdsColors.text,
              borderColor: KdsColors.borderStrong,
              height: 44,
              disabled: widget.offline || widget.isBusy,
              onPressed: () => widget.onAction('ready'),
            ),
          ] else if (status == 'preparing') ...[
            _ActionButton(
              label: s.btnReady,
              bg: KdsColors.ready,
              fg: Colors.white,
              disabled: widget.offline || widget.isBusy,
              onPressed: () => widget.onAction('ready'),
            ),
            const SizedBox(height: 6),
            _ActionButton(
              label: s.btnUndo,
              bg: KdsColors.surface2,
              fg: KdsColors.text,
              borderColor: KdsColors.borderStrong,
              height: 44,
              disabled: widget.offline || widget.isBusy,
              onPressed: () => widget.onAction('pending'),
            ),
          ] else if (status == 'ready') ...[
            _ActionButton(
              label: s.btnRecall,
              bg: KdsColors.surface2,
              fg: KdsColors.warn,
              borderColor: KdsColors.warn,
              disabled: widget.offline || widget.isBusy,
              onPressed: () => widget.onAction('preparing'),
            ),
          ],
        ],
      ),
    );
  }
}

class _StructuredItemsBody extends StatelessWidget {
  final List<Map<String, dynamic>> items;
  final bool isAr;

  const _StructuredItemsBody({required this.items, required this.isAr});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: KdsColors.surface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: KdsColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (var i = 0; i < items.length; i++) ...[
            if (i > 0) const Divider(color: KdsColors.border, height: 12),
            _buildItem(items[i]),
          ],
        ],
      ),
    );
  }

  Widget _buildItem(Map<String, dynamic> item) {
    final qty = item['qty'] ?? item['quantity'] ?? 1;
    final name = isAr
        ? ((item['name_ar'] as String?)?.trim().isNotEmpty == true
            ? item['name_ar'] as String
            : (item['name'] as String? ?? ''))
        : ((item['name'] as String?)?.trim().isNotEmpty == true
            ? item['name'] as String
            : (item['name_ar'] as String? ?? ''));
    final mods = item['modifiers'] is List
        ? (item['modifiers'] as List).where((m) => m != null && '$m'.trim().isNotEmpty).toList()
        : const [];
    final itemNote = (item['note'] as String?)?.trim() ?? '';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '$qty x ',
              style: const TextStyle(
                color: KdsColors.warn,
                fontSize: 16,
                fontWeight: FontWeight.w900,
              ),
            ),
            Expanded(
              child: Text(
                name,
                style: const TextStyle(
                  color: KdsColors.text,
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
        for (final m in mods)
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 22, top: 2),
            child: Text(
              '+ $m',
              style: const TextStyle(
                color: KdsColors.textMuted,
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        if (itemNote.isNotEmpty)
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 22, top: 2),
            child: Text(
              itemNote,
              style: const TextStyle(
                color: KdsColors.warn,
                fontSize: 13,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
      ],
    );
  }
}

class _TicketImagePreview extends StatelessWidget {
  final String ticketId;
  final Uint8List? bytes;
  final KdsStrings s;
  final void Function(Uint8List bytes) onTap;

  const _TicketImagePreview({
    required this.ticketId,
    required this.bytes,
    required this.s,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    if (bytes == null) {
      return Container(
        height: 84,
        decoration: BoxDecoration(
          color: KdsColors.surface,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: KdsColors.border),
        ),
        alignment: Alignment.center,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(strokeWidth: 2, color: KdsColors.textMuted),
            ),
            const SizedBox(width: 8),
            Text(
              s.loadingTicketImage,
              style: const TextStyle(color: KdsColors.textMuted, fontSize: 13),
            ),
          ],
        ),
      );
    }

    return InkWell(
      onTap: () => onTap(bytes!),
      borderRadius: BorderRadius.circular(10),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: KdsColors.borderStrong),
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          children: [
            ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 240),
              child: Image.memory(
                bytes!,
                width: double.infinity,
                fit: BoxFit.contain,
                alignment: Alignment.topCenter,
              ),
            ),
            Positioned(
              bottom: 6,
              right: 6,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xCC101319),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.zoom_in_rounded, color: Colors.white, size: 14),
                    const SizedBox(width: 4),
                    Text(
                      s.tapToZoom,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  final String label;
  final Color bg;
  final Color fg;
  final Color? borderColor;
  final double height;
  final bool disabled;
  final VoidCallback onPressed;

  const _ActionButton({
    required this.label,
    required this.bg,
    required this.fg,
    this.borderColor,
    this.height = 54,
    required this.disabled,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: height,
      child: ElevatedButton(
        onPressed: disabled ? null : onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: bg,
          disabledBackgroundColor: bg.withValues(alpha: 0.35),
          foregroundColor: fg,
          disabledForegroundColor: fg.withValues(alpha: 0.45),
          elevation: 0,
          side: borderColor != null ? BorderSide(color: borderColor!, width: 1.5) : null,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900),
        ),
        child: Text(label),
      ),
    );
  }
}

class _PrinterStatusStrip extends StatelessWidget {
  final KdsStrings s;
  final String? printerIp;
  final int printerPort;
  final bool printerRunning;
  final String? printerErrorMessage;
  final LastTicketStatus? lastTicket;
  final int queuedCount;
  final VoidCallback onTapError;

  const _PrinterStatusStrip({
    required this.s,
    required this.printerIp,
    required this.printerPort,
    required this.printerRunning,
    required this.printerErrorMessage,
    required this.lastTicket,
    required this.queuedCount,
    required this.onTapError,
  });

  @override
  Widget build(BuildContext context) {
    final hasBindError = printerErrorMessage != null && printerErrorMessage!.isNotEmpty;
    final hasWarning = lastTicket?.noNumberWarning == true;
    final statusText = hasBindError
        ? printerErrorMessage!
        : (printerRunning && printerIp != null
            ? s.printerOnBanner(printerIp!, printerPort)
            : s.printerNoWifi(printerPort));

    return InkWell(
      onTap: hasBindError ? onTapError : null,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
        decoration: BoxDecoration(
          color: hasBindError
              ? const Color(0xFF331416)
              : (hasWarning ? const Color(0xFF2B210E) : KdsColors.surface),
          border: Border(
            top: BorderSide(
              color: hasBindError
                  ? KdsColors.late
                  : (hasWarning ? KdsColors.warn : KdsColors.border),
              width: (hasBindError || hasWarning) ? 2 : 1,
            ),
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                Container(
                  width: 9,
                  height: 9,
                  decoration: BoxDecoration(
                    color: hasBindError
                        ? KdsColors.late
                        : (printerRunning && printerIp != null ? KdsColors.ready : KdsColors.warn),
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    statusText,
                    maxLines: hasBindError ? 3 : 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: hasBindError ? const Color(0xFFFECACA) : KdsColors.text,
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (hasBindError) ...[
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: KdsColors.late,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      s.changePortHint,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
                if (queuedCount > 0) ...[
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: KdsColors.warnSoft,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: KdsColors.warn),
                    ),
                    child: Text(
                      s.queuedBadge(queuedCount),
                      style: const TextStyle(
                        color: KdsColors.warn,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
                if (!hasBindError && lastTicket != null) ...[
                  const SizedBox(width: 10),
                  Text(
                    lastTicket!.orderNumber != null
                        ? s.lastTicketLabel(
                            lastTicket!.orderNumber!,
                            formatClock(lastTicket!.receivedAt),
                          )
                        : s.lastTicketNoNumLabel(formatClock(lastTicket!.receivedAt)),
                    style: TextStyle(
                      color: hasWarning ? KdsColors.warn : KdsColors.textMuted,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ],
            ),
            if (!hasBindError && hasWarning) ...[
              const SizedBox(height: 4),
              Row(
                children: [
                  const Icon(Icons.warning_amber_rounded, color: KdsColors.warn, size: 16),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      s.ticketNoNumber,
                      style: const TextStyle(
                        color: KdsColors.warn,
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
