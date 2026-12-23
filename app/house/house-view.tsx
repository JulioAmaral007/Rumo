"use client";

import { useCallback, useMemo, useState } from "react";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";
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
import { CategoryHistoryCard } from "./category-history-card";
import { ChangesCard } from "./changes-card";
import { CostHistoryCard } from "./cost-history-card";
import { FoodWeekCard } from "./food-week-card";
import { HouseHeader, type HouseTab } from "./house-header";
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
    const periodReceipts = receiptService.getPeriodReceipts(house, month, period);
    const [previous, current] = compareService.getHistory(house, month, 2);
    // Só compara meses seguidos: o segundo precisa ser o mês na tela.
    const pair = previous && current?.month === month ? { previous, current } : null;
    return {
      history: compareService.getHistory(house, month, period),
      previous: pair?.previous ?? null,
      current: pair?.current ?? null,
      changes: pair ? compareService.getChanges(pair.previous, pair.current, CATEGORY_NAMES) : null,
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
  // Cada aba mostra o topo e os seus cards; a prancha se refaz sem os das outras.
  const present = new Set(["head"]);
  if (tab === "month") {
    present.add("split");
    present.add("entry");
    if (showRest) for (const name of ["card", "week", "bills", "boxes", "buys"]) present.add(name);
  } else if (showRest && tab === "history") {
    for (const name of ["cost", "changes", "pace", "cats"]) present.add(name);
  } else if (showRest) {
    present.add("notes");
    // Sem nenhuma nota lida, só o card que explica como começar (na área de "notes").
    if (hasReceipts) for (const name of ["types", "prices", "compare"]) present.add(name);
  }

  return (
    <>
      <div className={BOARD_CLASS} style={getBoardStyle(HOUSE_BOARD, present)}>
        <HouseHeader
          people={settings.people}
          month={month}
          onMonthChange={setMonth}
          tab={tab}
          onTabChange={setTab}
          period={period}
          onPeriodChange={setPeriod}
          isOpen={isOpen}
          cycleEnd={cycle.end}
          lastPurchase={lastPurchase}
          className="min-w-0 [grid-area:head]"
        />

        {tab === "month" && (
          <>
            <SplitCard
              month={month}
              summary={view.summary}
              previousShare={view.previousShare}
              purchaseCount={view.items.length}
              people={settings.people}
              paid={settings.paid[month]}
              isOpen={isOpen}
              className="min-w-0 [grid-area:split]"
            />
            <PurchaseEntryCard month={month} today={today} people={settings.people} onScan={scanReceipt} className="min-w-0 [grid-area:entry]" />
          </>
        )}

        {showRest && tab === "month" && (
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
              food={view.food}
              mixes={view.weekMixes}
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
          </>
        )}

        {showRest && tab === "history" && (
          <>
            <CostHistoryCard history={comparison.history} isOpen={isOpen} className="min-w-0 [grid-area:cost]" />
            <ChangesCard
              previous={comparison.previous}
              current={comparison.current}
              comparison={comparison.changes}
              month={month}
              isOpen={isOpen}
              className="min-w-0 [grid-area:changes]"
            />
            <PaceCard pace={comparison.pace} className="min-w-0 [grid-area:pace]" />
            <CategoryHistoryCard history={comparison.history} goals={settings.goals} className="min-w-0 [grid-area:cats]" />
          </>
        )}

        {showRest && tab === "receipts" && (
          <>
            {/* Só com notas lidas: um card de área que não está no `present` cria colunas implícitas e estreita a grade. */}
            {!hasReceipts && <ReceiptsEmptyCard onScan={scanReceipt} className="min-w-0 [grid-area:notes]" />}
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
