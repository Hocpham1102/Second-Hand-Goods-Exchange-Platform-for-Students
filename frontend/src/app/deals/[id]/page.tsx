import { DealDetail } from "@/components/deal/DealDetail";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DealDetail id={id} />;
}
