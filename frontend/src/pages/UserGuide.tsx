import React from 'react';
import {
  Wifi,
  FileSpreadsheet,
  Clock,
  Fingerprint,
  CalendarOff,
  Wallet,
  Database,
  HelpCircle,
  ArrowLeft,
  ArrowRight,
  Phone,
  Globe,
  CheckCircle2,
} from 'lucide-react';
import type { PageId } from '../types';
import { useI18n } from '../i18n';

interface UserGuideProps {
  onNavigate: (page: PageId) => void;
}

interface GuideStep {
  step: number;
  arTitle: string;
  enTitle: string;
  target: PageId;
  arBtn: string;
  enBtn: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  arPoints: string[];
  enPoints: string[];
}

const GUIDE_STEPS: GuideStep[] = [
  {
    step: 1,
    arTitle: 'توصيل أجهزة البصمة بالواي فاي والشبكة المحلية (جهاز واحد أو عدة فروع)',
    enTitle: 'Connecting Biometric Devices via Wi-Fi / LAN (Single or Multi-Branch)',
    target: 'device',
    arBtn: 'الانتقال إلى أجهزة البصمة',
    enBtn: 'Go to Devices',
    icon: Wifi,
    color: 'bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400',
    arPoints: [
      'وصّل أجهزة بصمة ZKTeco بكابل إيثرنت في الراوتر، واتصل باللابتوب عبر الواي فاي على نفس الراوتر (لا حاجة لكابل مباشر باللابتوب).',
      'افتح صفحة "أجهزة البصمة" واضغط "بحث في الشبكة الآن" لاكتشاف عناوين IP للأجهزة تلقائياً على المنفذ 4370.',
      'يمكنك إضافة أكثر من جهاز بصمة (مثلاً: الإدارة، المصنع، الفروع) ثم الضغط على "سحب من جميع الأجهزة الآن" لجلب البصمات كلها بضغطة واحدة.',
    ],
    enPoints: [
      'Connect ZKTeco devices to your router via Ethernet and connect your PC via Wi-Fi to the same router (no direct cable to PC needed).',
      'Open "Biometric Devices" and click "Scan Network Now" to automatically discover device IP addresses on port 4370.',
      'Add multiple devices (e.g. HQ, Factory, Branches) and click "Pull All Devices Now" to sync all logs in one click.',
    ],
  },
  {
    step: 2,
    arTitle: 'إعداد الموظفين (سحب من الجهاز أو رفع عبر Excel)',
    enTitle: 'Setting Up Employees (Pull from Device or Excel Import)',
    target: 'employees',
    arBtn: 'الانتقال إلى الموظفون',
    enBtn: 'Go to Employees',
    icon: FileSpreadsheet,
    color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
    arPoints: [
      'إذا كان الموظفون مسجلين بالفعل على الجهاز: اضغط "سحب من الجهاز" لجلب الأكواد والأسماء وعدد البصمات المسجلة.',
      'لإعداد الموظفين من ملف Excel: اضغط "تحميل قالب Excel" ثم املأ البيانات (الكود، الاسم الكامل، القسم، الراتب)، ثم اضغط "استيراد من Excel".',
      'بعد استيراد Excel، اضغط "رفع الكل للجهاز" واختر الجهاز المستهدف ليتم إرسال الموظفين مع الحفاظ التام على بصمات الأصابع المسجلة مسبقاً.',
    ],
    enPoints: [
      'If employees are already enrolled on the device, click "Pull from Device" to import codes, names, and fingerprint counts.',
      'To import from Excel: click "Excel Template", fill in employee details (Code, Full Name, Dept, Salary), then click "Import Excel".',
      'After importing, click "Push All to Device" and choose the target device to sync names while preserving all existing fingerprints.',
    ],
  },
  {
    step: 3,
    arTitle: 'ضبط الورديات والعطلات الرسمية',
    enTitle: 'Configuring Shifts & Public Holidays',
    target: 'shifts',
    arBtn: 'الانتقال إلى الورديات والعطلات',
    enBtn: 'Go to Shifts & Holidays',
    icon: Clock,
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400',
    arPoints: [
      'حدد مواعيد الحضور والانصراف لكل وردية، وفترة سماح التأخير (مثلاً 15 دقيقة)، وسماح الانصراف المبكر، والحد الأدنى لاحتساب الإضافي.',
      'يمكن تفعيل خيار "وردية ليلية" للورديات التي تمتد بعد منتصف الليل، وتعيين وردية افتراضية للموظفين الجدد.',
      'أضف العطلات الرسمية (الأعياد والإجازات القومية) حتى لا تُحسب أيام غياب، وتُحسب ساعات العمل فيها كإضافي.',
    ],
    enPoints: [
      'Set check-in/check-out times, late grace period (e.g. 15m), early leave grace, and minimum overtime threshold.',
      'Enable "Overnight Shift" for shifts crossing midnight, and set a default shift for newly added employees.',
      'Add official holidays so employees are not marked absent and holiday work counts as overtime.',
    ],
  },
  {
    step: 4,
    arTitle: 'سحب البصمات والمراقبة الحية وملفات USB',
    enTitle: 'Syncing Logs, Real-Time Monitor & USB Import',
    target: 'attendance',
    arBtn: 'الانتقال إلى سجل الحضور والانصراف',
    enBtn: 'Go to Attendance Logs',
    icon: Fingerprint,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    arPoints: [
      'اضغط زر "سحب سريع" في الشريط العلوي في أي وقت لجلب أحدث الحركات من الجهاز، مع منع تكرار أي بصمة محفوظة مسبقاً.',
      'من صفحة الجهاز يمكنك تفعيل "المراقبة الحية للبصمات" لظهور كل بصمة على الشاشة لحظياً فور تسجيلها.',
      'في حالة انقطاع الشبكة، يمكنك نقل الملفات من الجهاز إلى فلاشة USB ثم رفع ملف attlog.dat أو user.dat مباشرة من صفحة الجهاز.',
    ],
    enPoints: [
      'Click "Quick Sync" in the top bar anytime to pull new punches from all active devices without duplicates.',
      'Enable "Real-Time Live Monitor" on the Devices page to watch punches appear live on screen.',
      'If offline, export attlog.dat or user.dat to a USB flash drive from the device and upload it directly.',
    ],
  },
  {
    step: 5,
    arTitle: 'تسجيل الإجازات والأذونات والمأموريات',
    enTitle: 'Managing Leaves, Permissions & Business Trips',
    target: 'leaves',
    arBtn: 'الانتقال إلى الإجازات والأذونات',
    enBtn: 'Go to Leaves & Permissions',
    icon: CalendarOff,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    arPoints: [
      'سجّل الإجازات (سنوية، مرضية، عارضة، أو بدون أجر) والمأموريات ليتم عكسها تلقائياً في تقارير الحضور والرواتب.',
      'عند تسجيل "إذن تأخير" أو "إذن انصراف مبكر" بعدد ساعات محدد، يقوم النظام بخصم مدة الإذن من دقائق التأخير أو الانصراف المبكر تلقائياً.',
    ],
    enPoints: [
      'Record annual, sick, casual, or unpaid leaves and business trips to automatically reflect in attendance and payroll.',
      'Late arrival or early leave permissions automatically deduct permitted hours from late/early minutes.',
    ],
  },
  {
    step: 6,
    arTitle: 'حساب الرواتب والتقارير (Excel و PDF)',
    enTitle: 'Payroll Calculation & Reports (Excel / PDF)',
    target: 'payroll',
    arBtn: 'الانتقال إلى الرواتب والخصومات',
    enBtn: 'Go to Payroll',
    icon: Wallet,
    color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
    arPoints: [
      'تُحسب الرواتب آلياً بناءً على الراتب الأساسي، وأيام الغياب، ودقائق التأخير، وبدل العمل الإضافي، مع إمكانية إضافة مكافآت أو خصومات يدوية لكل موظف.',
      'من صفحة "الرواتب" أو "التقارير والتصدير" يمكنك استخراج ملفات Excel (.xlsx) منسقة بالكامل أو ملفات PDF بمقاس A4.',
    ],
    enPoints: [
      'Salaries are calculated automatically from base salary, absences, late minutes, overtime, plus manual bonuses/deductions.',
      'Export formatted Excel (.xlsx) sheets or A4 PDF reports directly from Payroll or Reports.',
    ],
  },
  {
    step: 7,
    arTitle: 'حفظ البيانات والنسخ الاحتياطي والأمان',
    enTitle: 'Data Persistence, Backups & Login Security',
    target: 'settings',
    arBtn: 'الانتقال إلى الإعدادات',
    enBtn: 'Go to Settings',
    icon: Database,
    color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    arPoints: [
      'يتم حفظ قاعدة البيانات محلياً وبشكل دائم على جهاز الكمبيوتر في مجلد بيانات التطبيق (%APPDATA%) حتى بعد التحديث.',
      'من صفحة "الإعدادات" يمكنك تغيير كلمة مرور الدخول (الافتراضية admin)، وتبديل اللغة (عربي RTL / إنجليزي LTR)، وتحميل نسخة احتياطية (.db).',
    ],
    enPoints: [
      'Your SQLite database is stored persistently in your local %APPDATA% folder and preserved across updates.',
      'In Settings, you can change the login password (default: admin/admin), switch Arabic/English, and download/restore (.db) backups.',
    ],
  },
];

const FAQS = [
  {
    arQ: 'هل يجب أن يضغط الموظف على زر دخول أو خروج على جهاز البصمة؟',
    arA: 'لا، النظام يرتب بصمات الموظف في اليوم زمنياً بشكل ذكي: أول بصمة تُعتبر دخولاً وآخر بصمة تُعتبر انصرافاً، مع تجاهل البصمات المكررة خلال دقيقتين.',
    enQ: 'Do employees need to press Check-in / Check-out keys on the device?',
    enA: 'No. The engine automatically sorts daily punches chronologically: first punch is Check-in, last punch is Check-out, and duplicate punches within 2 minutes are ignored.',
  },
  {
    arQ: 'هل السحب من الجهاز يمسح الأسماء المسجلة في البرنامج؟',
    arA: 'لا، عند السحب من الجهاز يحافظ البرنامج على الأسماء الكاملة المسجلة لديه، ولا يستبدلها إلا إذا كان الاسم غير مسجل أو اسماً افتراضياً.',
    enQ: 'Does pulling users from the device overwrite full names stored in the app?',
    enA: 'No. Pulling preserves existing full names in the local database and only fills missing or default names.',
  },
  {
    arQ: 'ماذا أفعل إذا فشل الاتصال عبر الشبكة رغم صحة الـ IP؟',
    arA: 'تأكد من تفعيل خيار "تخطي اختبار Ping قبل الاتصال"، وتأكد أن مفتاح الاتصال (Comm Key) يطابق الرقم الموجود في الجهاز (الافتراضي 0)، وجرب التبديل بين TCP و UDP.',
    enQ: 'What if network connection fails despite a valid IP?',
    enA: 'Enable "Skip Ping check before connecting", verify the Comm Key matches the device (default 0), and try switching between TCP and UDP.',
  },
  {
    arQ: 'هل يعمل البرنامج مع أجهزة ZKTeco مختلفة؟',
    arA: 'نعم، يدعم الأجهزة المتوافقة مع بروتوكول ZKTeco على المنفذ 4370 (مثل K14 و K20 و K30 و K40 و iClock و F18) بنفس هيكل البيانات.',
    enQ: 'Does it work with different ZKTeco models?',
    enA: 'Yes, it supports ZKTeco protocol devices on port 4370 (such as K14, K20, K30, K40, iClock, F18, and similar models).',
  },
];

export const UserGuide: React.FC<UserGuideProps> = ({ onNavigate }) => {
  const { isRTL, tr } = useI18n();
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const openWebsite = (url: string) => {
    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <div className="rounded-2xl bg-gradient-to-l from-teal-600 to-emerald-700 text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h3 className="text-lg font-extrabold">{tr('دليل المستخدم — بصمتي Pro', 'User Guide — Basmati Pro')}</h3>
          <p className="text-sm text-teal-50 leading-relaxed">
            {tr(
              'اتبع الخطوات السبع التالية لربط جهاز البصمة عبر الواي فاي أو الشبكة المحلية، وإدارة الموظفين والورديات والرواتب بكل سهولة.',
              'Follow these 7 steps to connect your biometric devices over Wi-Fi/LAN and manage employees, shifts, and payroll effortlessly.'
            )}
          </p>
        </div>
        <button
          onClick={() => onNavigate('device')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-sm font-bold shadow-xs cursor-pointer"
        >
          <Wifi className="w-4 h-4" />
          <span>{tr('ابدأ بربط الجهاز الآن', 'Connect Device Now')}</span>
        </button>
      </div>

      {/* 7 Numbered Steps */}
      <div className="grid grid-cols-1 gap-4">
        {GUIDE_STEPS.map((item) => {
          const Icon = item.icon;
          const pts = isRTL ? item.arPoints : item.enPoints;
          return (
            <div
              key={item.step}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
                      {tr(`الخطوة ${item.step}`, `Step ${item.step}`)}
                    </span>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {tr(item.arTitle, item.enTitle)}
                    </h4>
                  </div>
                </div>

                <button
                  onClick={() => onNavigate(item.target)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 dark:bg-slate-800 dark:hover:bg-teal-950/50 dark:text-slate-200 dark:hover:text-teal-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>{tr(item.arBtn, item.enBtn)}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              <ul className="space-y-2 ps-2 pt-1">
                {pts.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-1" />
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* FAQs */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-teal-600" />
          <span>{tr('أسئلة شائعة وحلول سريعة', 'Frequently Asked Questions')}</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAQS.map((f, i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1.5"
            >
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">{tr(f.arQ, f.enQ)}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{tr(f.arA, f.enA)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Support & Developer Card */}
      <div className="rounded-2xl bg-slate-900 text-white p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div>
          <p className="font-extrabold text-sm">
            {tr('الدعم الفني وتطوير الأنظمة — Right Advisor', 'Technical Support & Development — Right Advisor')}
          </p>
          <p className="text-slate-400 mt-0.5">
            {tr('تصميم وتطوير: Ahmed Al-Bahnasawy', 'Designed & Developed by: Ahmed Al-Bahnasawy')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-teal-300 font-bold tabular-nums" dir="ltr">
            <Phone className="w-4 h-4" />
            +201000823808
          </span>
          <button
            type="button"
            onClick={() => openWebsite('https://rightadvisorgroup.com/studio')}
            className="inline-flex items-center gap-1.5 text-teal-300 hover:text-teal-200 underline font-bold cursor-pointer"
            dir="ltr"
          >
            <Globe className="w-4 h-4" />
            rightadvisorgroup.com/studio
          </button>
        </div>
      </div>
    </div>
  );
};
