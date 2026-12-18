import type { Metadata } from "next";
import { DreamsGallery } from "@/components/dreams/DreamsGallery";
import { HubOverview } from "@/components/hub/HubOverview";
import { PageHeader } from "@/components/ui/kit";

export const metadata: Metadata = { title: "أحلامي وقراراتي" };
export default function Page() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="أحلامي وقراراتي"
        intro="أحلامكِ، صندوق دلعكِ، وقراراتكِ الكبيرة — كلها في مكان واحد هادئ."
      />
      <DreamsGallery />
      <div>
        <h2 className="mb-3 text-xl font-bold text-plum">أدوات قراراتي</h2>
        <HubOverview hubId="dreams" exclude={["gallery"]} showHeader={false} />
      </div>
    </div>
  );
}
