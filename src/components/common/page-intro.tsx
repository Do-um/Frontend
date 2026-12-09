import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

type PageIntroProps = {
  index: ReactNode
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
  className?: string
}

// Sub-page opening that mirrors the home section headers: small index, quiet h1, optional lead and right-side slot.
export function PageIntro({ index, title, description, aside, className }: PageIntroProps) {
  return (
    <div className={cn("flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between", className)}>
      <div className="max-w-3xl">
        <p className="home-index">{index}</p>
        <h1 className="home-title mt-4">{title}</h1>
        {/* div, not p: callers may pass rendered markdown that contains its own paragraphs. */}
        {description ? <div className="home-body mt-4">{description}</div> : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  )
}
