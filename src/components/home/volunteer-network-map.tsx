"use client"

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"

import { KOREA_DOT_PATH, KOREA_MAP_SIZE } from "@/lib/geo/korea-dot-map"
import { HUB, getRegionPoint, getRoutePath } from "@/lib/volunteer-network"
import type { VolunteerRegionCode, VolunteerRegionStatus } from "@/lib/volunteer-region-map"
import { cn } from "@/lib/utils"

type VolunteerNetworkMapProps = {
  regions: VolunteerRegionStatus[]
  focusCode: VolunteerRegionCode | null
  selectedCode: VolunteerRegionCode | null
  onHover: (code: VolunteerRegionCode | null) => void
  onSelect: (code: VolunteerRegionCode) => void
  className?: string
}

function nodeRadius(visitCount = 1) {
  return 5 + Math.sqrt(visitCount) * 2.6
}

// Visual states live in data attributes + CSS; React only re-renders on hover/selection, never per frame.
export function VolunteerNetworkMap({ regions, focusCode, selectedCode, onHover, onSelect, className }: VolunteerNetworkMapProps) {
  const rootRef = useRef<HTMLDivElement>(null)

  // Draw routes on first view; pause looping motion whenever the map is off screen.
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof IntersectionObserver === "undefined") {
      root?.setAttribute("data-drawn", "")
      root?.setAttribute("data-inview", "")
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          root.setAttribute("data-drawn", "")
          root.setAttribute("data-inview", "")
        } else {
          root.removeAttribute("data-inview")
        }
      },
      { threshold: 0.2 },
    )
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  const hubRegion = regions.find((region) => region.regionCode === HUB.regionCode)
  const routes = regions
    .filter((region) => region.regionCode !== HUB.regionCode)
    .map((region, index) => {
      const point = getRegionPoint(region.regionCode as VolunteerRegionCode)
      const distance = Math.hypot(point.x - HUB.x, point.y - HUB.y)
      return {
        region,
        point,
        d: getRoutePath(HUB, point),
        // Longer routes travel slower; each route starts at its own offset so particles never pulse in sync.
        style: {
          "--draw-delay": `${150 + index * 140}ms`,
          "--flow-duration": `${(4.2 + distance / 110).toFixed(2)}s`,
          "--flow-delay": `${(1.4 + index * 0.73).toFixed(2)}s`,
        } as CSSProperties,
      }
    })

  const nodeHandlers = (code: VolunteerRegionCode) => ({
    onPointerEnter: (event: PointerEvent) => event.pointerType === "mouse" && onHover(code),
    onPointerLeave: (event: PointerEvent) => event.pointerType === "mouse" && onHover(null),
    onFocus: () => onHover(code),
    onBlur: () => onHover(null),
    onClick: () => onSelect(code),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        onSelect(code)
      }
    },
  })

  return (
    <div ref={rootRef} className={cn("net-root", className)} data-focus={focusCode ? "on" : undefined}>
      <svg
        viewBox={`0 0 ${KOREA_MAP_SIZE.width} ${KOREA_MAP_SIZE.height}`}
        className="h-auto w-full overflow-visible"
        role="group"
        aria-label="국민대학교에서 봉사 지역으로 이어진 네트워크 지도"
      >
        <path d={KOREA_DOT_PATH} stroke="#b8cad8" strokeWidth={2.6} strokeLinecap="round" fill="none" aria-hidden="true" />

        <g aria-hidden="true">
          {routes.map(({ region, d, style }) => (
            <g key={region.regionCode} className="net-item" data-active={region.regionCode === focusCode || undefined} style={style}>
              <path d={d} pathLength={1} className="net-route" fill="none" />
              <path d={d} pathLength={1} className="net-flow" fill="none" />
            </g>
          ))}
        </g>

        {routes.map(({ region, point }) => {
          const code = region.regionCode as VolunteerRegionCode
          const r = nodeRadius(region.visitCount)
          const labelLeft = point.x > KOREA_MAP_SIZE.width * 0.62
          return (
            <g
              key={code}
              className="net-item net-node cursor-pointer outline-none"
              data-active={code === focusCode || undefined}
              data-selected={code === selectedCode || undefined}
              role="button"
              tabIndex={0}
              aria-pressed={code === selectedCode}
              aria-label={`${region.provinceName ?? region.regionName}, 봉사 ${region.visitCount ?? 0}회`}
              {...nodeHandlers(code)}
            >
              <circle cx={point.x} cy={point.y} r={r + 12} fill="transparent" />
              <circle cx={point.x} cy={point.y} r={r + 6} className="net-node-halo" />
              <circle cx={point.x} cy={point.y} r={r} className="net-node-core" />
              <text
                x={labelLeft ? point.x - r - 7 : point.x + r + 7}
                y={point.y}
                textAnchor={labelLeft ? "end" : "start"}
                dominantBaseline="central"
                className="net-label"
              >
                {region.regionName}
              </text>
            </g>
          )
        })}

        <g
          className={cn("net-hub outline-none", hubRegion && "cursor-pointer")}
          data-active={(hubRegion && focusCode === HUB.regionCode) || undefined}
          data-selected={(hubRegion && selectedCode === HUB.regionCode) || undefined}
          {...(hubRegion
            ? {
                role: "button",
                tabIndex: 0,
                "aria-pressed": selectedCode === HUB.regionCode,
                "aria-label": `${HUB.name}, 서울 봉사 ${hubRegion.visitCount ?? 0}회`,
                ...nodeHandlers(HUB.regionCode),
              }
            : { "aria-hidden": true })}
        >
          {[0, 1, 2].map((ring) => (
            <circle key={ring} cx={HUB.x} cy={HUB.y} r={10} className="net-ripple" style={{ animationDelay: `${ring * 1.6}s` }} />
          ))}
          <rect x={HUB.x - 8} y={HUB.y - 8} width={16} height={16} className="net-hub-core" />
          <text x={HUB.x + 14} y={HUB.y - 14} className="net-label net-hub-label">
            {HUB.name}
          </text>
        </g>
      </svg>
    </div>
  )
}
