import { TrustProfile } from "@/components/review/TrustProfile";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TrustProfile id={id} />;
}
