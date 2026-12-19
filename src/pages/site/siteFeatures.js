// QriousQR marketing site: single source of truth for every feature.
// The home page, /features and /features/:slug all read from this file.
// Written by Claude from the live product (QR app + ERP). Keep claims accurate:
// do not add features here that the product does not have.

export const FEATURE_GROUPS = [
  {
    key: 'restaurant',
    eyebrow: 'For your guests and your floor',
    title: 'Restaurant and guests',
    subtitle: 'Menus, ordering and order tracking that run on the qriousqr.com dashboard.',
  },
  {
    key: 'erp',
    eyebrow: 'For your back office',
    title: 'QriousQR ERP',
    subtitle: 'Point of sale, stock, accounting and e-invoicing at erp.qriousqr.com, connected to your menu.',
  },
];

// Shown as the last card of the "erp" group. Links to the HR product, not to a feature page.
export const HR_CARD = {
  name: 'QriousQR HR',
  icon: 'hr',
  short: 'Employees, fingerprint attendance, shifts, leave, advances and payroll with GOSI, plus an employee portal. Also sold on its own.',
  to: '/hr',
  cta: 'Visit QriousQR HR',
};

export const FEATURES = [
  // ---------------------------------------------------------------- restaurant
  {
    slug: 'qr-menu',
    group: 'restaurant',
    icon: 'menu',
    name: 'Digital QR menu',
    short: 'A fast, bilingual menu that opens with one scan. No app and no PDF.',
    title: 'A QR menu your guests will actually enjoy',
    intro:
      'Guests scan the QR code on the table and your menu opens in their browser in seconds. They switch between English and Arabic with one tap, and you change dishes and prices from your dashboard whenever you like.',
    highlights: [
      { title: 'English and Arabic', text: 'Every dish can have an English and an Arabic name. The Arabic view reads right to left, and the guest\'s choice is remembered.' },
      { title: 'Your brand colour', text: 'Pick a theme colour and the menu\'s tabs, buttons and accents follow it.' },
      { title: 'Easy to browse', text: 'Category tabs follow the guest as they scroll, and every category has its own link you can share.' },
      { title: 'Photos, prices and calories', text: 'Show a photo, description, price and calories for each dish, in your local currency.' },
      { title: 'Sold out in one tap', text: 'Switch a dish off when it runs out, and switch it back on when it is available again.' },
      { title: 'Built for phones', text: 'Loads quickly on mobile data. Nothing to download or install.' },
    ],
    steps: [
      'Sign up and name your restaurant.',
      'Add your categories and dishes with photos and prices.',
      'Print your QR codes and place them on the tables.',
    ],
    where: 'Guests use any phone browser. You manage the menu from the dashboard at qriousqr.com.',
    demo: '/menu/kantami',
    related: ['branches-qr', 'qr-ordering', 'analytics'],
  },
  {
    slug: 'branches-qr',
    group: 'restaurant',
    icon: 'qr',
    name: 'Branches and QR codes',
    short: 'One account for all your branches, each with its own menu link and QR code.',
    title: 'Every branch gets its own menu and QR code',
    intro:
      'Add your branches and each one gets its own menu address and QR code. Guests always land on the menu of the branch they are sitting in.',
    highlights: [
      { title: 'One account, many branches', text: 'Manage every branch from one dashboard.' },
      { title: 'A QR code per branch', text: 'Download a clean QR code for each branch, ready for table cards, stickers or posters.' },
      { title: 'A short, clean link', text: 'Your menu lives at qriousqr.com/menu/your-name, easy to share on Instagram, WhatsApp or Google Maps.' },
      { title: 'Change without reprinting', text: 'Update the menu as often as you like. The printed QR codes keep working.' },
    ],
    steps: [
      'Add a branch in your dashboard.',
      'Download its QR code.',
      'Print it and place it on the tables.',
    ],
    where: 'Managed from the dashboard at qriousqr.com.',
    related: ['qr-menu', 'qr-ordering', 'team'],
  },
  {
    slug: 'qr-ordering',
    group: 'restaurant',
    icon: 'cart',
    name: 'Order from the table',
    short: 'Guests build their order on the menu and send it straight to your POS.',
    title: 'Let guests order from the menu they are already holding',
    intro:
      'Guests add dishes to a cart on the QR menu and send the order. Your staff see it arrive on the POS, accept or reject it, and the guest follows the order on their phone.',
    highlights: [
      { title: 'A cart on the menu', text: 'Guests choose dishes and quantities without waiting for a waiter.' },
      { title: 'Arrives on the POS', text: 'New orders appear in the QriousQR POS queue with a sound, ready to load into the cart and take payment.' },
      { title: 'Accept or reject', text: 'Staff can reject an order and the guest sees the reason.' },
      { title: 'Live order status', text: 'After payment the guest follows the order on a tracking page until it is ready.' },
      { title: 'You stay in control', text: 'Turn table ordering on or off whenever you need.' },
    ],
    steps: [
      'Turn on table ordering.',
      'Guests send their order from the QR menu.',
      'Staff accept it on the POS, take payment and the guest tracks it.',
    ],
    where: 'Works together with the QriousQR POS, part of QriousQR ERP.',
    related: ['pos', 'quick-orders', 'kitchen-display'],
  },
  {
    slug: 'quick-orders',
    group: 'restaurant',
    icon: 'bell',
    name: 'Order tracking without pagers',
    short: 'Guests scan a QR code and their phone tells them when the order is ready. No buzzers to hand out.',
    title: 'Replace the buzzer with the guest\'s own phone',
    intro:
      'After paying, the guest scans a QR code and follows the order in their browser. When the kitchen marks it ready, their phone alerts them. No app, no account and no pagers to collect.',
    highlights: [
      { title: 'Scan and follow', text: 'The guest sees the order number and its status: received, being prepared, ready.' },
      { title: 'Ready alert', text: 'A notification and a sound tell the guest the moment the order is ready.' },
      { title: 'One QR code per order', text: 'The counter screen shows a large QR code for the latest order for 45 seconds. Staff can send it back to the counter with one tap.' },
      { title: 'Orders from anywhere', text: 'Orders come from the QriousQR POS, from table orders, or are added by staff in the dashboard.' },
      { title: 'Works with other POS systems', text: 'A POS with an API can send orders automatically, using a secure key for each branch.' },
    ],
    steps: [
      'The guest pays and scans the QR code.',
      'The kitchen prepares the order.',
      'The guest\'s phone alerts them when it is ready.',
    ],
    where: 'Guests use any phone browser. Staff use the dashboard, the kitchen display and the counter screen.',
    related: ['counter-display', 'kitchen-display', 'qr-ordering'],
  },
  {
    slug: 'kitchen-display',
    group: 'restaurant',
    icon: 'chef',
    name: 'Kitchen display',
    short: 'A screen in the kitchen showing every order, its items and how long it has waited.',
    title: 'A kitchen display that keeps every order moving',
    intro:
      'Pair a tablet in the kitchen and every new order appears with its items and notes. Cooks tap to start and to mark it ready, and the guest and the counter screen update at once.',
    highlights: [
      { title: 'Every order, every item', text: 'Items, options and notes, with Arabic dish names when you have them.' },
      { title: 'Start and ready in one tap', text: 'Orders move from new to preparing to ready. Recall brings an order back if it was marked ready by mistake.' },
      { title: 'Alerts that get noticed', text: 'A sound plays when a new order arrives, and orders that wait too long are highlighted.' },
      { title: 'Kitchen tickets', text: 'The QriousQR Kitchen app for Android can act as a network printer for your current POS, so its kitchen tickets appear on the screen.' },
      { title: 'Kitchen report', text: 'See preparation times by order and by dish, find late orders, and export to Excel or print.' },
    ],
    steps: [
      'Open the kitchen display on a tablet and pair it with your branch.',
      'Orders appear as soon as they are placed.',
      'Cooks mark them preparing, then ready.',
    ],
    where: 'Any tablet browser at qriousqr.com/kds, or the QriousQR Kitchen app for Android.',
    related: ['quick-orders', 'counter-display', 'reports'],
  },
  {
    slug: 'counter-display',
    group: 'restaurant',
    icon: 'screen',
    name: 'Counter screen',
    short: 'A customer-facing screen that shows which orders are being prepared and which are ready.',
    title: 'Show guests when their order is ready',
    intro:
      'Put a screen at the counter and guests watch their order number move from preparing to ready. It updates live from the kitchen, the POS and your dashboard.',
    highlights: [
      { title: 'Big, clear numbers', text: 'Order numbers that are easy to read from across the room.' },
      { title: 'Works with the POS you already have', text: 'The QriousQR Counter app for Android can act as a network printer for your current POS. It reads the order number from the receipt and shows it on the screen.' },
      { title: 'Scan to follow', text: 'The latest order shows a QR code so the guest can follow it on their phone.' },
      { title: 'Simple hardware', text: 'An Android tablet or screen with the Counter app, or any browser.' },
    ],
    steps: [
      'Open the counter screen and pair it with your branch.',
      'Orders appear as soon as they are placed.',
      'Ready orders are shown until they are collected.',
    ],
    where: 'Any browser at qriousqr.com/counter, or the QriousQR Counter app for Android.',
    related: ['quick-orders', 'kitchen-display', 'pos'],
  },
  {
    slug: 'loyalty-coupons',
    group: 'restaurant',
    icon: 'gift',
    name: 'Diner rewards',
    short: 'Premium diners get buy-one-get-one coupons they redeem at your counter.',
    title: 'Bring diners back with buy-one-get-one rewards',
    intro:
      'Diners create a free QriousQR account. Premium members get three buy-one-get-one coupons per restaurant every year, and each one is redeemed safely at the counter with two PINs.',
    highlights: [
      { title: 'Free diner accounts', text: 'Diners sign in with their email or phone number and see their coupons and orders in one place.' },
      { title: 'Safe redemption', text: 'Each claim needs the restaurant\'s PIN and the diner\'s PIN. Too many wrong PINs lock the claim for a while.' },
      { title: 'Fresh every year', text: 'Coupons renew each January, and unused coupons expire at the end of the year.' },
      { title: 'Every claim recorded', text: 'You always know which coupons were redeemed, and when.' },
    ],
    steps: [
      'The diner signs up for a QriousQR account.',
      'Premium members choose a coupon at your counter.',
      'Staff enter the restaurant PIN and the diner enters theirs.',
    ],
    where: 'Diners use any phone browser. Claims are confirmed at your counter.',
    links: [{ label: 'Create a diner account', to: '/customer/register' }],
    related: ['qr-menu', 'promotions', 'analytics'],
  },
  {
    slug: 'analytics',
    group: 'restaurant',
    icon: 'chart',
    name: 'Menu analytics',
    short: 'See how many guests open your menu and which dishes they look at most.',
    title: 'Know what your guests look at',
    intro:
      'Your dashboard counts menu visits and dish views, so you can see which dishes catch attention and how your menu is used over time.',
    highlights: [
      { title: 'Menu visits', text: 'How many guests open your menu, over time.' },
      { title: 'Top dishes', text: 'The dishes guests open most often.' },
      { title: 'Full sales reports', text: 'Add QriousQR ERP for sales, voids, waste and preparation time reports.' },
    ],
    steps: [
      'Publish your menu.',
      'Guests scan and browse.',
      'Open Analytics in your dashboard.',
    ],
    where: 'In the dashboard at qriousqr.com.',
    related: ['reports', 'qr-menu', 'loyalty-coupons'],
  },
  {
    slug: 'team',
    group: 'restaurant',
    icon: 'team',
    name: 'Team access',
    short: 'Invite your staff by email and give each person their own login.',
    title: 'Give every team member their own login',
    intro:
      'Invite managers and staff by email. Each person sets their own password, and in the ERP each role sees only the screens it needs.',
    highlights: [
      { title: 'Invite by email', text: 'Send an invite and the person sets their own password.' },
      { title: 'Roles that fit the job', text: 'In QriousQR ERP, roles such as cashier and storekeeper see only their own screens.' },
      { title: 'Cashier PINs', text: 'Cashiers sign in to the POS with a quick PIN.' },
      { title: 'A record of who did what', text: 'Important actions are logged with the person who made them.' },
    ],
    steps: [
      'Open Team in your dashboard.',
      'Invite a team member by email.',
      'They accept and set their password.',
    ],
    where: 'In the dashboard at qriousqr.com and in the ERP settings.',
    related: ['branches-qr', 'pos', 'qr-menu'],
  },

  // ---------------------------------------------------------------- erp
  {
    slug: 'pos',
    group: 'erp',
    icon: 'pos',
    name: 'Point of sale',
    short: 'A fast cashier screen for tablets and phones, with VAT, a ZATCA QR code and receipt printers.',
    title: 'A point of sale built for Saudi restaurants and shops',
    intro:
      'Ring up sales on a tablet or a phone, print receipts and kitchen tickets on your network printers, and close the day with a clear Z-report. Every sale updates your stock and your accounts automatically.',
    highlights: [
      { title: 'Quick cashier login', text: 'Each cashier signs in with a PIN. Discounts above your limit need a manager PIN.' },
      { title: 'VAT and ZATCA ready', text: 'VAT on every line and a ZATCA QR code on every receipt.' },
      { title: 'Keeps selling offline', text: 'If the internet drops, sales are kept on the device and sent when it is back.' },
      { title: 'Printers on your network', text: 'The QriousQR POS app for Android prints receipts and kitchen tickets on network printers, 58 or 80 mm.' },
      { title: 'Refunds, voids and cash', text: 'Refunds, voided items, cash in and cash out, each recorded with who did it.' },
      { title: 'Orders from the QR menu', text: 'Table orders from your QR menu arrive in the POS queue.' },
      { title: 'Shift close', text: 'Open and close sessions with a Z-report of sales, payments and cash.' },
    ],
    steps: [
      'Add your products and cashiers.',
      'Open a session on a tablet or phone.',
      'Sell, print and close the day with a Z-report.',
    ],
    where: 'In the browser at erp.qriousqr.com/pos, or with the QriousQR POS app for Android.',
    related: ['inventory', 'qr-ordering', 'zatca'],
  },
  {
    slug: 'inventory',
    group: 'erp',
    icon: 'box',
    name: 'Inventory and purchasing',
    short: 'Stock per branch, recipes, transfers, counts and purchase orders, with costs that stay accurate.',
    title: 'Know what you have, where it is and what it is worth',
    intro:
      'Every sale, purchase, transfer and count moves stock automatically at average cost. You always know what you have, where it is and what it is worth.',
    highlights: [
      { title: 'Stock per location', text: 'Track stock for each branch or store room, with a full stock card for every item.' },
      { title: 'Recipes and production', text: 'Link dishes to their ingredients and record production batches.' },
      { title: 'Transfers and requests', text: 'Branches request stock and the store sends it with a transfer.' },
      { title: 'Counts and waste', text: 'Run stock counts and record waste with a reason.' },
      { title: 'Low stock alerts', text: 'See which items are running low before they run out.' },
      { title: 'Purchasing', text: 'Vendors, purchase orders, goods receipts and vendor bills, all linked together.' },
    ],
    steps: [
      'Add your items, units and locations.',
      'Buy from vendors and receive the goods.',
      'Sell, transfer and count, and the stock updates itself.',
    ],
    where: 'In QriousQR ERP at erp.qriousqr.com.',
    related: ['pos', 'accounting', 'reports'],
  },
  {
    slug: 'accounting',
    group: 'erp',
    icon: 'ledger',
    name: 'Accounting',
    short: 'Double-entry books that fill themselves from sales, purchases and payroll.',
    title: 'Accounting that keeps itself up to date',
    intro:
      'QriousQR sets up a Saudi chart of accounts and journals for you. Sales, purchases, stock and payroll post automatically, so your books are ready when you need them.',
    highlights: [
      { title: 'Ready to use', text: 'A Saudi chart of accounts and journals, set up in one step.' },
      { title: 'Automatic entries', text: 'POS sales, vendor bills, stock moves and payroll post on their own. Add manual journal entries when you need them.' },
      { title: 'Bank reconciliation', text: 'Import bank statements and match them to your payments.' },
      { title: 'Fixed assets and prepayments', text: 'Depreciation and prepaid expenses spread month by month.' },
      { title: 'Period end and lock date', text: 'Close a period and lock it so nothing changes behind you.' },
      { title: 'Financial reports', text: 'Profit and loss, balance sheet, trial balance, general ledger, VAT return, and receivable and payable ageing.' },
    ],
    steps: [
      'Choose your start date and let QriousQR set up the books.',
      'Work as usual. Sales, bills and payroll post automatically.',
      'Reconcile the bank and close the month.',
    ],
    where: 'In QriousQR ERP at erp.qriousqr.com.',
    related: ['invoicing', 'zatca', 'inventory'],
  },
  {
    slug: 'invoicing',
    group: 'erp',
    icon: 'invoice',
    name: 'B2B invoices',
    short: 'Invoice business customers, track what they owe and send statements.',
    title: 'Invoice your business customers and get paid',
    intro:
      'Create invoices for the companies you sell to, record their payments and see who owes what. Customer records include the VAT number and address details Saudi invoices need.',
    highlights: [
      { title: 'Customer records', text: 'VAT number check, structured address and a credit limit for each customer.' },
      { title: 'Tax invoices', text: 'Printable tax invoices for every sale.' },
      { title: 'Payments', text: 'Record customer payments and match them to their invoices.' },
      { title: 'Statements and ageing', text: 'Customer statements with a running balance, and an ageing report of what is overdue.' },
    ],
    steps: [
      'Add a customer with their VAT number.',
      'Create and print the invoice.',
      'Record the payment when it arrives.',
    ],
    where: 'In QriousQR ERP at erp.qriousqr.com.',
    related: ['accounting', 'zatca', 'reports'],
  },
  {
    slug: 'zatca',
    group: 'erp',
    icon: 'shield',
    name: 'ZATCA e-invoicing',
    short: 'Phase 2 e-invoicing: invoices are signed and sent to ZATCA for you.',
    title: 'ZATCA phase 2 e-invoicing, handled',
    intro:
      'Connect your company to ZATCA once. After that, invoices and receipts are signed and sent to ZATCA automatically, and each one carries the required QR code.',
    highlights: [
      { title: 'Guided onboarding', text: 'Connect to ZATCA from the settings screen with the one-time code from the Fatoora portal.' },
      { title: 'Signed automatically', text: 'Each invoice is signed and sent without extra steps for your staff.' },
      { title: 'Clear status', text: 'See which documents were accepted and which need attention.' },
      { title: 'QR code on every receipt', text: 'POS receipts and invoices carry the ZATCA QR code.' },
    ],
    steps: [
      'Get a one-time code from the Fatoora portal.',
      'Enter it in the ZATCA settings to connect.',
      'Sell as usual. Invoices are signed and sent for you.',
    ],
    where: 'In QriousQR ERP at erp.qriousqr.com.',
    related: ['pos', 'invoicing', 'accounting'],
  },
  {
    slug: 'promotions',
    group: 'erp',
    icon: 'tag',
    name: 'Promotions and loyalty',
    short: 'Percentage off, set prices and buy X get Y deals at the till, plus loyalty points for regulars.',
    title: 'Promotions that apply themselves at the till',
    intro:
      'Set up a promotion once and the POS applies it automatically. Loyalty members collect points on their purchases.',
    highlights: [
      { title: 'Promotion types', text: 'Percentage off, a fixed price, or buy X get Y.' },
      { title: 'Applied automatically', text: 'The POS finds the right promotion and shows it on the receipt.' },
      { title: 'Loyalty members', text: 'Find members at the till and keep their history.' },
      { title: 'See what works', text: 'Promotion and loyalty reports show how often each one is used and what it is worth.' },
    ],
    steps: [
      'Create a promotion and choose when it runs.',
      'The POS applies it to matching sales.',
      'Check the results in the reports.',
    ],
    where: 'In QriousQR ERP at erp.qriousqr.com.',
    related: ['pos', 'reports', 'loyalty-coupons'],
  },
  {
    slug: 'reports',
    group: 'erp',
    icon: 'report',
    name: 'Reports and dashboard',
    short: 'A live dashboard and detailed reports, exported to Excel or emailed to you.',
    title: 'Your numbers, ready when you are',
    intro:
      'Open the dashboard for today\'s key numbers, or dig into detailed reports. Export any report to Excel, or have reports emailed to you daily, weekly or monthly.',
    highlights: [
      { title: 'Dashboard', text: 'Today\'s sales and key figures for your role, at a glance.' },
      { title: 'Sales reports', text: 'Sales compared with the previous period, broken down in ten ways, and by time of day.' },
      { title: 'Voids, refunds and waste', text: 'See what was voided, refunded or thrown away, and by whom.' },
      { title: 'Preparation time', text: 'How long orders take, from the kitchen display.' },
      { title: 'Excel export', text: 'Download reports to Excel for your accountant.' },
      { title: 'Email reports', text: 'Daily, weekly or monthly reports delivered to your inbox.' },
    ],
    steps: [
      'Open Reports in QriousQR ERP.',
      'Pick a report and a date range.',
      'Export to Excel or schedule it by email.',
    ],
    where: 'In QriousQR ERP at erp.qriousqr.com.',
    related: ['pos', 'accounting', 'kitchen-display'],
  },
  {
    slug: 'documents',
    group: 'erp',
    icon: 'sign',
    name: 'Documents and e-signature',
    short: 'Attach files to your invoices, bills and employees, and send documents for signature online.',
    title: 'Keep your files in order and get documents signed online',
    intro:
      'Attach files to the records they belong to, and send contracts and forms for signature. Signers open an email link, sign online in the order you choose, and you get a signed PDF.',
    highlights: [
      { title: 'Files where they belong', text: 'Attach PDFs and images, up to 20 MB each, to invoices, bills, payments, purchase orders, employees and more.' },
      { title: 'Signing in order', text: 'Choose who signs first. The next signer is invited when the previous one has signed.' },
      { title: 'Place signature boxes', text: 'Click on the page to place each signer\'s box.' },
      { title: 'No account for signers', text: 'Signers sign from an email link. They do not need a QriousQR account.' },
      { title: 'Signature IDs', text: 'Each signature carries a unique code printed on the signed PDF.' },
    ],
    steps: [
      'Upload the document and add the signers.',
      'Place the signature boxes on the page.',
      'Send it, and download the signed PDF when everyone has signed.',
    ],
    where: 'In QriousQR ERP at erp.qriousqr.com.',
    related: ['accounting', 'invoicing', 'team'],
  },
];

export const FEATURES_BY_SLUG = Object.fromEntries(FEATURES.map((f) => [f.slug, f]));

export function featuresInGroup(groupKey) {
  return FEATURES.filter((f) => f.group === groupKey);
}
