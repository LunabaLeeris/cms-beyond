'use client';

import * as React from 'react';
import type { HeroBgEffect } from '@/modules/settings/hero-config';

export interface HeroBackgroundCanvasProps {
  effect: HeroBgEffect;
  density: number;
  speed: number;
  opacity: number;
  tone: 'LIGHT' | 'DARK';
  /** Toggle 4-point bright flare sparkles in STARFIELD mode (default true) */
  includeFlares?: boolean;
  /** Optional upper cap on particle count for narrow containers like sidebars */
  maxParticles?: number;
}

interface StarParticle {
  x: number;
  y: number;
  radius: number;
  phase: number;
  twinkleSpeed: number;
  color: string;
  isFlare: boolean;
  vx: number;
  vy: number;
}

function createSeededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function HeroBackgroundCanvas({
  effect,
  density,
  speed,
  opacity,
  tone,
  includeFlares = true,
  maxParticles,
}: HeroBackgroundCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    if (effect === 'NONE') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isLightText = tone === 'LIGHT';
    const clampedDensity = Math.max(10, Math.min(100, density));
    const clampedSpeed = Math.max(10, Math.min(100, speed));
    const masterOpacity = Math.max(0.1, Math.min(1, opacity / 100));

    let width = 0;
    let height = 0;
    let particles: StarParticle[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const initParticles = () => {
      const rand = createSeededRandom(20260417);
      const rawCount =
        effect === 'CONSTELLATION'
          ? Math.round(18 + (clampedDensity / 100) * 42)
          : Math.round(35 + (clampedDensity / 100) * 115);
      const count = maxParticles ? Math.min(rawCount, maxParticles) : rawCount;

      const palette = isLightText
        ? ['#FFFFFF', '#FFFFFF', '#E0F2FE', '#7DD3FC', '#2ED45A', '#FBBF24']
        : ['#040A38', '#0B1554', '#2563EB', '#2ED45A'];

      particles = Array.from({ length: count }, (_, idx) => {
        const isFlare =
          includeFlares &&
          effect === 'STARFIELD' &&
          idx < Math.max(3, Math.round(count * 0.06));
        return {
          x: rand() * width,
          y: rand() * height,
          radius: isFlare ? 2.6 + rand() * 1.4 : 0.9 + rand() * 1.6,
          phase: rand() * Math.PI * 2,
          twinkleSpeed: 0.7 + rand() * 1.9,
          color: palette[idx % palette.length] ?? '#FFFFFF',
          isFlare,
          vx: (rand() - 0.5) * 18,
          vy: (rand() - 0.5) * 18,
        };
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    const drawStarfield = (t: number) => {
      const speedFactor = (clampedSpeed / 50) * 1.25;
      for (const p of particles) {
        const pulse = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * p.twinkleSpeed * speedFactor + p.phase));
        const alpha = pulse * masterOpacity;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        if (p.isFlare) {
          const arm = p.radius * (3.6 + pulse * 1.8);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - arm);
          ctx.quadraticCurveTo(p.x, p.y, p.x + arm, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + arm);
          ctx.quadraticCurveTo(p.x, p.y, p.x - arm, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - arm);
          ctx.closePath();
          ctx.fill();

          ctx.globalAlpha = Math.min(1, alpha * 1.15);
          ctx.fillStyle = isLightText ? '#FFFFFF' : '#040A38';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.75, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const drawConstellation = (dt: number) => {
      const moveScale = prefersReducedMotion ? 0 : (clampedSpeed / 55) * dt;
      const linkDist = Math.min(170, Math.max(95, Math.min(width, height) * 0.24));

      for (const p of particles) {
        p.x += p.vx * moveScale;
        p.y += p.vy * moveScale;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;
      }

      ctx.save();
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i]!;
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j]!;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < linkDist) {
            const strength = (1 - dist / linkDist) * 0.32 * masterOpacity;
            ctx.strokeStyle = isLightText
              ? `rgba(125, 211, 252, ${strength})`
              : `rgba(4, 10, 56, ${strength})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        ctx.globalAlpha = 0.75 * masterOpacity;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawOrbitGrid = (t: number) => {
      const gap = Math.max(26, Math.round(58 - (clampedDensity / 100) * 26));
      ctx.save();
      ctx.fillStyle = isLightText
        ? `rgba(148, 163, 184, ${0.22 * masterOpacity})`
        : `rgba(4, 10, 56, ${0.14 * masterOpacity})`;

      for (let gx = gap / 2; gx < width; gx += gap) {
        for (let gy = gap / 2; gy < height; gy += gap) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cx = width * 0.76;
      const cy = height * 0.56;
      const baseRadius = Math.min(width, height) * 0.22;
      const rot = t * (clampedSpeed / 140);

      for (let ring = 1; ring <= 3; ring += 1) {
        const r = baseRadius * ring * 0.78;
        ctx.strokeStyle = isLightText
          ? `rgba(125, 211, 252, ${(0.22 - ring * 0.04) * masterOpacity})`
          : `rgba(4, 10, 56, ${(0.16 - ring * 0.03) * masterOpacity})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        const angle = rot * (ring % 2 === 0 ? -0.8 : 1.1) + ring * 1.9;
        const ox = cx + Math.cos(angle) * r;
        const oy = cy + Math.sin(angle) * r;
        ctx.fillStyle = ring === 1 ? '#2ED45A' : isLightText ? '#7DD3FC' : '#040A38';
        ctx.globalAlpha = 0.85 * masterOpacity;
        ctx.beginPath();
        ctx.arc(ox, oy, ring === 1 ? 4.2 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    };

    const drawSpaceGlow = (t: number) => {
      const drift = t * (clampedSpeed / 120);
      const blobs = [
        {
          x: width * (0.78 + Math.sin(drift) * 0.04),
          y: height * (0.28 + Math.cos(drift * 0.8) * 0.05),
          r: Math.max(width, height) * 0.36,
          color: isLightText
            ? `rgba(46, 212, 90, ${0.15 * masterOpacity})`
            : `rgba(46, 212, 90, ${0.12 * masterOpacity})`,
        },
        {
          x: width * (0.22 + Math.cos(drift * 0.7) * 0.04),
          y: height * (0.76 + Math.sin(drift * 0.9) * 0.04),
          r: Math.max(width, height) * 0.42,
          color: isLightText
            ? `rgba(37, 99, 235, ${0.22 * masterOpacity})`
            : `rgba(4, 10, 56, ${0.08 * masterOpacity})`,
        },
      ];

      for (const b of blobs) {
        const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        grad.addColorStop(0, b.color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      if (effect === 'STARFIELD') {
        drawStarfield(elapsed);
      } else if (effect === 'CONSTELLATION') {
        drawConstellation(dt);
      } else if (effect === 'ORBIT_GRID') {
        drawOrbitGrid(elapsed);
      } else if (effect === 'SPACE_GLOW') {
        drawSpaceGlow(elapsed);
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    resize();
    renderFrame(performance.now());

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        resize();
        if (prefersReducedMotion) {
          renderFrame(performance.now());
        }
      });
      observer.observe(canvas);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [effect, density, speed, opacity, tone, includeFlares, maxParticles]);

  if (effect === 'NONE') {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-hero-effect={effect}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
