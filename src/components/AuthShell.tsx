import { Building2, FileScan, Hospital, ScanLine, Smartphone, Stethoscope } from "lucide-react";
import { Particles } from "./landing/Ambient";
import { LogoMark } from "./Logo";

/**
 * Sign-in layout: the form centred on a living background
 * (moving colour, drifting particles, rotating rings and floating care icons).
 */
export async function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; aside?: string; children: React.ReactNode }) {
  const floaters = [
    { I: FileScan, x: "9%", y: "18%", d: 0 },
    { I: Building2, x: "86%", y: "14%", d: 1.2 },
    { I: Stethoscope, x: "90%", y: "62%", d: 2.1 },
    { I: Smartphone, x: "12%", y: "72%", d: 0.6 },
    { I: Hospital, x: "22%", y: "44%", d: 1.8 },
    { I: ScanLine, x: "76%", y: "86%", d: 2.6 },
  ];
  return (
    <div className="relative isolate flex min-h-[calc(100svh-6rem)] flex-1 items-center justify-center overflow-hidden bg-film px-4 py-8">
      {/* moving colour */}
      <div aria-hidden className="absolute inset-0 -z-10 opacity-80 [background:linear-gradient(125deg,#0B1E24,#0E3B42,#0B1E24,#10474F,#0B1E24)] [background-size:300%_300%] [animation:aurora_14s_ease-in-out_infinite]" />
      {/* dotted grid */}
      <div aria-hidden className="absolute inset-0 -z-10 opacity-[.14] [background-image:radial-gradient(rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:26px_26px]" />
      {/* glow + rings behind the card */}
      <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(65,211,207,.22),transparent_62%)] [animation:glow_7s_ease-in-out_infinite]" />
        <svg viewBox="0 0 620 620" className="absolute inset-0 h-full w-full">
          <g style={{ transformOrigin: "310px 310px", animation: "spin 40s linear infinite" }}>
            <circle cx="310" cy="310" r="260" fill="none" stroke="#41D3CF" strokeOpacity=".25" strokeDasharray="4 12" />
            <circle cx="570" cy="310" r="6" fill="#41D3CF" />
          </g>
          <g style={{ transformOrigin: "310px 310px", animation: "spin 60s linear infinite reverse" }}>
            <circle cx="310" cy="310" r="300" fill="none" stroke="#41D3CF" strokeOpacity=".12" />
            <circle cx="310" cy="10" r="4" fill="#9CD3D9" />
            <circle cx="50" cy="460" r="3.5" fill="#9CD3D9" />
          </g>
        </svg>
      </div>
      <Particles count={40} tone="bg-pulse/30" className="-z-10" />
      {/* floating care icons */}
      {floaters.map(({ I, x, y, d }, i) => (
        <div key={i} aria-hidden className="absolute -z-10 hidden md:block" style={{ left: x, top: y }}>
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-film-800/80 text-pulse ring-1 ring-film-line backdrop-blur [animation:bob_6s_ease-in-out_infinite]" style={{ animationDelay: `${d}s` }}>
            <I className="h-6 w-6" />
          </div>
        </div>
      ))}

      {/* the form */}
      <div className="w-full max-w-[460px] animate-rise">
        <div className="mb-4 flex justify-center">
          <span className="relative">
            <span aria-hidden className="absolute inset-0 rounded-[18px] bg-pulse/30 [animation:ring_2.8s_cubic-bezier(.2,.6,.3,1)_infinite]" />
            <span className="relative block rounded-[18px] bg-white p-1.5 shadow-[0_0_40px_rgba(65,211,207,.45)]"><LogoMark size={40} /></span>
          </span>
        </div>
        <div className="rounded-[28px] border border-white/10 bg-white p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)] sm:px-8 sm:py-7">
          <h1 className="text-center font-display text-[26px] font-semibold">{title}</h1>
          <p className="mx-auto mt-1.5 max-w-[40ch] text-center text-sm leading-relaxed text-navy-500">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
