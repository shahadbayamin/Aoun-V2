"use client";
import { useEffect, useRef } from "react";

/** Thin bar at the top that fills as the page scrolls. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    };
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, []);
  return <div ref={ref} aria-hidden className="fixed inset-x-0 top-0 z-50 h-[3px] origin-[var(--line-origin)] scale-x-0 bg-gradient-to-l from-pulse via-teal to-teal-700" />;
}

/** Tilts its content toward the pointer, with a soft light that follows it. */
export function Tilt({ children, max = 7, className = "" }: { children: React.ReactNode; max?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(hover: none)").matches) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(1100px) rotateY(${(x - 0.5) * max}deg) rotateX(${(0.5 - y) * max}deg)`;
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
    };
    const leave = () => { el.style.transform = "perspective(1100px) rotateY(0) rotateX(0)"; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [max]);
  return (
    <div ref={ref} className={`group relative transition-transform duration-300 ease-out [transform-style:preserve-3d] ${className}`}>
      {children}
      <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[32px] opacity-0 transition-opacity duration-300 group-hover:opacity-100 [background:radial-gradient(420px_circle_at_var(--mx,50%)_var(--my,50%),rgba(65,211,207,.16),transparent_60%)]" />
    </div>
  );
}

/** Text whose words light up one by one as the section scrolls through the viewport. */
export function ScrollText({ text, className = "", accent }: { text: string; className?: string; accent?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-w]"));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { words.forEach((w) => (w.style.opacity = "1")); return; }
    const on = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      const lit = p * words.length;
      words.forEach((w, i) => { w.style.opacity = String(0.15 + 0.85 * Math.min(1, Math.max(0, lit - i))); });
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [text]);
  const words = text.split(" ");
  const accFrom = accent ? words.length - accent.split(" ").length : words.length;
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <span key={i} data-w className={`transition-opacity duration-200 ${i >= accFrom ? "font-semibold text-teal-700" : ""}`} style={{ opacity: 0.15 }}>{w} </span>
      ))}
    </p>
  );
}
