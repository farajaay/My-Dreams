import type { Metadata } from "next";
import { HubOverview } from "@/components/hub/HubOverview";

export const metadata: Metadata = { title: "أحلامي وقراراتي" };
export default function Page() {
  return <HubOverview hubId="dreams" />;
}
