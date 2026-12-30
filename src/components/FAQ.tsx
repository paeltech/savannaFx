import { Plus } from "lucide-react";
import { CONTACT_EMAIL, ENQUIRY_PATH, FAQS, OFFERINGS, type Faq } from "@/components/landing/content";
import { MemberLink, SiteLink } from "@/components/landing/ui";

const Answer = ({ a, link }: Faq) => {
  if (!link) return <p>{a}</p>;
  const [before, after] = a.split(link.text);
  return (
    <p>
      {before}
      <SiteLink to={link.to} className="lp-link">
        {link.text}
      </SiteLink>
      {after}
    </p>
  );
};

const FAQ = () => (
  <section id="answers" className="lp-section lp-answers theme-light" data-sc-act="flow">
    <div className="lp-wrap lp-answers__grid">
      <aside className="lp-trust" aria-labelledby="trust-title">
        <h2 id="trust-title" className="lp-h3">
          Know what you're getting.
        </h2>
        <p className="lp-small mt-3">Creating an account is free. Here is how each offering is priced.</p>
        <dl>
          {OFFERINGS.map((o) => (
            <div key={o.id}>
              <dt>
                <SiteLink to={o.page} className="lp-link">
                  {o.name}
                </SiteLink>
              </dt>
              <dd>{o.pricing}</dd>
            </div>
          ))}
        </dl>
      </aside>

      <div>
        <h2 className="lp-h2">Before you begin.</h2>
        <div className="lp-faq">
          {FAQS.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <Plus aria-hidden="true" size={22} />
              </summary>
              <Answer {...f} />
            </details>
          ))}
        </div>
        <p className="lp-faq__contact">
          Another question?{" "}
          <MemberLink to={ENQUIRY_PATH} className="lp-link font-bold">
            Send us an enquiry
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

export default FAQ;
