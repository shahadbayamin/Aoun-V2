import { TopBar } from "@/components/TopBar";
import { SiteFooter } from "@/components/SiteFooter";
import { HideOnAuth } from "@/components/PathAware";

export default async function L({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="flex flex-1 flex-col">{children}</main>
      <HideOnAuth><SiteFooter /></HideOnAuth>
    </div>
  );
}
