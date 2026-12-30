import type { ReactNode } from "react";
import { KUDU_OUTLINE } from "@shared/brand/paths";
import ShieldContour from "@/components/brand/ShieldContour";
import { BROKERS_PATH, CALCULATOR_COPY, KUDU, PRINCIPLES, PRINCIPLES_TITLE, type StartId } from "./content";
import { enter, useScene } from "./motion";
import { PRODUCT_SCREENS } from "./product-screens";
import { HIGH_PRIORITY } from "./scroll";
import { RiskCalculator } from "./RiskCalculator";
import { Headline, Lines, PrimaryAction, TextAction } from "./ui";

/* Sections shared by the homepage and the supporting pages. */

export const ProductSlot = ({ id, compact, eager, priority }: { id: StartId; compact?: boolean; eager?: boolean; priority?: boolean }) => {
  const screen = PRODUCT_SCREENS[id];
  const image = screen && ((compact && screen.compact) || screen.wide);
  return (
    <div className="lp-slot" data-product-slot={id} data-shape={image && image === screen.compact ? "compact" : "wide"}>
      {image ? (
        <img
          src={image.src}
          width={image.width}
          height={image.height}
          alt={image.alt ?? screen.alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          {...(priority ? HIGH_PRIORITY : undefined)}
          style={{ objectPosition: image.position ?? "top left" }}
        />
      ) : (
        <ShieldContour className="absolute inset-0" innerSize={120} spacing={44} strokeWidth={1.25} opacityRange={[0.75, 0.2]} />
      )}
    </div>
  );
};

export const RiskSection = ({ id = "risk" }: { id?: string }) => (
  <section id={id} className="lp-section lp-risk" data-sc-act="flow">
    <div className="lp-wrap lp-risk__grid">
      <div>
        <Headline className="lp-h2" lines={["Know your risk", "before you trade."]} />
        <p className="lp-body mt-6" {...enter(150)}>
          How large is a potential trade compared with your account? Use the position-size calculator to see how your account
          balance, planned risk and stop-loss distance affect the estimated size of a position.
        </p>
        <p className="lp-small lp-helper" {...enter(230)}>
          {CALCULATOR_COPY.helper}
        </p>
      </div>
      <div {...enter(200)}>
        <RiskCalculator />
      </div>
    </div>
  </section>
);

export const PrinciplesSection = () => {
  const mode = useScene();
  return (
    <section id="principles" className="lp-principles theme-copper" data-sc-act="flow">
      <div className="lp-principles__grid">
        <div className="lp-principles__main">
          <Headline className="lp-h2" lines={PRINCIPLES_TITLE} />
          <dl className="lp-values">
            {PRINCIPLES.map((p, i) => (
              <div key={p.id} className="lp-rule" {...enter(120 + i * 80)}>
                <dt>{p.name}</dt>
                <dd>{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lp-kudu" data-track="pass">
          <svg className="lp-kudu__mark" viewBox="50 44 178 218" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            <path d={KUDU_OUTLINE} fill="currentColor" />
          </svg>
          <div
            className="lp-kudu__window"
            data-sc-reveal={mode.motion ? "right" : undefined}
            data-sc-reveal-at={mode.motion ? (mode.wide ? "0.12 0.42" : "0.3 0.5") : undefined}
          >
            <img className="lp-kudu__photo" src="/scenes/kudu.webp" width={864} height={1152} loading="lazy" decoding="async" alt={KUDU.alt} />
          </div>
        </div>

        <div className="lp-traits" {...enter(100)}>
          <h3>{KUDU.title}</h3>
          <p className="lp-traits__lead">{KUDU.lead}</p>
          <p>{KUDU.body}</p>
        </div>
      </div>
    </section>
  );
};

/** A dark card floating across the seam between the copper and light sections. */
export const BrokerCard = () => (
  <section id="partners" className="lp-brokercard" data-sc-act="flow" data-track="pass">
    <div className="lp-wrap">
      <div className="lp-brokercard__lift">
        <div className="lp-brokercard__card theme-dark" data-sc-spotlight="">
          <div className="lp-brokercard__field">
            <ShieldContour
              className="lp-brokercard__rings"
              centerX={0.82}
              centerY={0.5}
              innerSize={200}
              spacing={60}
              strokeWidth={1.25}
              opacityRange={[0.7, 0.12]}
            />
          </div>
          <div className="lp-brokercard__grid">
            <div>
              <p className="lp-label" {...enter()}>
                For brokers
              </p>
              <Headline className="lp-h2" lines={["More than leads.", "Better-equipped traders."]} delay={80} />
            </div>
            <div {...enter(220)}>
              <p className="lp-body">
                Reach traders in Tanzania and East Africa with a partner that goes beyond referrals. SavannaFX combines local market
                knowledge, trader education, community and technology to support customer acquisition, engagement and long-term
                relationships.
              </p>
              <div className="lp-actions mt-8">
                <PrimaryAction to={BROKERS_PATH}>Explore broker partnerships</PrimaryAction>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);

export const CloseSection = ({
  id = "next",
  title,
  text,
  children,
}: {
  id?: string;
  title: string[];
  text: string;
  children: ReactNode;
}) => {
  const { motion } = useScene();
  return (
    <section id={id} className="lp-close" data-sc-act="flow" data-track="enter" data-track-range="1 0.15">
      <div className="lp-close__rings">
        <ShieldContour className="absolute inset-0" innerSize={420} spacing={76} strokeWidth={1.25} opacityRange={[0.6, 0.2]} />
      </div>
      <div className="lp-close__panel">
        <h2 className="lp-h2">
          {motion ? (
            title.map((line, i) => (
              <span key={line}>
                {i > 0 && " "}
                <span className="lp-close__line" data-sc-cue={`${0.12 + i * 0.05} 1 0.2 0`} data-sc-kinetic="words">
                  {line}
                </span>
              </span>
            ))
          ) : (
            <Lines lines={title} />
          )}
        </h2>
        <p className="lp-body" {...enter(200)}>
          {text}
        </p>
        <div className="lp-actions" {...enter(300)}>
          {children}
        </div>
      </div>
    </section>
  );
};

export const TraderClose = ({ to = "#start" }: { to?: string }) => (
  <CloseSection
    title={["Knowledge changes", "everything."]}
    text="New to forex or already trading? Your next step starts with the right knowledge, tools and support."
  >
    <PrimaryAction to={to} magnet>
      Find your starting point
    </PrimaryAction>
    <TextAction to={BROKERS_PATH}>Explore broker partnerships</TextAction>
  </CloseSection>
);
