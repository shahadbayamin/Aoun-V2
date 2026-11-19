import { HeroNetwork } from "./landing/HeroNetwork";

/** Sign-in layout: the form on one side, the imaging panel on the other (large screens). */
export async function AuthShell({ title, subtitle, aside, children }: { title: string; subtitle: string; aside: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,460px)_1fr] lg:py-16">
      <div className="w-full">
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        <p className="mt-2 leading-relaxed text-navy-500">{subtitle}</p>
        <div className="card mt-8 p-6 sm:p-7">{children}</div>
      </div>
      <div className="hidden lg:block">
        <HeroNetwork className="ms-auto max-w-[480px]" />
        <p className="ms-auto mt-5 max-w-[480px] text-sm leading-relaxed text-navy-400">{aside}</p>
      </div>
    </div>
  );
}
