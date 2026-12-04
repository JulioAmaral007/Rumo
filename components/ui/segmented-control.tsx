import { cn } from "@/lib/utils";

interface SegmentedControlProps<T extends string | number> {
  options: readonly { value: T; label: React.ReactNode; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  "aria-label": string;
}

/** Poucas opções lado a lado, uma sempre escolhida. */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={props["aria-label"]} className="flex gap-1 rounded-full border border-line p-[3px]">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.title}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-9 min-w-11 cursor-pointer items-center justify-center rounded-full px-3.5 text-[13px] font-medium transition-[background-color,color,box-shadow] active:scale-[0.97]",
              selected ? "bg-lime-soft text-ink ring-1 ring-inset ring-lime-line" : "text-muted hover:text-ink"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
