'use client';

import {useEffect, useRef} from 'react';

const GAP = 24;
const BASE_ALPHA = 0.03;
const MAX_ALPHA = 0.4;
const RADIUS = 150;

export function InteractiveDots({className}: {className?: string}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = {x: -1000, y: -1000};
    let frame = 0;

    function draw() {
      frame = 0;
      const {width, height} = canvas!;
      ctx!.clearRect(0, 0, width, height);
      for (let x = GAP; x < width; x += GAP) {
        for (let y = GAP; y < height; y += GAP) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const t = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / RADIUS);
          ctx!.beginPath();
          ctx!.arc(x, y, 1 + t * 1.5, 0, Math.PI * 2);
          ctx!.fillStyle = `rgba(16, 185, 129, ${BASE_ALPHA + (MAX_ALPHA - BASE_ALPHA) * t * t})`;
          ctx!.fill();
        }
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function resize() {
      const rect = canvas!.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas!.width = rect.width;
      canvas!.height = rect.height;
      schedule();
    }

    function onMouseMove(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      schedule();
    }

    function onMouseLeave() {
      mouse.x = -1000;
      mouse.y = -1000;
      schedule();
    }

    resize();
    window.addEventListener('resize', resize);
    if (!reducedMotion) {
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mouseleave', onMouseLeave);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{position: 'absolute', inset: 0, pointerEvents: 'auto', zIndex: 0}}
    />
  );
}
