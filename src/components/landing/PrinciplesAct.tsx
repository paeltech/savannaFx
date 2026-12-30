import { KUDU_OUTLINE } from "@shared/brand/paths";
import { KUDU_TRAITS, PRINCIPLES, type PrincipleId } from "./content";
import type { SceneMode } from "./scroll";

const PrinciplesAct = ({
  mode,
  value,
  onChange,
}: {
  mode: SceneMode;
  value: PrincipleId | null;
  onChange: (id: PrincipleId) => void;
}) => (
  <section id="principles" className="lp-principles theme-copper" data-sc-act="flow">
    <div className="lp-principles__grid">
      <div className="lp-principles__main">
        <h2 className="lp-h2">Four principles for uncertain ground.</h2>
        <fieldset className="lp-choices">
          <legend>Which do you most want to build?</legend>
          {PRINCIPLES.map((p) => (
            <label key={p.id} className="lp-choice">
              <input
                type="radio"
                name="principle"
                value={p.id}
                checked={value === p.id}
                onChange={() => onChange(p.id)}
                className="sr-only"
              />
              <span className="lp-choice__mark" aria-hidden="true" />
              <span className="lp-choice__name">{p.name}</span>
              <span className="lp-choice__text">{p.text}</span>
            </label>
          ))}
        </fieldset>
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
          alt="A greater kudu bull with long spiral horns, standing watchful in low light"
          data-sc-reveal={mode.motion ? "right" : undefined}
          data-sc-reveal-at={mode.wide ? "0.12 0.42" : "0.3 0.5"}
        />
      </div>

      <div className="lp-traits">
        <h3>Why the kudu?</h3>
        <dl>
          {KUDU_TRAITS.map((t) => (
            <div key={t.name}>
              <dt>{t.name}</dt>
              <dd>
                {t.nature} <strong>{t.lesson}</strong>
              </dd>
            </div>
          ))}
        </dl>
        <p className="lp-small mt-6">Sources: African Wildlife Foundation, San Diego Zoo Safari Park.</p>
      </div>
    </div>
  </section>
);

export default PrinciplesAct;
