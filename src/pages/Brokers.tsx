import { CONTACT_EMAIL, CONTACT_PHONE, META } from "@/components/landing/content";
import PartnershipForm from "@/components/landing/PartnershipForm";
import { PageHero, SitePage } from "@/components/landing/SitePage";
import { Lines, PrimaryAction, TextAction } from "@/components/landing/ui";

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

const Brokers = () => (
  <SitePage meta={META.brokers} quietCta>
    <PageHero
      label="For brokers"
      image="/scenes/terrain.webp"
      title={<Lines lines={["Reach local traders.", "Build lasting relationships."]} />}
      text="SavannaFX helps brokerages grow in Tanzania and East Africa through local trader acquisition, education, onboarding support and ongoing engagement."
      actions={
        <>
          <PrimaryAction to="#enquire">Discuss a partnership</PrimaryAction>
          <TextAction to="#how-we-work">See how we work</TextAction>
        </>
      }
    />

    <section className="lp-section theme-light">
      <div className="lp-wrap lp-split">
        <h2 className="lp-h2">A trading account is only the beginning.</h2>
        <div className="lp-stack">
          <p className="lp-lede lp-lede--sm">
            Attracting new customers is one challenge. Helping them understand trading, use your platform and remain engaged is another.
          </p>
          <p className="lp-body">
            SavannaFX is designed to complement your brokerage's infrastructure by providing local education, practical tools, market
            insights and a community around the trader's entire journey.
          </p>
        </div>
      </div>
    </section>

    <section id="how-we-work" className="lp-section">
      <div className="lp-wrap">
        <h2 className="lp-h2 lp-h2--wide">Your trading platform. Our local expertise.</h2>
        <ol className="lp-stages">
          {MODEL.map((m) => (
            <li key={m.stage}>
              <h3>{m.stage}</h3>
              <p>{m.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section className="lp-section theme-light">
      <div className="lp-wrap lp-split lp-split--narrow">
        <div>
          <h2 className="lp-h2">Grow beyond customer acquisition.</h2>
          <p className="lp-small mt-6 max-w-[40ch]">These are proposed objectives and ways to collaborate. They are not promises of results.</p>
        </div>
        <table className="lp-table">
          <thead>
            <tr>
              <th scope="col">Broker objective</th>
              <th scope="col">How SavannaFX can support it</th>
            </tr>
          </thead>
          <tbody>
            {VALUE.map(([objective, support]) => (
              <tr key={objective}>
                <th scope="row">{objective}</th>
                <td>{support}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section className="lp-section">
      <div className="lp-wrap lp-split">
        <div>
          <h2 className="lp-h2">Built together. Measured together.</h2>
          <div className="lp-stack mt-8">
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
        <div className="lp-measures">
          <h3>Potential measures</h3>
          <ul>
            {MEASURES.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>

    <section id="enquire" className="lp-section lp-enquire theme-copper">
      <div className="lp-wrap lp-split">
        <div className="lp-enquire__copy">
          <h2 className="lp-h2">Let's grow the next generation of traders in East Africa.</h2>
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
        <div id="partnership-form" tabIndex={-1} className="site-anchor">
          <PartnershipForm />
        </div>
      </div>
    </section>
  </SitePage>
);

export default Brokers;
