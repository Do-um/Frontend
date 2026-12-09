"use client"

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react"

import { cn } from "@/lib/utils"

type RevealProps = {
  as?: ElementType
  delay?: number
  /** Travel in px; larger for primary content, smaller for supporting elements. */
  distance?: number
  className?: string
  children: ReactNode
}

// Fades content in once it enters the viewport. Motion is disabled by CSS under prefers-reduced-motion.
export function Reveal({ as: Tag = "div", delay = 0, distance = 20, className, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === "undefined") {
      return
    }

    node.dataset.reveal = "pending"
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          node.dataset.reveal = "shown"
          observer.disconnect()
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    )
    observer.observe(node)

    return () => observer.disconnect()
  }, [])

  return (
    <Tag ref={ref} className={cn("reveal", className)} style={{ "--reveal-delay": `${delay}ms`, "--reveal-distance": `${distance}px` } as CSSProperties}>
      {children}
    </Tag>
  )
}
