"use client";

import { useSyncExternalStore } from "react";
import { CalendarRange, Clock, DatabaseBackup, House, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { canOpenHouse, getActiveHouse } from "@/lib/house-access";
import { todayDateValue } from "@/lib/month";
import { dataStore } from "@/repositories/data-store";
import { withHouseShare } from "@/services/house-share.service";
import type { Asset } from "@/types/asset";

import { WorkSettingsForm } from "../_dashboard/work-settings-form";
import { HouseSettingsForm } from "../house/house-settings-form";
import { useCdi } from "../investments/use-cdi";
import { YieldSettingsForm } from "../investments/yield-settings-form";
import { AiAnalysis } from "./ai-analysis";
import { BackupBlock } from "./backup-block";
import { DataSection } from "./data-section";
import { PayCycleSettings } from "./pay-cycle-settings";
import { SettingsSection } from "./settings-section";

const NO_ASSETS: Asset[] = [];

/**
 * Tudo o que se ajusta no app, num lugar só: o que cada página pedia em botões próprios (valor da hora no painel, taxa
 * do CDI nos investimentos, backup no rodapé, importação do treino) vive aqui e em mais nenhum outro.
 */
export function SettingsPanel({ isHouse = false }: { isHouse?: boolean }) {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);
  const ready = state.status === "ready" ? state.data : null;
  const { official } = useCdi(ready?.assets ?? NO_ASSETS, isHouse ? null : (ready?.portfolio ?? null));

  if (state.status !== "ready") {
    return (
      <p role="status" className="py-16 text-center text-[12.5px] text-muted">
        {state.status === "loading" ? "Carregando seus dados…" : "Não foi possível carregar seus dados. Recarregue a página."}
      </p>
    );
  }
  const { income, portfolio, assets, workout, linkedHouse } = state.data;
  const expenses = withHouseShare(state.data.expenses, linkedHouse, todayDateValue());
  // Cada formulário grava sozinho e a janela continua aberta: o aviso diz que foi salvo.
  const saved = () => toast.success("Configuração salva.");

  // Na casa só aparecem os ajustes dela e o backup. Quem entrou pela conta pessoal não vê o backup: ele é da própria
  // conta, e o da casa se baixa na conta da casa.
  if (isHouse) {
    const { settings } = getActiveHouse(state.data);
    return (
      <div className="flex flex-col gap-4">
        <SettingsSection icon={House} title="Casa" description="Quem divide as contas, as metas do cartão e o limite da semana.">
          <HouseSettingsForm key={JSON.stringify(settings)} settings={settings} onDone={saved} />
        </SettingsSection>
        {!canOpenHouse(linkedHouse) && (
          <SettingsSection icon={DatabaseBackup} title="Seus dados" description="Ficam salvos na conta da casa.">
            <BackupBlock />
          </SettingsSection>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
      <SettingsSection
        icon={Clock}
        title="Salário"
        description="É a base do previsto: cada dia útil sem lançamento entra como valor da hora × horas por dia."
      >
        {/* A `key` recomeça o formulário se o valor mudar por fora (outro aparelho, backup importado). */}
        <WorkSettingsForm
          key={`${income.hourlyRate}:${income.hoursPerDay}`}
          hourlyRate={income.hourlyRate}
          hoursPerDay={income.hoursPerDay}
          onDone={saved}
          embedded
        />
      </SettingsSection>
      <SettingsSection
        icon={TrendingUp}
        title="Investimentos"
        description="Vale para todos os valores guardados. O CDI vem do Banco Central e se atualiza sozinho; se você digitar outra taxa, vale a sua."
      >
        <YieldSettingsForm
          key={`${portfolio.cdiRate}:${portfolio.cdiPercent}`}
          cdiRate={portfolio.cdiRate}
          cdiPercent={portfolio.cdiPercent}
          official={official}
          onDone={saved}
          embedded
        />
      </SettingsSection>
      <SettingsSection
        icon={CalendarRange}
        title="Ciclo do salário"
        description="O salário de um mês é o que você ganha até o fechamento dele. Mudar as datas só reagrupa os dias: os valores lançados não mudam."
        className="lg:col-span-2"
      >
        <PayCycleSettings payCycle={income.payCycle} />
      </SettingsSection>
      <SettingsSection
        icon={Sparkles}
        title="Análise com IA"
        description="Um olhar de investidor sênior sobre a carteira de hoje: diagnóstico, seus limites, ajustes e plano de aporte. Envia à OpenAI os números da carteira e dos gastos fixos, sem seu nome, e-mail ou valor da hora."
        className="lg:col-span-2"
      >
        <AiAnalysis assets={assets} portfolio={portfolio} expenses={expenses} income={income} />
      </SettingsSection>
      <SettingsSection
        icon={DatabaseBackup}
        title="Seus dados"
        description="Ficam salvos na sua conta. Aqui estão as cópias que são suas e as entradas de fora."
        className="lg:col-span-2"
      >
        <DataSection assets={assets} expenses={expenses} income={income} portfolio={portfolio} workout={workout} />
      </SettingsSection>
    </div>
  );
}
