import type { InputHTMLAttributes, ReactNode } from "react";
import { useFormContext, type ControllerRenderProps } from "react-hook-form";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface FieldProps {
  name: string;
  label: string;
  placeholder?: string;
  optional?: boolean;
}

const Field = ({
  name,
  label,
  optional,
  children,
}: FieldProps & { children: (field: ControllerRenderProps) => ReactNode }) => {
  const { control } = useFormContext();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="min-w-0">
          <FormLabel className="type-label">
            {label}
            {optional && <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>}
          </FormLabel>
          {children(field)}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export const TextField = ({
  name,
  label,
  optional,
  ...input
}: FieldProps & Pick<InputHTMLAttributes<HTMLInputElement>, "type" | "autoComplete" | "placeholder">) => (
  <Field name={name} label={label} optional={optional}>
    {(field) => (
      <FormControl>
        <Input className="h-11" {...input} {...field} />
      </FormControl>
    )}
  </Field>
);

export const TextAreaField = ({ placeholder, ...props }: FieldProps) => (
  <Field {...props}>
    {(field) => (
      <FormControl>
        <Textarea placeholder={placeholder} className="min-h-[160px] resize-y" {...field} />
      </FormControl>
    )}
  </Field>
);

export const SelectField = ({
  placeholder,
  options,
  ...props
}: FieldProps & { options: { value: string; label: string }[] }) => (
  <Field {...props}>
    {(field) => (
      <Select onValueChange={field.onChange} value={field.value}>
        <FormControl>
          <SelectTrigger ref={field.ref} onBlur={field.onBlur} className="h-11">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
        </FormControl>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )}
  </Field>
);

export const FieldRow = ({ children }: { children: ReactNode }) => (
  <div className="grid gap-5 sm:grid-cols-2">{children}</div>
);

export const FormActions = ({ submitLabel, onClear }: { submitLabel: string; onClear?: () => void }) => {
  const {
    reset,
    formState: { isSubmitting },
  } = useFormContext();
  return (
    <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
      <Button type="button" variant="ghost" size="lg" onClick={onClear ?? (() => reset())}>
        Clear form
      </Button>
      <Button type="submit" size="lg" disabled={isSubmitting} className="font-bold">
        {isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
        {isSubmitting ? "Sending…" : submitLabel}
      </Button>
    </div>
  );
};
