import type { FieldDefinition } from "@/api/types";
import { Field } from "@/components/ui/field";
import { Input, Select, TextArea } from "@/components/ui/input";

type CustomFieldInputsProps = {
  definitions: FieldDefinition[];
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
  errors?: Record<string, string>;
};

/** The optional extra fields an admin set up for this item type. */
export function CustomFieldInputs({ definitions, values, onChange, errors = {} }: CustomFieldInputsProps) {
  const update = (key: string, value: string) => onChange({ ...values, [key]: value });
  return (
    <>
      {definitions.map((definition) => {
        const value = values[definition.key] ?? "";
        const error = errors[`field_values.${definition.key}`];
        const control =
          definition.kind === "long_text" ? (
            <TextArea value={value} onChange={(event) => update(definition.key, event.target.value)} />
          ) : definition.kind === "choice" ? (
            <Select value={value} onChange={(event) => update(definition.key, event.target.value)}>
              <option value="" />
              {definition.choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
            </Select>
          ) : (
            <Input
              type={definition.kind === "date" ? "date" : definition.kind === "link" ? "url" : "text"}
              inputMode={definition.kind === "number" ? "decimal" : undefined}
              value={value}
              onChange={(event) => update(definition.key, event.target.value)}
            />
          );
        return <Field key={definition.key} label={definition.label} optional error={error}>{control}</Field>;
      })}
    </>
  );
}
