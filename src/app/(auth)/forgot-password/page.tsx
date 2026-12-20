import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "A simulated password-recovery screen for the SafeSafar demo. No email is sent and no account exists.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
