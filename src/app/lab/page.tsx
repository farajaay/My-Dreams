import type { Metadata } from "next";
import { HubOverview } from "@/components/hub/HubOverview";
import { SettingsPanel } from "@/components/hub/SettingsPanel";

export const metadata: Metadata = { title: "المختبر والإعدادات" };
export default function Page() {
  return (
    <div className="flex flex-col gap-8">
      <HubOverview hubId="lab" />
      <SettingsPanel />
    </div>
  );
}
