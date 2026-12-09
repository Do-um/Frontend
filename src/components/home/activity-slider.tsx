"use client"

import Image from "next/image"
import Link from "next/link"
import { useRef, type ReactNode } from "react"
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react"

import type { ActivityItem } from "@/lib/content-api"
import { resolveMediaUrl } from "@/lib/media"

type ActivitySliderProps = {
  title: string
  activities: ActivityItem[]
  isAdmin: boolean
  deletingActivityId: number | null
  onDelete: (activity: ActivityItem) => void
}

// Native scroll-snap carousel: swipe/trackpad on touch, arrow buttons on desktop.
export function ActivitySlider({ title, activities, isAdmin, deletingActivityId, onDelete }: ActivitySliderProps) {
  const trackRef = useRef<HTMLUListElement>(null)

  function slide(direction: 1 | -1) {
    const track = trackRef.current
    if (!track) {
      return
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    track.scrollBy({ left: direction * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" })
  }

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-6">
        <h3 className="home-subtitle">{title}</h3>
        <div className="flex shrink-0 items-center gap-4">
          <Link href="/activities" className="home-link">
            전체 보기
          </Link>
          <div className="hidden gap-2 sm:flex">
            <SlideButton label="이전 활동" onClick={() => slide(-1)}>
              <ChevronLeft className="size-5" />
            </SlideButton>
            <SlideButton label="다음 활동" onClick={() => slide(1)}>
              <ChevronRight className="size-5" />
            </SlideButton>
          </div>
        </div>
      </div>

      {!activities.length ? <p className="text-base text-[#4a5a66]">등록된 주요활동이 없습니다.</p> : null}

      <ul
        ref={trackRef}
        aria-label={title}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] lg:gap-5 [&::-webkit-scrollbar]:hidden"
      >
        {activities.map((activity) => (
          <li key={activity.id} className="group relative w-[84%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2.5rem)/3)] xl:w-[calc((100%-3.75rem)/4)]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-[#dbe6ea]">
              {activity.activityImages[0] ? (
                <Image
                  src={resolveMediaUrl(activity.activityImages[0]) || "/placeholder.svg"}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 84vw"
                  className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.04]"
                />
              ) : null}
            </div>
            <h4 className="mt-3 break-keep text-base font-semibold leading-snug sm:text-[1.0625rem]">
              <Link href="/activities" className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline">
                {activity.activityId}
              </Link>
            </h4>
            {isAdmin ? (
              <button
                type="button"
                aria-label={`${activity.activityId} 삭제`}
                title={`${activity.activityId} 삭제`}
                onClick={() => onDelete(activity)}
                disabled={deletingActivityId === activity.id}
                className="absolute right-2.5 top-2.5 z-10 inline-flex size-9 items-center justify-center rounded-full bg-white text-[#a44a4a] hover:bg-[#fff5f5] disabled:opacity-50"
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SlideButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-10 items-center justify-center rounded-full bg-[#13202a] text-white transition-colors hover:bg-[#2b3d4b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5f9fd3]"
    >
      {children}
    </button>
  )
}
