import type { Metadata } from "next";
import { Suspense } from "react";
import { RideSafetyClient } from "@/components/ride-safety-client";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Ride safety",
  description: "Practise a simulated Safe Arrival monitored ride with progress, check-ins, and a trusted-contact preview.",
};

export default function RideSafetyPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-[420px] w-full" />
            <Skeleton className="h-[420px] w-full" />
          </div>
        </div>
      }
    >
      <RideSafetyClient />
    </Suspense>
  );
}
