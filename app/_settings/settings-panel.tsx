"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";

import { dataStore } from "@/repositories/data-store";

import { WorkSettingsForm } from "../_dashboard/work-settings-form";
import { YieldSettingsForm } from "../investments/yield-settings-form";
import { DataSection } from "./data-section";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-5">
      <h3 className="eyebrow">{title}</h3>
      {children}
    </section>
  );
}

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
    <div className="flex flex-col gap-6">
      <Section title="Salário">
        {/* A `key` recomeça o formulário se o valor mudar por fora (outro aparelho, backup importado). */}
        <WorkSettingsForm
          key={`${income.hourlyRate}:${income.hoursPerDay}`}
          hourlyRate={income.hourlyRate}
          hoursPerDay={income.hoursPerDay}
          onDone={saved}
          embedded
        />
      </Section>
      <Section title="Investimentos">
        <YieldSettingsForm
          key={`${portfolio.cdiRate}:${portfolio.cdiPercent}`}
          cdiRate={portfolio.cdiRate}
          cdiPercent={portfolio.cdiPercent}
          onDone={saved}
          embedded
        />
      </Section>
      <Section title="Seus dados">
        <DataSection assets={assets} expenses={expenses} portfolio={portfolio} workout={workout} />
      </Section>
    </div>
  );
}
