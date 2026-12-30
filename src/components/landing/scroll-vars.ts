/*
 * Scroll progress reaches CSS through custom properties. Inherited properties
 * restyle every descendant on each frame, so these are registered as
 * non-inherited and written only to the elements whose rules read them.
 * Only rules with an `.lp` selector are searched. A rule on a pseudo-element
 * needs `--name: inherit` to receive the value.
 * Without CSS.registerProperty the value goes on the owner and is inherited.
 */

const NAMES = ["--t", "--pass", "--gather", "--cover", "--leave"];
const READS = /var\(\s*(--(?:t|pass|gather|cover|leave))\s*[,)]/g;

type Styled = HTMLElement | SVGElement;

let readers: Map<string, string> | null | undefined;

function collect(rules: CSSRuleList, found: Map<string, Set<string>>) {
  for (const rule of Array.from(rules)) {
    // Reading every rule's declarations is slow, so only site rules are read.
    if (rule instanceof CSSStyleRule && rule.selectorText.includes(".lp")) {
      for (const [, name] of Array.from(rule.style.cssText.matchAll(READS))) {
        const selector = rule.selectorText.replace(/::?(before|after)\b/g, "");
        if (!found.has(name)) found.set(name, new Set());
        found.get(name)!.add(selector);
      }
    }
    const inner = (rule as CSSGroupingRule).cssRules;
    if (inner?.length) collect(inner, found);
  }
}

function findReaders() {
  if (readers !== undefined) return readers;
  readers = null;
  if (typeof CSS === "undefined" || !CSS.registerProperty) return readers;
  const register = (name: string) => {
    try {
      CSS.registerProperty({ name, syntax: "*", inherits: false });
    } catch {
      /* Already registered before a hot reload. */
    }
  };
  // The engine publishes --sc-p on every act. No rule here reads it.
  register("--sc-p");

  const found = new Map<string, Set<string>>();
  try {
    for (const sheet of Array.from(document.styleSheets)) collect(sheet.cssRules, found);
  } catch {
    return readers;
  }
  if (!found.has("--t")) {
    readers = undefined;
    return null;
  }
  readers = new Map(Array.from(found, ([name, set]) => [name, Array.from(set).join(",")]));
  NAMES.forEach(register);
  return readers;
}

export interface ScrollVar {
  set: (value: number) => void;
  clear: () => void;
  /** Looks for readers again after the owner's content changed. */
  refresh: () => void;
}

/** A progress value for `owner` and everything inside it. */
export function scrollVar(owner: Styled, name: string): ScrollVar {
  const map = findReaders();
  let targets: Styled[] = [owner];
  let current = "";

  const refresh = () => {
    if (!map) return;
    const selector = map.get(name);
    const next = selector ? (Array.from(owner.querySelectorAll(selector)) as Styled[]) : [];
    if (selector && owner.matches(selector)) next.push(owner);
    targets = next;
    if (current) targets.forEach((el) => el.style.setProperty(name, current));
  };
  refresh();

  return {
    set(value) {
      const text = value.toFixed(4);
      if (text === current) return;
      current = text;
      for (const el of targets) el.style.setProperty(name, text);
    },
    clear() {
      current = "";
      for (const el of targets) el.style.removeProperty(name);
    },
    refresh,
  };
}
