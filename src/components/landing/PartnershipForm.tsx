import { useEffect, useRef, useState, type FormEvent } from "react";
import { CONTACT_EMAIL } from "./content";

const FIELDS = [
  { id: "name", label: "Full name", autoComplete: "name", required: true },
  { id: "email", label: "Work email", type: "email", autoComplete: "email", required: true },
  { id: "brokerage", label: "Brokerage", autoComplete: "organization", required: true },
  { id: "role", label: "Role", autoComplete: "organization-title", required: true },
  { id: "markets", label: "Markets of interest", hint: "For example, Tanzania or East Africa", wide: true },
  { id: "objectives", label: "Partnership objectives", hint: "What would you like to achieve?", wide: true, long: true, required: true },
] as { id: string; label: string; type?: string; autoComplete?: string; hint?: string; wide?: boolean; long?: boolean; required?: boolean }[];

const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.id, ""])) as Record<string, string>;

/**
 * Hands the enquiry to the visitor's email app. The site has no safe public
 * inbox yet: anonymous rows in the collaborations table are readable by anyone.
 */
const PartnershipForm = () => {
  const [values, setValues] = useState(EMPTY);
  const [draft, setDraft] = useState<{ href: string; body: string } | null>(null);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (draft) statusRef.current?.focus({ preventScroll: true });
  }, [draft]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = FIELDS.filter((f) => values[f.id].trim())
      .map((f) => `${f.label}: ${values[f.id].trim()}`)
      .join("\n");
    const subject = `Broker partnership enquiry: ${values.brokerage.trim()}`;
    const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setCopied(null);
    setDraft({ href, body });
    window.location.href = href;
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft.body);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  };

  return (
    <form className="lp-form" onSubmit={submit} aria-labelledby="partnership-title">
      <h2 id="partnership-title" className="lp-h3">
        Let's talk partnership.
      </h2>
      <div className="lp-form__grid">
        {FIELDS.map((f) => {
          const props = {
            id: `partner-${f.id}`,
            name: f.id,
            required: f.required,
            placeholder: f.hint,
            value: values[f.id],
            onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.id]: e.target.value })),
          };
          return (
            <div key={f.id} className={f.wide ? "lp-form__wide" : undefined}>
              <label htmlFor={props.id}>
                {f.label}
                {!f.required && <span> (optional)</span>}
              </label>
              {f.long ? (
                <textarea {...props} rows={4} maxLength={1200} />
              ) : (
                <input {...props} type={f.type ?? "text"} autoComplete={f.autoComplete ?? "off"} maxLength={120} pattern={f.type ? undefined : ".*\\S.*"} />
              )}
            </div>
          );
        })}
      </div>
      <button type="submit" className="lp-form__submit">
        Discuss a partnership
      </button>
      <p className="lp-small mt-4">This opens a prepared message in your email app, addressed to {CONTACT_EMAIL}.</p>

      {draft && (
        <div ref={statusRef} tabIndex={-1} role="status" className="lp-form__status">
          <p>
            <strong>One more step.</strong> Send the prepared message from your email app so your enquiry reaches us.
          </p>
          <p className="mt-2">
            If nothing opened,{" "}
            <a className="lp-link" href={draft.href}>
              try again
            </a>{" "}
            or copy your message and email it to {CONTACT_EMAIL}.
          </p>
          <button type="button" className="lp-form__copy" onClick={copy}>
            {copied === "yes" ? "Message copied" : "Copy message"}
          </button>
          {copied === "no" && <textarea readOnly aria-label="Your message" rows={6} value={draft.body} onFocus={(e) => e.target.select()} />}
        </div>
      )}
    </form>
  );
};

export default PartnershipForm;
