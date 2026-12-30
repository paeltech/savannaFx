import type { ChangeEvent, FormEventHandler, ReactNode } from "react";
import { FormProvider, useFormContext, type ControllerRenderProps, type FieldValues, type UseFormReturn } from "react-hook-form";
import { format } from "date-fns";
import { ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Option } from "@/utils/admin";
import { DialogActions } from "./ui";

export const SubmitActions = ({
  submitLabel,
  pending,
  onCancel,
  onSubmit,
}: {
  submitLabel: string;
  pending: boolean;
  onCancel: () => void;
  /** For forms that submit without a <form> element. */
  onSubmit?: () => void;
}) => (
  <DialogActions>
    <Button type="button" variant="ghost" onClick={onCancel}>
      Cancel
    </Button>
    <Button type={onSubmit ? "button" : "submit"} onClick={onSubmit} disabled={pending} className="font-bold">
      {pending && <Loader2 className="animate-spin" />}
      {pending ? "Saving…" : submitLabel}
    </Button>
  </DialogActions>
);

export function AdminForm<T extends FieldValues>({
  form,
  onSubmit,
  submitLabel,
  pending,
  onCancel,
  children,
}: {
  form: UseFormReturn<T>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  pending: boolean;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        {children}
        <SubmitActions submitLabel={submitLabel} pending={pending} onCancel={onCancel} />
      </form>
    </FormProvider>
  );
}

export const FormSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <div role="group" aria-label={title} className="space-y-4 border-t border-border pt-5 first:border-0 first:pt-0">
    <p aria-hidden="true" className="type-overline text-foreground-subtle">{title}</p>
    {children}
  </div>
);

export const Columns = ({ children, three }: { children: ReactNode; three?: boolean }) => (
  <div className={cn("grid gap-4", three ? "sm:grid-cols-3" : "sm:grid-cols-2")}>{children}</div>
);

interface FieldProps {
  name: string;
  label: string;
  optional?: boolean;
  placeholder?: string;
}

const Optional = () => <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>;

const Field = ({ name, label, optional, children }: FieldProps & { children: (field: ControllerRenderProps) => ReactNode }) => {
  const { control } = useFormContext();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="min-w-0 space-y-1.5">
          <FormLabel className="type-label">
            {label}
            {optional && <Optional />}
          </FormLabel>
          {children(field)}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

const inputClass = "h-11 [color-scheme:dark]";

export const InputField = ({
  placeholder,
  type,
  emptyAsNull,
  ...props
}: FieldProps & { type?: string; emptyAsNull?: boolean }) => (
  <Field {...props}>
    {(field) => (
      <FormControl>
        <Input
          {...field}
          type={type}
          placeholder={placeholder}
          value={field.value ?? ""}
          onChange={(event) => field.onChange(emptyAsNull ? event.target.value || null : event.target.value)}
          className={inputClass}
        />
      </FormControl>
    )}
  </Field>
);

export const AreaField = ({ placeholder, rows = 4, ...props }: FieldProps & { rows?: number }) => (
  <Field {...props}>
    {(field) => (
      <FormControl>
        <Textarea {...field} value={field.value ?? ""} rows={rows} placeholder={placeholder} className="resize-y" />
      </FormControl>
    )}
  </Field>
);

export const NumberField = ({
  placeholder,
  step,
  parse = parseFloat,
  emptyAs,
  ...props
}: FieldProps & {
  step?: string;
  parse?: (value: string) => number;
  /** "undefined" clears the value; "zero" stores 0. Without it, input goes straight to `parse`. */
  emptyAs?: "undefined" | "zero";
}) => (
  <Field {...props}>
    {(field) => (
      <FormControl>
        <Input
          {...field}
          type="number"
          step={step}
          placeholder={placeholder}
          value={emptyAs === "zero" ? field.value || 0 : emptyAs ? field.value || "" : Number.isNaN(field.value) ? "" : field.value}
          onChange={(event) => {
            const raw = event.target.value;
            if (emptyAs === "zero") field.onChange(parse(raw) || 0);
            else if (emptyAs === "undefined") field.onChange(raw ? parse(raw) : undefined);
            else field.onChange(parse(raw));
          }}
          className={cn(inputClass, "tabular-nums")}
        />
      </FormControl>
    )}
  </Field>
);

const NONE = "none";

export const ChoiceField = ({
  placeholder,
  options,
  noneLabel,
  ...props
}: FieldProps & { options: Option[]; /** Adds a choice that stores null. */ noneLabel?: string }) => (
  <Field {...props}>
    {(field) => (
      <Select
        value={noneLabel ? field.value || NONE : field.value}
        onValueChange={(value) => field.onChange(noneLabel && value === NONE ? null : value)}
      >
        <FormControl>
          <SelectTrigger ref={field.ref} onBlur={field.onBlur} className="h-11">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
        </FormControl>
        <SelectContent>
          {noneLabel && <SelectItem value={NONE}>{noneLabel}</SelectItem>}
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

/** Stores an ISO timestamp and shows it in local time. */
export const DateTimeField = (props: FieldProps) => (
  <Field {...props}>
    {(field) => (
      <FormControl>
        <Input
          {...field}
          type="datetime-local"
          value={field.value ? format(new Date(field.value), "yyyy-MM-dd'T'HH:mm") : ""}
          onChange={(event) => {
            const value = event.target.value;
            field.onChange(value ? new Date(value).toISOString() : null);
          }}
          className={inputClass}
        />
      </FormControl>
    )}
  </Field>
);

export const ToggleRow = ({ children, control }: { children: ReactNode; control: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-4 py-3">
    <div className="min-w-0 space-y-1">{children}</div>
    {control}
  </div>
);

export const ToggleField = ({ name, label, hint }: { name: string; label: string; hint: string }) => {
  const { control } = useFormContext();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <ToggleRow
            control={
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            }
          >
            <FormLabel className="type-label">{label}</FormLabel>
            <p className="type-caption text-muted-foreground">{hint}</p>
          </ToggleRow>
        </FormItem>
      )}
    />
  );
};

export const ImageField = ({
  label,
  preview,
  uploading,
  onChange,
  onRemove,
}: {
  label: string;
  preview: string | null;
  uploading: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) => (
  <div className="space-y-1.5">
    <p className="type-label">
      {label}
      <Optional />
    </p>
    {preview ? (
      <div className="relative overflow-hidden rounded-lg border border-border bg-background">
        <img src={preview} alt={`${label} preview`} className="max-h-56 w-full object-contain" />
        <Button type="button" variant="secondary" size="sm" onClick={onRemove} className="absolute right-2 top-2">
          <X /> Remove
        </Button>
      </div>
    ) : (
      <label className="flex cursor-pointer items-center gap-4 rounded-lg border border-dashed border-border-strong bg-background p-4 transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-primary">
        <input type="file" accept="image/*" aria-label={label} onChange={onChange} disabled={uploading} className="sr-only" />
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-muted text-primary">
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
        </span>
        <span>
          <span className="type-label block text-foreground">{uploading ? "Uploading…" : "Choose an image"}</span>
          <span className="type-caption block text-muted-foreground">PNG or JPG, up to 5 MB</span>
        </span>
      </label>
    )}
  </div>
);
