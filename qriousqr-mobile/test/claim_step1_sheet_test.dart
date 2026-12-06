import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:qriousqr_mobile/features/coupons/claim_step1_sheet.dart';
import 'package:qriousqr_mobile/features/coupons/coupons_repository.dart';
import 'package:qriousqr_mobile/shared/language_state.dart';

class _FakeCouponsRepository extends CouponsRepository {
  int wrongAttempts = 0;
  DateTime? lockedUntil;
  static const String correctPin = '876295';

  @override
  Future<Map<String, dynamic>?> claimCouponStep1(
    String couponId,
    String merchantPin,
  ) async {
    if (lockedUntil != null && lockedUntil!.isAfter(DateTime.now())) {
      throw CouponClaimException(
        'too_many_attempts',
        attemptsLeft: 0,
        lockedUntil: lockedUntil,
      );
    }
    if (merchantPin != correctPin) {
      wrongAttempts += 1;
      if (wrongAttempts >= 5) {
        lockedUntil = DateTime.now().add(const Duration(minutes: 15));
        throw CouponClaimException(
          'too_many_attempts',
          attemptsLeft: 0,
          lockedUntil: lockedUntil,
        );
      }
      throw CouponClaimException(
        'wrong_merchant_pin',
        attemptsLeft: 5 - wrongAttempts,
      );
    }
    return {
      'ok': true,
      'claim_id': 'claim-123',
      'coupon_id': couponId,
      'category': 'main_course',
      'expires_at': DateTime.now().add(const Duration(minutes: 3)).toIso8601String(),
    };
  }
}

CouponModel _sampleCoupon() {
  return CouponModel(
    id: 'coupon-1',
    companyId: 'company-1',
    status: 'available',
    category: 'main_course',
    year: 2026,
    companyNameEn: 'Gadinn Test',
    companyNameAr: 'جادن تست',
    companySlug: 'gadinn-test',
  );
}

String _expectedHHMM(DateTime dt) {
  final local = dt.toLocal();
  final hh = local.hour.toString().padLeft(2, '0');
  final mm = local.minute.toString().padLeft(2, '0');
  return '$hh:$mm';
}

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await languageState.setLocale('en');
  });

  testWidgets('EN: 4 wrong PINs count down 4..1 tries left, 5th locks out & disables button, correct PIN still locked', (tester) async {
    final fakeRepo = _FakeCouponsRepository();

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ClaimStep1Sheet(
            coupon: _sampleCoupon(),
            repository: fakeRepo,
            onSuccess: (_, _) {},
          ),
        ),
      ),
    );

    final pinField = find.byType(TextFormField);
    final verifyBtn = find.widgetWithText(ElevatedButton, 'Verify');

    await tester.enterText(pinField, '000000');

    for (final expectedLeft in [4, 3, 2, 1]) {
      await tester.tap(verifyBtn);
      await tester.pumpAndSettle();
      expect(
        find.text("That PIN doesn't match. $expectedLeft tries left."),
        findsOneWidget,
      );
      final btnWidget = tester.widget<ElevatedButton>(verifyBtn);
      expect(btnWidget.onPressed, isNotNull);
    }

    // 5th wrong PIN triggers lockout and disables Verify button
    await tester.tap(verifyBtn);
    await tester.pumpAndSettle();
    final timeStr = _expectedHHMM(fakeRepo.lockedUntil!);
    expect(
      find.text('Too many wrong PINs. Try again at $timeStr.'),
      findsOneWidget,
    );
    final lockedBtn = tester.widget<ElevatedButton>(verifyBtn);
    expect(lockedBtn.onPressed, isNull);

    // Reopen sheet and try the CORRECT PIN during lockout -> still locked out
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ClaimStep1Sheet(
            coupon: _sampleCoupon(),
            repository: fakeRepo,
            onSuccess: (_, _) {},
          ),
        ),
      ),
    );
    await tester.enterText(find.byType(TextFormField), '876295');
    await tester.tap(find.widgetWithText(ElevatedButton, 'Verify'));
    await tester.pumpAndSettle();

    expect(
      find.text('Too many wrong PINs. Try again at $timeStr.'),
      findsOneWidget,
    );
    final lockedBtn2 = tester.widget<ElevatedButton>(
      find.widgetWithText(ElevatedButton, 'Verify'),
    );
    expect(lockedBtn2.onPressed, isNull);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets('AR: shows Arabic tries left and lockout message and disables button', (tester) async {
    await languageState.setLocale('ar');
    final fakeRepo = _FakeCouponsRepository();

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ClaimStep1Sheet(
            coupon: _sampleCoupon(),
            repository: fakeRepo,
            onSuccess: (_, _) {},
          ),
        ),
      ),
    );

    final pinField = find.byType(TextFormField);
    final verifyBtn = find.widgetWithText(ElevatedButton, 'تأكيد');

    await tester.enterText(pinField, '000000');
    await tester.tap(verifyBtn);
    await tester.pumpAndSettle();
    expect(find.text('الرمز غير صحيح. تبقى 4 محاولات'), findsOneWidget);

    for (var i = 0; i < 4; i++) {
      await tester.tap(verifyBtn);
      await tester.pumpAndSettle();
    }

    final timeStr = _expectedHHMM(fakeRepo.lockedUntil!);
    expect(
      find.text('محاولات خاطئة كثيرة. حاول مرة أخرى عند $timeStr'),
      findsOneWidget,
    );
    final lockedBtn = tester.widget<ElevatedButton>(verifyBtn);
    expect(lockedBtn.onPressed, isNull);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
