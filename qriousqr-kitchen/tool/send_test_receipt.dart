// Sends a sample ESC/POS kitchen ticket to a QriousQR Kitchen tablet, exactly like a POS does.
// Usage:
//   dart run tool/send_test_receipt.dart --host 127.0.0.1 --number 501 --style label
//   dart run tool/send_test_receipt.dart --host 127.0.0.1 --number 502 --style image
//   dart run tool/send_test_receipt.dart --host 127.0.0.1 --number 503 --style big
//   dart run tool/send_test_receipt.dart --host 127.0.0.1 --number 504 --style arabic
//   dart run tool/send_test_receipt.dart --host 127.0.0.1 --number 505 --style nolabel
//   dart run tool/send_test_receipt.dart --host 127.0.0.1 --number 503 --style addon
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:image/image.dart' as img;

/// Draws a kitchen ticket as a black/white picture and encodes it as an ESC/POS raster (GS v 0).
List<int> imageTicket(String number) {
  const width = 576; // 80 mm printer
  final pic = img.Image(width: width, height: 340);
  img.fill(pic, color: img.ColorRgb8(255, 255, 255));
  final black = img.ColorRgb8(0, 0, 0);
  img.drawString(pic, 'KITCHEN TICKET', font: img.arial24, x: 170, y: 12, color: black);
  img.drawString(pic, 'Order #: $number', font: img.arial48, x: 40, y: 62, color: black);
  img.drawString(pic, '2 x Chicken Burger', font: img.arial24, x: 40, y: 155, color: black);
  img.drawString(pic, '    + Extra cheese', font: img.arial24, x: 40, y: 195, color: black);
  img.drawString(pic, '1 x French Fries', font: img.arial24, x: 40, y: 245, color: black);
  img.drawString(pic, 'Table 4 - Dine in', font: img.arial24, x: 40, y: 290, color: black);

  const bytesPerRow = width ~/ 8;
  final data = <int>[];
  for (var y = 0; y < pic.height; y++) {
    for (var bx = 0; bx < bytesPerRow; bx++) {
      var b = 0;
      for (var bit = 0; bit < 8; bit++) {
        final p = pic.getPixel(bx * 8 + bit, y);
        if (p.r < 128) b |= 0x80 >> bit;
      }
      data.add(b);
    }
  }
  return [
    0x1D, 0x76, 0x30, 0,
    bytesPerRow & 0xFF, bytesPerRow >> 8,
    pic.height & 0xFF, pic.height >> 8,
    ...data,
  ];
}

Future<void> main(List<String> args) async {
  String arg(String name, String fallback) {
    final i = args.indexOf('--$name');
    return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
  }

  final host = arg('host', '127.0.0.1');
  final port = int.parse(arg('port', '9100'));
  final number = arg('number', '501');
  final style = arg('style', 'label');

  const esc = 0x1B, gs = 0x1D, lf = 0x0A;
  final bytes = <int>[esc, 0x40, esc, 0x61, 1];
  void line(String s) => bytes..addAll(utf8.encode(s))..add(lf);

  if (style != 'image') {
    line('QRIOUS KITCHEN TICKET');
    line('2026-12-11  14:32');
  }
  switch (style) {
    case 'big':
      line('Dine-in');
      bytes.addAll([gs, 0x21, 0x11]);
      line(number);
      bytes.addAll([gs, 0x21, 0x00]);
      line('2 x Beef Shawarma');
      break;
    case 'image':
      bytes.addAll(imageTicket(number));
      bytes.add(lf);
      break;
    case 'arabic':
      line('رقم الطلب: $number');
      line('2 x شاورما دجاج');
      line('1 x بطاطس مقلية');
      break;
    case 'nolabel':
      line('KOT Ref $number');
      line('1 x Mixed Grill');
      break;
    case 'addon':
      line('Order #: $number');
      line('ADD-ON TICKET');
      line('1 x Kunafa');
      break;
    default:
      line('Order #: $number');
      line('2 x Chicken Burger');
      line('  + Extra cheese');
      line('1 x French Fries');
  }
  bytes.addAll([esc, 0x64, 3, gs, 0x56, 66, 0]);

  final socket = await Socket.connect(host, port, timeout: const Duration(seconds: 5));
  socket.add([0x10, 0x04, 0x01]);
  final reply = await socket.first.timeout(const Duration(seconds: 3), onTimeout: () => Uint8List(0));
  stdout.writeln(reply.isNotEmpty
      ? 'Printer status reply: 0x${reply.first.toRadixString(16)} (online)'
      : 'No status reply (some printers do not answer)');

  final s2 = await Socket.connect(host, port);
  s2.add(bytes);
  await s2.flush();
  await Future.delayed(const Duration(milliseconds: 800));
  await s2.close();
  s2.destroy();
  socket.destroy();
  stdout.writeln('Sent kitchen ticket for order $number ($style) to $host:$port (${bytes.length} bytes)');
  exit(0);
}
