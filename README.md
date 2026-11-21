# عون · Aoun V2

**Your scans, wherever you go.**

**🌐 Live: https://aoun-v2-rthk.vercel.app** — Arabic & English, works on any phone or computer.

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma-4169E1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)
![Languages](https://img.shields.io/badge/UI-Arabic_%7C_English-0E7C86)

<div dir="rtl">

**عون** منصة تربط المستشفيات ببعضها، فتنتقل أشعة المريض معه أينما ذهب. تُرفع الأشعة مرة واحدة في أي مستشفى، ويفتحها الطبيب في أي مستشفى آخر بمسح رمز QR من جوال المريض، دون تكرار الفحص ودون انتظار الملفات. تعمل بالعربية والإنجليزية، وتضم ٢٠٠ مستشفى في المملكة، ومساعداً ذكياً يلخّص الملف الطبي، وماسحاً ذكياً يقرأ أسماء الأدوية وخطوط الصيدلي من صور العلب.

</div>

<p align="center"><img src="docs/demo.gif" alt="Patient scans medicine boxes, then a doctor opens the patient's imaging" width="900"></p>
<p align="center"><sub>The patient scans two medicine boxes; a doctor at another hospital opens the patient's imaging.</sub></p>

Aoun links hospitals so a patient's X-rays, CT and MRI follow them. When a patient arrives at a different hospital, the doctor scans the patient's card and immediately sees the imaging, reports and key medical information from other hospitals — no repeated scans, no waiting for files.

### New in V2
- 🏥 **200 hospitals across Saudi Arabia** — doctors pick their city first, then their hospital, with fast search that tolerates typos (Arabic and English).
- 👩‍⚕️ **A doctor account for every hospital**, e.g. `fahad@alshifa.med`.
- 💊 **Smart medication scanner** — photograph several medicine boxes in one go (or one photo with several boxes). Aoun reads each medicine's name and the pharmacist's hand-drawn lines ( | · || · ||| or one slash ) and suggests how many times a day. The patient reviews everything, then saves all medicines with one button.
- ✨ **Tidier AI assistant** — the summary is laid out in clear rows: latest imaging, report, blood type, chronic diseases, allergies, medications.
- ✏️ **Report corrections** — the radiologist can correct a report after upload; the correction reaches the patient's record.
- 🎨 **Redesigned website** with motion: a live heartbeat line, an animated hospital network and centred sign-in pages.
- 🗂️ **Users page** to view and edit patients and doctors (`/manage` online, or the local database app).

> All patients, hospitals and doctors in this project are fictional and for demonstration only. The imaging is either synthetic or public, anonymised teaching material.
>
> Sample imaging and report text used in the live demo come from cases on [Radiopaedia.org](https://radiopaedia.org), shared under the Creative Commons [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) licence and used here for non-commercial demonstration.

---

## Screenshots

| Patient medical card | Smart medication scanner |
|---|---|
| <img src="docs/screenshots/patient-card.png" alt="Patient medical card with emergency QR code"> | <img src="docs/screenshots/medication-scanner.png" alt="Medication scanner review screen"> |
| **Doctor view after scanning the card** | **Hospital sign-in: city, then hospital** |
| <img src="docs/screenshots/doctor-record.png" alt="Doctor view of the patient record"> | <img src="docs/screenshots/hospital-signin.png" alt="Hospital sign-in with city and hospital search"> |
| **AI assistant summary** | **On the phone** |
| <img src="docs/screenshots/assistant.png" alt="AI assistant summary"> | <p align="center"><img src="docs/screenshots/mobile-card.png" alt="Medical card on a phone" width="260"></p> |

## The problem

A patient's imaging (X-ray, CT, MRI) stays inside the hospital that produced it. When the patient is treated elsewhere, especially in an emergency, the doctor often has no access to previous scans. This leads to repeated imaging, extra radiation exposure, higher costs and slower decisions.

## The solution

| Step | Who | What happens |
|---|---|---|
| 1 | Any hospital | Uploads one or more images with a report and presses **«حفظ وتأكيد»** (Save & Confirm) |
| 2 | Aoun | Verifies the file, encrypts it and links it to the correct patient automatically |
| 3 | Patient | Opens their digital medical card with a QR code, on the website or in Apple / Google Wallet |
| 4 | Any other hospital | The doctor scans the QR code, signs in, and opens the same imaging and report instantly |

## Features

**For patients**
- Digital medical card: blood type, chronic conditions, allergies, medications and emergency contact
- QR code that changes every 5 minutes, plus a 6-character code for manual entry
- Card that can be saved to **Apple Wallet** and **Google Wallet**
- Medications entered by name, by category, or by photo of the box, with optional dosing times
- **Smart medication scanner:** scan many boxes at once; names and pharmacist marks are read automatically and confirmed by the patient before saving
- Full imaging history and a "Latest" view
- AI assistant that summarizes recent activity and searches the patient's own files

**For hospitals**
- 200 hospitals across Saudi Arabia, chosen by city with smart search
- Every hospital can upload and view imaging
- Several images in a single upload, with a thumbnail strip viewer
- Supports DICOM, images, video (MRI cine) and PDF reports
- After scanning a card, the doctor works in one place with three tabs: card, add imaging, view imaging
- Radiologists can correct a report after upload
- Every access is recorded and visible to the patient

## Live demo

**🌐 https://aoun-v2-rthk.vercel.app** — open it on any phone or computer.

| Role | Sign-in |
|---|---|
| Patient | National ID `1098765432` · Mobile `0500000001` · Code `123456` |
| Doctor, Al Amal Hospital (Riyadh) | `huda@alamal.med` · Password `Aoun@2026` |
| Doctor, Al Shifa Hospital (Riyadh) | `fahad@alshifa.med` · Password `Aoun@2026` |
| Any other hospital | Choose the city and hospital — each has its own doctor account · Password `Aoun@2026` |

**Suggested walkthrough**
1. Sign in as the patient on a phone and open the medical card (QR).
2. On another device, sign in as a doctor and choose «فتح ملف المريض عن طريق مسح البطاقة».
3. Scan the QR code: the patient's file opens with the imaging and report.
4. From the **Add imaging** tab, upload a new image. It appears instantly in the patient's history.
5. Back on the patient's card, tap **«مسح الأدوية»** (Scan medicines) and photograph a few medicine boxes.

## Security and privacy

- **Encryption at rest:** all medical files and hospital secrets use AES-256-GCM. Files are only streamed after an authorization check.
- **No raw national IDs:** identifiers are stored as keyed hashes (HMAC) and shown masked.
- **Safe QR codes:** they hold only a random token, no medical data or ID. On-screen codes expire after 5 minutes and work once.
- **Access control:** verified doctor + active hospital affiliation + time-limited grant, checked on every request.
- **Trusted hospital integration:** HMAC-signed requests with replay protection and duplicate detection.
- **Audit log:** every access is recorded in a tamper-evident (hash-chained) log.
- **Sessions and input:** secure HttpOnly sessions, rate limiting, input validation and strict security headers.

## Technology

| Layer | Stack |
|---|---|
| Web app | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS (Arabic RTL + English) |
| Data | PostgreSQL with Prisma ORM |
| Imaging | Built-in viewer for DICOM, images, video and PDF |
| Medication scanner | Tesseract OCR (Arabic + English) and image analysis with sharp; uses Claude vision when an API key is set |
| Hosting | Vercel + Prisma Postgres |
| Quality | 30 end-to-end acceptance tests (Vitest) against the real HTTP API |

## Architecture

```
 Hospital (upload)                     Aoun platform                              Hospital (view)
 ─────────────────                     ─────────────                              ───────────────
 «حفظ وتأكيد»  ──► sync job ──► signed integration API ──► verify + encrypt + link to patient
                                                                   │
                                          Patient card (QR / Wallet) ◄─┘
                                                                   │
                         Doctor scans QR ──► signs in ──► time-limited access ──► imaging + report
```

| Area | Location |
|---|---|
| Data model | `prisma/schema.prisma`, `prisma/migrations/` |
| Hospital integration and sync | `src/lib/sync/`, `src/lib/integration/`, `src/lib/hospital-system/` |
| QR codes and Wallet card | `src/lib/qr.ts`, `src/lib/wallet.ts` |
| Access control and audit | `src/lib/access.ts`, `src/lib/access-flow.ts`, `src/lib/audit.ts` |
| Encrypted storage | `src/lib/storage.ts` |
| Patient / hospital portals | `src/app/patient`, `src/app/radiology`, `src/app/er` |
| Medication scanner | `src/lib/med-vision.ts`, `src/app/patient/med-scanner.tsx` |
| Hospitals and doctor accounts | `src/lib/demo/hospitals-ksa.ts`, `src/lib/demo/doctors-ksa.ts` |
| Acceptance tests | `tests/acceptance.test.ts` |

## Run it

**Online (Vercel)**
1. Import this repository in Vercel. Next.js is detected automatically.
2. In the project, open **Storage** and add a **Prisma Postgres** database (Neon also works).
3. Deploy. The build applies the database migrations, generates the encryption keys and loads the demo data (200 hospitals and their doctor accounts) automatically. No manual configuration is needed.
4. Optional: add `ANTHROPIC_API_KEY` in **Environment Variables** for more accurate medication scanning (logos, handwriting).

**Locally (developers)**
```bash
npm install
npm run setup:env            # creates .env with random encryption keys
npx prisma migrate deploy    # creates the database tables
npm run db:seed              # loads the demo data
npm run build && npm start   # http://localhost:3000
npm test                     # end-to-end acceptance tests (server must be running)
```
On macOS, double-clicking **Aoun.app** starts everything with a private built-in database.

## Roadmap

- National identity sign-in (Nafath) and SMS verification
- Direct integration with hospital PACS/RIS through DICOMweb and HL7 FHIR
- Diagnostic-grade viewer (OHIF) for full DICOM support
- Cloud object storage with managed encryption keys (KMS)
- Compliance review against the PDPL, NCA healthcare controls and MOH requirements

---

Aoun is a hackathon MVP and is not a certified medical device.
