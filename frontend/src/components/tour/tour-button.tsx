import { CircleHelp } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router";

import { stepsOnThisPage } from "./find-target";
import { GuidedTour } from "./guided-tour";
import { tourFor } from "./tours";
import type { Tour } from "./tour-types";

/** "Show me how": an animated walkthrough of whatever page is open. */
export function TourButton() {
  const location = useLocation();
  const [tour, setTour] = useState<Tour | null>(null);

  const start = () => {
    const pageTour = tourFor(location.pathname);
    const steps = stepsOnThisPage(pageTour.steps);
    setTour({ ...pageTour, steps: steps.length ? steps : [{ title: "Nothing to show here yet", text: "This page has no walkthrough yet. Try “Show me how” on another page." }] });
  };

  return (
    <>
      <button
        type="button"
        data-tour="tour"
        onClick={start}
        aria-label="Show me how this page works"
        title="Show me how"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-border bg-card text-muted-foreground sm:h-10 sm:w-10 hover:bg-muted hover:text-primary"
      >
        <CircleHelp aria-hidden className="h-5 w-5" />
      </button>
      {tour && <GuidedTour tour={tour} onClose={() => setTour(null)} />}
    </>
  );
}
