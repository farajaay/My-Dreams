import type { Metadata } from "next";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export const metadata: Metadata = { title: "خطوات البداية" };
export default function Page() {
  return <OnboardingWizard />;
}
