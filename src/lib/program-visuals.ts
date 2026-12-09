import type { ActivityItem, ClubProgramItem } from "@/lib/content-api"

// Presentation-only metadata for club programs. club_program has no image/category columns,
// so each program is matched by title and borrows the photo of its latest matching MAIN activity.
// shortcut: title regex matching, move to DB columns if operators need to edit categories or photos.
type ProgramVisualRule = {
  program: RegExp
  category: string
  activity: RegExp
}

const PROGRAM_VISUAL_RULES: ProgramVisualRule[] = [
  { program: /글빛/, category: "Library Partnership", activity: /글빛/ },
  { program: /코드\s*클럽/, category: "Code Club", activity: /코드\s*클럽/ },
  { program: /장학\s*재단/, category: "Talent Donation", activity: /동계\s*(재능\s*봉사|멘토링)/ },
  { program: /키움/, category: "Kiwoom Center", activity: /강북\s*엔트리/ },
  { program: /신입생/, category: "Freshman Python", activity: /^\d{4}\s*파이썬\s*기초\s*교육/ },
  { program: /타전공/, category: "Cross-major Python", activity: /타전공\s*파이썬/ },
]

export type ProgramVisual = {
  category: string
  image: { url: string; caption: string } | null
}

export function getProgramVisual(program: ClubProgramItem, mainActivities: ActivityItem[]): ProgramVisual {
  const rule = PROGRAM_VISUAL_RULES.find((candidate) => candidate.program.test(program.title))
  if (!rule) {
    return { category: "Program", image: null }
  }

  // mainActivities arrive newest first (created_at desc), so the first hit is the latest photo.
  const source = mainActivities.find((activity) => rule.activity.test(activity.activityId) && activity.activityImages[0])

  return {
    category: rule.category,
    image: source ? { url: source.activityImages[0], caption: source.activityId } : null,
  }
}
