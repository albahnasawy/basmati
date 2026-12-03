export type Lang = 'ar' | 'en';

export const APP_META = {
  version: '1.2.0',
  releaseDate: '2026-12-02',
  installerName: 'Basmati-Pro-Setup-1.2.0.exe',
  installerSizeMB: '110 MB',
  installerBytes: '115,329,158',
  osRequirement: 'Windows 10 / 11 (x64)',
  downloadUrl:
    'https://github.com/albahnasawy/basmati/releases/download/v1.2.0/Basmati-Pro-Setup-1.2.0.exe',
  // Once published on Microsoft Store, paste either the 12-char Product ID (e.g. '9NXXXXXXXXXX')
  // or the full Store URL (e.g. 'https://apps.microsoft.com/detail/9NXXXXXXXXXX') to activate <ms-store-badge>.
  microsoftStoreProductId: '',
  microsoftStoreUrl: '',
  studioUrl: 'https://rightadvisorgroup.com/studio',
  whatsappUrl: 'https://wa.me/201000823808',
  phone: '+201000823808',
  developer: 'Right Advisor - Ahmed Al-Bahnasawy',
};

export interface SimulatedDevice {
  id: string;
  nameAr: string;
  nameEn: string;
  model: string;
  ip: string;
  port: number;
  employees: number;
  latencyMs: number;
  online: boolean;
}

export const INITIAL_DEVICES: SimulatedDevice[] = [
  {
    id: 'hq',
    nameAr: 'الإدارة الرئيسية',
    nameEn: 'Main HQ',
    model: 'ZKTeco K14',
    ip: '192.168.1.201',
    port: 4370,
    employees: 64,
    latencyMs: 12,
    online: true,
  },
  {
    id: 'factory',
    nameAr: 'بوابة المصنع',
    nameEn: 'Factory Gate',
    model: 'ZKTeco K40',
    ip: '192.168.1.202',
    port: 4370,
    employees: 118,
    latencyMs: 18,
    online: true,
  },
  {
    id: 'warehouse',
    nameAr: 'فرع المخازن',
    nameEn: 'Warehouse',
    model: 'ZKTeco iClock',
    ip: '192.168.2.15',
    port: 4370,
    employees: 36,
    latencyMs: 24,
    online: true,
  },
];

export interface PunchLog {
  id: string;
  empId: string;
  nameAr: string;
  nameEn: string;
  departmentAr: string;
  departmentEn: string;
  branchAr: string;
  branchEn: string;
  time: string;
  status: 'present' | 'late' | 'incomplete';
  sourceType: 'live' | 'device' | 'usb';
}

export const INITIAL_PUNCHES: PunchLog[] = [
  {
    id: 'p1',
    empId: '1042',
    nameAr: 'أحمد محمود السعيد',
    nameEn: 'Ahmed Mahmoud El-Saeed',
    departmentAr: 'المبيعات',
    departmentEn: 'Sales',
    branchAr: 'الإدارة الرئيسية',
    branchEn: 'Main HQ',
    time: '2026-12-02 08:54:12',
    status: 'present',
    sourceType: 'live',
  },
  {
    id: 'p2',
    empId: '1088',
    nameAr: 'سارة إبراهيم حسن',
    nameEn: 'Sara Ibrahim Hassan',
    departmentAr: 'الحسابات',
    departmentEn: 'Accounting',
    branchAr: 'الإدارة الرئيسية',
    branchEn: 'Main HQ',
    time: '2026-12-02 09:02:45',
    status: 'present',
    sourceType: 'device',
  },
  {
    id: 'p3',
    empId: '2014',
    nameAr: 'كريم طارق عبد الله',
    nameEn: 'Kareem Tarek Abdallah',
    departmentAr: 'خط الإنتاج أ',
    departmentEn: 'Production Line A',
    branchAr: 'بوابة المصنع',
    branchEn: 'Factory Gate',
    time: '2026-12-02 09:24:09',
    status: 'late',
    sourceType: 'live',
  },
  {
    id: 'p4',
    empId: '3007',
    nameAr: 'منى عادل مصطفى',
    nameEn: 'Mona Adel Mostafa',
    departmentAr: 'اللوجستيات',
    departmentEn: 'Logistics',
    branchAr: 'فرع المخازن',
    branchEn: 'Warehouse',
    time: '2026-12-02 08:49:33',
    status: 'present',
    sourceType: 'usb',
  },
];

export const EXTRA_SYNC_PUNCHES: PunchLog[] = [
  {
    id: 'p5',
    empId: '2051',
    nameAr: 'يوسف خالد المنشاوي',
    nameEn: 'Youssef Khaled El-Menshawy',
    departmentAr: 'خط الإنتاج ب',
    departmentEn: 'Production Line B',
    branchAr: 'بوابة المصنع',
    branchEn: 'Factory Gate',
    time: '2026-12-02 08:58:04',
    status: 'present',
    sourceType: 'live',
  },
  {
    id: 'p6',
    empId: '1109',
    nameAr: 'نورهان حسام الدين',
    nameEn: 'Nourhan Hossam El-Din',
    departmentAr: 'الموارد البشرية',
    departmentEn: 'Human Resources',
    branchAr: 'الإدارة الرئيسية',
    branchEn: 'Main HQ',
    time: '2026-12-02 09:19:27',
    status: 'late',
    sourceType: 'device',
  },
  {
    id: 'p7',
    empId: '3021',
    nameAr: 'محمد سامي الشريف',
    nameEn: 'Mohamed Samy El-Sherif',
    departmentAr: 'المستودعات',
    departmentEn: 'Warehousing',
    branchAr: 'فرع المخازن',
    branchEn: 'Warehouse',
    time: '2026-12-02 08:51:50',
    status: 'present',
    sourceType: 'live',
  },
];

export interface WeekTrendPoint {
  label: string;
  present: number;
  late: number;
  absent: number;
}

export const WEEK_TREND_DATA: WeekTrendPoint[] = [
  { label: '11-26', present: 176, late: 18, absent: 14 },
  { label: '11-27', present: 182, late: 15, absent: 11 },
  { label: '11-28', present: 169, late: 22, absent: 17 },
  { label: '11-29', present: 185, late: 12, absent: 11 },
  { label: '11-30', present: 179, late: 16, absent: 13 },
  { label: '12-01', present: 188, late: 11, absent: 9 },
  { label: '12-02', present: 180, late: 14, absent: 10 },
];

export const CHANGELOG_DATA = [
  {
    version: '1.2.0',
    date: '2026-12-02',
    badgeAr: 'الأحدث',
    badgeEn: 'Latest',
    itemsAr: [
      'دعم كامل للغتين العربية (RTL) والإنجليزية (LTR) مع التبديل الفوري من شاشة الدخول والشريط العلوي.',
      'شاشة تسجيل دخول مدمجة بكلمة مرور مشفّرة (بيانات افتراضية admin / admin) مع زر قفل فوري.',
      'جاهزية النشر عبر Microsoft Store مع ملفات الخصوصية والترخيص الرسمية.',
    ],
    itemsEn: [
      'Full Arabic (RTL) & English (LTR) bilingual interface with instant switching across login, header, and settings.',
      'Built-in login screen with encrypted local password protection (default admin / admin) plus quick lock.',
      'Microsoft Partner Center & Store packaging readiness with bilingual privacy and licensing metadata.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-02',
    badgeAr: 'تعدد الفروع',
    badgeEn: 'Multi-Branch',
    itemsAr: [
      'جدول إدارة عدة أجهزة بصمة (الإدارة، المصنع، الفروع) مع زر «سحب من جميع الأجهزة الآن».',
      'تعميم التوافق مع أجهزة ZKTeco على منفذ 4370 (K14 / K20 / K30 / K40 / iClock / F18).',
      'فحص التحديثات عن بُعد تلقائياً عند التشغيل مع إشعار علوي.',
    ],
    itemsEn: [
      'Multi-device management table across HQ, factory, and remote branches with one-click Pull All Devices.',
      'Unified protocol compatibility for ZKTeco port 4370 terminals (K14 / K20 / K30 / K40 / iClock / F18).',
      'Automated remote update checking on startup with an in-app notification banner.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-11-29',
    badgeAr: 'الإطلاق الأول',
    badgeEn: 'Initial Release',
    itemsAr: [
      'واجهة سطح مكتب حديثة بتصميم Windows 11 وخط Cairo مع الأرقام القياسية العربية (0–9).',
      'البحث التلقائي بالشبكة المحلية LAN/Wi-Fi + استيراد فلاشة USB (attlog.dat / user.dat).',
      'إدارة الموظفين والورديات (بما فيها الليلية) والإجازات والرواتب وتصدير Excel و PDF A4.',
    ],
    itemsEn: [
      'Modern Windows 11 desktop workspace with crisp local Cairo typography.',
      'LAN/Wi-Fi auto-discovery plus offline USB flash drive import (attlog.dat / user.dat).',
      'Employee sync, flexible/overnight shifts, leaves, automated payroll, and formatted Excel & A4 PDF reports.',
    ],
  },
];

export const PRIVACY_TEXT = {
  titleAr: 'سياسة الخصوصية — بصمتي Pro',
  titleEn: 'Privacy Policy — Basmati Pro',
  itemsAr: [
    'التخزين المحلي للبيانات: يتم حفظ جميع بيانات الموظفين وسجلات البصمات وإعدادات الأجهزة والورديات والإجازات والرواتب وبيانات الدخول (بكلمة مرور مشفّرة) محلياً فقط على جهازك في قاعدة بيانات SQLite آمنة.',
    'عدم جمع أو إرسال البيانات: لا يقوم التطبيق بجمع أو مشاركة أو إرسال أي بيانات موظفين أو سجلات حضور أو رواتب إلى أي خوادم خارجية أو أطراف ثالثة.',
    'استخدام الشبكة: يقتصر الاتصال بالشبكة على الاتصال المباشر بأجهزة البصمة داخل شبكتك المحلية (المنفذ 4370) وفحص توفر التحديثات عن بُعد (اختياري).',
    'تحكم كامل للمستخدم: يمكنك تصدير البيانات أو أخذ نسخة احتياطية أو استعادتها أو مسحها نهائياً في أي وقت من صفحة الإعدادات.',
  ],
  itemsEn: [
    'Local Data Storage: All employee profiles, attendance punches, device configs, shifts, leaves, payroll records, and encrypted credentials are stored exclusively on your local computer in a secure SQLite database.',
    'No Cloud Telemetry: Basmati Pro does not collect, sell, or transmit your employee records, attendance logs, or financial payroll data to any external server.',
    'Network Usage: Network communication is strictly limited to connecting with ZKTeco terminals on your local network (port 4370) and optional update availability checks.',
    'Full User Control: Export Excel/PDF reports, create or restore backups, or erase local records anytime from Settings.',
  ],
};

export const LICENSE_TEXT = {
  titleAr: 'اتفاقية ترخيص المستخدم النهائي — بصمتي Pro',
  titleEn: 'End-User License Agreement — Basmati Pro',
  itemsAr: [
    'الملكية وحقوق الطبع: برنامج بصمتي Pro وكافة واجهاته وتصميمه وشفرته المصدرية مملوكة حصرياً لشركة Right Advisor - Ahmed Al-Bahnasawy (© 2026)، ولا يجوز نسخه أو إعادة بيعه أو فك تجميعه دون إذن كتابي مسبق.',
    'نطاق الترخيص: يُمنح المرخَّص له حق تثبيت واستخدام البرنامج لإدارة شؤون الحضور والانصراف والرواتب داخل المنشأة المرخَّص لها فقط.',
    'ملكية البيانات: جميع بيانات الموظفين وسجلات البصمات والرواتب المخزنة محلياً على جهاز العميل تظل مملوكة بالكامل للعميل، مع التوصية بأخذ نسخ احتياطية دورية.',
    'الدعم الفني والتواصل الرسمي: Right Advisor - Ahmed Al-Bahnasawy · هاتف / واتساب: +201000823808 · الموقع: https://rightadvisorgroup.com/studio',
  ],
  itemsEn: [
    'Ownership & Copyright: Basmati Pro and all interfaces, design assets, and source code are the exclusive property of Right Advisor - Ahmed Al-Bahnasawy (© 2026). Unauthorized redistribution or reverse engineering is prohibited.',
    'License Scope: Grants the licensee the right to install and operate the software for attendance and payroll management within the licensed organization.',
    'Data Ownership: All employee records, biometric logs, and payroll databases stored locally remain 100% owned by the client.',
    'Official Support & Licensing: Right Advisor - Ahmed Al-Bahnasawy · Phone / WhatsApp: +201000823808 · Website: https://rightadvisorgroup.com/studio',
  ],
};

export const FAQ_ITEMS = [
  {
    id: 'compat',
    qAr: 'ما أجهزة البصمة المتوافقة مع برنامج بصمتي Pro؟',
    qEn: 'Which ZKTeco biometric devices are compatible with Basmati Pro?',
    aAr: 'يتوافق النظام مع جميع أجهزة ZKTeco التي تدعم بروتوكول الشبكة القياسي على منفذ 4370، مثل K14 وK20 وK30 وK40 وiClock وF18، ويمكنك ربط أكثر من جهاز لعدة فروع وإدارتها من شاشة واحدة.',
    aEn: 'Basmati Pro supports ZKTeco terminals running the standard port 4370 protocol—including K14, K20, K30, K40, iClock, and F18—and lets you manage multiple branch devices simultaneously.',
  },
  {
    id: 'prereq',
    qAr: 'هل يتطلب تشغيل البرنامج تثبيت برامج إضافية أو خادم سحابي؟',
    qEn: 'Does running the app require any extra software or a cloud server?',
    aAr: 'لا مطلقاً. حزمة التثبيت (110 MB) مستقلة ومدمجة بالكامل وتعمل فور التثبيت بنسبة 100% محلياً على جهازك دون إنترنت أو اشتراكات سحابية.',
    aEn: 'Not at all. The standalone 110 MB Windows installer works out of the box—100% locally on your PC with zero internet dependency or cloud fees.',
  },
  {
    id: 'fingerprints',
    qAr: 'هل تتأثر بصمات الموظفين المسجلة عند رفع الموظفين من Excel؟',
    qEn: 'Will existing fingerprint templates be lost when pushing employees from Excel?',
    aAr: 'لا. يقرأ البرنامج البصمات الحالية للموظف قبل التحديث ويحافظ على قوالب البصمة والأسماء العربية دون أي فقدان عند المزامنة بين Excel وجهاز البصمة.',
    aEn: 'No. Basmati Pro preserves existing biometric fingerprint templates and Arabic names intact whenever syncing or updating employee records from Excel to any selected terminal.',
  },
  {
    id: 'usb',
    qAr: 'ماذا لو كان أحد الفروع غير متصل بالشبكة المحلية LAN/Wi-Fi؟',
    qEn: 'What if a remote site has no LAN or Wi-Fi connection to the main PC?',
    aAr: 'يوفر البرنامج مسار استيراد مباشر عبر فلاشة USB لملفات attlog.dat و user.dat الخاصة بأجهزة ZKTeco، مما يسمح بدمج سجلات الفروع المنعزلة في قاعدة البيانات والرواتب فوراً.',
    aEn: 'You can pull attlog.dat and user.dat onto a USB drive from the terminal and import them directly into Basmati Pro to merge remote branch logs into daily attendance and payroll.',
  },
  {
    id: 'security',
    qAr: 'كيف تُحفظ البيانات وما بيانات تسجيل الدخول الافتراضية؟',
    qEn: 'Where is data stored and what are the default login credentials?',
    aAr: 'تُحفظ جميع بياناتك وسجلاتك داخل قاعدة بيانات SQLite محلية وآمنة على جهازك مع إمكانية النسخ الاحتياطي والاستعادة بضغطة واحدة. بيانات الدخول الافتراضية هي admin / admin بكلمة مرور مشفّرة ويمكن تغييرها في أي وقت من الإعدادات.',
    aEn: 'All employee and attendance records stay safely inside a local SQLite database on your PC with one-click backup & restore. Default login is admin / admin with encrypted password protection and can be changed anytime in Settings.',
  },
  {
    id: 'nightshift',
    qAr: 'هل يدعم النظام الورديات الليلية المتداخلة بين يومين وحساب الإضافي؟',
    qEn: 'Does it handle overnight cross-midnight shifts and automated overtime?',
    aAr: 'نعم، محرك الورديات يتعرف تلقائياً على الورديات الليلية التي تبدأ في يوم وتنتهي في صباح اليوم التالي، مع فترات السماح، حساب دقائق التأخير، الإضافي، الإجازات، والخصومات الشهرية آلياً.',
    aEn: 'Yes. The shift engine handles overnight schedules spanning midnight, grace periods, late minute deductions, overtime multipliers, official holidays, and approved leaves automatically.',
  },
];
