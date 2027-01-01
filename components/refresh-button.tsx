"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateApp } from "@/lib/update-app";

/** Profile: updates the app by hand. See also components/update-banner.tsx. */
export default function RefreshButton() {
  return (
    <Button variant="secondary" className="h-11 w-full" onClick={updateApp}>
      <RotateCw />
      Update App (clear cache)
    </Button>
  );
}
