/** One step of a walkthrough: what to point at, what to say, and which gesture the hand shows. */
export type TourStep = {
  /** data-tour names to point at; the first one visible on screen is used. None: a centred card. */
  target?: string | string[];
  title: string;
  text: string;
  gesture?: "tap" | "drag" | "type";
};

export type Tour = { name: string; steps: TourStep[] };
