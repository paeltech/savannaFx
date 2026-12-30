import { Plus } from "lucide-react";
import { CONTACT_EMAIL, ENQUIRY_PATH, enquiryPath, FAQS, STARTS, STORE_LINKS, type StartId } from "@/components/landing/content";
import { MemberLink } from "@/components/landing/ui";

const stores = STORE_LINKS.filter((s) => s.href);

/** `start` is the visitor's chosen starting point, which sets the enquiry topic. */
const FAQ = ({ start }: { start?: StartId | null }) => {
  const chosen = STARTS.find((s) => s.id === start);
  const enquiry = chosen?.enquiry;
  return (
    <section id="answers" className="lp-answers theme-light" data-sc-act="flow">
      <div className="lp-wrap lp-answers__grid" data-sc-in="">
        <div className="lp-answers__side">
          <h2 className="lp-h2">Before you begin.</h2>
          <figure className="lp-mockup">
            <img
              src="/scenes/app-mockup-800.webp"
              srcSet="/scenes/app-mockup-800.webp 800w, /scenes/app-mockup.webp 1536w"
              sizes="(min-width: 1024px) 40vw, 100vw"
              width={1536}
              height={1024}
              loading="lazy"
              alt="Two phones showing the SavannaFX opening and welcome screens"
            />
            <figcaption>SavannaFX on the web and on mobile.</figcaption>
          </figure>
          {stores.length > 0 && (
            <div className="lp-stores">
              {stores.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lp-faq">
          {FAQS.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <Plus aria-hidden="true" size={22} />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
          <p className="lp-faq__contact">
            Another question?{" "}
            <MemberLink to={enquiry ? enquiryPath(enquiry.subject, enquiry.type) : ENQUIRY_PATH} className="lp-link font-bold">
              {enquiry ? `Ask about ${chosen.name.toLowerCase()}` : "Send us an enquiry"}
            </MemberLink>{" "}
            from your account, or email{" "}
            <a className="lp-link" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Question about SavannaFX")}`}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
};

export default FAQ;
