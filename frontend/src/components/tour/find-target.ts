import type { TourStep } from "./tour-types";

/** The element a step points at: the first of its data-tour names that is on screen. */
export function findTarget(step: TourStep): HTMLElement | null {
  const names = step.target === undefined ? [] : Array.isArray(step.target) ? step.target : [step.target];
  for (const name of names) {
    for (const element of document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== "hidden") return element;
    }
  }
  return null;
}

/** The steps that can be shown here: those without a target, or whose target is on the page. */
export function stepsOnThisPage(steps: TourStep[]): TourStep[] {
  return steps.filter((step) => step.target === undefined || findTarget(step) !== null);
}
