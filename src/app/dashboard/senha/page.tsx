// /dashboard/senha - trocar senha (exige senha atual).
import { redirect } from "next/navigation";
import Link from "next/link";
import { changePassword, CrmError } from "@/lib/crm";
import { clearSessionToken, getSessionToken, setSessionToken } from "@/lib/session";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Trocar senha - Portal do Criador OITONOVE" };

const ERRORS: Record<string, string> = {
  nao_coincide: "As senhas novas não coincidem.",
  atual: "A senha atual está incorreta.",
  tamanho: "Use de 8 a 128 caracteres na nova senha.",
  limite: "Muitas tentativas. Aguarde um minuto.",
  mock: "A troca de senha está indisponível no modo de teste.",
  falha: "Não foi possível trocar a senha.",
};

async function submit(formData: FormData) {
  "use server";
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (newPassword !== confirmPassword) {
    redirect("/dashboard/senha?erro=nao_coincide");
  }

  let newSessionToken: string;
  try {
    newSessionToken = await changePassword(currentPassword, newPassword);
  } catch (e) {
    if (!(e instanceof CrmError) || e.status >= 500 || e.status === 409) {
      await clearSessionToken();
      redirect("/login?erro=senha_incerta");
    }
    if (e.status === 401 && e.message !== "senha atual incorreta") {
      await clearSessionToken();
      redirect("/login?erro=sessao");
    }
    if (e.status === 429) redirect("/dashboard/senha?erro=limite");
    if (e.message === "invalid_current_password" || e.message === "senha atual incorreta") {
      redirect("/dashboard/senha?erro=atual");
    }
    if (e.message === "invalid_password_length") redirect("/dashboard/senha?erro=tamanho");
    if (e.message === "mock_password_change") redirect("/dashboard/senha?erro=mock");
    redirect("/dashboard/senha?erro=falha");
  }

  // CRM revoga o bearer antigo na troca - atualiza o cookie com o novo pra não deslogar.
  await setSessionToken(newSessionToken);
  redirect("/dashboard?senha=1");
}

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const sp = await searchParams;
  if (!(await getSessionToken())) redirect("/login");
  const message = sp.erro && Object.hasOwn(ERRORS, sp.erro) ? ERRORS[sp.erro] : null;

  return (
    <main className="mx-auto max-w-sm">
      <h1 className="mb-2 text-[22px] font-semibold tracking-[-0.03em]">Trocar senha</h1>
      <p className="mb-8 text-[13px] leading-relaxed text-neutral-500">
        Escolha uma senha nova de pelo menos 8 caracteres.
      </p>

      {message && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-[13px] text-red-700">
          {message}
        </div>
      )}

      <form action={submit} className="flex flex-col gap-3">
        <input
          type="password"
          name="currentPassword"
          required
          placeholder="Senha atual"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[14px] placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none"
        />
        <input
          type="password"
          name="newPassword"
          required
          minLength={8}
          maxLength={128}
          placeholder="Nova senha"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[14px] placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none"
        />
        <input
          type="password"
          name="confirmPassword"
          required
          minLength={8}
          maxLength={128}
          placeholder="Confirmar nova senha"
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[14px] placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none"
        />
        <SubmitButton pendingLabel="Salvando…">Salvar nova senha</SubmitButton>
      </form>

      <p className="mt-8 text-[12px] text-neutral-400">
        <Link href="/dashboard" className="underline">
          Voltar pro painel
        </Link>
      </p>
    </main>
  );
}
