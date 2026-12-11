import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:image/image.dart' as img;
import 'package:qriousqr_kitchen/receipt/escpos_parser.dart';
import 'package:qriousqr_kitchen/receipt/order_number_extractor.dart';
import 'package:qriousqr_kitchen/receipt/receipt_reader.dart';

void main() {
  test('extracts order number from labelled text ESC/POS ticket', () {
    final bytes = Uint8List.fromList([
      0x1B, 0x40, // ESC @ init
      ...utf8.encode('KITCHEN TICKET\nOrder #501\n1 x Shawarma Wrap\n2 x Karak Tea\n'),
      0x1D, 0x56, 0x00, // GS V cut
    ]);
    final parsed = parseEscPos(bytes);
    expect(parsed.hasImages, isFalse);
    expect(extractFromParsed(parsed), equals('501'));
    expect(parsed.text, contains('Shawarma Wrap'));
  });

  test('extracts order number using custom receipt label', () {
    final bytes = Uint8List.fromList([
      0x1B, 0x40,
      ...utf8.encode('AL-BAIK KITCHEN\nKitchenRef 774\n1 x Crispy Meal\n'),
    ]);
    final parsed = parseEscPos(bytes);
    // Without custom label, "KitchenRef" is not matched by default labels
    expect(extractFromParsed(parsed), isNull);
    // With custom label "KitchenRef", it extracts 774
    expect(extractFromParsed(parsed, customLabel: 'KitchenRef'), equals('774'));
  });

  test('extracts Arabic order number', () {
    final bytes = Uint8List.fromList([
      0x1B, 0x40,
      ...utf8.encode('مطبخ\nرقم الطلب: 508\n1 x شاورما دجاج\n'),
    ]);
    final parsed = parseEscPos(bytes);
    expect(extractFromParsed(parsed), equals('508'));
  });

  test('encodes ESC/POS raster as compact 1-bit PNG at original printed dimensions', () {
    // 64 x 40 monochrome raster via GS v 0
    const width = 64;
    const height = 40;
    const xBytes = width ~/ 8;
    final rasterData = Uint8List(xBytes * height);
    // Draw a simple border + diagonal stroke
    for (var y = 0; y < height; y++) {
      rasterData[y * xBytes] = 0x80; // left edge
      rasterData[y * xBytes + (xBytes - 1)] = 0x01; // right edge
      if (y == 0 || y == height - 1) {
        for (var xb = 0; xb < xBytes; xb++) {
          rasterData[y * xBytes + xb] = 0xFF;
        }
      }
    }

    final job = Uint8List.fromList([
      0x1B, 0x40,
      0x1D, 0x76, 0x30, 0x00, // GS v 0 m=0
      xBytes & 0xFF, (xBytes >> 8) & 0xFF,
      height & 0xFF, (height >> 8) & 0xFF,
      ...rasterData,
    ]);

    final parsed = parseEscPos(job);
    expect(parsed.hasImages, isTrue);
    expect(parsed.images.length, equals(1));
    expect(parsed.images.first.width, equals(width));
    expect(parsed.images.first.height, equals(height));

    final b64 = encodeRastersToOneBitPngBase64(parsed.images);
    final pngBytes = base64Decode(b64);
    // Valid PNG magic header
    expect(pngBytes.sublist(0, 8), equals([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(pngBytes.length, lessThan(500 * 1024));

    final decoded = img.decodePng(pngBytes);
    expect(decoded, isNotNull);
    // Original size + 8px padding on each side (not 2x scaled!)
    expect(decoded!.width, equals(width + 16));
    expect(decoded.height, equals(height + 16));
  });
}
