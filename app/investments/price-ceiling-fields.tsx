import { FormField } from "@/components/forms/form-field";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";

/** Número com vírgula (aceita sinal): percentuais e os valores por ação que podem ser negativos, como o LPA. */
export function DecimalField({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        prefix={prefix}
        placeholder={prefix ? "0,00" : undefined}
        onChange={(event) => onChange(event.target.value)}
        trailing={suffix ? <span className="text-sm text-faint">{suffix}</span> : undefined}
      />
    </FormField>
  );
}

export function PercentField(props: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <DecimalField {...props} suffix="% a.a." />;
}

export function MoneyField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <CurrencyInput id={id} autoComplete="off" value={value} onValueChange={onChange} />
    </FormField>
  );
}
