/// Bilingual EN / AR strings for QriousQR Kitchen (plain "-" only, no em/en dashes).
class KdsStrings {
  final bool isAr;
  const KdsStrings(this.isAr);

  String get appTitle => 'QriousQR Kitchen';

  // Pairing screen
  String get pairTitle => isAr ? 'إقران شاشة المطبخ' : 'Pair this kitchen display';
  String get pairDesc => isAr
      ? 'في لوحة تحكم QriousQR، افتح الكاونتر ونقطة البيع، أضف شاشة مطبخ، وأدخل الرمز المكون من 6 أرقام هنا.'
      : 'In the QriousQR Dashboard, open Counter & POS, add a Kitchen display, and enter the 6-digit code here.';
  String get pairButton => isAr ? 'إقران شاشة المطبخ' : 'Pair kitchen display';
  String get pairing => isAr ? 'جاري الإقران...' : 'Pairing...';
  String get errWrongKind => isAr
      ? 'هذا الرمز لشاشة الكاونتر. استخدم تطبيق QriousQR Counter.'
      : 'This code is for a counter display. Use the QriousQR Counter app.';
  String get errRateLimited => isAr
      ? 'محاولات كثيرة جداً. انتظر دقيقة ثم حاول مجدداً.'
      : 'Too many attempts. Wait a minute and try again.';
  String get errInvalidCode => isAr
      ? 'هذا الرمز غير صحيح أو منتهي الصلاحية. أنشئ رمزاً جديداً من لوحة التحكم.'
      : 'That code is wrong or expired. Create a new one in the Dashboard.';
  String get errRevoked => isAr
      ? 'تمت إزالة شاشة المطبخ هذه. قم بإقرانها مجدداً.'
      : 'This kitchen display was removed. Pair it again.';
  String get errActionFailed => isAr
      ? 'تعذر تحديث الطلب. يرجى المحاولة مجدداً.'
      : 'Could not update order. Please try again.';

  // Loading & status
  String get loading => isAr ? 'جاري تحميل شاشة المطبخ...' : 'Loading kitchen display...';
  String get connecting => isAr ? 'جاري الاتصال...' : 'Connecting...';
  String get offlineBanner => isAr ? 'غير متصل، جاري إعادة المحاولة' : 'Offline, retrying';
  String get allBranches => isAr ? 'جميع الفروع' : 'All branches';

  // Lanes
  String get laneNew => isAr ? 'جديد' : 'New';
  String get lanePreparing => isAr ? 'قيد التحضير' : 'Preparing';
  String get laneReady => isAr ? 'جاهز' : 'Ready';
  String get emptyNew => isAr ? 'لا توجد طلبات جديدة' : 'No new orders';
  String get emptyPreparing => isAr ? 'لا توجد طلبات قيد التحضير حالياً' : 'Nothing cooking right now';
  String get emptyReady => isAr ? 'لا توجد طلبات جاهزة مؤخراً' : 'No recent ready orders';

  // Source chips
  String sourceLabel(String? source) {
    switch (source) {
      case 'pos':
        return isAr ? 'نقطة بيع' : 'POS';
      case 'printer':
        return isAr ? 'طابعة' : 'Printer';
      case 'self':
        return isAr ? 'ذاتي' : 'Self';
      case 'manual':
      default:
        return isAr ? 'موظف' : 'Staff';
    }
  }

  // Card body & actions
  String get noItems => isAr ? 'لا توجد تفاصيل للأصناف' : 'No item details';
  String get btnStart => isAr ? 'بدء التحضير' : 'Start';
  String get btnReady => isAr ? 'جاهز' : 'Ready';
  String get btnUndo => isAr ? 'تراجع' : 'Undo';
  String get btnRecall => isAr ? 'استرجاع' : 'Recall';
  String readyFor(String dur) => isAr ? 'جاهز منذ $dur' : 'Ready for $dur';
  String get showText => isAr ? 'النص' : 'Text';
  String get showPicture => isAr ? 'الصورة' : 'Picture';
  String get loadingTicketImage => isAr ? 'جاري تحميل صورة التذكرة...' : 'Loading ticket picture...';
  String get tapToZoom => isAr ? 'اضغط للتكبير' : 'Tap to zoom';
  String get close => isAr ? 'إغلاق' : 'Close';

  // Printer status strip, errors & toasts
  String printerOnBanner(String ip, int port) => isAr
      ? 'طابعة المطبخ تعمل - أضف $ip : $port في نقطة البيع كطابعة شبكة'
      : 'Kitchen printer ON - add $ip : $port in your POS as a network printer';
  String printerNoWifi(int port) => isAr
      ? 'طابعة المطبخ بانتظار شبكة الواي فاي (المنفذ $port)'
      : 'Kitchen printer waiting for Wi-Fi (port $port)';
  String printerPortInUseError(int port) => isAr
      ? 'المنفذ $port مستخدم بالفعل من قِبل تطبيق آخر على هذا الجهاز اللوحي (مثلاً QriousQR Counter). أغلق ذلك التطبيق، أو اختر منفذاً آخر في إعدادات المطبخ واضبط نفس المنفذ في نقطة البيع.'
      : 'Port $port is already used by another app on this tablet (for example QriousQR Counter). Close that app, or choose another port in Kitchen Settings and set the same port in the POS.';
  String printerGenericError(int port) => isAr
      ? 'تعذر تشغيل طابعة المطبخ على المنفذ $port. تحقق من الواي فاي واضغط تحديث، أو اختر منفذاً آخر.'
      : 'Could not start the kitchen printer on port $port. Check Wi-Fi and tap Refresh, or choose another port.';
  String get printerRetryingNote => isAr
      ? 'تتم إعادة المحاولة تلقائياً كل 5 ثوانٍ...'
      : 'Retrying automatically every 5 seconds...';
  String get detailsLabel => isAr ? 'التفاصيل' : 'Details';
  String get printerPortLabel => isAr ? 'منفذ الطابعة (9100-9109)' : 'Printer port (9100-9109)';
  String get defaultPortTag => isAr ? '(افتراضي)' : '(default)';
  String get refreshButton => isAr ? 'تحديث' : 'Refresh';
  String get changePortHint => isAr ? 'تغيير المنفذ' : 'Change port';

  String ticketReceived(String num) => isAr ? 'تم استلام تذكرة #$num' : 'Ticket #$num received';
  String ticketDuplicate(String num) => isAr ? 'تذكرة #$num (إعادة طباعة)' : 'Ticket #$num (reprint)';
  String get ticketNoNumber => isAr
      ? 'تم استلام تذكرة بدون رقم طلب: تحقق من تسمية الإيصال في لوحة التحكم'
      : 'Ticket received but no order number found: check the receipt label in the Dashboard';
  String get ticketEmpty => isAr ? 'تم استلام تذكرة فارغة' : 'Empty ticket received';
  String get ticketImageTooLarge => isAr
      ? 'صورة التذكرة كبيرة جداً للحفظ'
      : 'Ticket image is too large to upload';
  String ticketQueued(int count) => isAr
      ? 'غير متصل - تم وضع التذكرة في الانتظار ($count)'
      : 'Offline - ticket queued ($count waiting)';
  String get ticketQueueOverflow => isAr
      ? 'قائمة انتظار التذاكر ممتلئة (20) - تم حذف أقدم تذكرة'
      : 'Offline ticket queue full (20) - oldest ticket dropped';
  String lastTicketLabel(String num, String time) =>
      isAr ? 'آخر تذكرة: #$num ($time)' : 'Last ticket: #$num ($time)';
  String lastTicketNoNumLabel(String time) =>
      isAr ? 'آخر تذكرة: بدون رقم ($time)' : 'Last ticket: no number ($time)';
  String queuedBadge(int count) => isAr ? 'في الانتظار: $count' : 'Queued: $count';

  // Header & settings
  String get langSwitch => isAr ? 'EN' : 'عربي';
  String get soundOn => isAr ? 'الصوت مفعل' : 'Sound on';
  String get soundOff => isAr ? 'الصوت مكتوم' : 'Sound off';
  String get settingsTitle => isAr ? 'إعدادات المطبخ' : 'Kitchen Settings';
  String get languageLabel => isAr ? 'اللغة' : 'Language';
  String get soundSettingLabel => isAr ? 'صوت التنبيه للطلبات الجديدة' : 'New-order sound chime';
  String get tabletIpLabel => isAr ? 'عنوان طابعة المطبخ (الشبكة)' : 'Kitchen printer address';
  String get lastTicketDiagnostics => isAr ? 'آخر تذكرة مستلمة' : 'Last received ticket';
  String get noTicketsYet => isAr ? 'لم يتم استلام أي تذكرة بعد' : 'No tickets received yet';
  String get customLabelTitle => isAr ? 'تسمية رقم الطلب' : 'Receipt label';
  String get customLabelDefault => isAr ? 'تلقائي (من لوحة التحكم)' : 'Automatic (from Dashboard)';
  String get appVersionLabel => isAr ? 'إصدار التطبيق' : 'App version';
  String get unpairButton => isAr ? 'إلغاء إقران هذا الجهاز' : 'Unpair this tablet';
  String get unpairConfirmTitle => isAr ? 'إلغاء إقران الجهاز؟' : 'Unpair this tablet?';
  String get unpairConfirmBody => isAr
      ? 'ستحتاج إلى رمز إقران جديد من لوحة تحكم QriousQR لإعادة ربط شاشة المطبخ.'
      : 'You will need a new pairing code from the QriousQR Dashboard to reconnect this kitchen display.';
  String get cancel => isAr ? 'إلغاء' : 'Cancel';
  String get confirmUnpair => isAr ? 'إلغاء الإقران' : 'Unpair';
}
