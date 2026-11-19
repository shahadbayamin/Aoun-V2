/** Slowly drifting particles (pure CSS), for dark or light backgrounds. */
export function Particles({ count = 26, tone = "bg-teal/25", className = "" }: { count?: number; tone?: string; className?: string }) {
  // deterministic pseudo-random layout so server and client markup match
  const rnd = (i: number, s: number) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const size = 4 + Math.round(rnd(i, 1) * 8);
        return (
          <span key={i} className={`absolute rounded-full ${tone}`}
            style={{ width: size, height: size, left: `${rnd(i, 2) * 100}%`, top: `${rnd(i, 3) * 100}%`,
              animation: `drift ${10 + rnd(i, 4) * 12}s ease-in-out ${-rnd(i, 5) * 20}s infinite alternate` }} />
        );
      })}
    </div>
  );
}

/** Soft colour blobs that drift behind content. */
export function Blobs({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 ${className}`}>
      <span className="absolute left-[8%] top-[10%] h-64 w-64 rounded-full bg-teal-100/70 blur-3xl [animation:blob_14s_ease-in-out_infinite]" />
      <span className="absolute bottom-[5%] right-[10%] h-72 w-72 rounded-full bg-pulse/15 blur-3xl [animation:blob_18s_ease-in-out_-6s_infinite_reverse]" />
    </div>
  );
}
