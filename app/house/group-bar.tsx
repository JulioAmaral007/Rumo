import { cn } from "@/lib/utils";
import type { GroupShare } from "@/services/receipt-products.service";

import { PRODUCT_GROUP_META } from "./product-group-meta";

interface GroupBarProps {
  groups: GroupShare[];
  /** Fatia vazia no fim, para o que não tem nota (a barra continua do tamanho do total). */
  rest?: number;
  className?: string;
}

/** Uma barra fina dividida por tipo de produto, com 2px entre as fatias. Sem texto: o nome e o valor ficam na legenda. */
export function GroupBar({ groups, rest = 0, className }: GroupBarProps) {
  const total = groups.reduce((sum, group) => sum + group.spent, 0) + rest;
  if (total <= 0) return null;
  return (
    <div aria-hidden className={cn("flex h-2.5 gap-0.5 overflow-hidden rounded-full", className)}>
      {groups.map((group) => (
        <span
          key={group.group}
          className={cn("motion-size h-full min-w-1 first:rounded-l-full last:rounded-r-full", PRODUCT_GROUP_META[group.group].fill)}
          style={{ width: `${(group.spent / total) * 100}%` }}
        />
      ))}
      {rest > 0 && <span className="h-full flex-1 rounded-r-full bg-sunken" />}
    </div>
  );
}
