import type { Metadata } from "next"

import { MemberLoungePage } from "@/components/pages/member-lounge-page"

export const metadata: Metadata = {
  title: "DO,UM - 활동신청",
  description: "두음 회원 활동신청 링크 모음",
}

export default function LoungeApplicationsRoutePage() {
  return <MemberLoungePage section="applications" />
}
