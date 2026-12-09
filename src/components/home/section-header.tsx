import type { ReactNode } from "react"

import { Reveal } from "@/components/home/reveal"
import { cn } from "@/lib/utils"

type SectionHeaderProps = {
  index: ReactNode
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
  className?: string
}

// Shared opening for each home section: small English index, Korean title, optional lead and right-side slot.
export function SectionHeader({ index, title, description, aside, className }: SectionHeaderProps) {
  return (
    <Reveal distance={16} className={cn("flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between", className)}>
      <div className="max-w-3xl">
        <p className="home-index">{index}</p>
        <h2 className="home-title mt-4">{title}</h2>
        {description ? <p className="home-body mt-4">{description}</p> : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </Reveal>
  )
}
