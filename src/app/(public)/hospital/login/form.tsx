"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { Building2, Check, ChevronDown, LogIn, MapPin, Search, X } from "lucide-react";
import { useT } from "@/components/lang";
import { api, Spinner } from "@/components/client";

type H = { code: string; nameAr: string; nameEn: string; city: string };

// City names are stored in English; show and search them in Arabic too.
const CITY_AR: Record<string, string> = {
  Riyadh: "الرياض", Jeddah: "جدة", Makkah: "مكة المكرمة", Mecca: "مكة المكرمة", Madinah: "المدينة المنورة", Medina: "المدينة المنورة",
  Dammam: "الدمام", Khobar: "الخبر", "Al Khobar": "الخبر", Dhahran: "الظهران", Qatif: "القطيف", "Al Ahsa": "الأحساء", Hofuf: "الهفوف",
  Jubail: "الجبيل", "Hafar Al-Batin": "حفر الباطن", Taif: "الطائف", Abha: "أبها", "Khamis Mushait": "خميس مشيط", Bisha: "بيشة",
  Tabuk: "تبوك", Hail: "حائل", Buraidah: "بريدة", Unaizah: "عنيزة", "Ar Rass": "الرس", Jazan: "جازان", Sabya: "صبيا", Najran: "نجران",
  "Al Baha": "الباحة", Baljurashi: "بلجرشي", Arar: "عرعر", Sakaka: "سكاكا", "Al Qurayyat": "القريات", Yanbu: "ينبع", Rabigh: "رابغ",
  "Al Qunfudhah": "القنفذة", "Al Kharj": "الخرج", Majmaah: "المجمعة",
  "Al Zulfi": "الزلفي", Shaqra: "شقراء", Diriyah: "الدرعية", Dawadmi: "الدوادمي", Afif: "عفيف", "Wadi Al Dawasir": "وادي الدواسر", "Al Aflaj": "الأفلاج", "Al Quwayiyah": "القويعية", "Hotat Bani Tamim": "حوطة بني تميم", "Al Muzahimiyah": "المزاحمية", Rumah: "رماح", Thadiq: "ثادق", Huraymila: "حريملاء", "Al Ghat": "الغاط", "Al Sulayyil": "السليل", Durma: "ضرما", Marat: "مرات", "Al Dilam": "الدلم", "Al Lith": "الليث", "Al Jamoum": "الجموم", "Al Kamil": "الكامل", Khulais: "خليص", Turabah: "تربة", Ranyah: "رنية", "Al Khurmah": "الخرمة", "Al Muwayh": "المويه", Adham: "أضم", Bahrah: "بحرة", "Al Ula": "العلا", Badr: "بدر", Khaybar: "خيبر", "Al Hanakiyah": "الحناكية", "Mahd Al Dhahab": "مهد الذهب", "Wadi Al Fara": "وادي الفرع", "Al Ais": "العيص", "Al Bukayriyah": "البكيرية", "Al Badaya": "البدائع", "Al Mithnab": "المذنب", "Riyadh Al Khabra": "رياض الخبراء", "Uyun Al Jiwa": "عيون الجواء", "Al Asyah": "الأسياح", "Al Nabhaniyah": "النبهانية", "Al Shimasiyah": "الشماسية", "Uqlat Al Suqur": "عقلة الصقور", Dariyah: "ضرية", "Al Khafji": "الخفجي", "Ras Tanura": "رأس تنورة", Abqaiq: "بقيق", "Al Nairyah": "النعيرية", "Qaryat Al Ulya": "قرية العليا", Safwa: "صفوى", "Al Oyun": "العيون", Salwa: "سلوى", Muhayil: "محايل عسير", "Al Namas": "النماص", "Sarat Abidah": "سراة عبيدة", "Rijal Almaa": "رجال ألمع", Tathleeth: "تثليث", "Ahad Rafidah": "أحد رفيدة", "Dhahran Al Janub": "ظهران الجنوب", "Sabt Al Alayah": "سبت العلايا", "Al Majaridah": "المجاردة", Tanomah: "تنومة", Bareq: "بارق", "Al Birk": "البرك", Duba: "ضباء", "Al Wajh": "الوجه", Umluj: "أملج", Tayma: "تيماء", Haql: "حقل", "Al Bad": "البدع", Baqaa: "بقعاء", "Al Ghazalah": "الغزالة", "Al Shinan": "الشنان", Mawqaq: "موقق", "Al Hait": "الحائط", "Al Shamli": "الشملي", Rafha: "رفحاء", Turaif: "طريف", "Al Uwayqilah": "العويقيلة", "Dumat Al Jandal": "دومة الجندل", Tabarjal: "طبرجل", "Abu Arish": "أبو عريش", Samtah: "صامطة", Baish: "بيش", "Ahad Al Masarihah": "أحد المسارحة", "Al Darb": "الدرب", "Al Aridhah": "العارضة", Farasan: "فرسان", "Al Daer": "الداير", Damad: "ضمد", "Al Edabi": "العيدابي", Sharurah: "شرورة", Habuna: "حبونا", "Badr Al Janub": "بدر الجنوب", Yadamah: "يدمة", "Al Mikhwah": "المخواة", "Al Mandaq": "المندق", "Al Aqiq": "العقيق", Qilwah: "قلوة",
};
const CITY_EN: Record<string, string> = Object.fromEntries(Object.entries(CITY_AR).map(([en, ar]) => [ar, en]));
/** A city in the chosen language, whether it was saved in English or in Arabic. */
const cityAr = (c: string) => CITY_AR[c] ?? c;
const cityEn = (c: string) => CITY_EN[c] ?? c;

// ── Search: forgiving Arabic/English matching ─────────────────────────────
/** Normalise Arabic spelling variants (أ/إ/آ, ة/ه, ى/ي, tashkeel…), case and punctuation. */
function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
/** A word plus its forms without the Arabic article / attached prepositions (بجدة → جده, المدينه → مدينه). */
function forms(w: string) {
  const out = new Set([w]);
  const strip = (x: string) => (x.startsWith("ال") && x.length > 3 ? x.slice(2) : x);
  out.add(strip(w));
  if (/^[وبلكف]/.test(w) && w.length > 3) { out.add(w.slice(1)); out.add(strip(w.slice(1))); }
  return [...out];
}
function editDistance(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}
type Indexed = H & { words: string[]; full: string; nameN: string };
function indexHospital(h: H): Indexed {
  const full = norm([h.nameAr, h.nameEn, h.city, cityAr(h.city), cityEn(h.city), h.code.replace(/-/g, " ")].join(" "));
  return { ...h, full, nameN: norm(h.nameAr + " " + h.nameEn), words: [...new Set(full.split(" ").flatMap(forms))] };
}
/** Score one query token against a hospital (0 = no match). */
function tokenScore(t: string, h: Indexed, fuzzy: boolean) {
  let best = 0;
  for (const tf of forms(t)) {
    for (const w of h.words) {
      if (w === tf) return 4;
      if (w.startsWith(tf)) best = Math.max(best, 3);
      else if (tf.length >= 3 && w.includes(tf)) best = Math.max(best, 2);
      else if (fuzzy && tf.length >= 4) {
        // typo tolerance: compare with the word (or its same-length start)
        const allowed = tf.length >= 7 ? 2 : 1;
        if (Math.min(editDistance(tf, w), editDistance(tf, w.slice(0, tf.length))) <= allowed) best = Math.max(best, 1);
      }
    }
  }
  if (!best && t.length >= 2 && h.full.includes(t)) best = 1.5;
  return best;
}
function rank(list: Indexed[], qn: string, fuzzy: boolean) {
  const tokens = qn.split(" ").filter(Boolean);
  const scored: { h: Indexed; s: number }[] = [];
  for (const h of list) {
    let s = 0;
    for (const t of tokens) {
      const ts = tokenScore(t, h, fuzzy);
      if (!ts) { s = 0; break; }
      s += ts;
    }
    if (!s) continue;
    if (h.nameN.includes(qn)) s += 3;
    if (h.nameN.startsWith(qn)) s += 1;
    scored.push({ h, s });
  }
  return scored.sort((a, b) => b.s - a.s).map((x) => x.h);
}
/** Exact/partial matches first; only if there are none, fall back to typo-tolerant matching. */
function searchHospitals(list: Indexed[], q: string) {
  const qn = norm(q);
  if (!qn) return list;
  const strict = rank(list, qn, false);
  return strict.length ? strict : rank(list, qn, true);
}

/** Hospital sign-in: choose the city, then the hospital (or search everything), then email + password. */
export function HospitalLogin({ hospitals, next }: { hospitals: H[]; next?: string }) {
  const { t, lang } = useT();
  const router = useRouter();
  const [city, setCity] = useState<string>("");
  const [code, setCode] = useState<string>("");
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const indexed = useMemo(() => hospitals.map(indexHospital), [hospitals]);
  const cityName = (c: string) => (lang === "ar" ? cityAr(c) : cityEn(c));
  const cities = useMemo(() => {
    const m = new Map<string, number>();
    for (const h of hospitals) m.set(h.city, (m.get(h.city) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => cityName(a[0]).localeCompare(cityName(b[0]), lang));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitals, lang]);
  const inCity = useMemo(() => (city ? indexed.filter((h) => h.city === city) : indexed), [indexed, city]);
  const shown = useMemo(() => {
    const r = searchHospitals(inCity, q);
    return q.trim() ? r : [...r].sort((a, b) => (lang === "ar" ? a.nameAr.localeCompare(b.nameAr, "ar") : a.nameEn.localeCompare(b.nameEn)));
  }, [inCity, q, lang]);
  const elsewhere = useMemo(() => (city && q.trim() && shown.length === 0 ? searchHospitals(indexed, q).length : 0), [city, q, shown, indexed]);
  const selected = hospitals.find((h) => h.code === code);

  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!code) return setErr(t("اختر المستشفى أولاً", "Choose your hospital first"));
        setBusy(true); setErr(null);
        const r = await api<{ redirect: string }>("/api/auth/hospital/login", { body: { email, password, hospitalCode: code } });
        setBusy(false);
        if (!r.ok) return setErr(r.message);
        router.push(next ?? r.data.redirect);
        router.refresh();
      }}
    >
      <div>
        <div className="label flex items-center justify-between">
          <span>{t("١. المدينة", "1. City")}</span>
          <span className="text-xs font-normal text-navy-400">{t(`${cities.length} مدينة · ${hospitals.length} مستشفى`, `${cities.length} cities · ${hospitals.length} hospitals`)}</span>
        </div>
        <CityPicker
          cities={cities}
          total={hospitals.length}
          value={city}
          onChange={(c) => { setCity(c); setErr(null); }}
          cityName={cityName}
        />
      </div>

      <div>
        <div className="label flex items-center justify-between">
          <span>{t("٢. المستشفى", "2. Hospital")}</span>
          <span className="text-xs font-normal text-navy-400">{t(`${shown.length} نتيجة`, `${shown.length} results`)}</span>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300 ltr:left-3 rtl:right-3" />
          <input
            type="text"
            className="input ltr:pl-9 ltr:pr-9 rtl:pl-9 rtl:pr-9"
            placeholder={t("ابحث: الملك فهد، تخصصي، أطفال، KFSH…", "Search: King Fahad, specialist, children, KFSH…")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={t("بحث عن مستشفى", "Search hospitals")}
            autoComplete="off"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label={t("مسح البحث", "Clear search")}
              className="absolute top-1/2 -translate-y-1/2 rounded-full p-1 text-navy-400 hover:bg-slate-100 ltr:right-2 rtl:left-2">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-2xl border border-slate-200 p-1.5" role="listbox" aria-label={t("المستشفيات", "Hospitals")}>
          {shown.length === 0 && (
            <div className="px-3 py-4 text-center text-sm text-navy-400">
              {t("لا يوجد مستشفى بهذا الاسم", "No hospital matches")}
              {elsewhere > 0 && (
                <button type="button" className="mt-2 block w-full font-semibold text-teal-700 hover:underline" onClick={() => setCity("")}>
                  {t(`يوجد ${elsewhere} نتيجة في مدن أخرى — اعرضها`, `${elsewhere} matches in other cities — show them`)}
                </button>
              )}
            </div>
          )}
          {shown.map((h) => {
            const on = h.code === code;
            return (
              <button
                key={h.code} type="button" role="option" aria-selected={on}
                onClick={() => { setCode(h.code); setErr(null); }}
                className={clsx("flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-start transition", on ? "border-teal bg-teal-50" : "border-transparent hover:bg-slate-50")}
              >
                <Building2 className={clsx("h-5 w-5 shrink-0", on ? "text-teal-700" : "text-navy-400")} />
                <span className="min-w-0 flex-1">
                  <span className={clsx("block truncate text-sm font-semibold", on ? "text-teal-800" : "text-navy-700")}>{lang === "ar" ? h.nameAr : h.nameEn}</span>
                  <span className="flex items-center gap-1 text-xs text-navy-400"><MapPin className="h-3 w-3" />{cityName(h.city)}</span>
                </span>
                {on && <Check className="h-5 w-5 shrink-0 text-teal-700" />}
              </button>
            );
          })}
        </div>
        {selected && (
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2 text-sm text-teal-800">
            <Check className="h-4 w-4 shrink-0" />
            <span className="truncate">{t("المختار:", "Selected:")} <b>{lang === "ar" ? selected.nameAr : selected.nameEn}</b> · {cityName(selected.city)}</span>
          </div>
        )}
      </div>

      <div>
        <label className="label" htmlFor="em">{t("٣. البريد الإلكتروني", "3. Email")}</label>
        <input id="em" type="email" className="input" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
      </div>
      <div>
        <label className="label" htmlFor="pw">{t("كلمة المرور", "Password")}</label>
        <input id="pw" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
      </div>
      {err && <div className="rounded-xl bg-emergency-50 px-3 py-2 text-sm text-emergency-700" role="alert">{err}</div>}
      <button className="btn-primary btn-lg w-full" disabled={busy}>
        {busy ? <Spinner /> : <LogIn className="h-5 w-5" />}{t("دخول", "Sign in")}
      </button>
    </form>
  );
}

/** City chooser: a button that opens a searchable list of cities. */
function CityPicker({ cities, total, value, onChange, cityName }: {
  cities: [string, number][]; total: number; value: string; onChange: (c: string) => void; cityName: (c: string) => string;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    setTimeout(() => searchRef.current?.focus(), 0);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const filtered = useMemo(() => {
    const qn = norm(q);
    if (!qn) return cities;
    return cities.filter(([c]) => {
      const hay = norm([c, cityAr(c), cityEn(c)].join(" "));
      return qn.split(" ").every((tok) => hay.split(" ").flatMap(forms).some((w) => w.startsWith(tok) || (tok.length >= 3 && w.includes(tok))));
    });
  }, [q, cities]);
  const pick = (c: string) => { onChange(c); setOpen(false); setQ(""); };
  const count = value ? cities.find(([c]) => c === value)?.[1] ?? 0 : total;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={clsx(
          "flex w-full items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-start transition",
          open ? "border-teal ring-2 ring-teal/20" : "border-slate-300 hover:border-slate-400",
        )}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><MapPin className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-navy-700">{value ? cityName(value) : t("كل المدن", "All cities")}</span>
          <span className="block text-xs text-navy-400">{t(`${count} مستشفى`, `${count} hospitals`)}</span>
        </span>
        {value && (
          <span
            role="button" tabIndex={0} aria-label={t("إلغاء اختيار المدينة", "Clear city")}
            onClick={(e) => { e.stopPropagation(); pick(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); pick(""); } }}
            className="rounded-full p-1 text-navy-400 hover:bg-slate-100"
          ><X className="h-4 w-4" /></span>
        )}
        <ChevronDown className={clsx("h-4 w-4 shrink-0 text-navy-400 transition", open && "rotate-180")} />
      </button>


      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300 ltr:left-3 rtl:right-3" />
              <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off"
                placeholder={t("ابحث عن مدينة…", "Search a city…")}
                className="w-full rounded-lg bg-slate-50 py-2 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-teal/20 ltr:pl-9 ltr:pr-3 rtl:pl-3 rtl:pr-9" />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto p-1.5" role="listbox">
            {!q && (
              <CityRow label={t("كل المدن", "All cities")} count={total} on={!value} onClick={() => pick("")} />
            )}
            {filtered.map(([c, n]) => <CityRow key={c} label={cityName(c)} count={n} on={value === c} onClick={() => pick(c)} />)}
            {filtered.length === 0 && <div className="px-3 py-4 text-center text-sm text-navy-400">{t("لا توجد مدينة بهذا الاسم", "No city matches")}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function CityRow({ label, count, on, onClick }: { label: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button type="button" role="option" aria-selected={on} onClick={onClick}
      className={clsx("flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm transition", on ? "bg-teal-50 font-semibold text-teal-800" : "text-navy-700 hover:bg-slate-50")}>
      <MapPin className={clsx("h-4 w-4 shrink-0", on ? "text-teal-700" : "text-navy-300")} />
      <span className="flex-1 truncate">{label}</span>
      <span className={clsx("rounded-full px-2 py-0.5 text-xs", on ? "bg-teal text-white" : "bg-slate-100 text-navy-500")}>{count}</span>
      {on && <Check className="h-4 w-4 text-teal-700" />}
    </button>
  );
}
