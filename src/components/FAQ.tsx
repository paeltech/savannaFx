import type { MouseEvent } from "react";
import { Plus } from "lucide-react";
import { CONTACT_EMAIL, ENQUIRY_PATH, FAQS, type Faq } from "@/components/landing/content";
import { enter } from "@/components/landing/motion";
import { Headline, MemberLink, SiteLink } from "@/components/landing/ui";
import { prefersReducedMotion } from "@/vendor/scrollcraft";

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

const running = new WeakMap<HTMLDetailsElement, Animation>();

/** Opens and closes a native disclosure smoothly. */
function toggle(e: MouseEvent<HTMLElement>) {
  if (prefersReducedMotion()) return;
  e.preventDefault();
  const summary = e.currentTarget;
  const details = summary.parentElement as HTMLDetailsElement;
  const from = details.offsetHeight;
  const closing = details.open && !details.hasAttribute("data-closing");
  running.get(details)?.cancel();
  details.open = true;
  details.toggleAttribute("data-closing", closing);
  const to = closing ? summary.offsetHeight + (details.offsetHeight - details.clientHeight) : details.offsetHeight;
  details.style.overflow = "hidden";
  const anim = details.animate({ height: [`${from}px`, `${to}px`] }, { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  running.set(details, anim);
  anim.onfinish = () => {
    if (closing) details.open = false;
    details.removeAttribute("data-closing");
    details.style.overflow = "";
    running.delete(details);
  };
}

const FAQ = () => (
  <section id="answers" className="lp-section lp-answers theme-light" data-sc-act="flow">
    <div className="lp-wrap lp-answers__grid">
      <div className="lp-answers__head">
        <Headline className="lp-h2" lines="Before you begin." />
        <p className="lp-faq__contact" {...enter(150)}>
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

      <div className="lp-faq">
        {FAQS.map((f, i) => (
          <details key={f.q} open={i === 0} {...enter(Math.min(i, 5) * 60)}>
            <summary onClick={toggle}>
              <span>{f.q}</span>
              <Plus aria-hidden="true" size={22} />
            </summary>
            <Answer {...f} />
          </details>
        ))}
      </div>
    </div>
  </section>
);

export default FAQ;
