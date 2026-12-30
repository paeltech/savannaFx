import type { ReactNode } from "react";
import { KUDU_OUTLINE } from "@shared/brand/paths";
import ShieldContour from "@/components/brand/ShieldContour";
import { BROKERS_PATH, CALCULATOR_COPY, KUDU, PHILOSOPHY, PRINCIPLES, PRINCIPLES_TITLE, WHY, type StartId } from "./content";
import { PRODUCT_SCREENS } from "./product-screens";
import { RiskCalculator } from "./RiskCalculator";
import type { SceneMode } from "./scroll";
import { Lines, PrimaryAction, TextAction } from "./ui";

/* Sections shared by the homepage and the supporting pages. */

export const ProductSlot = ({ id, compact, eager }: { id: StartId; compact?: boolean; eager?: boolean }) => {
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
          style={{ objectPosition: image.position ?? "top left" }}
        />
      ) : (
        <ShieldContour className="absolute inset-0" innerSize={120} spacing={44} strokeWidth={1.25} opacityRange={[0.75, 0.2]} />
      )}
    </div>
  );
};

export const WhyBlock = ({ compact }: { compact?: boolean }) => (
  <div className="lp-split lp-why">
    <h2 className="lp-h2 lp-h2--mid">
      <Lines lines={WHY.title} />
    </h2>
    <div className="lp-stack">
      {(compact ? [WHY.compact] : WHY.body).map((p) => (
        <p key={p} className="lp-body">
          {p}
        </p>
      ))}
    </div>
  </div>
);

export const PhilosophyBlock = () => (
  <div className="lp-split lp-philosophy">
    <h2 className="lp-h2 lp-h2--big">
      <Lines lines={PHILOSOPHY.title} />
    </h2>
    <div className="lp-stack">
      <p className="lp-lede">{PHILOSOPHY.lead}</p>
      {PHILOSOPHY.body.map((p) => (
        <p key={p} className="lp-body">
          {p}
        </p>
      ))}
    </div>
  </div>
);

export const RiskSection = ({ id = "risk" }: { id?: string }) => (
  <section id={id} className="lp-section lp-risk" data-sc-act="flow">
    <div className="lp-wrap lp-risk__grid">
      <div>
        <h2 className="lp-h2">
          <Lines lines={["Know your risk", "before you trade."]} />
        </h2>
        <p className="lp-body mt-6">
          How large is a potential trade compared with your account? Use the position-size calculator to see how your account
          balance, planned risk and stop-loss distance affect the estimated size of a position.
        </p>
        <p className="lp-small lp-helper">{CALCULATOR_COPY.helper}</p>
      </div>
      <RiskCalculator />
    </div>
  </section>
);

export const PrinciplesSection = ({ mode }: { mode?: SceneMode }) => (
  <section id="principles" className="lp-principles theme-copper" data-sc-act="flow">
    <div className="lp-principles__grid">
      <div className="lp-principles__main">
        <h2 className="lp-h2">
          <Lines lines={PRINCIPLES_TITLE} />
        </h2>
        <dl className="lp-values">
          {PRINCIPLES.map((p) => (
            <div key={p.id}>
              <dt>{p.name}</dt>
              <dd>{p.text}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="lp-kudu">
        <svg className="lp-kudu__mark" viewBox="50 44 178 218" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <path d={KUDU_OUTLINE} fill="currentColor" />
        </svg>
        <img
          className="lp-kudu__photo"
          src="/scenes/kudu.webp"
          width={864}
          height={1152}
          loading="lazy"
          alt={KUDU.alt}
          data-sc-reveal={mode?.motion ? "right" : undefined}
          data-sc-reveal-at={mode?.motion ? (mode.wide ? "0.12 0.42" : "0.3 0.5") : undefined}
        />
      </div>

      <div className="lp-traits">
        <h3>{KUDU.title}</h3>
        <p className="lp-traits__lead">{KUDU.lead}</p>
        <p>{KUDU.body}</p>
      </div>
    </div>
  </section>
);

export const BrokerBand = () => (
  <section id="partners" className="lp-band" data-sc-act="flow">
    <ShieldContour
      className="lp-band__rings"
      centerX={0.85}
      centerY={0.5}
      innerSize={220}
      spacing={64}
      strokeWidth={1.25}
      opacityRange={[0.6, 0.12]}
    />
    <div className="lp-wrap lp-band__grid">
      <div>
        <p className="lp-label">For brokers</p>
        <h2 className="lp-h2">
          <Lines lines={["More than leads.", "Better-equipped traders."]} />
        </h2>
      </div>
      <div>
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
}) => (
  <section id={id} className="lp-close" data-sc-act="flow">
    <ShieldContour className="absolute inset-0" innerSize={420} spacing={76} strokeWidth={1.25} opacityRange={[0.55, 0.2]} />
    <div className="lp-close__panel">
      <h2 className="lp-h2">
        <Lines lines={title} />
      </h2>
      <p className="lp-body">{text}</p>
      <div className="lp-actions">{children}</div>
    </div>
  </section>
);

export const TraderClose = () => (
  <CloseSection
    title={["Knowledge changes", "everything."]}
    text="New to forex or already trading? Your next step starts with the right knowledge, tools and support."
  >
    <PrimaryAction to="#start">Find your starting point</PrimaryAction>
    <TextAction to={BROKERS_PATH}>Explore broker partnerships</TextAction>
  </CloseSection>
);
