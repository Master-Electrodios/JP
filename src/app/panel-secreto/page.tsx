import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acceso Restringido",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function HiddenAdminPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return (
      <AdminLoginGate
        currentUsername={user?.username}
        isNonAdminLoggedIn={Boolean(user)}
      />
    );
  }

  const settings = await getSiteSettings();
  return <AdminDashboard adminUser={user} initialSettings={settings} />;
}
