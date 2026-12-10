import { AdminApplicationsPage } from "@/components/pages/admin-applications-page"
import { requireServerAdminUser } from "@/lib/server-auth"

export default async function AdminApplicationsRoutePage() {
  await requireServerAdminUser("/admin/applications")

  return <AdminApplicationsPage />
}
