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
  Phone,
  Globe,
  CheckCircle2,
} from 'lucide-react';
import type { PageId } from '../types';

interface UserGuideProps {
  onNavigate: (page: PageId) => void;
}

interface GuideStep {
  step: number;
  title: string;
  target: PageId;
  buttonLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  points: string[];
}

const GUIDE_STEPS: GuideStep[] = [
  {
    step: 1,
    title: 'توصيل أجهزة البصمة بالواي فاي والشبكة المحلية (جهاز واحد أو عدة فروع)',
    target: 'device',
    buttonLabel: 'الانتقال إلى أجهزة البصمة',
    icon: Wifi,
    color: 'bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400',
    points: [
      'وصّل أجهزة بصمة ZKTeco بكابل إيثرنت في الراوتر، واتصل باللابتوب عبر الواي فاي على نفس الراوتر (لا حاجة لكابل مباشر باللابتوب).',
      'افتح صفحة "أجهزة البصمة" واضغط "بحث في الشبكة الآن" لاكتشاف عناوين IP للأجهزة تلقائياً على المنفذ 4370.',
      'يمكنك إضافة أكثر من جهاز بصمة (مثلاً: الإدارة، المصنع، الفروع) ثم الضغط على "سحب من جميع الأجهزة الآن" لجلب البصمات كلها بضغطة واحدة.',
    ],
  },
  {
    step: 2,
    title: 'إعداد الموظفين (سحب من الجهاز أو رفع عبر Excel)',
    target: 'employees',
    buttonLabel: 'الانتقال إلى الموظفون',
    icon: FileSpreadsheet,
    color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
    points: [
      'إذا كان الموظفون مسجلين بالفعل على الجهاز: اضغط "سحب من الجهاز" لجلب الأكواد والأسماء وعدد البصمات المسجلة.',
      'لإعداد الموظفين من ملف Excel: اضغط "تحميل قالب Excel" ثم املأ البيانات (الكود، الاسم الكامل، القسم، الراتب)، ثم اضغط "استيراد من Excel".',
      'بعد استيراد Excel، اضغط "رفع الكل للجهاز" واختر الجهاز المستهدف ليتم إرسال الموظفين مع الحفاظ التام على بصمات الأصابع المسجلة مسبقاً.',
    ],
  },
  {
    step: 3,
    title: 'ضبط الورديات والعطلات الرسمية',
    target: 'shifts',
    buttonLabel: 'الانتقال إلى الورديات والعطلات',
    icon: Clock,
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400',
    points: [
      'حدد مواعيد الحضور والانصراف لكل وردية، وفترة سماح التأخير (مثلاً 15 دقيقة)، وسماح الانصراف المبكر، والحد الأدنى لاحتساب الإضافي.',
      'يمكن تفعيل خيار "وردية ليلية" للورديات التي تمتد بعد منتصف الليل، وتعيين وردية افتراضية للموظفين الجدد.',
      'أضف العطلات الرسمية (الأعياد والإجازات القومية) حتى لا تُحسب أيام غياب، وتُحسب ساعات العمل فيها كإضافي.',
    ],
  },
  {
    step: 4,
    title: 'سحب البصمات والمراقبة الحية وملفات USB',
    target: 'attendance',
    buttonLabel: 'الانتقال إلى سجل الحضور والانصراف',
    icon: Fingerprint,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    points: [
      'اضغط زر "سحب سريع" في الشريط العلوي في أي وقت لجلب أحدث الحركات من الجهاز، مع منع تكرار أي بصمة محفوظة مسبقاً.',
      'من صفحة الجهاز يمكنك تفعيل "المراقبة الحية للبصمات" لظهور كل بصمة على الشاشة لحظياً فور تسجيلها.',
      'في حالة انقطاع الشبكة، يمكنك نقل الملفات من الجهاز إلى فلاشة USB ثم رفع ملف attlog.dat أو user.dat مباشرة من صفحة الجهاز.',
    ],
  },
  {
    step: 5,
    title: 'تسجيل الإجازات والأذونات والمأموريات',
    target: 'leaves',
    buttonLabel: 'الانتقال إلى الإجازات والأذونات',
    icon: CalendarOff,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    points: [
      'سجّل الإجازات (سنوية، مرضية، عارضة، أو بدون أجر) والمأموريات ليتم عكسها تلقائياً في تقارير الحضور والرواتب.',
      'عند تسجيل "إذن تأخير" أو "إذن انصراف مبكر" بعدد ساعات محدد، يقوم النظام بخصم مدة الإذن من دقائق التأخير أو الانصراف المبكر تلقائياً.',
    ],
  },
  {
    step: 6,
    title: 'حساب الرواتب والتقارير (Excel و PDF)',
    target: 'payroll',
    buttonLabel: 'الانتقال إلى الرواتب والخصومات',
    icon: Wallet,
    color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
    points: [
      'تُحسب الرواتب آلياً بناءً على الراتب الأساسي، وأيام الغياب، ودقائق التأخير، وبدل العمل الإضافي، مع إمكانية إضافة مكافآت أو خصومات يدوية لكل موظف.',
      'من صفحة "الرواتب" أو "التقارير والتصدير" يمكنك استخراج ملفات Excel (.xlsx) منسقة بالكامل أو ملفات PDF بمقاس A4 باللغة العربية.',
    ],
  },
  {
    step: 7,
    title: 'حفظ البيانات والنسخ الاحتياطي',
    target: 'settings',
    buttonLabel: 'الانتقال إلى الإعدادات',
    icon: Database,
    color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    points: [
      'يتم حفظ قاعدة البيانات محلياً وبشكل دائم على جهاز الكمبيوتر في مجلد بيانات التطبيق (%APPDATA%) حتى بعد التحديث.',
      'من صفحة "الإعدادات" يمكنك ضبط اسم الشركة، أيام الإجازة الأسبوعية، معامل الإضافي، وتحميل نسخة احتياطية (.db) أو استعادتها في أي وقت.',
    ],
  },
];

const FAQS = [
  {
    q: 'هل يجب أن يضغط الموظف على زر دخول أو خروج على جهاز البصمة؟',
    a: 'لا، النظام يرتب بصمات الموظف في اليوم زمنياً بشكل ذكي: أول بصمة تُعتبر دخولاً وآخر بصمة تُعتبر انصرافاً، مع تجاهل البصمات المكررة خلال دقيقتين.',
  },
  {
    q: 'هل السحب من جهاز K14 يمسح الأسماء العربية الكاملة الموجودة في البرنامج؟',
    a: 'لا، عند السحب من الجهاز يحافظ البرنامج على الأسماء العربية الكاملة المسجلة لديه، ولا يستبدلها إلا إذا كان الاسم غير مسجل أو اسماً افتراضياً.',
  },
  {
    q: 'ماذا أفعل إذا فشل الاتصال عبر الشبكة رغم صحة الـ IP؟',
    a: 'تأكد من تفعيل خيار "تخطي اختبار Ping قبل الاتصال"، وتأكد أن مفتاح الاتصال (Comm Key) يطابق الرقم الموجود في الجهاز (الافتراضي 0)، وجرب التبديل بين TCP و UDP.',
  },
  {
    q: 'هل يعمل البرنامج مع أجهزة ZKTeco أخرى غير K14؟',
    a: 'نعم، يدعم الأجهزة المتوافقة مع بروتوكول ZKTeco على المنفذ 4370 (مثل K14 و K20 و K30 و K40 و iClock و F18) بنفس هيكل البيانات.',
  },
];

export const UserGuide: React.FC<UserGuideProps> = ({ onNavigate }) => {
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
          <h3 className="text-lg font-extrabold">دليل المستخدم — بصمتي Pro</h3>
          <p className="text-sm text-teal-50 leading-relaxed">
            اتبع الخطوات السبع التالية لربط جهاز البصمة عبر الواي فاي أو الشبكة المحلية، وإدارة الموظفين والورديات والرواتب بكل سهولة.
          </p>
        </div>
        <button
          onClick={() => onNavigate('device')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-sm font-bold shadow-xs cursor-pointer"
        >
          <Wifi className="w-4 h-4" />
          <span>ابدأ بربط الجهاز الآن</span>
        </button>
      </div>

      {/* 7 Numbered Steps */}
      <div className="grid grid-cols-1 gap-4">
        {GUIDE_STEPS.map((item) => {
          const Icon = item.icon;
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
                      الخطوة {item.step}
                    </span>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {item.title}
                    </h4>
                  </div>
                </div>

                <button
                  onClick={() => onNavigate(item.target)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 dark:bg-slate-800 dark:hover:bg-teal-950/50 dark:text-slate-200 dark:hover:text-teal-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>{item.buttonLabel}</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>

              <ul className="space-y-2 pr-2 pt-1">
                {item.points.map((pt, idx) => (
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
          <span>أسئلة شائعة وحلول سريعة</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAQS.map((f, i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1.5"
            >
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">{f.q}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Support & Developer Card */}
      <div className="rounded-2xl bg-slate-900 text-white p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div>
          <p className="font-extrabold text-sm">الدعم الفني وتطوير الأنظمة — Right Advisor</p>
          <p className="text-slate-400 mt-0.5">تصميم وتطوير: Ahmed Al-Bahnasawy</p>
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
