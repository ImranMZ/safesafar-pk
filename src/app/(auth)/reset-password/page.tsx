import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
  description: "A simulated password-reset screen for the SafeSafar demo. No password is stored or changed.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
