import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:qriousqr_counter/printer/print_server.dart';

void main() {
  test('resolveCounterPort defaults to 9100 and validates 9100-9109 range', () {
    expect(resolveCounterPort(null), 9100);
    expect(resolveCounterPort(9100), 9100);
    expect(resolveCounterPort(9105), 9105);
    expect(resolveCounterPort(9109), 9109);
    expect(resolveCounterPort(9099), 9100);
    expect(resolveCounterPort(9110), 9100);
  });

  test('isAddressInUseError recognizes errno 98 and address-in-use text', () {
    expect(
      isAddressInUseError(
        const SocketException(
          'Failed to create server socket',
          osError: OSError('Address already in use', 98),
        ),
      ),
      isTrue,
    );
    expect(
      isAddressInUseError(Exception('OS Error: Address already in use, errno = 98')),
      isTrue,
    );
    expect(isAddressInUseError(Exception('Network is unreachable')), isFalse);
  });

  test('PrintServer detects conflict on same port and restarts cleanly on a new port', () async {
    final s1 = PrintServer(onJob: (_, _) {}, port: 19200);
    final s2 = PrintServer(onJob: (_, _) {}, port: 19200);
    addTearDown(() async {
      await s1.stop();
      await s2.stop();
    });

    await s1.start();
    expect(s1.running, isTrue);

    Object? caught;
    try {
      await s2.start();
    } catch (e) {
      caught = e;
    }
    expect(caught, isNotNull);
    expect(isAddressInUseError(caught!), isTrue);
    expect(s2.running, isFalse);

    // Move s2 to a free port
    await s2.restart(19201);
    expect(s2.running, isTrue);
    expect(s2.port, 19201);

    // Stop s1 -> old port is freed and can be bound again
    await s1.stop();
    expect(s1.running, isFalse);
    await s2.restart(19200);
    expect(s2.running, isTrue);
    expect(s2.port, 19200);
  });
}
