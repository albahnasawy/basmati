import React from 'react';
import { Card, Chip, Tabs, buttonVariants } from '@heroui/react';
import {
  Download,
  HardDriveDownload,
  KeyRound,
  MessageCircle,
} from 'lucide-react';
import { APP_META, CHANGELOG_DATA, type Lang } from '../data/content';
import { RevealBlock } from './MotionPrimitives';

export const DownloadHub: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  return (
    <section id="download" className="py-20 sm:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <RevealBlock className="max-w-3xl space-y-3">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white">
            {tr('حمّل بصمتي Pro لنظام Windows الآن', 'Download Basmati Pro for Windows')}
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300">
            {tr(
              'حزمة تثبيت رسمية مستقلة جاهزة للعمل الفوري على Windows 10 و Windows 11 بدون أي برامج أو متطلبات إضافية.',
              'Standalone Windows installer ready to run immediately on Windows 10 and Windows 11 with zero external setup.'
            )}
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Release Card using HeroUI v3 Card */}
          <RevealBlock className="lg:col-span-7">
            <Card className="rounded-3xl border border-teal-500/30 bg-white dark:bg-slate-900/95 p-6 sm:p-8 shadow-lg">
              <Card.Header className="p-0 flex !flex-row flex-wrap items-start sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <img
                    src="./logo.png"
                    alt="Basmati Pro"
                    className="w-14 h-14 rounded-2xl shadow-md shrink-0"
                  />
                  <div className="min-w-0 space-y-2">
                    <Card.Title className="text-xl sm:text-2xl !leading-snug font-black text-slate-950 dark:text-white">
                      {tr('بصمتي Pro — حزمة التثبيت الكاملة', 'Basmati Pro — Desktop Installer')}
                    </Card.Title>
                    <Card.Description className="text-xs sm:text-sm !leading-relaxed text-slate-600 dark:text-slate-300 tabular-nums">
                      <span dir="ltr" className="inline-block break-words">
                        {APP_META.installerName} · {APP_META.installerSizeMB} · {APP_META.osRequirement}
                      </span>
                    </Card.Description>
                  </div>
                </div>

                <Chip variant="soft" color="success" size="md" className="font-bold shrink-0">
                  <Chip.Label className="tabular-nums">v{APP_META.version}</Chip.Label>
                </Chip>
              </Card.Header>

              <Card.Content className="p-0 mt-6 space-y-5">
                <div className="flex flex-wrap gap-3">
                  <a
                    href={APP_META.downloadUrl}
                    className={`${buttonVariants({ variant: 'primary', size: 'lg' })} rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold px-6 gap-2.5 shadow-md`}
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {tr(
                        `تحميل مباشر (${APP_META.installerSizeMB})`,
                        `Direct Download (${APP_META.installerSizeMB})`
                      )}
                    </span>
                  </a>

                  <a
                    href={APP_META.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${buttonVariants({ variant: 'outline', size: 'lg' })} rounded-2xl border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold px-5 gap-2`}
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-500" />
                    <span>{tr('طلب ترخيص أو دعم فني', 'Licensing & Support')}</span>
                  </a>
                </div>

                {/* System metadata & Default Credentials */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/75 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
                    <KeyRound className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-0.5">
                      <div className="font-extrabold text-slate-900 dark:text-white">
                        {tr('بيانات الدخول الافتراضية', 'Default Login Credentials')}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        {tr('المستخدم:', 'User:')}{' '}
                        <code className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono font-bold">
                          admin
                        </code>{' '}
                        · {tr('كلمة المرور:', 'Pass:')}{' '}
                        <code className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 font-mono font-bold">
                          admin
                        </code>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/75 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
                    <HardDriveDownload className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-0.5">
                      <div className="font-extrabold text-slate-900 dark:text-white">
                        {tr('تشغيل محلي بدون متطلبات', 'Zero Prerequisites')}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        {tr(
                          'لا يتطلب تثبيت أي برامج إضافية · حفظ محلي دائم لبياناتك',
                          'No extra software required · Persistent local storage'
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Card.Content>
            </Card>
          </RevealBlock>

          {/* Release History using HeroUI v3 Tabs */}
          <RevealBlock delay={0.08} className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">
                  {tr('سجل الإصدارات الرسمية', 'Official Release Notes')}
                </h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {APP_META.releaseDate}
                </span>
              </div>

              <Tabs defaultSelectedKey="1.2.0" variant="secondary" className="w-full">
                <Tabs.ListContainer>
                  <Tabs.List aria-label={tr('إصدارات بصمتي Pro', 'Basmati Pro Versions')}>
                    {CHANGELOG_DATA.map((rel) => (
                      <Tabs.Tab key={rel.version} id={rel.version} className="font-bold text-xs tabular-nums">
                        v{rel.version}
                        <Tabs.Indicator />
                      </Tabs.Tab>
                    ))}
                  </Tabs.List>
                </Tabs.ListContainer>

                {CHANGELOG_DATA.map((rel) => (
                  <Tabs.Panel key={rel.version} id={rel.version} className="pt-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-teal-700 dark:text-teal-300">
                        {tr(rel.badgeAr, rel.badgeEn)}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {rel.date}
                      </span>
                    </div>
                    <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                      {(lang === 'ar' ? rel.itemsAr : rel.itemsEn).map((item) => (
                        <li key={item} className="flex items-start gap-2.5 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0 mt-2" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Tabs.Panel>
                ))}
              </Tabs>
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
};
