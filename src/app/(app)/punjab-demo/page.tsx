import type { Metadata } from "next";
import { ScenarioExplorer } from "@/components/scenario-explorer";

export const metadata: Metadata = {
  title: "Punjab district explorer",
  description: "Explore 288 fictional scenarios, 480 hazard scenarios, 240 corridor hotspots and 180 synthetic facilities across 12 Punjab districts.",
};

export default function PunjabDemoPage() {
  return <ScenarioExplorer variant="punjab" />;
}
