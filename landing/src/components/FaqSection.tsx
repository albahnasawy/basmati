import React from 'react';
import { Accordion } from '@heroui/react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS, type Lang } from '../data/content';
import { RevealBlock } from './MotionPrimitives';

export const FaqSection: React.FC<{ lang: Lang }> = ({ lang }) => {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  return (
    <section
      id="faq"
      className="py-20 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-100/50 dark:bg-slate-900/30"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
        <RevealBlock className="space-y-3">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white">
            {tr('الأسئلة الفنية الشائعة', 'Technical Questions & Answers')}
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300">
            {tr(
              'إجابات مباشرة حول توافق أجهزة ZKTeco، المزامنة مع Excel، وحفظ البيانات محلياً.',
              'Direct answers on ZKTeco hardware compatibility, Excel synchronization, and local SQLite security.'
            )}
          </p>
        </RevealBlock>

        <RevealBlock delay={0.05}>
          <Accordion variant="surface" defaultExpandedKeys={['compat']} className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <Accordion.Item
                key={item.id}
                id={item.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/95 px-2"
              >
                <Accordion.Heading>
                  <Accordion.Trigger className="w-full py-4 px-3 flex items-center justify-between gap-4 text-start font-extrabold text-sm sm:text-base text-slate-950 dark:text-white cursor-pointer">
                    <span>{tr(item.qAr, item.qEn)}</span>
                    <Accordion.Indicator className="shrink-0 text-teal-600 dark:text-teal-400">
                      <ChevronDown className="w-4 h-4" />
                    </Accordion.Indicator>
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body className="px-3 pb-4 pt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tr(item.aAr, item.aEn)}
                  </Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        </RevealBlock>
      </div>
    </section>
  );
};
