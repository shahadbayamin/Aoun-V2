"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { CloudUpload, ScanLine } from "lucide-react";
import { useT } from "./lang";

/** Every hospital both uploads imaging and receives/views it: one switch between the two tasks. */
export function HospitalNav() {
  const { t } = useT();
  const path = usePathname();
  const tabs = [
    { href: "/radiology", I: CloudUpload, label: t("رفع الأشعة", "Upload imaging"), on: path.startsWith("/radiology") },
    { href: "/er", I: ScanLine, label: t("فتح ملف المريض عن طريق مسح البطاقة", "Open the patient file by scanning the card"), on: path.startsWith("/er") },
  ];
  return (
    <nav className="border-b border-line/80 bg-white">
      <div className="mx-auto max-w-6xl overflow-x-auto px-4 py-2.5 sm:px-6" data-testid="hospital-nav">
        <div className="inline-flex gap-1 rounded-xl bg-canvas p-1">
          {tabs.map(({ href, I, label, on }) => (
            <Link key={href} href={href} aria-current={on ? "page" : undefined}
              className={clsx("inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
                on ? "bg-white text-teal-700 shadow-[0_1px_2px_rgba(14,42,51,.08)] ring-1 ring-line" : "text-navy-400 hover:text-navy")}>
              <I className="h-4 w-4" />{label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
