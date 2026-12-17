'use client';

import {useTranslations} from 'next-intl';
import {Terminal} from '@/components/terminal';
import {Button} from '@/components/ui/button';
import {DitherPlanet} from '@/components/dither-planet';
import {Mail} from 'lucide-react';
import {siteConfig} from '@/config/site';
import {trackEvent} from '@/lib/analytics';

export function Hero() {
  const t = useTranslations('hero');

  const terminalLines = [
    {type: 'command' as const, text: t('command1')},
    {type: 'response' as const, text: t('response1')},
    {type: 'command' as const, text: t('command2')},
    {type: 'response' as const, text: t('response2')},
    {type: 'command' as const, text: t('command3')},
    {type: 'response' as const, text: t('response3')},
  ];

  return (
    <section className="relative min-h-[80vh] flex flex-col items-center justify-center px-4 pt-24 pb-16">
      <DitherPlanet className="absolute inset-0 h-full w-full pointer-events-none" />

      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-5 text-center">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
            {t('headline')}
          </h1>
          <p className="max-w-2xl text-base text-white/65 text-pretty sm:text-lg">
            {t.rich('offer', {brand: (chunks) => <bdi className="whitespace-nowrap">{chunks}</bdi>})}
          </p>
        </div>
        <Terminal lines={terminalLines} />

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Button
            asChild
            size="lg"
            className="bg-brand-500 hover:bg-brand-600 text-black font-semibold"
          >
            <a href={siteConfig.booking} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('cta_click', {location: 'hero', type: 'booking'})}>
              {t('cta')}
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-white/20 text-white/70 hover:text-white hover:border-white/40 gap-2"
          >
            <a href={`mailto:${siteConfig.email}`} onClick={() => trackEvent('cta_click', {location: 'hero', type: 'email'})}>
              <Mail className="w-4 h-4" />
              {siteConfig.email}
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
