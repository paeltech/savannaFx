import type { ThemeName } from "@shared/constants/colors";
import { ACTS, type ActId } from "./content";
import { ActLink } from "./ui";

const LessonRail = ({ current, theme, marked }: { current: ActId; theme: ThemeName; marked: ActId[] }) => (
  <nav className={`lesson-rail theme-${current === "principles" ? "dark" : theme}`} data-ground={current} aria-label="Lesson" data-hidden={current === "begin"}>
    <ul>
      {ACTS.map((a) => {
        const chosen = marked.includes(a.id);
        return (
          <li key={a.id}>
            <ActLink
              to={a.id}
              aria-current={a.id === current ? "step" : undefined}
              aria-label={chosen ? `${a.label}, choice made` : a.label}
              data-marked={chosen ? "true" : "false"}
            >
              <span className="lesson-rail__label">{a.label}</span>
              <span className="lesson-rail__dot" />
            </ActLink>
          </li>
        );
      })}
    </ul>
  </nav>
);

export default LessonRail;
