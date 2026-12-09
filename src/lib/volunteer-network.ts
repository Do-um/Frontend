import type { ActivityItem } from "@/lib/content-api"
import { KOREA_MAP_PROJECTION } from "@/lib/geo/korea-dot-map"
import {
  createVolunteerActivitySortKey,
  inferVolunteerRegionCodeFromLocation,
  type VolunteerRegionCode,
} from "@/lib/volunteer-region-map"

export type MapPoint = { x: number; y: number }

export function projectLonLat(lon: number, lat: number): MapPoint {
  const { lonMin, latMax, lonFactor, pxPerDegree } = KOREA_MAP_PROJECTION
  return { x: (lon - lonMin) * lonFactor * pxPerDegree, y: (latMax - lat) * pxPerDegree }
}

// Kookmin University main campus, Seongbuk-gu, Seoul.
export const HUB = { name: "국민대학교", regionCode: "KR-11" as VolunteerRegionCode, ...projectLonLat(126.997, 37.6109) }

// Activities are only tagged to the province level, so each region sits at its provincial government seat.
const REGION_SEATS: Record<VolunteerRegionCode, [lon: number, lat: number]> = {
  "KR-11": [126.978, 37.5665], // 서울 시청
  "KR-26": [129.0756, 35.1796], // 부산 시청
  "KR-27": [128.6014, 35.8714], // 대구 시청
  "KR-28": [126.7052, 37.4563], // 인천 시청
  "KR-29": [126.8526, 35.1595], // 광주 시청
  "KR-30": [127.3845, 36.3504], // 대전 시청
  "KR-31": [129.3114, 35.5384], // 울산 시청
  "KR-36": [127.289, 36.48], // 세종 시청
  "KR-41": [127.0095, 37.2752], // 경기도청 (수원)
  "KR-42": [127.7298, 37.8813], // 강원도청 (춘천)
  "KR-43": [127.489, 36.6424], // 충북도청 (청주)
  "KR-44": [126.6728, 36.6588], // 충남도청 (홍성)
  "KR-45": [127.148, 35.8242], // 전북도청 (전주)
  "KR-46": [126.4629, 34.8161], // 전남도청 (무안)
  "KR-47": [128.7294, 36.5684], // 경북도청 (안동)
  "KR-48": [128.6811, 35.228], // 경남도청 (창원)
  "KR-49": [126.5312, 33.4996], // 제주도청
}

export function getRegionPoint(regionCode: VolunteerRegionCode): MapPoint {
  const [lon, lat] = REGION_SEATS[regionCode]
  return projectLonLat(lon, lat)
}

// Cubic Bézier bowed perpendicular to the chord; eastbound and westbound routes bow to opposite sides so they fan out.
export function getRoutePath(from: MapPoint, to: MapPoint) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy) || 1
  const bow = distance * 0.2 * (dx >= 0 ? -1 : 1)
  const nx = (-dy / distance) * bow
  const ny = (dx / distance) * bow
  const c1 = { x: from.x + dx * 0.3 + nx, y: from.y + dy * 0.3 + ny }
  const c2 = { x: from.x + dx * 0.7 + nx * 0.8, y: from.y + dy * 0.7 + ny * 0.8 }
  const f = (value: number) => value.toFixed(1)
  return `M${f(from.x)} ${f(from.y)}C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(to.x)} ${f(to.y)}`
}

// Groups MAIN activities by region with the same location matcher the region statuses use, newest first.
export function groupActivitiesByRegion(activities: ActivityItem[]) {
  const groups = new Map<VolunteerRegionCode, ActivityItem[]>()

  for (const activity of activities) {
    const regionCode = inferVolunteerRegionCodeFromLocation(activity.location)
    if (!regionCode) {
      continue
    }
    const list = groups.get(regionCode) ?? []
    list.push(activity)
    groups.set(regionCode, list)
  }

  for (const list of groups.values()) {
    list.sort((left, right) => createVolunteerActivitySortKey(right).localeCompare(createVolunteerActivitySortKey(left)))
  }

  return groups
}
