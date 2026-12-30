// Typed entry for the unmodified scroll-craft engine (release 0.3.1).
import "./scrollcraft.js";
import engineCss from "./scrollcraft.css?inline";

export interface ScrollCraftAct {
  el: HTMLElement;
  device: string;
  pinned: boolean;
  p: number;
  top: number;
  height: number;
}

export interface ScrollCraftApi {
  layout: () => void;
  read: () => void;
  destroy: () => void;
  acts: ScrollCraftAct[];
}

interface ScrollCraftGlobal {
  mount: (root?: HTMLElement | Document) => ScrollCraftApi;
  reduce: boolean;
}

const engine = () => (window as unknown as { ScrollCraft: ScrollCraftGlobal }).ScrollCraft;

export const prefersReducedMotion = () => engine().reduce;

/**
 * Mounts the engine and its stylesheet. The stylesheet sets global rules, so
 * it lives in the document only while the engine is mounted.
 */
export function mountScrollCraft(root: HTMLElement): ScrollCraftApi {
  const style = document.createElement("style");
  style.dataset.scrollcraft = "";
  style.textContent = engineCss;
  document.head.prepend(style);

  const api = engine().mount(root);
  const destroy = api.destroy;
  api.destroy = () => {
    destroy();
    style.remove();
  };
  return api;
}
