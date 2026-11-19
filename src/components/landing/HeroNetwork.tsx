import { Building2, ScanLine, Smartphone, Stethoscope, FileScan, Hospital } from "lucide-react";
import { getT } from "@/lib/i18n";
import { LogoMark } from "../Logo";
import { Particles } from "./Ambient";

const W = 520, H = 440, C = { x: 260, y: 220 };

/**
 * Animated picture of the network: hospitals send imaging into Aoun (centre),
 * and it flows out to the doctor and the patient's phone. No personal data.
 */
export async function HeroNetwork({ className = "" }: { className?: string }) {
  const { t } = await getT();
  const nodes = [
    { x: 92, y: 86, I: FileScan, label: t("قسم الأشعة", "Radiology"), dir: "in" },
    { x: 430, y: 78, I: Building2, label: t("مستشفى", "Hospital"), dir: "in" },
    { x: 58, y: 250, I: Hospital, label: t("مستشفى", "Hospital"), dir: "in" },
    { x: 470, y: 250, I: Stethoscope, label: t("الطوارئ", "Emergency"), dir: "out" },
    { x: 130, y: 382, I: ScanLine, label: t("عيادة", "Clinic"), dir: "out" },
    { x: 392, y: 384, I: Smartphone, label: t("جوال المريض", "Patient’s phone"), dir: "out" },
  ] as const;
  const path = (n: { x: number; y: number }) => {
    const mx = (n.x + C.x) / 2 + (n.y < C.y ? -24 : 24), my = (n.y + C.y) / 2;
    return `M${n.x},${n.y} Q${mx},${my} ${C.x},${C.y}`;
  };
  const rev = (n: { x: number; y: number }) => {
    const mx = (n.x + C.x) / 2 + (n.y < C.y ? -24 : 24), my = (n.y + C.y) / 2;
    return `M${C.x},${C.y} Q${mx},${my} ${n.x},${n.y}`;
  };
  return (
    <div className={`relative overflow-hidden rounded-[32px] bg-film shadow-lift ring-1 ring-film-line ${className}`}>
      {/* soft moving glow + dotted grid */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(65,211,207,.16),transparent_60%)] [animation:glow_7s_ease-in-out_infinite]" />
      <div aria-hidden className="absolute inset-0 opacity-[.18] [background-image:radial-gradient(rgba(255,255,255,.5)_1px,transparent_1px)] [background-size:22px_22px]" />
      <Particles count={22} tone="bg-pulse/30" />
      <div className="relative" style={{ aspectRatio: `${W}/${H}` }} dir="ltr">
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          {nodes.map((n, i) => (
            <g key={i}>
              <path d={path(n)} fill="none" stroke="#24434C" strokeWidth="2" />
              <path d={path(n)} fill="none" stroke="#41D3CF" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 14" className="[animation:dash_1.6s_linear_infinite]" style={{ animationDirection: n.dir === "in" ? "normal" : "reverse", opacity: 0.55 }} />
              {[0, 1].map((k) => (
                <circle key={k} r="4.5" fill="#41D3CF">
                  <animateMotion dur="3.2s" begin={`${i * 0.45 + k * 1.6}s`} repeatCount="indefinite" path={n.dir === "in" ? path(n) : rev(n)} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
                  <animate attributeName="opacity" values="0;1;1;0" dur="3.2s" begin={`${i * 0.45 + k * 1.6}s`} repeatCount="indefinite" />
                </circle>
              ))}
            </g>
          ))}
        </svg>

        {/* orbit rings around the centre */}
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          <g style={{ transformOrigin: `${C.x}px ${C.y}px`, animation: "spin 22s linear infinite" }}>
            <circle cx={C.x} cy={C.y} r="92" fill="none" stroke="#41D3CF" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="3 9" />
            <circle cx={C.x + 92} cy={C.y} r="5" fill="#41D3CF" />
          </g>
          <g style={{ transformOrigin: `${C.x}px ${C.y}px`, animation: "spin 34s linear infinite reverse" }}>
            <circle cx={C.x} cy={C.y} r="132" fill="none" stroke="#41D3CF" strokeOpacity=".18" strokeWidth="1" />
            <circle cx={C.x} cy={C.y - 132} r="3.5" fill="#9CD3D9" />
            <circle cx={C.x - 114} cy={C.y + 66} r="3" fill="#9CD3D9" />
          </g>
        </svg>
        {/* centre: Aoun */}
        <div className="absolute" style={{ left: `${(C.x / W) * 100}%`, top: `${(C.y / H) * 100}%`, transform: "translate(-50%,-50%)" }}>
          <span aria-hidden className="absolute inset-0 rounded-[28px] bg-pulse/30 [animation:ring_2.8s_cubic-bezier(.2,.6,.3,1)_infinite]" />
          <span aria-hidden className="absolute inset-0 rounded-[28px] bg-pulse/20 [animation:ring_2.8s_cubic-bezier(.2,.6,.3,1)_1.4s_infinite]" />
          <div className="relative rounded-[28px] bg-white p-3 shadow-[0_0_60px_rgba(65,211,207,.45)]"><LogoMark size={72} /></div>
        </div>

        {nodes.map((n, i) => {
          const I = n.I;
          return (
            <div key={i} className="absolute flex flex-col items-center gap-2" style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, transform: "translate(-50%,-50%)" }}>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-film-800 text-pulse ring-1 ring-film-line [animation:bob_5s_ease-in-out_infinite] sm:h-14 sm:w-14" style={{ animationDelay: `${i * 0.6}s` }}>
                <I className="h-6 w-6" />
              </div>
              <span className="whitespace-nowrap rounded-full bg-film-800/80 px-2.5 py-0.5 font-display text-[11px] text-slate-200 ring-1 ring-film-line sm:text-xs" dir="auto">{n.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
