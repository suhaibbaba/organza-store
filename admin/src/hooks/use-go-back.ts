"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { backSteps, installNavHistory } from "@/lib/nav-history";

// Goes back to where the person really came from — skipping forms — or, with nowhere to go back to
// (a link opened in a new tab), to the parent page in place of this one.
export function useGoBack(fallbackHref: string): () => void {
  const router = useRouter();

  useEffect(() => {
    installNavHistory();
  }, []);

  return useCallback(() => {
    const steps = backSteps();
    if (steps !== null) {
      window.history.go(-steps);
      return;
    }
    router.replace(fallbackHref);
  }, [fallbackHref, router]);
}
