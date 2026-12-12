import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:qriousqr_kitchen/printer/print_server.dart';

void main() {
  test('resolveKitchenPort defaults to 9101 on fresh install and keeps 9100 on upgrade', () {
    // Fresh install (no saved port, no prior state) -> 9101
    expect(
      resolveKitchenPort(savedPort: null, hasExistingInstallState: false),
      9101,
    );
    // Upgrade from v1.0.1 (no saved port, but paired or printed before) -> keep 9100
    expect(
      resolveKitchenPort(savedPort: null, hasExistingInstallState: true),
      9100,
    );
    // Explicit saved port is always honoured
    expect(
      resolveKitchenPort(savedPort: 9104, hasExistingInstallState: true),
      9104,
    );
    expect(
      resolveKitchenPort(savedPort: 9100, hasExistingInstallState: false),
      9100,
    );
    // Out-of-range port falls back cleanly
    expect(
      resolveKitchenPort(savedPort: 9999, hasExistingInstallState: false),
      9101,
    );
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
    expect(isAddressInUseError(Exception('Connection reset')), isFalse);
  });

  test('PrintServer detects conflict on same port and recovers after release', () async {
    final s1 = PrintServer(onJob: (_, _) {}, port: 19210);
    final s2 = PrintServer(onJob: (_, _) {}, port: 19210);
    addTearDown(() async {
      await s1.stop();
      await s2.stop();
    });

    await s1.start();
    Object? caught;
    try {
      await s2.start();
    } catch (e) {
      caught = e;
    }
    expect(caught, isNotNull);
    expect(isAddressInUseError(caught!), isTrue);

    await s1.stop();
    await s2.start();
    expect(s2.running, isTrue);
  });
}
