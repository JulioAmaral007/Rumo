"use client";

import { useEffect, useId, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { House, LayoutDashboard, LogOut, Settings, UserRound } from "lucide-react";

import { confirmAction } from "@/components/ui/confirm-dialog";
import { FormLoading } from "@/components/ui/form-loading";
import { Sheet } from "@/components/ui/sheet";
import { useAnchoredPopover } from "@/components/ui/use-anchored-popover";
import { useCanOpenHouse } from "@/components/layout/use-can-open-house";
import { HOME_BY_MODE } from "@/lib/app-mode";

// Os formulários das configurações só chegam quando o painel abre: não entram na primeira carga.
const SettingsPanel = dynamic(
  () => import("@/app/_settings/settings-panel").then((module) => module.SettingsPanel),
  { loading: FormLoading }
);

const ROUND_BUTTON =
  "flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full bg-surface text-ink transition-colors hover:bg-raised";

/**
 * Sai da conta depois de perguntar: um toque sem querer no canto do cabeçalho não pode deslogar. A saída é um POST
 * comum para a rota, só deste aparelho, então o painel não precisa carregar o cliente do Supabase.
 */
export async function signOut() {
  const confirmed = await confirmAction({
    title: "Sair da conta?",
    description: "Você volta para a tela de entrada e precisa entrar de novo para ver seus dados.",
    confirmLabel: "Sair",
    tone: "danger",
  });
  if (!confirmed) return;
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/auth/sign-out";
  document.body.append(form);
  form.submit();
}

const ITEM =
  "flex h-11 w-full cursor-pointer items-center gap-3 rounded-full px-3.5 text-left text-[14px] text-ink transition-colors hover:bg-ink/5 focus-visible:bg-ink/5 focus-visible:outline-none";

/**
 * O botão da conta, em todos os tamanhos de tela: as configurações e a saída ficam atrás dele. O tema fica de fora,
 * num botão ao lado (`ThemeToggle`), para trocar com um toque.
 */
export function AccountMenu() {
  const menuId = useId();
  const isHouse = usePathname() === HOME_BY_MODE.house;
  const canOpenHouse = useCanOpenHouse();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { isOpen, position, popoverRef, bindTrigger, show, hide } = useAnchoredPopover({ width: 232, height: 168 });

  // O foco vai para dentro do menu, no primeiro item.
  useEffect(() => {
    if (isOpen) popoverRef.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }, [isOpen, popoverRef]);

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      hide(true);
    } else if (event.key === "Tab") {
      // O foco volta para o botão e o Tab segue dali.
      hide(true);
    }
  }

  return (
    <>
      <button
        ref={bindTrigger}
        type="button"
        onClick={() => (isOpen ? hide(false) : show())}
        aria-label="Conta"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        className={ROUND_BUTTON}
      >
        <UserRound className="h-[18px] w-[18px]" />
      </button>

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={popoverRef}
            id={menuId}
            role="group"
            aria-label="Conta"
            onKeyDown={handleKeyDown}
            style={{
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
              top: position.top,
              bottom: position.bottom,
            }}
            className="fixed z-[60] animate-fade overflow-y-auto rounded-[20px] border border-line bg-surface p-1.5 text-ink shadow-pop"
          >
            <button
              type="button"
              onClick={() => {
                hide(false);
                setIsSettingsOpen(true);
              }}
              className={ITEM}
            >
              <Settings className="h-[18px] w-[18px] flex-none" aria-hidden />
              Configurações
            </button>
            {/* Só na conta pessoal ligada a uma casa: vai e volta sem sair da conta. */}
            {canOpenHouse && (
              <Link href={isHouse ? HOME_BY_MODE.personal : HOME_BY_MODE.house} onClick={() => hide(false)} className={ITEM}>
                {isHouse ? (
                  <LayoutDashboard className="h-[18px] w-[18px] flex-none" aria-hidden />
                ) : (
                  <House className="h-[18px] w-[18px] flex-none" aria-hidden />
                )}
                {isHouse ? "Meu painel" : "Casa"}
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                hide(false);
                void signOut();
              }}
              className={ITEM}
            >
              <LogOut className="h-[18px] w-[18px] flex-none" aria-hidden />
              Sair da conta
            </button>
          </div>,
          document.body
        )}

      {isSettingsOpen && (
        <Sheet
          variant="modal"
          size={isHouse ? "md" : "xl"}
          title="Configurações"
          subtitle={isHouse ? "A casa e seus dados" : "Salário, investimentos e seus dados"}
          onClose={() => setIsSettingsOpen(false)}
        >
          <SettingsPanel isHouse={isHouse} />
        </Sheet>
      )}
    </>
  );
}
