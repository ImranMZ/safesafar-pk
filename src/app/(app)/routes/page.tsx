import type { Metadata } from "next";
import { JourneyPlanner } from "@/components/journey-planner";

export const metadata: Metadata = {
  title: "Journey planner",
  description: "Plan a route with OpenStreetMap and explore clearly-labelled synthetic context within a 1.5 km corridor.",
};

export default function RoutesPage() {
  return <JourneyPlanner />;
}
