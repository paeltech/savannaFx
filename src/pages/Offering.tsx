import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { courseDuration, courses } from "@/components/course/courses";
import { OFFERINGS, offering, type OfferingId } from "@/components/landing/content";
import { PageHero, SitePage } from "@/components/landing/SitePage";
import { ProductSlot, RiskSection } from "@/components/landing/sections";
import { MemberLink, PrimaryAction, TextAction } from "@/components/landing/ui";

/** Public page for one product. Its action carries the visitor through signup to that product. */
const OfferingPage = ({ id }: { id: OfferingId }) => {
  const o = offering(id);
  const { session } = useSupabaseSession();
  const isTools = o.id === "tools";

  return (
    <SitePage meta={{ title: `${o.name} — SavannaFX`, description: o.hero.text }}>
      <PageHero
        label={o.name}
        title={o.hero.title}
        text={o.hero.text}
        actions={
          <>
            {isTools ? (
              <PrimaryAction to="#risk">{o.hero.cta}</PrimaryAction>
            ) : (
              <PrimaryAction to={o.to} member>
                {o.hero.cta}
              </PrimaryAction>
            )}
            {!session && !isTools && (
              <MemberLink to={o.to} className="lp-textaction">
                <span>I already have an account</span>
              </MemberLink>
            )}
          </>
        }
        aside={
          o.id !== "tools" && (
            <figure className="lp-preview">
              <ProductSlot id={o.id} eager />
              <figcaption className="lp-small">This screen shows sample content for illustration.</figcaption>
            </figure>
          )
        }
      />

      {isTools && <RiskSection />}

      <section className="lp-section theme-light">
        <div className="lp-wrap lp-split">
          <div>
            <h2 className="lp-h2 lp-h2--mid">{o.headline}</h2>
            <p className="lp-body mt-6">{o.text}</p>
          </div>
          <div>
            <h3 className="lp-h3">{o.id === "courses" ? "Available courses" : isTools ? "Inside your account" : "What's included"}</h3>
            {o.id === "courses" ? (
              <ul className="lp-courses">
                {courses.map((c) => (
                  <li key={c.id}>
                    <p className="lp-small">
                      {c.level} · {c.lessonsCount} lessons · {courseDuration(c)}
                    </p>
                    <h4>{c.title}</h4>
                    <p>{c.description}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="lp-checks">
                {o.includes.map((item) => (
                  <li key={item}>
                    <Check aria-hidden="true" size={20} />
                    {item}
                  </li>
                ))}
              </ul>
            )}
            <div className="lp-pricing">
              <h3>Pricing</h3>
              <p>{o.pricing}</p>
            </div>
            {isTools && (
              <div className="lp-actions mt-8">
                <PrimaryAction to={o.to} member>
                  Open the full calculator
                </PrimaryAction>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-wrap">
          <div className="lp-more__head">
            <h2 className="lp-h2 lp-h2--mid">One place to grow as a trader.</h2>
            {!session && <TextAction to="/#solutions">Explore our solutions</TextAction>}
          </div>
          <ul className="lp-more">
            {OFFERINGS.filter((other) => other.id !== o.id).map((other) => (
              <li key={other.id}>
                <Link to={other.page}>
                  <span className="lp-panel__name">{other.name}</span>
                  <span className="lp-more__title">{other.headline}</span>
                  <ArrowRight aria-hidden="true" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </SitePage>
  );
};

export default OfferingPage;
