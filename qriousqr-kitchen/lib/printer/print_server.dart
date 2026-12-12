import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

const int minPrinterPort = 9100;
const int maxPrinterPort = 9109;
const int defaultKitchenNewPort = 9101;
const int legacyKitchenPort = 9100;

/// Returns true when [error] indicates the TCP port is already bound by another process.
bool isAddressInUseError(Object error) {
  if (error is SocketException) {
    final code = error.osError?.errorCode;
    // Linux / Android EADDRINUSE = 98, macOS = 48, Windows WSAEADDRINUSE = 10048
    if (code == 98 || code == 48 || code == 10048) return true;
    final msg = '${error.message} ${error.osError?.message ?? ''}'.toLowerCase();
    if (msg.contains('address already in use') ||
        msg.contains('only one usage of each socket address') ||
        msg.contains('shared flag to bind')) {
      return true;
    }
  }
  final s = '$error'.toLowerCase();
  return s.contains('errno = 98') || s.contains('address already in use');
}

/// Resolves the initial printer port for QriousQR Kitchen:
/// - If a valid port (9100-9109) was saved, keep it.
/// - If no port was saved yet, but saved state indicates an existing v1.0.1 install
///   (already paired or already printed before), keep 9100 so existing POS setups keep working.
/// - Otherwise (brand-new install), default to 9101 so it never clashes with Counter on 9100.
int resolveKitchenPort({
  required int? savedPort,
  required bool hasExistingInstallState,
}) {
  if (savedPort != null && savedPort >= minPrinterPort && savedPort <= maxPrinterPort) {
    return savedPort;
  }
  return hasExistingInstallState ? legacyKitchenPort : defaultKitchenNewPort;
}

/// Makes this tablet behave like a network kitchen printer ("raw" / JetDirect, default port 9101
/// for new installs or 9100 for upgrades), the kind every restaurant POS (like Dgtera) can print to.
/// Each connection = one print job.
class PrintServer {
  PrintServer({required this.onJob, this.port = defaultKitchenNewPort});

  final void Function(Uint8List job, String fromAddress) onJob;
  int port;
  ServerSocket? _server;

  bool get running => _server != null;

  Future<void> start({int? port}) async {
    final targetPort = port ?? this.port;
    if (_server != null && this.port == targetPort) return;
    if (_server != null) {
      await stop();
    }
    this.port = targetPort;
    _server = await ServerSocket.bind(InternetAddress.anyIPv4, this.port, shared: false);
    _server!.listen(_handle, onError: (_) {});
  }

  Future<void> restart(int newPort) async {
    await stop();
    await start(port: newPort);
  }

  Future<void> stop() async {
    final s = _server;
    _server = null;
    if (s != null) {
      try {
        await s.close();
      } catch (_) {}
    }
  }

  void _handle(Socket socket) {
    final buffer = BytesBuilder(copy: false);
    final from = socket.remoteAddress.address;
    var done = false;
    Timer? idle;

    void finish() {
      if (done) return;
      done = true;
      idle?.cancel();
      if (buffer.isNotEmpty) onJob(buffer.takeBytes(), from);
      socket.destroy();
    }

    // Some POS systems keep the connection open after printing; treat a pause as end of job.
    idle = Timer(const Duration(seconds: 4), finish);

    socket.listen(
      (chunk) {
        buffer.add(chunk);
        _answerStatusQueries(socket, chunk);
        idle?.cancel();
        idle = Timer(const Duration(milliseconds: 1500), finish);
      },
      onDone: finish,
      onError: (_) => finish(),
      cancelOnError: true,
    );
  }

  /// Many POS systems ask "are you online?" (DLE EOT n) before printing and refuse to print
  /// if a printer never answers. Reply like a healthy printer: online, cover closed, paper OK.
  void _answerStatusQueries(Socket socket, List<int> chunk) {
    for (var i = 0; i + 2 < chunk.length; i++) {
      if (chunk[i] == 0x10 && chunk[i + 1] == 0x04) {
        try {
          socket.add([0x12]);
        } catch (_) {}
      }
    }
  }
}

/// The tablet's address on the local Wi-Fi network, to type into the POS printer settings.
Future<String?> localIpAddress() async {
  try {
    final interfaces = await NetworkInterface.list(type: InternetAddressType.IPv4, includeLoopback: false);
    String? fallback;
    for (final iface in interfaces) {
      for (final addr in iface.addresses) {
        final ip = addr.address;
        final private = ip.startsWith('192.168.') ||
            ip.startsWith('10.') ||
            RegExp(r'^172\.(1[6-9]|2\d|3[01])\.').hasMatch(ip);
        if (!private) continue;
        final name = iface.name.toLowerCase();
        if (name.contains('wlan') || name.contains('en') || name.contains('eth')) return ip;
        fallback ??= ip;
      }
    }
    return fallback;
  } catch (_) {
    return null;
  }
}
