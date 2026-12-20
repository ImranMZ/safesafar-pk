import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Simulated sign in",
  description: "Sign in to the SafeSafar demo workspace. Authentication is simulated in your browser — no real account or password is involved.",
};

export default function LoginPage() {
  return <LoginForm />;
}
