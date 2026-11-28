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
    <div role="radiogroup" aria-label={props["aria-label"]} className="flex rounded-md border border-line bg-sunken p-0.5">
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
              "flex h-7 cursor-pointer items-center justify-center rounded-[4px] px-2.5 text-[12px] font-semibold transition-colors",
              selected ? "bg-surface text-ink shadow-pill" : "text-muted hover:text-ink"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
