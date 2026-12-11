import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';
import 'package:image/image.dart' as img;
import 'package:path_provider/path_provider.dart';

import 'escpos_parser.dart';
import 'order_number_extractor.dart';

/// Maximum PNG raw byte size (~360 KB -> ~480 KB base64, safely under the 500 KB RPC limit).
const _maxPngBytes = 360 * 1024;

class ReceiptResult {
  final String? orderNumber;
  final String text; // ESC/POS text plus OCR text for image tickets
  final String? imageBase64; // 1-bit PNG at original printed size (null for text-only jobs)
  final bool fromImage;

  ReceiptResult({
    required this.orderNumber,
    required this.text,
    required this.imageBase64,
    required this.fromImage,
  });
}

/// Combines one or more RasterImages vertically and encodes as a compact 1-bit PNG
/// at original printed dimensions (downscaling only if larger than ~360 KB raw PNG).
String encodeRastersToOneBitPngBase64(List<RasterImage> rasters) {
  final maxW = rasters.fold<int>(0, (m, r) => r.width > m ? r.width : m);
  const pad = 8;
  const gap = 8;
  final totalH = rasters.fold<int>(0, (sum, r) => sum + r.height) +
      (rasters.length > 1 ? (rasters.length - 1) * gap : 0);

  // Build 1-bit palette image (0 = white, 1 = black) at original printed size
  final palette = img.PaletteUint8(2, 3)
    ..setRgb(0, 255, 255, 255)
    ..setRgb(1, 0, 0, 0);
  var out = img.Image(
    width: maxW + pad * 2,
    height: totalH + pad * 2,
    numChannels: 1,
    format: img.Format.uint1,
    palette: palette,
  );
  // Default pixel value is 0 (white)

  var yOff = pad;
  for (final r in rasters) {
    final xOff = pad + ((maxW - r.width) ~/ 2);
    for (var y = 0; y < r.height; y++) {
      final rowOff = y * r.width;
      for (var x = 0; x < r.width; x++) {
        if (r.pixels[rowOff + x] == 1) {
          out.setPixelIndex(xOff + x, yOff + y, 1);
        }
      }
    }
    yOff += r.height + gap;
  }

  var png = Uint8List.fromList(img.encodePng(out, level: 6));

  // If still above the limit, downscale cleanly until under _maxPngBytes
  var scaleAttempts = 0;
  while (png.length > _maxPngBytes && scaleAttempts < 4 && out.width > 120 && out.height > 120) {
    scaleAttempts++;
    final nextW = (out.width * 0.75).round();
    final nextH = (out.height * 0.75).round();
    final resized = img.copyResize(out, width: nextW, height: nextH, interpolation: img.Interpolation.nearest);
    // Re-pack as 1-bit palette PNG
    final packed = img.Image(
      width: resized.width,
      height: resized.height,
      numChannels: 1,
      format: img.Format.uint1,
      palette: palette,
    );
    for (var y = 0; y < resized.height; y++) {
      for (var x = 0; x < resized.width; x++) {
        if (resized.getPixel(x, y).r < 128) {
          packed.setPixelIndex(x, y, 1);
        }
      }
    }
    out = packed;
    png = Uint8List.fromList(img.encodePng(out, level: 9));
  }

  return base64Encode(png);
}

/// Turns a raw print job into an order number, readable text, and (for image tickets)
/// a 1-bit original-size PNG base64 string.
class ReceiptReader {
  final _recognizer = TextRecognizer(script: TextRecognitionScript.latin);

  /// Returns null for jobs with nothing printed (e.g. a POS only asking "are you online?").
  Future<ReceiptResult?> read(Uint8List job, {String? customLabel}) async {
    final parsed = parseEscPos(job);
    final escText = parsed.text.trim();
    if (escText.isEmpty && !parsed.hasImages) return null;

    final fromText = extractFromParsed(parsed, customLabel: customLabel);
    if (!parsed.hasImages) {
      return ReceiptResult(
        orderNumber: fromText,
        text: escText,
        imageBase64: null,
        fromImage: false,
      );
    }

    // Image ticket: encode original-size 1-bit PNG for display on KDS + run 2x OCR for text/number
    final imageB64 = encodeRastersToOneBitPngBase64(parsed.images);
    final lines = <OcrLine>[];
    for (final image in parsed.images) {
      lines.addAll(await _ocr(image));
    }
    final number = fromText ?? extractFromOcr(lines, customLabel: customLabel);
    final ocrText = lines.map((l) => l.text).join('\n').trim();
    final combinedText = [if (escText.isNotEmpty) escText, if (ocrText.isNotEmpty) ocrText].join('\n').trim();

    return ReceiptResult(
      orderNumber: number,
      text: combinedText,
      imageBase64: imageB64,
      fromImage: true,
    );
  }

  Future<List<OcrLine>> _ocr(RasterImage raster) async {
    // Thermal tickets are ~576 px wide with small text: scale 2x with white margin for ML Kit OCR
    const margin = 16;
    final out = img.Image(width: raster.width * 2 + margin * 2, height: raster.height * 2 + margin * 2);
    img.fill(out, color: img.ColorRgb8(255, 255, 255));
    for (var y = 0; y < raster.height; y++) {
      for (var x = 0; x < raster.width; x++) {
        if (raster.pixels[y * raster.width + x] == 1) {
          img.fillRect(
            out,
            x1: margin + x * 2,
            y1: margin + y * 2,
            x2: margin + x * 2 + 1,
            y2: margin + y * 2 + 1,
            color: img.ColorRgb8(0, 0, 0),
          );
        }
      }
    }
    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/kds_ticket_${DateTime.now().microsecondsSinceEpoch}.png');
    await file.writeAsBytes(img.encodePng(out));
    try {
      final result = await _recognizer.processImage(InputImage.fromFilePath(file.path));
      return [
        for (final block in result.blocks)
          for (final line in block.lines) OcrLine(line.text, line.boundingBox.height),
      ];
    } finally {
      file.delete().ignore();
    }
  }

  void dispose() => _recognizer.close();
}
