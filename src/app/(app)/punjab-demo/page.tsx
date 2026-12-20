import type { Metadata } from "next";
import { ScenarioExplorer } from "@/components/scenario-explorer";

export const metadata: Metadata = {
  title: "Punjab district explorer",
  description: "Explore 144 fictional scenarios, 240 hazard scenarios, and 96 synthetic facilities across 12 Punjab districts.",
};

export default function PunjabDemoPage() {
  return <ScenarioExplorer variant="punjab" />;
}
