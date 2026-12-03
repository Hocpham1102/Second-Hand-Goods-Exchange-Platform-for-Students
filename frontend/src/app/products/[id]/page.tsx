"use client";

import { useParams } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();

  if (!params.id) {
    return <p className="py-12 text-center">Đang tải...</p>;
  }

  return <ProductDetail id={params.id} />;
}
