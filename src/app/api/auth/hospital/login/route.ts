import { z } from "zod";
import { prisma } from "@/lib/db";
import { route, parseJson } from "@/lib/api";
import { verifyPassword } from "@/lib/auth";
import { startUserSession } from "@/lib/login";
import { rateLimit } from "@/lib/rate-limit";
import { requestMeta } from "@/lib/request-meta";
import { audit } from "@/lib/audit";
import { ApiError } from "@/lib/errors";

/** Healthcare professional sign-in (Hospital A radiology / Hospital B emergency). */
const Body = z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200), hospitalCode: z.string().max(40).optional() });

export const POST = route(async (req) => {
  const { email, password, hospitalCode } = await parseJson(req, Body);
  const meta = await requestMeta();
  rateLimit(`login:ip:${meta.ip}`, 30, 60_000);
  rateLimit(`login:email:${email.toLowerCase()}`, 8, 60_000);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  const ok = !!user && (user.role === "RADIOLOGIST" || user.role === "DOCTOR") && user.isActive && (await verifyPassword(password, user.passwordHash));
  if (!ok) {
    await audit({ actor: { label: "anonymous", userId: user?.id }, action: "PROFESSIONAL_LOGIN", outcome: "DENIED", details: { email } });
    throw new ApiError(401, "INVALID_CREDENTIALS", "البريد أو كلمة المرور غير صحيحة / Incorrect email or password");
  }
  // The hospital chosen on the login screen must be one where this professional is registered.
  let hospitalId: string | undefined;
  if (hospitalCode) {
    const aff = await prisma.professionalAffiliation.findFirst({
      where: { professional: { userId: user!.id }, hospital: { code: hospitalCode } },
      select: { hospitalId: true },
    });
    if (!aff) {
      await audit({ actor: { userId: user!.id, role: user!.role, label: user!.displayName }, action: "PROFESSIONAL_LOGIN", outcome: "DENIED", details: { email, hospitalCode, reason: "NOT_AFFILIATED" } });
      throw new ApiError(403, "WRONG_HOSPITAL", "هذا الحساب غير مسجّل في المستشفى المختار / This account is not registered at the selected hospital");
    }
    hospitalId = aff.hospitalId;
  }
  const r = await startUserSession(user!, hospitalId);
  await audit({ actor: { userId: user!.id, role: user!.role, label: user!.displayName }, action: "PROFESSIONAL_LOGIN" });
  return r;
});
