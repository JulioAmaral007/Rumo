"use client";

import { useSyncExternalStore } from "react";
import { Clock, DatabaseBackup, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { dataStore } from "@/repositories/data-store";

import { WorkSettingsForm } from "../_dashboard/work-settings-form";
import { YieldSettingsForm } from "../investments/yield-settings-form";
import { AiAnalysis } from "./ai-analysis";
import { DataSection } from "./data-section";
import { SettingsSection } from "./settings-section";

/**
 * Tudo o que se ajusta no app, num lugar só: o que cada página pedia em botões próprios (valor da hora no painel, taxa
 * do CDI nos investimentos, backup no rodapé, importação do treino) vive aqui e em mais nenhum outro.
 */
export function SettingsPanel() {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);

  if (state.status !== "ready") {
    return (
      <p role="status" className="py-16 text-center text-[13px] text-muted">
        {state.status === "loading" ? "Carregando seus dados…" : "Não foi possível carregar seus dados. Recarregue a página."}
      </p>
    );
  }
  const { income, portfolio, assets, expenses, workout } = state.data;
  // Cada formulário grava sozinho e a janela continua aberta: o aviso diz que foi salvo.
  const saved = () => toast.success("Configuração salva.");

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
        description="Vale para todos os valores guardados. O CDI não é atualizado sozinho: quando a Selic mudar, ajuste aqui."
      >
        <YieldSettingsForm
          key={`${portfolio.cdiRate}:${portfolio.cdiPercent}`}
          cdiRate={portfolio.cdiRate}
          cdiPercent={portfolio.cdiPercent}
          onDone={saved}
          embedded
        />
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
