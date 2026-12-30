import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { courseDuration, courses } from "@/components/course/courses";
import { OFFERINGS } from "@/components/landing/content";
import { PageHero, SitePage } from "@/components/landing/SitePage";
import { PRODUCT_SCREENS } from "@/components/landing/product-screens";
import { ProductSlot, RiskSection } from "@/components/landing/sections";
import { enter } from "@/components/landing/motion";
import { Headline, MemberLink, PrimaryAction, TextAction } from "@/components/landing/ui";

/** Public page for one product. Its action carries the visitor through signup to that product. */
// `path` is the route this page is mounted on.
const OfferingPage = ({ path }: { path?: string }) => {
  const o = OFFERINGS.find((item) => item.page === path)!;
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
                <PrimaryAction to="#risk" magnet>{o.hero.cta}</PrimaryAction>
              ) : (
                <PrimaryAction to={o.to} member magnet>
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
              <div className="lp-preview">
                <ProductSlot id={o.id} eager priority />
              </div>
            )
          }
        />
  
        {isTools && <RiskSection />}
  
        <section className="lp-section theme-light" data-sc-act="flow">
          <div className="lp-wrap lp-split">
            <div className="lp-sticky">
              <Headline className="lp-h2" lines={o.headline} />
              <p className="lp-body mt-6" {...enter(150)}>
                {o.text}
              </p>
            </div>
            <div>
              <h3 className="lp-h3" {...enter()}>{o.id === "courses" ? "Available courses" : isTools ? "Inside your account" : "What's included"}</h3>
              {o.id === "courses" ? (
                <ul className="lp-courses">
                  {courses.map((c, i) => (
                    <li key={c.id} className="lp-rule" {...enter(i * 90)}>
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
                  {o.includes.map((item, i) => (
                    <li key={item} className="lp-rule" {...enter(i * 90)}>
                      <Check aria-hidden="true" size={20} />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
              <div className="lp-pricing" {...enter(200)}>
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
  
        <section className="lp-section" data-sc-act="flow">
          <div className="lp-wrap">
            <div className="lp-more__head">
              <Headline className="lp-h2 lp-h2--mid" lines="One place to grow as a trader." />
              {!session && <TextAction to="/#solutions">Explore our solutions</TextAction>}
            </div>
            <ul className="lp-more">
              {OFFERINGS.filter((other) => other.id !== o.id).map((other, i) => {
                const screen = other.id === "tools" ? null : PRODUCT_SCREENS[other.id];
                return (
                <li key={other.id} className="lp-rule" {...enter(i * 70)}>
                  <Link to={other.page}>
                    <span className="lp-panel__name">{other.name}</span>
                    <span className="lp-more__title">{other.headline}</span>
                    {screen && <img className="lp-more__peek" src={screen.thumb ?? screen.wide.src} width={240} height={150} alt="" loading="lazy" decoding="async" />}
                    <ArrowRight aria-hidden="true" size={20} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </SitePage>
  );
};

export default OfferingPage;
