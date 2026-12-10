import { AdminMembersPage } from "@/components/pages/admin-members-page"
import { requireServerAdminUser } from "@/lib/server-auth"

export default async function AdminMembersRoutePage() {
  await requireServerAdminUser("/admin/members")

  return <AdminMembersPage />
}
