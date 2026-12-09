import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Quản trị hệ thống | CampusExchange",
  description: "Khu vực quản trị sinh viên, danh mục và xử lý báo cáo vi phạm.",
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AdminShell>{children}</AdminShell>;
}
