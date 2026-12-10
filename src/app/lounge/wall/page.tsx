import type { Metadata } from "next"

import { MemberLoungePage } from "@/components/pages/member-lounge-page"

export const metadata: Metadata = {
  title: "DO,UM - 담벼락",
  description: "두음 회원 피드백·건의 게시판",
}

export default function LoungeWallRoutePage() {
  return <MemberLoungePage section="wall" />
}
