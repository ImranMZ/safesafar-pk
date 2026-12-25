import type { Metadata } from "next";
import { ScenarioExplorer } from "@/components/scenario-explorer";

export const metadata: Metadata = {
  title: "City scenario explorer",
  description: "Explore 96 fictional Lahore city-context scenarios across six categories with filters, map points, and generated narratives.",
};

export default function DemoPage() {
  return <ScenarioExplorer variant="city" />;
}
