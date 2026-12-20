import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Create a simulated profile",
  description: "Create a fictional SafeSafar profile in your browser. No real account is created and no password is stored.",
};

export default function SignupPage() {
  return <SignupForm />;
}
