"use client"

import Image from "next/image"
import { useMemo, useRef, useState } from "react"

import { Reveal } from "@/components/home/reveal"
import { SectionHeader } from "@/components/home/section-header"
import { VolunteerNetworkMap } from "@/components/home/volunteer-network-map"
import type { ActivityItem } from "@/lib/content-api"
import { resolveMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import { groupActivitiesByRegion } from "@/lib/volunteer-network"
import {
  buildVolunteerRegionStatuses,
  formatVolunteerRegionDate,
  getVolunteerRegionDisplayName,
  type VolunteerRegionCode,
} from "@/lib/volunteer-region-map"

type ImpactSectionProps = {
  activities: ActivityItem[]
  loading: boolean
  error: string
  isAdmin: boolean
}

// Our Impact: the volunteer network map plus counts derived from the same MAIN activity records.
export function ImpactSection({ activities, loading, error, isAdmin }: ImpactSectionProps) {
  const [selectedCode, setSelectedCode] = useState<VolunteerRegionCode | null>(null)
  const [hoverCode, setHoverCode] = useState<VolunteerRegionCode | null>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const regionMeta = useMemo(() => buildVolunteerRegionStatuses(activities), [activities])

  const visitedStatuses = useMemo(
    () =>
      regionMeta.statuses
        .filter((status) => status.visited)
        .sort((left, right) => (right.visitCount ?? 0) - (left.visitCount ?? 0) || left.regionName.localeCompare(right.regionName)),
    [regionMeta.statuses],
  )
  const activitiesByRegion = useMemo(() => groupActivitiesByRegion(activities), [activities])
  const focusCode = hoverCode ?? selectedCode

  function toggleRegion(code: VolunteerRegionCode, fromMap = false) {
    setSelectedCode((current) => (current === code ? null : code))
    if (fromMap) {
      // On narrow screens the list sits below the map; bring the opened row into view.
      requestAnimationFrame(() => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        listRef.current
          ?.querySelector(`[data-region="${code}"]`)
          ?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" })
      })
    }
  }

  return (
    <section id="impact" className="home-section">
      <div className="home-container">
        <SectionHeader
          index="Our impact"
          title={
            <>
              우리의 나눔이
              <br />
              누군가의 가능성으로
            </>
          }
          description="국민대학교에서 시작된 나눔이 전국의 지역사회로 이어집니다."
          aside={
            !loading && !error && regionMeta.visitedRegionCount ? (
              <dl className="flex gap-10 sm:gap-14">
                <Metric value={regionMeta.visitedRegionCount} unit="곳" label="함께한 지역" />
                <Metric value={regionMeta.mappedActivityCount} unit="건" label="봉사 활동 기록" />
              </dl>
            ) : null
          }
        />

        {loading ? <div className="mt-10 h-[28rem] animate-pulse rounded-[24px] bg-white/60" /> : null}

        {!loading && error ? (
          <p className="mt-10 rounded-2xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">
            지역 지도를 불러오지 못했습니다. {error}
          </p>
        ) : null}

        {!loading && !error && !visitedStatuses.length ? (
          <p className="mt-10 text-base text-[#4a5a66]">
            {activities.length
              ? "활동 기록에 장소 정보가 입력되면 지도에 지역이 연결됩니다."
              : "아직 지도에 표시할 봉사활동 기록이 없습니다."}
          </p>
        ) : null}

        {!loading && !error && visitedStatuses.length ? (
          <Reveal className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-12 lg:gap-12">
            <VolunteerNetworkMap
              regions={visitedStatuses}
              focusCode={focusCode}
              selectedCode={selectedCode}
              onHover={setHoverCode}
              onSelect={(code) => toggleRegion(code, true)}
              className="-mx-3 sm:mx-0 lg:col-span-7"
            />

            <div className="lg:col-span-5">
              <p className="mb-3 text-sm text-[#4a5a66]">지역을 선택하면 그곳에서 한 활동을 볼 수 있습니다.</p>
              <ul ref={listRef} className="divide-y divide-[#dce7ef] border-y border-[#dce7ef]">
                {visitedStatuses.map((status) => {
                  const code = status.regionCode as VolunteerRegionCode
                  const selected = code === selectedCode
                  const regionActivities = activitiesByRegion.get(code) ?? []
                  const featured = regionActivities.find((activity) => activity.activityImages[0]) ?? regionActivities[0]
                  const others = regionActivities.filter((activity) => activity !== featured).slice(0, 3)

                  return (
                    <li key={code} data-region={code}>
                      <button
                        type="button"
                        aria-expanded={selected}
                        onClick={() => toggleRegion(code)}
                        onPointerEnter={(event) => event.pointerType === "mouse" && setHoverCode(code)}
                        onPointerLeave={(event) => event.pointerType === "mouse" && setHoverCode(null)}
                        className={cn(
                          "flex w-full items-baseline justify-between gap-6 px-2 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5f9fd3] sm:px-3",
                          code === focusCode ? "bg-white" : "hover:bg-white/60",
                        )}
                      >
                        <span className={cn("break-keep text-lg tracking-[-0.01em]", selected ? "font-semibold" : "font-medium")}>
                          {getVolunteerRegionDisplayName(status)}
                        </span>
                        <span className="font-display text-base font-medium tabular-nums text-[#3d79a8]">{status.visitCount ?? 0}회</span>
                      </button>

                      {selected && featured ? (
                        <div key={code} className="net-detail px-2 pb-5 sm:px-3">
                          {featured.activityImages[0] ? (
                            <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] bg-[#dbe6ea]">
                              <Image
                                src={resolveMediaUrl(featured.activityImages[0]) || "/placeholder.svg"}
                                alt={featured.activityId}
                                fill
                                sizes="(min-width: 1024px) 34vw, 100vw"
                                className="object-cover"
                              />
                            </div>
                          ) : null}
                          <p className="mt-3 break-keep text-base font-semibold">{featured.activityId}</p>
                          <p className="mt-0.5 text-sm tabular-nums text-[#4a5a66]">
                            {formatVolunteerRegionDate(featured.activityDate || featured.createdAt)}
                          </p>
                          {others.length ? (
                            <ul className="mt-4 space-y-1.5 border-t border-[#dce7ef] pt-3 text-sm">
                              {others.map((activity) => (
                                <li key={activity.id} className="flex justify-between gap-4">
                                  <span className="break-keep text-[#2c3b47]">{activity.activityId}</span>
                                  <span className="shrink-0 tabular-nums text-[#4a5a66]">
                                    {formatVolunteerRegionDate(activity.activityDate || activity.createdAt)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>

              {isAdmin && regionMeta.unmappedActivityCount ? (
                <p className="mt-4 text-sm text-[#4a5a66]">
                  장소 정보로 지역을 알 수 없는 기록 {regionMeta.unmappedActivityCount}건은 지도에 표시되지 않습니다. 활동 기록의 장소에
                  시·도 이름을 넣으면 연결됩니다.
                </p>
              ) : null}
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  )
}

function Metric({ value, unit, label }: { value: number; unit: string; label: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1 text-sm text-[#4a5a66]">{label}</dt>
      <dd className="font-display text-[clamp(2rem,3.4vw,2.75rem)] font-medium leading-none tracking-[-0.02em] text-[#13202a] tabular-nums">
        {value}
        <span className="ml-1 font-sans text-lg font-medium text-[#3d79a8]">{unit}</span>
      </dd>
    </div>
  )
}
