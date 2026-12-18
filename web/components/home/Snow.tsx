"use client";

import { useEffect, useRef } from "react";

// Light snow falling through the night frame. Few flakes, slow, and the far
// ones small and faint, so it reads as cold air and not decoration. Drawn on
// one canvas, paused when off screen or in a hidden tab, and off entirely
// when reduced motion is on.
export function Snow({ count = 90 }: { count?: number }) {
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
    const flakes = Array.from({ length: count }, () => {
      const z = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        z,
        r: 0.5 + z * 1.6,
        vy: 0.15 + z * 0.55,
        phase: Math.random() * Math.PI * 2,
        a: 0.12 + z * 0.5,
      };
    });

    let raf = 0;
    let visible = true;
    let t = 0;
    const frame = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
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
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "#e6f1f8";
        ctx.fill();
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
  }, [count]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
