import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { getSession } from "@/lib/auth";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "./form";

export const metadata = { title: "Patient login" };

export default async function Page() {
  if (await getSession("PATIENT")) redirect("/patient");
  const { t } = await getT();
  return (
    <AuthShell
      title={t("دخول المريض", "Patient sign-in")}
      subtitle={t("أدخل رقم الهوية أو الإقامة ورقم جوالك، وسنرسل لك رمز تحقق.", "Enter your national ID or Iqama and your mobile number, and we’ll send you a verification code.")}
      aside={t("بعد الدخول تجد بطاقتك الطبية، وكل أشعتك من كل المستشفيات، ورمز الطوارئ الذي تعرضه على الطبيب.", "After signing in you’ll find your medical card, all your imaging from every hospital, and the emergency code you show the doctor.")}
    >
      <LoginForm />
    </AuthShell>
  );
}
