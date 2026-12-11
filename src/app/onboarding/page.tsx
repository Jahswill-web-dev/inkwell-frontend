import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Onboarding",
  description: "Continue to your Inkwell workspace.",
};

export default async function OnboardingPage() {
  await requireUser("/onboarding");
  redirect("/dashboard");
}
