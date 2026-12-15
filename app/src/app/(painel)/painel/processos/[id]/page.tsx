import { localMode } from "@/modules/review/local";
import { reviewMode } from "@/modules/review/repository";
import { ReviewFolder } from "@/modules/review/folder";
import { ProcessFolder } from "@/components/process-folder";
import { processTab } from "@/modules/processes/tabs";
export const maxDuration = 300;
export default async function Folder({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string; antes?: string; tipo?: string }>;
}) {
  const { id } = await params;
  if (localMode() || (reviewMode() && /^MAR-[0-9]{3,}$/.test(id)))
    return <ReviewFolder id={id} panel />;

  const search = await searchParams;
  return (
    <ProcessFolder
      id={id}
      panel
      tab={processTab(search.aba)}
      before={search.antes}
      eventType={search.tipo}
    />
  );
}
