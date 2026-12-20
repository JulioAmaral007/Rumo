"use client";

import { useCallback, useMemo, useState } from "react";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";
import { dayMonthLabel, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import { EMPTY_HOUSE } from "@/schemas/house.schema";
import * as compareService from "@/services/house-compare.service";
import * as summaryService from "@/services/house-summary.service";
import * as receiptService from "@/services/receipt-metrics.service";
import * as productService from "@/services/receipt-products.service";

import { DataError } from "../_dashboard/data-status";
import { MonthSwitcher } from "../_dashboard/month-switcher";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useSelectedMonth } from "../_dashboard/use-selected-month";
import { useStoredData } from "../_dashboard/use-stored-data";
import { BillForm } from "./bill-form";
import { BillsCard } from "./bills-card";
import { HOUSE_BOARD } from "./board-layout";
import { BoxEntryForm } from "./box-entry-form";
import { BoxForm } from "./box-form";
import { BoxesCard } from "./boxes-card";
import { CATEGORY_META } from "./category";
import { CategoryHistoryCard } from "./category-history-card";
import { ChangesCard } from "./changes-card";
import { CostHistoryCard } from "./cost-history-card";
import { FoodWeekCard } from "./food-week-card";
import { HouseSkeleton } from "./house-skeleton";
import { InvoiceCard } from "./invoice-card";
import { PaceCard } from "./pace-card";
import { PurchaseEntryCard } from "./purchase-entry-card";
import { PurchaseForm } from "./purchase-form";
import { PurchaseReceipt } from "./purchase-receipt";
import { PricesCard } from "./prices-card";
import { ProductTypesCard } from "./product-types-card";
import { PurchasesCard } from "./purchases-card";
import { ReceiptSheet } from "./receipt-sheet";
import { ReceiptsCard } from "./receipts-card";
import { SplitCard } from "./split-card";
import { StoreCompareCard } from "./store-compare-card";

const PERIOD_OPTIONS = [
  { value: 3, label: "3 meses" },
  { value: 6, label: "6 meses" },
  { value: 12, label: "12 meses" },
] as const;

const CATEGORY_NAMES = {
  market: CATEGORY_META.market.plural,
  meat: CATEGORY_META.meat.plural,
  fuel: CATEGORY_META.fuel.plural,
  installment: CATEGORY_META.installment.plural,
  other: CATEGORY_META.other.plural,
};

/** A janela aberta; `id` ausente é criar. */
type OpenSheet =
  | { kind: "bill"; id?: string }
  | { kind: "box"; id?: string }
  | { kind: "entry" }
  | { kind: "purchase"; id?: string }
  | { kind: "receipt" };

const SHEET_TITLES = {
  bill: ["Nova conta", "Editar conta"],
  box: ["Nova caixinha", "Editar caixinha"],
  entry: ["Caixinha", "Caixinha"],
  purchase: ["Nova compra", "Editar compra"],
  receipt: ["Escanear nota", "Escanear nota"],
} as const;

export function HouseView() {
  const state = useStoredData();
  const today = todayDateValue();
  const [month, setMonth] = useSelectedMonth();
  const stored = state.status === "ready" ? state : null;
  const house = stored?.house ?? EMPTY_HOUSE;
  const showRest = useAfterFirstPaint(stored !== null);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [period, setPeriod] = useState<number>(3);

  const view = useMemo(() => {
    const items = summaryService.getInvoiceItems(house.purchases, month);
    const weeks = summaryService.getWeeks(house.purchases, month, today);
    return {
      summary: summaryService.getHouseMonth(house, month),
      boxes: summaryService.getBoxes(house, month),
      items,
      totals: summaryService.getCategoryTotals(items),
      cards: summaryService.getCardTotals(items),
      weeks,
      // De que cada semana foi feita, pelas notas lidas.
      weekMixes: productService.getWeekMixes(house.receipts, weeks),
      plannedLimit: summaryService.getPlannedWeeklyLimit(house.settings.goals, month),
    };
  }, [house, month, today]);

  const comparison = useMemo(() => {
    const periodReceipts = receiptService.getPeriodReceipts(house, month, period);
    const [previous, current] = compareService.getHistory(house, month, 2);
    // Só compara meses seguidos: o segundo precisa ser o mês na tela.
    const pair = previous && current?.month === month ? { previous, current } : null;
    return {
      history: compareService.getHistory(house, month, period),
      previous: pair?.previous ?? null,
      current: pair?.current ?? null,
      changes: pair ? compareService.getChanges(pair.previous, pair.current, CATEGORY_NAMES) : [],
      pace: compareService.getPace(house, month, today),
      receipts: receiptService.getReceiptStats(house, month, period),
      groups: productService.getGroupBreakdown(periodReceipts),
      alerts: productService.getPriceAlerts(periodReceipts),
      stores: productService.getStoreComparison(periodReceipts),
    };
  }, [house, month, today, period]);

  const closeSheet = useCallback(() => setSheet(null), []);
  const newBill = useCallback(() => setSheet({ kind: "bill" }), []);
  const editBill = useCallback((id: string) => setSheet({ kind: "bill", id }), []);
  const newBox = useCallback(() => setSheet({ kind: "box" }), []);
  const editBox = useCallback((id: string) => setSheet({ kind: "box", id }), []);
  const moveBox = useCallback(() => setSheet({ kind: "entry" }), []);
  const newPurchase = useCallback(() => setSheet({ kind: "purchase" }), []);
  const scanReceipt = useCallback(() => setSheet({ kind: "receipt" }), []);
  const editPurchase = useCallback((id: string) => setSheet({ kind: "purchase", id }), []);

  const isReady = stored !== null;
  const chrome = useMemo<PageChrome | null>(
    () => (isReady ? { addLabel: "Nova compra no cartão da casa", buttonLabel: "Nova compra", onAdd: newPurchase } : null),
    [isReady, newPurchase]
  );
  usePageChrome(chrome);

  if (!stored) return state.status === "error" ? <DataError /> : <HouseSkeleton />;

  const { settings } = house;
  const cycle = summaryService.getInvoiceCycle(month);
  const isOpen = today <= cycle.end;
  const lastPurchase = view.items[0]?.purchase.date;

  const hasReceipts = house.receipts.length > 0;
  // A nota da compra aberta na janela de editar, com os itens e "Desligar nota".
  const sheetReceipt =
    sheet?.kind === "purchase" && sheet.id ? house.receipts.find((receipt) => receipt.purchaseId === sheet.id) : undefined;
  const present = new Set(["head", "split", "entry"]);
  if (showRest) {
    for (const name of ["card", "week", "bills", "boxes", "buys", "history", "cost", "changes", "pace", "cats"]) present.add(name);
    // Sem nenhuma nota lida, os dois cartões de métricas só ocupariam lugar.
    if (hasReceipts) {
      present.add("notes");
      present.add("types");
      present.add("prices");
      present.add("compare");
    }
  }

  return (
    <>
      <div className={BOARD_CLASS} style={getBoardStyle(HOUSE_BOARD, present)}>
        <div className="flex min-w-0 flex-wrap items-end justify-between gap-3 [grid-area:head]">
          <div className="flex min-w-0 flex-col gap-1.5 max-sm:w-full max-sm:items-center max-sm:text-center">
            <p className="eyebrow">
              Casa · contas divididas entre {settings.people[0]} e {settings.people[1]}
            </p>
            <MonthSwitcher month={month} onMonthChange={setMonth} compact />
          </div>
          <p className="flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2.5 text-[13px] text-muted max-sm:mx-auto">
            <span aria-hidden className={cn("h-2 w-2 flex-none rounded-full", isOpen ? "bg-bad" : "bg-surplus")} />
            {isOpen ? `Fatura aberta até ${dayMonthLabel(cycle.end)}` : "Fatura fechada"}
            {lastPurchase && ` · última compra em ${dayMonthLabel(lastPurchase)}`}
          </p>
        </div>

        <SplitCard
          month={month}
          summary={view.summary}
          people={settings.people}
          paid={settings.paid[month]}
          isOpen={isOpen}
          className="min-w-0 [grid-area:split]"
        />
        <PurchaseEntryCard month={month} today={today} people={settings.people} onScan={scanReceipt} className="min-w-0 [grid-area:entry]" />

        {showRest && (
          <>
            <InvoiceCard
              month={month}
              totals={view.totals}
              invoice={view.summary.invoice}
              goals={settings.goals}
              className="min-w-0 [grid-area:card]"
            />
            <FoodWeekCard
              weeks={view.weeks}
              mixes={view.weekMixes}
              limit={settings.weeklyLimit}
              plannedLimit={view.plannedLimit}
              className="min-w-0 [grid-area:week]"
            />
            <BillsCard summary={view.summary} onNew={newBill} onEdit={editBill} className="min-w-0 [grid-area:bills]" />
            <BoxesCard
              month={month}
              boxes={view.boxes}
              saved={view.summary.saved}
              onNew={newBox}
              onEdit={editBox}
              onSave={moveBox}
              className="min-w-0 [grid-area:boxes]"
            />
            <PurchasesCard month={month} items={view.items} cards={view.cards} people={settings.people} onEdit={editPurchase} className="min-w-0 [grid-area:buys]" />

            <div className="mt-3 flex min-w-0 flex-wrap items-end justify-between gap-3 [grid-area:history]">
              <div>
                <p className="eyebrow">Comparativo</p>
                <h2 className="display text-[30px] leading-tight text-ink">Mês a mês</h2>
              </div>
              <SegmentedControl aria-label="Período do comparativo" options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
            </div>
            <CostHistoryCard history={comparison.history} isOpen={isOpen} className="min-w-0 [grid-area:cost]" />
            <ChangesCard
              previous={comparison.previous}
              current={comparison.current}
              changes={comparison.changes}
              month={month}
              isOpen={isOpen}
              className="min-w-0 [grid-area:changes]"
            />
            <PaceCard pace={comparison.pace} className="min-w-0 [grid-area:pace]" />
            <CategoryHistoryCard history={comparison.history} goals={settings.goals} className="min-w-0 [grid-area:cats]" />
            {/* Só com notas lidas: um card de área que não está no `present` cria colunas implícitas e estreita a grade. */}
            {hasReceipts && (
              <>
                <ReceiptsCard stats={comparison.receipts} months={period} className="min-w-0 [grid-area:notes]" />
                <ProductTypesCard groups={comparison.groups} months={period} className="min-w-0 [grid-area:types]" />
                <PricesCard
                  changes={comparison.receipts.priceChanges}
                  alerts={comparison.alerts}
                  months={period}
                  className="min-w-0 [grid-area:prices]"
                />
                <StoreCompareCard comparison={comparison.stores} months={period} className="min-w-0 [grid-area:compare]" />
              </>
            )}
          </>
        )}
      </div>

      {sheet && (
        <Sheet
          variant="modal"
          title={SHEET_TITLES[sheet.kind]["id" in sheet && sheet.id ? 1 : 0]}
          onClose={closeSheet}
        >
          {sheet.kind === "bill" && (
            <BillForm month={month} bills={house.bills} bill={house.bills.find((bill) => bill.id === sheet.id)} onClose={closeSheet} />
          )}
          {sheet.kind === "box" && (
            <BoxForm bills={house.bills} box={house.boxes.find((box) => box.id === sheet.id)} onClose={closeSheet} />
          )}
          {sheet.kind === "entry" && <BoxEntryForm month={month} today={today} boxes={house.boxes} onClose={closeSheet} />}
          {sheet.kind === "receipt" && <ReceiptSheet house={house} today={today} onDone={closeSheet} />}
          {sheet.kind === "purchase" && (
            <PurchaseForm
              today={today}
              month={month}
              people={settings.people}
              purchase={house.purchases.find((purchase) => purchase.id === sheet.id)}
              idPrefix="sheet-purchase"
              onDone={closeSheet}
            />
          )}
          {sheet.kind === "purchase" && sheetReceipt && <PurchaseReceipt receipt={sheetReceipt} />}
        </Sheet>
      )}
    </>
  );
}
