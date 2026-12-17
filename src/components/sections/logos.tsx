'use client';

import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {AnimatePresence, motion, useReducedMotion} from 'framer-motion';
import {clientLogos, type ClientLogo} from '@/config/logos';
import {cn} from '@/lib/utils';

const SLOTS = 12;
const SWAP_INTERVAL = 2200;
const LOGO_AREA = 2800;
const MAX_WIDTH = 150;
const MAX_HEIGHT = 40;

const sizes = new Map<string, {width: number; height: number}>();

function opticalSize(naturalWidth: number, naturalHeight: number, scale = 1) {
  const aspect = naturalWidth / naturalHeight;
  let width = Math.sqrt(LOGO_AREA * aspect) * scale;
  let height = width / aspect;
  const fit = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
  width *= fit;
  height *= fit;
  return {width, height};
}

function visibleSlots() {
  if (window.matchMedia('(min-width: 1024px)').matches) return 12;
  if (window.matchMedia('(min-width: 640px)').matches) return 8;
  return 6;
}

function Logo({company}: {company: ClientLogo}) {
  const [size, setSize] = useState(() => sizes.get(company.logo));

  function measure(img: HTMLImageElement | null) {
    if (!img?.naturalWidth || sizes.has(company.logo)) return;
    const measured = opticalSize(img.naturalWidth, img.naturalHeight, company.scale);
    sizes.set(company.logo, measured);
    setSize(measured);
  }

  return (
    <motion.a
      href={company.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group absolute inset-0 flex items-center justify-center"
      initial={{opacity: 0, y: 8, filter: 'blur(4px)'}}
      animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
      exit={{opacity: 0, y: -8, filter: 'blur(4px)'}}
      transition={{duration: 0.6, ease: [0.22, 1, 0.36, 1]}}
    >
      <img
        src={company.logo}
        alt={company.name}
        loading="lazy"
        ref={measure}
        onLoad={(e) => measure(e.currentTarget)}
        className={cn(
          'object-contain transition-[filter,opacity] duration-300 [filter:brightness(0)_invert(1)_opacity(0.6)] group-hover:[filter:brightness(0)_invert(1)_opacity(1)]',
          !size && 'max-h-10 max-w-[140px] opacity-0',
        )}
        style={size}
      />
    </motion.a>
  );
}

export function Logos() {
  const t = useTranslations('logos');
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(() => clientLogos.slice(0, SLOTS));
  const paused = useRef(false);
  const lastSlot = useRef(-1);

  useEffect(() => {
    if (reducedMotion || clientLogos.length <= SLOTS) return;
    const section = sectionRef.current;
    if (!section) return;

    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(section);

    const timer = window.setInterval(() => {
      if (!visible || paused.current || document.hidden) return;
      setShown((current) => {
        const slots = Math.min(visibleSlots(), current.length);
        let slot = Math.floor(Math.random() * slots);
        if (slot === lastSlot.current) slot = (slot + 1) % slots;
        lastSlot.current = slot;
        const pool = clientLogos.filter((logo) => !current.includes(logo));
        const next = [...current];
        next[slot] = pool[Math.floor(Math.random() * pool.length)];
        return next;
      });
    }, SWAP_INTERVAL);

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      className="py-16 border-y border-white/5"
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
    >
      <h2 className="text-center text-sm text-white/60 uppercase tracking-widest mb-8">
        {t('heading')}
      </h2>
      <div className="mx-auto grid max-w-5xl grid-cols-3 gap-x-6 gap-y-8 px-4 sm:grid-cols-4 lg:grid-cols-6">
        {shown.map((company, slot) => (
          <div
            key={slot}
            className={cn('relative h-10', slot >= 8 ? 'hidden lg:block' : slot >= 6 && 'hidden sm:block')}
          >
            <AnimatePresence initial={false}>
              <Logo key={company.name} company={company} />
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}
