/** Two rows of city names drifting in opposite directions (pure CSS). */
export function CityMarquee({ cities }: { cities: string[] }) {
  const half = Math.ceil(cities.length / 2);
  const rows = [cities.slice(0, half), cities.slice(half)];
  return (
    <div className="relative mt-14 space-y-3 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]" dir="ltr" aria-hidden>
      {rows.map((row, r) => (
        <div key={r} className="flex w-max gap-3" style={{ animation: `marquee ${row.length * 2.4}s linear infinite`, animationDirection: r ? "reverse" : "normal" }}>
          {[...row, ...row].map((c, i) => (
            <span key={i} className="whitespace-nowrap rounded-full border border-film-line bg-film-800 px-4 py-2 font-display text-sm text-slate-200">{c}</span>
          ))}
        </div>
      ))}
    </div>
  );
}
