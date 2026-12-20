"use client";

import { useEffect, useRef } from "react";

// Light snow falling through the night frame. Few flakes, slow, and the far
// ones small and faint, so it reads as cold air and not decoration. Drawn on
// one canvas, paused when off screen or in a hidden tab, and off entirely
// when reduced motion is on. With themed set, flakes take the canvas text
// colour, so CSS can tint them for a light background.
export function Snow({ count = 90, themed = false }: { count?: number; themed?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Depth runs from 0 (far) to 1 (near): near flakes are larger, brighter, faster.
    // A phone gets about a third of the flakes, and smaller ones, so the
    // snow stays light on a small screen.
    const phone = innerWidth < 640;
    const n = Math.round(count * (phone ? 0.35 : 1));
    const k = phone ? 0.65 : 1;
    const flakes = Array.from({ length: n }, () => {
      const z = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        z,
        r: (0.5 + z * 1.6) * k,
        vy: 0.15 + z * 0.55,
        phase: Math.random() * Math.PI * 2,
        a: 0.12 + z * 0.5,
        // About one in eight near flakes is a crystal, turning slowly.
        crystal: z > 0.72 && Math.random() < (phone ? 0.25 : 0.45),
        size: (4 + z * 5) * k,
        spin: (Math.random() - 0.5) * 0.01,
        rot: Math.random() * Math.PI,
      };
    });

    let raf = 0;
    let visible = true;
    let t = 0;
    const frame = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      const ink = themed ? getComputedStyle(canvas).color : "#e6f1f8";
      for (const f of flakes) {
        f.y += f.vy;
        f.x += Math.sin(t * 0.008 + f.phase) * (0.15 + f.z * 0.25);
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        // Flakes fade out toward the bottom, where the product window rises.
        const fade = Math.min(1, Math.max(0, (h - f.y) / (h * 0.35)));
        ctx.globalAlpha = f.a * fade;
        if (f.crystal) {
          f.rot += f.spin;
          crystal(ctx, f.x, f.y, f.size, f.rot, ink);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = ink;
          ctx.fill();
        }
      }
      if (visible) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting && !document.hidden;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);
    const onVis = () => {
      visible = !document.hidden;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [count, themed]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${themed ? "snow-ink" : ""}`}
    />
  );
}

// A six armed snow crystal: each arm has a pair of small branches.
function crystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  ink: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.7, r * 0.14);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.28, -r * 0.8);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.8);
  }
  ctx.stroke();
  ctx.restore();
}
