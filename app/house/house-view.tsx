"use client";

import { useCallback, useMemo, useState } from "react";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle, TOP_CARD_CLASS } from "@/lib/board";
import { cn } from "@/lib/utils";
import { shiftMonth, todayDateValue } from "@/lib/month";
import { EMPTY_HOUSE } from "@/schemas/house.schema";
import * as compareService from "@/services/house-compare.service";
import * as summaryService from "@/services/house-summary.service";
import * as receiptService from "@/services/receipt-metrics.service";
import * as productService from "@/services/receipt-products.service";

import { DataError } from "../_dashboard/data-status";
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
import { CategoryGoalsCard } from "./category-goals-card";
import { FoodWeekCard } from "./food-week-card";
import { HouseHeader, type HouseTab } from "./house-header";
import { HouseSkeleton } from "./house-skeleton";
import { MonthCompareCard } from "./month-compare-card";
import { PurchaseEntryCard } from "./purchase-entry-card";
import { PurchaseForm } from "./purchase-form";
import { PurchaseReceipt } from "./purchase-receipt";
import { PricesCard } from "./prices-card";
import { ProductTypesCard } from "./product-types-card";
import { PurchasesCard } from "./purchases-card";
import { ReceiptSheet } from "./receipt-sheet";
import { ReceiptsCard } from "./receipts-card";
import { ReceiptsEmptyCard } from "./receipts-empty-card";
import { SplitCard } from "./split-card";
import { StoreCompareCard } from "./store-compare-card";

const CATEGORY_NAMES = {
  market: CATEGORY_META.market.plural,
  meat: CATEGORY_META.meat.plural,
  fuel: CATEGORY_META.fuel.plural,
  installment: CATEGORY_META.installment.plural,
  other: CATEGORY_META.other.plural,
};

/** "Mês a mês" mostra o mês na tela e os dois anteriores. */
const COMPARED_MONTHS = 3;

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
  // Não é guardada: a página sempre abre em "Este mês", como "Carteira" nos investimentos.
  const [tab, setTab] = useState<HouseTab>("month");

  const view = useMemo(() => {
    const items = summaryService.getInvoiceItems(house.purchases, month);
    const weeks = summaryService.getWeeks(house.purchases, month, today);
    const previous = summaryService.getHouseMonth(house, shiftMonth(month, -1));
    // A meta de mercado + carne do mês, dividida nas semanas da fatura.
    const monthlyFood = summaryService.getMonthlyFoodBudget(house.settings.goals, weeks.length, house.settings.weeklyLimit);
    // A semana que passa da sua parte tem o limite subido; o resto da meta se divide entre as seguintes.
    const weekLimits = summaryService.getWeekLimits(weeks, monthlyFood);
    return {
      summary: summaryService.getHouseMonth(house, month),
      // Para o card principal dizer quanto mudou; sem nada no mês anterior, não há com o que comparar.
      previousShare: previous.total > 0 ? previous.share : null,
      boxes: summaryService.getBoxes(house, month),
      items,
      totals: summaryService.getCategoryTotals(items),
      cards: summaryService.getCardTotals(items),
      weeks,
      // O mês contra a meta e cada semana contra a sua parte, já em "cabe" e "passou".
      food: summaryService.getFoodMonthStatus(weeks, weekLimits, monthlyFood),
      // De que cada semana foi feita, pelas notas lidas.
      weekMixes: productService.getWeekMixes(house.receipts, weeks),
    };
  }, [house, month, today]);

  const comparison = useMemo(() => {
    const history = compareService.getHistory(house, month, COMPARED_MONTHS);
    return {
      history,
      table: compareService.getComparisonTable(history, CATEGORY_NAMES),
      pace: compareService.getPace(house, month, today),
    };
  }, [house, month, today]);

  const receiptsView = useMemo(() => {
    const periodReceipts = receiptService.getPeriodReceipts(house, month, period);
    return {
      stats: receiptService.getReceiptStats(house, month, period),
      groups: productService.getGroupBreakdown(periodReceipts),
      alerts: productService.getPriceAlerts(periodReceipts),
      stores: productService.getStoreComparison(periodReceipts),
    };
  }, [house, month, period]);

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
    () => (isReady ? { addLabel: "Nova compra no cartão da casa", buttonLabel: "Nova compra", shortLabel: "Compra", onAdd: newPurchase } : null),
    [isReady, newPurchase]
  );
  usePageChrome(chrome);

  if (!stored) return state.status === "error" ? <DataError /> : <HouseSkeleton />;

  const { settings } = house;
  const cycle = summaryService.getInvoiceCycle(month);
  const isOpen = today <= cycle.end;

  const hasReceipts = house.receipts.length > 0;
  // A nota da compra aberta na janela de editar, com os itens e "Desligar nota".
  const sheetReceipt =
    sheet?.kind === "purchase" && sheet.id ? house.receipts.find((receipt) => receipt.purchaseId === sheet.id) : undefined;
  // Cada aba mostra o topo e os seus cards; a prancha se refaz sem os das outras.
  const present = new Set(["head"]);
  if (tab === "month") {
    present.add("split");
    present.add("entry");
    if (showRest) for (const name of ["cats", "week", "buys", "bills", "boxes", "history"]) present.add(name);
  } else if (showRest) {
    present.add("notes");
    // Sem nenhuma nota lida, só o card que explica como começar (na área de "notes").
    if (hasReceipts) for (const name of ["types", "prices", "compare"]) present.add(name);
  }

  return (
    <>
      <div className={BOARD_CLASS} style={getBoardStyle(HOUSE_BOARD, present)}>
        <HouseHeader
          month={month}
          onMonthChange={setMonth}
          tab={tab}
          onTabChange={setTab}
          period={period}
          onPeriodChange={setPeriod}
          today={today}
          isOpen={isOpen}
          cycleEnd={cycle.end}
          className="min-w-0 [grid-area:head]"
        />

        {tab === "month" && (
          <>
            <SplitCard
              month={month}
              summary={view.summary}
              previousShare={view.previousShare}
              people={settings.people}
              paid={settings.paid[month]}
              isOpen={isOpen}
              className={cn("min-w-0 [grid-area:split]", TOP_CARD_CLASS)}
            />
            <PurchaseEntryCard
              month={month}
              today={today}
              people={settings.people}
              pace={comparison.pace}
              isOpen={isOpen}
              cycleEnd={cycle.end}
              onScan={scanReceipt}
              className={cn("min-w-0 [grid-area:entry]", TOP_CARD_CLASS)}
            />
          </>
        )}

        {showRest && tab === "month" && (
          <>
            <CategoryGoalsCard totals={view.totals} goals={settings.goals} className="min-w-0 [grid-area:cats]" />
            <FoodWeekCard
              weeks={view.weeks}
              food={view.food}
              mixes={view.weekMixes}
              goals={settings.goals}
              className="min-w-0 [grid-area:week]"
            />
            <PurchasesCard month={month} items={view.items} cards={view.cards} people={settings.people} onEdit={editPurchase} className="min-w-0 [grid-area:buys]" />
            <BillsCard
              summary={view.summary}
              onNew={newBill}
              onEdit={editBill}
              className="min-w-0 [grid-area:bills]"
            />
            <BoxesCard
              month={month}
              boxes={view.boxes}
              saved={view.summary.saved}
              onNew={newBox}
              onEdit={editBox}
              onSave={moveBox}
              className="min-w-0 [grid-area:boxes]"
            />
            <MonthCompareCard
              history={comparison.history}
              table={comparison.table}
              isOpen={isOpen}
              today={today}
              className="min-w-0 [grid-area:history]"
            />
          </>
        )}

        {showRest && tab === "receipts" && (
          <>
            {/* Só com notas lidas: um card de área que não está no `present` cria colunas implícitas e estreita a grade. */}
            {!hasReceipts && <ReceiptsEmptyCard onScan={scanReceipt} className="min-w-0 [grid-area:notes]" />}
            {hasReceipts && (
              <>
                <ReceiptsCard stats={receiptsView.stats} months={period} className="min-w-0 [grid-area:notes]" />
                <ProductTypesCard groups={receiptsView.groups} months={period} className="min-w-0 [grid-area:types]" />
                <PricesCard
                  changes={receiptsView.stats.priceChanges}
                  alerts={receiptsView.alerts}
                  months={period}
                  className="min-w-0 [grid-area:prices]"
                />
                <StoreCompareCard comparison={receiptsView.stores} months={period} className="min-w-0 [grid-area:compare]" />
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
