import type { ActivityItem } from "@/lib/content-api"

export type VolunteerRegionCode =
  | "KR-11"
  | "KR-26"
  | "KR-27"
  | "KR-28"
  | "KR-29"
  | "KR-30"
  | "KR-31"
  | "KR-36"
  | "KR-41"
  | "KR-42"
  | "KR-43"
  | "KR-44"
  | "KR-45"
  | "KR-46"
  | "KR-47"
  | "KR-48"
  | "KR-49"

export type VolunteerRegionStatus = {
  regionCode: string
  regionName: string
  provinceName?: string
  visited: boolean
  visitCount?: number
  latestVisitedAt?: string
  latestActivityTitle?: string
}

export type VolunteerRegionDefinition = {
  regionCode: VolunteerRegionCode
  regionName: string
  provinceName?: string
  aliases: readonly string[]
}

type RegionActivityLike = Pick<ActivityItem, "activityId" | "activityDate" | "activityType" | "createdAt" | "location">

type VolunteerRegionBuildMeta = {
  statuses: VolunteerRegionStatus[]
  visitedRegionCount: number
  mappedActivityCount: number
  unmappedActivityCount: number
}

export const VOLUNTEER_REGION_DEFINITIONS: readonly VolunteerRegionDefinition[] = [
  {
    regionCode: "KR-11",
    regionName: "서울",
    provinceName: "서울특별시",
    aliases: ["서울특별시", "서울"],
  },
  {
    regionCode: "KR-28",
    regionName: "인천",
    provinceName: "인천광역시",
    aliases: ["인천광역시", "인천"],
  },
  {
    regionCode: "KR-41",
    regionName: "경기",
    provinceName: "경기도",
    aliases: [
      "경기도",
      "경기",
      "수원",
      "고양",
      "성남",
      "용인",
      "부천",
      "화성",
      "안산",
      "평택",
      "의정부",
      "남양주",
      "파주",
      "김포",
      "안양",
      "시흥",
      "군포",
      "광명",
      "하남",
      "오산",
      "이천",
      "안성",
      "포천",
      "양주",
      "동두천",
      "가평",
      "양평",
      "여주",
    ],
  },
  {
    regionCode: "KR-42",
    regionName: "강원",
    provinceName: "강원특별자치도",
    aliases: [
      "강원특별자치도",
      "강원도",
      "강원",
      "춘천",
      "원주",
      "강릉",
      "속초",
      "동해",
      "태백",
      "삼척",
      "홍천",
      "횡성",
      "평창",
      "정선",
      "철원",
      "화천",
      "양구",
      "인제",
      "고성",
      "양양",
      "영월",
    ],
  },
  {
    regionCode: "KR-44",
    regionName: "충남",
    provinceName: "충청남도",
    aliases: [
      "충청남도",
      "충남",
      "천안",
      "공주",
      "보령",
      "아산",
      "서산",
      "논산",
      "계룡",
      "당진",
      "금산",
      "부여",
      "서천",
      "청양",
      "홍성",
      "예산",
      "태안",
    ],
  },
  {
    regionCode: "KR-36",
    regionName: "세종",
    provinceName: "세종특별자치시",
    aliases: ["세종특별자치시", "세종"],
  },
  {
    regionCode: "KR-43",
    regionName: "충북",
    provinceName: "충청북도",
    aliases: [
      "충청북도",
      "충북",
      "청주",
      "충주",
      "제천",
      "보은",
      "옥천",
      "영동",
      "증평",
      "진천",
      "괴산",
      "음성",
      "단양",
    ],
  },
  {
    regionCode: "KR-30",
    regionName: "대전",
    provinceName: "대전광역시",
    aliases: ["대전광역시", "대전"],
  },
  {
    regionCode: "KR-45",
    regionName: "전북",
    provinceName: "전북특별자치도",
    aliases: [
      "전북특별자치도",
      "전라북도",
      "전북",
      "전주",
      "군산",
      "익산",
      "정읍",
      "남원",
      "김제",
      "완주",
      "진안",
      "무주",
      "장수",
      "임실",
      "순창",
      "고창",
      "부안",
    ],
  },
  {
    regionCode: "KR-29",
    regionName: "광주",
    provinceName: "광주광역시",
    aliases: ["광주광역시", "광주"],
  },
  {
    regionCode: "KR-46",
    regionName: "전남",
    provinceName: "전라남도",
    aliases: [
      "전라남도",
      "전남",
      "목포",
      "여수",
      "순천",
      "나주",
      "광양",
      "담양",
      "곡성",
      "구례",
      "고흥",
      "보성",
      "화순",
      "장흥",
      "강진",
      "해남",
      "영암",
      "무안",
      "함평",
      "영광",
      "장성",
      "완도",
      "진도",
      "신안",
    ],
  },
  {
    regionCode: "KR-47",
    regionName: "경북",
    provinceName: "경상북도",
    aliases: [
      "경상북도",
      "경북",
      "포항",
      "경주",
      "김천",
      "안동",
      "구미",
      "영주",
      "영천",
      "상주",
      "문경",
      "경산",
      "군위",
      "의성",
      "청송",
      "영양",
      "영덕",
      "청도",
      "고령",
      "성주",
      "칠곡",
      "예천",
      "봉화",
      "울진",
      "울릉",
    ],
  },
  {
    regionCode: "KR-27",
    regionName: "대구",
    provinceName: "대구광역시",
    aliases: ["대구광역시", "대구"],
  },
  {
    regionCode: "KR-48",
    regionName: "경남",
    provinceName: "경상남도",
    aliases: [
      "경상남도",
      "경남",
      "창원",
      "진주",
      "통영",
      "사천",
      "김해",
      "밀양",
      "거제",
      "양산",
      "의령",
      "함안",
      "창녕",
      "고성",
      "남해",
      "하동",
      "산청",
      "함양",
      "거창",
      "합천",
    ],
  },
  {
    regionCode: "KR-31",
    regionName: "울산",
    provinceName: "울산광역시",
    aliases: ["울산광역시", "울산"],
  },
  {
    regionCode: "KR-26",
    regionName: "부산",
    provinceName: "부산광역시",
    aliases: ["부산광역시", "부산"],
  },
  {
    regionCode: "KR-49",
    regionName: "제주",
    provinceName: "제주특별자치도",
    aliases: ["제주특별자치도", "제주도", "제주", "서귀포"],
  },
] as const

export const VOLUNTEER_REGION_BY_CODE = new Map(
  VOLUNTEER_REGION_DEFINITIONS.map((region) => [region.regionCode, region]),
)

const volunteerRegionAliasEntries = VOLUNTEER_REGION_DEFINITIONS.flatMap((region) =>
  region.aliases.map((alias) => ({
    regionCode: region.regionCode,
    alias: normalizeRegionLookupValue(alias),
  })),
).sort((left, right) => right.alias.length - left.alias.length)

function normalizeRegionLookupValue(value: string | null | undefined) {
  return value?.toLowerCase().replace(/\s+/g, "").replace(/[()\-_,./]/g, "") ?? ""
}

function createEmptyRegionStatus(region: VolunteerRegionDefinition): VolunteerRegionStatus {
  return {
    regionCode: region.regionCode,
    regionName: region.regionName,
    provinceName: region.provinceName,
    visited: false,
  }
}

export function createVolunteerActivitySortKey(activity: RegionActivityLike) {
  const activityDateKey = normalizeDateSortKey(activity.activityDate)
  if (activityDateKey) {
    return activityDateKey
  }

  return normalizeDateSortKey(activity.createdAt) ?? "0000-00-00"
}

function normalizeDateSortKey(value: string | null | undefined) {
  const trimmed = value?.trim()
  if (!trimmed) {
    return null
  }

  const normalized = trimmed.replace(/[./]/g, "-")
  const datePrefix = normalized.match(/\d{4}-\d{2}-\d{2}/)?.[0]
  if (datePrefix) {
    return datePrefix
  }

  const years = normalized.match(/\d{4}/g)
  if (years?.length) {
    return `${years[years.length - 1]}-12-31`
  }

  return null
}

export function getVolunteerRegionDisplayName(region: Pick<VolunteerRegionStatus, "regionName" | "provinceName">) {
  return region.provinceName ?? region.regionName
}

export function formatVolunteerRegionDate(value?: string) {
  const trimmed = value?.trim()
  if (!trimmed) {
    return "기록 없음"
  }

  const datePrefix = trimmed.replace(/[./]/g, "-").match(/^\d{4}-\d{2}-\d{2}/)?.[0]
  if (datePrefix) {
    const date = new Date(`${datePrefix}T00:00:00`)
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(date)
    }
  }

  if (/^\d{4}$/.test(trimmed)) {
    return `${trimmed}년`
  }

  return trimmed
}

export function inferVolunteerRegionCodeFromLocation(location: string | null | undefined) {
  const normalizedLocation = normalizeRegionLookupValue(location)
  if (!normalizedLocation) {
    return null
  }

  const matched = volunteerRegionAliasEntries.find((entry) => normalizedLocation.includes(entry.alias))
  return matched?.regionCode ?? null
}

export function buildVolunteerRegionStatuses(activities: RegionActivityLike[]): VolunteerRegionBuildMeta {
  const statuses = VOLUNTEER_REGION_DEFINITIONS.map(createEmptyRegionStatus)
  const statusByCode = new Map(statuses.map((status) => [status.regionCode, status]))
  const latestSortKeyByCode = new Map<string, string>()
  let mappedActivityCount = 0
  let unmappedActivityCount = 0

  activities.forEach((activity) => {
    const regionCode = inferVolunteerRegionCodeFromLocation(activity.location)
    if (!regionCode) {
      unmappedActivityCount += 1
      return
    }

    const status = statusByCode.get(regionCode)
    if (!status) {
      unmappedActivityCount += 1
      return
    }

    mappedActivityCount += 1
    status.visited = true
    status.visitCount = (status.visitCount ?? 0) + 1

    const nextSortKey = createVolunteerActivitySortKey(activity)
    const currentSortKey = latestSortKeyByCode.get(regionCode)
    if (!currentSortKey || nextSortKey > currentSortKey) {
      latestSortKeyByCode.set(regionCode, nextSortKey)
      status.latestVisitedAt = activity.activityDate?.trim() || activity.createdAt
      status.latestActivityTitle = activity.activityId
    }
  })

  const visitedRegionCount = statuses.filter((status) => status.visited).length

  return {
    statuses,
    visitedRegionCount,
    mappedActivityCount,
    unmappedActivityCount,
  }
}
