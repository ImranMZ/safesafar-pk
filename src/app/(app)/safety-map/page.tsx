import type { Metadata } from "next";
import { SafetyMapExplorer } from "@/components/safety-map-explorer";

export const metadata: Metadata = {
  title: "Safety map",
  description: "Explore synthetic Punjab scenarios, hazards, facilities, and demo community observations on an animated map.",
};

export default function SafetyMapPage() {
  return <SafetyMapExplorer />;
}
