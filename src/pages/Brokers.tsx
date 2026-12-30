import type { CSSProperties } from "react";
import { CONTACT_EMAIL, CONTACT_PHONE, META } from "@/components/landing/content";
import PartnershipForm from "@/components/landing/PartnershipForm";
import { PageHero, SitePage } from "@/components/landing/SitePage";
import { enter } from "@/components/landing/motion";
import { Headline, PrimaryAction, TextAction } from "@/components/landing/ui";

const MODEL = [
  { stage: "Before registration", text: "Reach relevant prospective traders through learning, events, content and community initiatives." },
  { stage: "During onboarding", text: "Support platform familiarity, forex education and awareness of trading risk." },
  {
    stage: "Beyond onboarding",
    text: "Provide ongoing market analysis, tools, mentorship and community experiences that give traders reasons to stay engaged.",
  },
];

const VALUE = [
  ["More relevant customer acquisition", "Reach local audiences through education and community-led activities instead of relying only on conventional advertising."],
  ["Stronger onboarding", "Help new traders understand forex, their trading tools and the risks involved."],
  ["Sustained engagement", "Give traders ongoing reasons to learn, access insights and participate in the community."],
  ["Client retention", "Build a value proposition that extends beyond account opening and the trading terminal."],
  ["Local market expansion", "Collaborate on co-branded educational programmes, events and campaigns tailored to the market."],
  ["Mutual commercial growth", "Explore an appropriate referral, revenue-sharing or other commercial model aligned with both partners' goals and trader interests."],
];

const MEASURES = [
  "Qualified registrations",
  "Acquisition efficiency",
  "Onboarding completion",
  "Education participation",
  "Client engagement",
  "Retention",
  "Risk-awareness indicators",
];

/** A sentence whose words darken one by one as it scrolls into place. */
const InkLine = ({ text }: { text: string }) => {
  const words = text.split(" ");
  return (
    <p className="lp-lede lp-ink" data-track="enter" data-track-range="0.9 0.4" style={{ "--n": words.length } as CSSProperties}>
      {words.map((w, i) => (
        <span key={i} style={{ "--i": i } as CSSProperties}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
};

const Brokers = () => (
  <SitePage meta={META.brokers} quietCta>
    <PageHero
      label="For brokers"
      image="/scenes/terrain.webp"
      title={["Reach local traders.", "Build lasting relationships."]}
      text="SavannaFX helps brokerages grow in Tanzania and East Africa through local trader acquisition, education, onboarding support and ongoing engagement."
      actions={
        <>
          <PrimaryAction to="#enquire" magnet>
            Discuss a partnership
          </PrimaryAction>
          <TextAction to="#how-we-work">See how we work</TextAction>
        </>
      }
    />

    <section className="lp-section theme-light" data-sc-act="flow">
      <div className="lp-wrap lp-statement">
        <Headline className="lp-h2 lp-h2--big" lines="A trading account is only the beginning." />
        <div className="lp-statement__body">
          <InkLine text="Attracting new customers is one challenge. Helping them understand trading, use your platform and remain engaged is another." />
          <p className="lp-body" {...enter(150)}>
            SavannaFX is designed to complement your brokerage's infrastructure by providing local education, practical tools, market
            insights and a community around the trader's entire journey.
          </p>
        </div>
      </div>
    </section>

    <section id="how-we-work" className="lp-section" data-sc-act="flow">
      <div className="lp-wrap">
        <Headline className="lp-h2 lp-h2--wide" lines="Your trading platform. Our local expertise." />
        <div className="lp-trail" data-track="enter" data-track-range="0.9 0.35">
          <ol className="lp-stages">
            {MODEL.map((m, i) => (
              <li key={m.stage} {...enter(i * 140)}>
                <h3>{m.stage}</h3>
                <p>{m.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>

    <section className="lp-section theme-light" data-sc-act="flow">
      <div className="lp-wrap lp-split lp-split--narrow">
        <div className="lp-sticky">
          <Headline className="lp-h2" lines="Grow beyond customer acquisition." />
        </div>
        <table className="lp-table">
          <thead>
            <tr>
              <th scope="col">Broker objective</th>
              <th scope="col">How SavannaFX can support it</th>
            </tr>
          </thead>
          <tbody>
            {VALUE.map(([objective, support], i) => (
              <tr key={objective} {...enter(i * 70)}>
                <th scope="row">{objective}</th>
                <td>{support}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section className="lp-section" data-sc-act="flow">
      <div className="lp-wrap lp-split">
        <div>
          <Headline className="lp-h2" lines="Built together. Measured together." />
          <div className="lp-stack mt-8" {...enter(150)}>
            <p className="lp-body">
              We begin with your market objectives, target audience and operating requirements. Together, we can define a local
              activation plan, responsibilities, the business model and success measures.
            </p>
            <p className="lp-body">
              Potential initiatives include co-branded education, local workshops and events, onboarding support, community engagement,
              market insights and technology-led initiatives.
            </p>
          </div>
        </div>
        <div className="lp-measures" data-sc-spotlight="" data-sc-parallax="-0.5">
          <h3>Potential measures</h3>
          <ul>
            {MEASURES.map((m, i) => (
              <li key={m} className="lp-rule" {...enter(i * 70)}>
                {m}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>

    <section id="enquire" className="lp-section lp-enquire theme-copper" data-sc-act="flow">
      <div className="lp-wrap lp-split">
        <div className="lp-enquire__copy">
          <Headline className="lp-h2" lines="Let's grow the next generation of traders in East Africa." />
          <div {...enter(150)}>
            <p className="lp-body mt-6">
              Looking for a local partner that understands both the market and the needs of traders? Let's explore how SavannaFX can
              support your growth.
            </p>
            <div className="lp-actions mt-8">
              <PrimaryAction to="#partnership-form">Start a partnership conversation</PrimaryAction>
            </div>
            <address className="lp-enquire__contact">
              <a className="lp-link" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Broker partnership enquiry")}`}>
                {CONTACT_EMAIL}
              </a>
              <a className="lp-link" href={CONTACT_PHONE.href}>
                {CONTACT_PHONE.label}
              </a>
            </address>
          </div>
        </div>
        <div id="partnership-form" tabIndex={-1} className="site-anchor">
          <div {...enter(150)}>
            <PartnershipForm />
          </div>
        </div>
      </div>
    </section>
  </SitePage>
);

export default Brokers;
