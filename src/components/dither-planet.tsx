'use client';

import {useEffect, useRef} from 'react';

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62,
  30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31,
  55, 23, 61, 29, 53, 21,
].map((v) => (v + 0.5) / 64);

const SPHERE = 0;
const RING = 1;
const DUST = 2;

const PIXEL_SIZE = 3;

const TILT_X = 0.42;
const TILT_Z = -0.32;
const LIGHT = normalize(-0.55, 0.5, 0.67);

const SHOCK_SPEED = 3.2;
const SHOCK_LIFE = 55;
const HOLD_DELAY = 180;

const BEAM_DURATION = 3.5;
const BEAM_FADE = 0.4;
const WARP_DURATION = 2.5;

function normalize(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

function createParticles(sphereCount: number, ringCount: number, dustCount: number) {
  const total = sphereCount + ringCount + dustCount;
  const kind = new Uint8Array(total);
  const a = new Float32Array(total);
  const b = new Float32Array(total);
  const c = new Float32Array(total);
  const d = new Float32Array(total);
  let i = 0;

  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let n = 0; n < sphereCount; n++, i++) {
    const y = 1 - (n / (sphereCount - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    kind[i] = SPHERE;
    a[i] = Math.cos(golden * n) * r;
    b[i] = y;
    c[i] = Math.sin(golden * n) * r;
  }

  for (let n = 0; n < ringCount; n++, i++) {
    let radius = 1.45 + Math.random() * 0.75;
    if (radius > 1.78 && radius < 1.86) radius += 0.1;
    kind[i] = RING;
    a[i] = radius;
    b[i] = Math.random() * Math.PI * 2;
    c[i] = 1.32 / Math.pow(radius, 1.5);
    d[i] = 0.22 + Math.random() * 0.3;
  }

  for (let n = 0; n < dustCount; n++, i++) {
    kind[i] = DUST;
    a[i] = 1.3 + Math.pow(Math.random(), 0.7) * 7;
    b[i] = Math.random() * Math.PI * 2;
    c[i] = 0.2 + Math.random() * 0.35;
    d[i] = (Math.random() - 0.5) * 0.4;
  }

  return {
    total,
    kind,
    a,
    b,
    c,
    d,
    ox: new Float32Array(total),
    oy: new Float32Array(total),
    vx: new Float32Array(total),
    vy: new Float32Array(total),
  };
}

function readBrandColor(el: HTMLElement) {
  const [r, g, b] = getComputedStyle(el)
    .getPropertyValue('--accent-rgb')
    .split(',')
    .map((n) => Number(n.trim()));
  return {r, g, b};
}

export function DitherPlanet({className}: {className?: string}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const color = readBrandColor(canvas);
    const solid = (190 << 24) | (color.b << 16) | (color.g << 8) | color.r;
    const dim = (95 << 24) | (color.b << 16) | (color.g << 8) | color.r;
    const faint = (50 << 24) | (color.b << 16) | (color.g << 8) | color.r;

    const frameInterval = 1000 / (window.matchMedia('(pointer: coarse)').matches ? 30 : 60);

    let p = createParticles(0, 0, 0);
    let width = 1;
    let height = 1;
    let cx = 0;
    let cy = 0;
    let radius = 1;
    let wide = false;
    let brightness = new Float32Array(1);
    let halo = new Float32Array(1);
    let image = ctx.createImageData(1, 1);
    let pixels = new Uint32Array(image.data.buffer);

    const pointer = {x: -999, y: -999, px: -999, py: -999, inside: false, down: false, downAt: 0, holding: false};
    const shocks: {x: number; y: number; age: number; power: number}[] = [];

    const ufo = {
      x: -1,
      y: 0,
      vx: 0,
      vy: 0,
      lookX: 0,
      lookY: 0.3,
      size: 8,
      state: 'cruise' as 'cruise' | 'beam' | 'warp',
      until: 0,
      nextBeam: 6,
    };

    let time = 0;
    let last = performance.now();
    let frame = 0;
    let visible = false;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.ceil(rect.width / PIXEL_SIZE));
      const nextHeight = Math.max(1, Math.ceil(rect.height / PIXEL_SIZE));
      if (nextWidth === width && nextHeight === height) return;
      width = nextWidth;
      height = nextHeight;
      canvas!.width = width;
      canvas!.height = height;
      wide = rect.width >= 900;
      cx = width * (wide ? 0.84 : 0.5);
      cy = height * (wide ? 0.6 : 0.16);
      radius = Math.min(width * (wide ? 0.1 : 0.18), height * (wide ? 0.2 : 0.12));
      brightness = new Float32Array(width * height);
      halo = new Float32Array(width * height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / radius;
          if (dist < 0.9 || dist > 1.6) continue;
          const rim = dist - 1.04;
          halo[y * width + x] = 0.32 * Math.exp(-(rim * rim) / 0.006) + 0.1 * Math.exp(-(rim * rim) / 0.08);
        }
      }
      const sphereCount = Math.round(Math.min(9000, Math.max(1500, radius * radius * 2.3)));
      p = createParticles(sphereCount, Math.round(sphereCount * 0.35), Math.round((width * height) / 90));
      ufo.size = Math.max(7, radius * 0.4);
      if (ufo.x < 0) {
        ufo.x = width * 0.1;
        ufo.y = height * 0.3;
      }
      image = ctx!.createImageData(width, height);
      pixels = new Uint32Array(image.data.buffer);
    }

    function splat(x: number, y: number, value: number, size: number) {
      const x0 = x | 0;
      const y0 = y | 0;
      for (let dy = 0; dy < size; dy++) {
        const yy = y0 + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = 0; dx < size; dx++) {
          const xx = x0 + dx;
          if (xx < 0 || xx >= width) continue;
          const idx = yy * width + xx;
          if (brightness[idx] < value) brightness[idx] = value;
        }
      }
    }

    function updateUfo(dt: number) {
      const left = width * (wide ? 0.05 : 0.08);
      const right = width * (wide ? 0.2 : 0.92);
      const top = height * 0.12;
      const bottom = height * (wide ? 0.62 : 0.32);
      let lookX = Math.sign(ufo.vx) * 0.7;
      let lookY = 0.3;

      if (ufo.state === 'warp') {
        if (time > ufo.until) {
          ufo.state = 'cruise';
          ufo.x = wide || ufo.vx < 0 ? -ufo.size * 3 : width + ufo.size * 3;
          ufo.y = top + (bottom - top) * Math.random();
          ufo.vx = ufo.x < 0 ? 1.5 : -1.5;
          ufo.vy = 0;
          ufo.nextBeam = time + 6 + Math.random() * 6;
        } else {
          ufo.vx = Math.max(-14, Math.min(14, ufo.vx * Math.pow(1.06, dt)));
        }
      } else {
        let tx = left + (right - left) * (0.5 - 0.5 * Math.cos(time * 0.13));
        let ty = top + (bottom - top) * (0.5 + 0.5 * Math.sin(time * 0.17 + 1));

        if (pointer.inside) {
          const dx = pointer.x - ufo.x;
          const dy = pointer.y - ufo.y;
          const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
          lookX = dx / dist;
          lookY = dy / dist;
          tx = pointer.x - lookX * ufo.size * 3.5;
          ty = pointer.y - lookY * ufo.size * 3.5;
          ufo.nextBeam = Math.max(ufo.nextBeam, time + 6);
          if (ufo.state === 'beam') ufo.until = Math.min(ufo.until, time + BEAM_FADE);
          const flee = ufo.size * 2.2;
          if (dist < flee) {
            const push = (1 - dist / flee) * 0.5 * dt;
            ufo.vx -= lookX * push;
            ufo.vy -= lookY * push;
          }
        } else if (ufo.state === 'beam') {
          tx = ufo.x;
          ty = ufo.y;
          lookX = 0;
          lookY = 1;
        }

        if (ufo.state === 'beam' && time > ufo.until) {
          ufo.state = 'cruise';
          ufo.nextBeam = time + 10 + Math.random() * 8;
        } else if (ufo.state === 'cruise' && time > ufo.nextBeam) {
          ufo.state = 'beam';
          ufo.until = time + BEAM_DURATION;
        }

        tx = Math.max(left, Math.min(right, tx));
        ty = Math.max(top, Math.min(bottom, ty));
        ufo.vx += ((tx - ufo.x) * 0.002 - ufo.vx * 0.035) * dt;
        ufo.vy += ((ty - ufo.y) * 0.002 - ufo.vy * 0.035) * dt;

        for (const shock of shocks) {
          const dx = ufo.x - shock.x;
          const dy = ufo.y - shock.y;
          const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
          const front = dist - shock.age * SHOCK_SPEED;
          if (front > -12 && front < 6) {
            const power = (1 - shock.age / SHOCK_LIFE) * 0.5 * shock.power * dt;
            ufo.vx += (dx / dist) * power;
            ufo.vy += (dy / dist) * power;
          }
        }
      }

      const ease = Math.min(1, 0.12 * dt);
      ufo.lookX += (lookX - ufo.lookX) * ease;
      ufo.lookY += (lookY - ufo.lookY) * ease;
      ufo.x += ufo.vx * dt;
      ufo.y += ufo.vy * dt;

      if (ufo.state !== 'beam') return 0;
      const elapsed = time - (ufo.until - BEAM_DURATION);
      return Math.max(0, Math.min(1, elapsed / BEAM_FADE, (ufo.until - time) / BEAM_FADE));
    }

    function drawUfo(beam: number, beamTop: number, beamLength: number) {
      const s = ufo.size;
      const bob = Math.sin(time * 2.2) * s * 0.08;
      const oy = ufo.y + bob;

      if (beam > 0) {
        for (let row = 0; row < beamLength; row++) {
          const along = row / beamLength;
          const halfWidth = s * (0.35 + 1.05 * along);
          const band = 0.75 + 0.25 * Math.sin(row * 0.9 - time * 10);
          for (let col = -halfWidth; col <= halfWidth; col++) {
            const edge = 1 - Math.abs(col) / halfWidth;
            splat(ufo.x + col, beamTop + bob + row, beam * 0.62 * (1 - along * 0.8) * band * Math.sqrt(edge), 1);
          }
        }
      }

      if (ufo.state === 'warp') {
        const dir = Math.sign(ufo.vx);
        for (let k = 1; k < 24; k++) splat(ufo.x - dir * k * 2, oy, 0.7 * (1 - k / 24), 1);
      }

      const tilt = Math.max(-0.35, Math.min(0.35, ufo.vx * 0.2 + ufo.lookX * 0.12));
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const blink = Math.floor(time * 6) % 4;
      const eyeOpen = time % 4.3 > 0.14;
      const pupilX = ufo.lookX * s * 0.2;
      const pupilY = -s * 0.22 + ufo.lookY * s * 0.1;
      const pupilRadius = Math.max(1.1, s * 0.14) ** 2;
      for (let y = -s; y <= s * 0.6; y++) {
        for (let x = -s - 1; x <= s + 1; x++) {
          const rx = x * ct + y * st;
          const ry = -x * st + y * ct;
          let value = 0;
          const body = (rx / s) ** 2 + (ry / (s * 0.3)) ** 2;
          if (body < 1) value = body > 0.7 ? 0.95 : ry < 0 ? 0.8 : 0.45;
          if (ry < -s * 0.1) {
            const dome = (rx / (s * 0.42)) ** 2 + ((ry + s * 0.22) / (s * 0.36)) ** 2;
            if (dome < 1) value = 0.4;
          }
          if (eyeOpen && (rx - pupilX) ** 2 + (ry - pupilY) ** 2 < pupilRadius) value = 1;
          for (let light = 0; light < 4; light++) {
            const lx = rx - (light - 1.5) * s * 0.42;
            const ly = ry - s * 0.08;
            if (lx * lx + ly * ly < 1.6) value = light === blink ? 1 : 0.55;
          }
          if (value > 0) splat(ufo.x + x, oy + y, value, 1);
        }
      }
    }

    function step(dt: number) {
      time += dt / 60;
      const spin = time * 0.12;
      const cs = Math.cos(spin);
      const ss = Math.sin(spin);
      const ctilt = Math.cos(TILT_X);
      const stilt = Math.sin(TILT_X);
      const ctz = Math.cos(TILT_Z);
      const stz = Math.sin(TILT_Z);

      const mvx = pointer.inside ? pointer.x - pointer.px : 0;
      const mvy = pointer.inside ? pointer.y - pointer.py : 0;
      pointer.px = pointer.x;
      pointer.py = pointer.y;
      pointer.holding = pointer.down && performance.now() - pointer.downAt > HOLD_DELAY;

      const beam = updateUfo(dt);
      const beamTop = ufo.y + ufo.size * 0.25;
      const beamLength = ufo.size * 5.5;

      const repelRadius = Math.max(14, radius * 0.4);
      const wellRadius = Math.max(40, radius * 1.4);
      const damping = Math.pow(0.9, dt);

      brightness.fill(0);

      const {ox, oy, vx, vy} = p;
      for (let i = 0; i < p.total; i++) {
        const k = p.kind[i];
        let x = 0;
        let y = 0;
        let z = 0;
        let light = 0;
        let size = 2;
        let spring = 0.025;

        if (k === DUST) {
          const r = p.a[i] * radius;
          const angle = p.b[i] + time * (0.05 / Math.sqrt(p.a[i]));
          x = cx + Math.cos(angle) * r;
          y = cy + Math.sin(angle) * r * 0.45 + p.d[i] * radius;
          z = 1;
          light = p.c[i];
          size = 1;
          spring = 0.008;
        } else {
          let lx: number;
          let ly: number;
          let lz: number;
          if (k === SPHERE) {
            lx = p.a[i] * cs + p.c[i] * ss;
            ly = p.b[i];
            lz = -p.a[i] * ss + p.c[i] * cs;
          } else {
            const angle = p.b[i] + time * p.c[i];
            lx = Math.cos(angle) * p.a[i];
            ly = 0;
            lz = Math.sin(angle) * p.a[i];
          }

          const y1 = ly * ctilt - lz * stilt;
          const z1 = ly * stilt + lz * ctilt;
          const x2 = lx * ctz - y1 * stz;
          const y2 = lx * stz + y1 * ctz;

          if (k === SPHERE) {
            if (z1 < 0) continue;
            const lambert = x2 * LIGHT[0] + y2 * LIGHT[1] + z1 * LIGHT[2];
            light = Math.max(0, lambert) * 0.95 + Math.pow(1 - z1, 3) * 0.25 + 0.04;
          } else {
            if (z1 < 0 && x2 * x2 + y2 * y2 < 1) continue;
            light = p.d[i];
            size = 1;
          }

          x = cx + x2 * radius;
          y = cy - y2 * radius;
          z = z1;
        }

        let fx = -ox[i] * spring;
        let fy = -oy[i] * spring;
        const px = x + ox[i];
        const py = y + oy[i];

        if (pointer.inside) {
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;

          if (pointer.holding) {
            if (dist < wellRadius) {
              const pull = (1 - dist / wellRadius) * 0.9;
              fx += (-dx / dist) * pull + (-dy / dist) * pull * 0.6;
              fy += (-dy / dist) * pull + (dx / dist) * pull * 0.6;
            }
          } else if (dist < repelRadius) {
            const falloff = (1 - dist / repelRadius) ** 2;
            fx += (dx / dist) * falloff * 2.4 + mvx * falloff * 0.5;
            fy += (dy / dist) * falloff * 2.4 + mvy * falloff * 0.5;
          }
        }

        if (beam > 0) {
          const along = (py - beamTop) / beamLength;
          if (along > -0.15 && along < 1) {
            const halfWidth = ufo.size * (0.35 + 1.05 * Math.max(0, along));
            const across = px - ufo.x;
            if (Math.abs(across) < halfWidth) {
              fx -= across * 0.012 * beam;
              fy -= 0.16 * beam;
            }
          }
        }

        for (const shock of shocks) {
          const dx = px - shock.x;
          const dy = py - shock.y;
          const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
          const front = dist - shock.age * SHOCK_SPEED;
          if (front > -10 && front < 4) {
            const power = (1 - shock.age / SHOCK_LIFE) * Math.exp(-(front * front) / 18) * 3.2 * shock.power;
            fx += (dx / dist) * power;
            fy += (dy / dist) * power;
          }
        }

        vx[i] = (vx[i] + fx * dt) * damping;
        vy[i] = (vy[i] + fy * dt) * damping;
        ox[i] += vx[i] * dt;
        oy[i] += vy[i] * dt;

        const speed = Math.abs(vx[i]) + Math.abs(vy[i]);
        splat(px, py, Math.min(1, light + speed * 0.12) * (k === DUST ? 1 : 0.55 + z * 0.45), size);
      }

      drawUfo(beam, beamTop, beamLength);

      for (let s = shocks.length - 1; s >= 0; s--) {
        const shock = shocks[s];
        const r = shock.age * SHOCK_SPEED;
        const fade = (1 - shock.age / SHOCK_LIFE) * 0.8;
        const steps = Math.max(24, Math.ceil(r * 6));
        for (let n = 0; n < steps; n++) {
          const angle = (n / steps) * Math.PI * 2;
          splat(shock.x + Math.cos(angle) * r, shock.y + Math.sin(angle) * r, fade, 1);
        }
        shock.age += dt;
        if (shock.age > SHOCK_LIFE) shocks.splice(s, 1);
      }
    }

    function draw() {
      pixels.fill(0);
      for (let y = 0; y < height; y++) {
        const row = (y & 7) * 8;
        const offset = y * width;
        for (let x = 0; x < width; x++) {
          const idx = offset + x;
          const value = brightness[idx] + halo[idx];
          if (value > BAYER[row + (x & 7)]) {
            pixels[idx] = value > 0.72 ? solid : value > 0.35 ? dim : faint;
          }
        }
      }
      ctx!.putImageData(image, 0, 0);
    }

    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      if (now - last < frameInterval - 2) return;
      const dt = Math.min(2, (now - last) / (1000 / 60));
      last = now;
      step(dt);
      draw();
    }

    function toLocal(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      const x = (e.clientX - rect.left) / PIXEL_SIZE;
      const y = (e.clientY - rect.top) / PIXEL_SIZE;
      return {x, y, inside: x >= 0 && y >= 0 && x <= width && y <= height};
    }

    function onPointerMove(e: PointerEvent) {
      if (!visible) return;
      const local = toLocal(e);
      if (!pointer.inside && local.inside) {
        pointer.px = local.x;
        pointer.py = local.y;
      }
      pointer.x = local.x;
      pointer.y = local.y;
      pointer.inside = local.inside;
    }

    function onPointerDown(e: PointerEvent) {
      onPointerMove(e);
      if (!visible || !pointer.inside) return;
      if ((e.target as Element).closest('a, button, input, textarea, select, [role="button"]')) return;
      const dx = pointer.x - ufo.x;
      const dy = pointer.y - ufo.y;
      if (ufo.state !== 'warp' && dx * dx + dy * dy < (ufo.size * 1.4) ** 2) {
        ufo.state = 'warp';
        ufo.until = time + WARP_DURATION;
        ufo.vx = ufo.x < width / 2 ? -2.5 : 2.5;
        ufo.vy = -0.4;
        shocks.push({x: ufo.x, y: ufo.y, age: 0, power: 1.6});
        return;
      }
      pointer.down = true;
      pointer.downAt = performance.now();
    }

    function onPointerUp() {
      if (!pointer.down) return;
      if (pointer.inside) shocks.push({x: pointer.x, y: pointer.y, age: 0, power: pointer.holding ? 2.4 : 1});
      pointer.down = false;
      pointer.holding = false;
    }

    function onPointerLeave() {
      pointer.inside = false;
      pointer.down = false;
    }

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion) {
        step(0);
        draw();
      }
    });
    resizeObserver.observe(canvas);
    resize();

    if (reducedMotion) {
      step(0);
      draw();
      return () => resizeObserver.disconnect();
    }

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      visible = entry.isIntersecting;
      pointer.inside = false;
      pointer.down = false;
      if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    });
    intersectionObserver.observe(canvas);

    window.addEventListener('pointermove', onPointerMove, {passive: true});
    window.addEventListener('pointerdown', onPointerDown, {passive: true});
    window.addEventListener('pointerup', onPointerUp, {passive: true});
    document.documentElement.addEventListener('pointerleave', onPointerLeave);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{imageRendering: 'pixelated'}}
    />
  );
}
