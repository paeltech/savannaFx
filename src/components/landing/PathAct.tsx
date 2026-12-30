import ShieldContour from "@/components/brand/ShieldContour";
import { PRINCIPLES, type ActId } from "./content";
import { startFor, type LearningPath } from "./learning-path";
import type { SceneMode } from "./scroll";
import { ActLink, StartLearning } from "./ui";

const PathAct = ({
  mode,
  path,
  onStart,
  onLogin,
}: {
  mode: SceneMode;
  path: LearningPath;
  onStart: () => void;
  onLogin: () => void;
}) => {
  const principle = PRINCIPLES.find((p) => p.id === path.principle);
  const stops: { label: string; value: string; to: ActId }[] = [
    { label: "Focus", value: principle?.name ?? "Start with the fundamentals", to: "principles" },
    { label: "Risk per trade", value: path.risk != null ? `${path.risk}%` : "Set it when you are ready", to: "risk" },
    { label: "Begin with", value: startFor(path).name, to: "inside" },
  ];

  return (
    <section id="path" className="lp-path" data-sc-act="flow">
      <ShieldContour
        className="absolute inset-0"
        innerSize={mode.portrait ? 260 : 520}
        spacing={mode.portrait ? 56 : 84}
        strokeWidth={1.25}
        opacityRange={[0.55, 0.22]}
      />
      <div className="lp-path__panel">
        <p className="type-overline text-primary">Your learning path</p>
        <h2
          className="lp-h2 lp-path__title"
          data-sc-cue={mode.motion ? "0.12" : undefined}
          data-sc-kinetic={mode.motion ? "lines" : undefined}
        >
          Knowledge changes everything.
        </h2>
        <p className="lp-body lp-path__summary">
          {principle?.path ?? "Your path starts with the fundamentals of the market."}
        </p>
        <ol className="lp-stops">
          {stops.map((s) => (
            <li key={s.to}>
              <div>
                <span className="lp-stops__label">{s.label}</span>
                <span className="lp-stops__value">{s.value}</span>
              </div>
              <ActLink to={s.to} className="lp-stops__change" aria-label={`Change ${s.label.toLowerCase()}`}>
                Change
              </ActLink>
            </li>
          ))}
        </ol>
        <div data-cta="close">
          <StartLearning onStart={onStart} />
        </div>
        <p className="lp-path__login">
          Already a member?{" "}
          <button type="button" className="lp-link" onClick={onLogin}>
            Log in
          </button>
        </p>
      </div>
    </section>
  );
};

export default PathAct;
