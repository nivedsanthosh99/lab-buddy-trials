import { useEffect } from "react";

import { Loading } from "@/components/ui/page";

/** Runs the "signed in, go to the app" step once, outside of rendering. */
export function FinishSignIn({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    onFinish();
    // Only once, when this screen first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Loading what="Signing you in" />;
}
