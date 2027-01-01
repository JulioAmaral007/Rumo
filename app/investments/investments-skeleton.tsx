import { Bone, DeepBone, SkeletonCard, SkeletonHeading, SkeletonPageHeading, SkeletonRows, SkeletonStatus } from "@/components/ui/skeleton";
import { BOARD_CLASS, MAP_BOTTOM_CARD_CLASS, getBoardStyle } from "@/lib/board";
import { cn } from "@/lib/utils";

import { INVESTMENTS_BOARD } from "./board-layout";

const PRESENT = new Set(["growth", "work", "assets", "freedom"]);

/** O contorno da página de investimentos enquanto os dados não chegam: o mar de fundo, os cards do mapa e a prancha. */
export function InvestmentsSkeleton() {
  return (
    <SkeletonStatus>
      <div className="relative pb-6 sm:pb-9 xl:pb-6">
        <div className="absolute -top-72 -bottom-10 left-1/2 -z-10 w-screen -translate-x-1/2 bg-(--scene-sea) [mask-image:linear-gradient(to_bottom,black_calc(100%-6rem),transparent)]" />
        <SkeletonPageHeading />
        {/* As mesmas colunas e alturas de `wealth-map.tsx`, para nada pular quando o mapa entra. */}
        <div className="mt-3 grid gap-3 sm:gap-5 md:grid-cols-2 xl:mt-5 xl:grid-cols-[23.25rem_minmax(0,1fr)] xl:grid-rows-[1fr_auto] xl:gap-x-6">
          <div className="h-[27rem] md:col-span-2 md:h-[33rem] xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:h-[clamp(33rem,calc(100svh-20.125rem),41.375rem)]" />
          <Bone className="h-[76px] w-full rounded-[24px] xl:col-start-2 xl:row-start-1 xl:w-[36rem] xl:justify-self-end" />
          <Bone className={cn("h-[118px] w-full rounded-[24px] md:col-start-2 xl:row-start-2", MAP_BOTTOM_CARD_CLASS)} />
          <SkeletonCard className="gap-5 self-start md:col-span-2 xl:col-span-1 xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:h-[36.75rem]">
            <SkeletonHeading />
            <Bone className="mx-auto h-[180px] w-[180px]" />
            <SkeletonRows count={4} />
          </SkeletonCard>
        </div>
      </div>

      <div className={BOARD_CLASS} style={getBoardStyle(INVESTMENTS_BOARD, PRESENT)}>
        <SkeletonCard className="gap-6 [grid-area:growth]">
          <SkeletonHeading action />
          <Bone className="h-11 w-full rounded-[12px]" />
          <Bone className="h-[250px] w-full rounded-[16px]" />
        </SkeletonCard>

        <SkeletonCard className="gap-5 bg-deep lg:h-[43rem] [grid-area:work]">
          <DeepBone className="h-7 w-3/4" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-12 w-full rounded-[6px]" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-4 w-full" />
        </SkeletonCard>

        <SkeletonCard className="lg:h-[43rem] [grid-area:assets]">
          <SkeletonHeading />
          <SkeletonRows count={8} />
        </SkeletonCard>

        <SkeletonCard className="gap-6 [grid-area:freedom]">
          <SkeletonHeading />
          <Bone className="h-[560px] w-full rounded-[16px]" />
          <SkeletonRows count={3} />
        </SkeletonCard>
      </div>
    </SkeletonStatus>
  );
}
