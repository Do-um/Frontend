"use client"

import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowUpRight, PencilLine, Trash2 } from "lucide-react"

import { MarkdownContent } from "@/components/common/markdown-content"
import { Reveal } from "@/components/home/reveal"
import type { ActivityItem, ClubProgramItem } from "@/lib/content-api"
import { resolveMediaUrl } from "@/lib/media"
import { getProgramVisual, type ProgramVisual } from "@/lib/program-visuals"
import { cn } from "@/lib/utils"

type CardVariant = "overlay" | "split" | "ink" | "framed" | "stack"

// Asymmetric 12-column layout, repeated every six programs: two large photo cards carry the weight,
// the rest mix a smaller photo with type. Any variant without a matching photo falls back to "ink".
const SLOTS: { variant: CardVariant; className: string }[] = [
  { variant: "overlay", className: "md:col-span-6 lg:col-span-7 lg:row-span-2 min-h-[26rem] rounded-[32px]" },
  { variant: "split", className: "md:col-span-3 lg:col-span-5 rounded-[24px]" },
  { variant: "ink", className: "md:col-span-3 lg:col-span-5 rounded-[24px]" },
  { variant: "framed", className: "md:col-span-3 lg:col-span-4 rounded-[24px]" },
  { variant: "stack", className: "md:col-span-3 lg:col-span-3 rounded-[24px]" },
  { variant: "overlay", className: "md:col-span-6 lg:col-span-5 min-h-[22rem] rounded-[32px]" },
]

type ProgramBentoProps = {
  programs: ClubProgramItem[]
  mainActivities: ActivityItem[]
  isAdmin: boolean
  deletingProgramId: number | null
  onEdit: (program: ClubProgramItem) => void
  onDelete: (program: ClubProgramItem) => void
}

export function ProgramBento({ programs, mainActivities, isAdmin, deletingProgramId, onEdit, onDelete }: ProgramBentoProps) {
  if (!programs.length) {
    return <p className="text-base text-[#4a5a66]">등록된 정규 활동이 없습니다.</p>
  }

  return (
    <ul className="grid auto-rows-[minmax(15rem,auto)] gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5">
      {programs.map((program, index) => {
        const slot = SLOTS[index % SLOTS.length]
        const visual = getProgramVisual(program, mainActivities)
        const variant = visual.image ? slot.variant : "ink"

        return (
          <Reveal
            key={program.id}
            as="li"
            delay={(index % 3) * 90}
            className={cn(
              "group relative isolate flex overflow-hidden has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-[#5f9fd3]",
              slot.className,
              variantSurface[variant],
            )}
          >
            <ProgramCardBody variant={variant} program={program} visual={visual} />
            {isAdmin ? (
              <div className="absolute right-3 top-3 z-20 flex gap-1.5">
                <AdminButton label={`${program.title} 수정`} onClick={() => onEdit(program)}>
                  <PencilLine className="size-4" />
                </AdminButton>
                <AdminButton
                  label={`${program.title} 삭제`}
                  onClick={() => onDelete(program)}
                  disabled={deletingProgramId === program.id}
                  danger
                >
                  <Trash2 className="size-4" />
                </AdminButton>
              </div>
            ) : null}
          </Reveal>
        )
      })}
    </ul>
  )
}

const variantSurface: Record<CardVariant, string> = {
  overlay: "bg-[#13202a] text-white",
  split: "bg-white text-[#13202a]",
  ink: "bg-[#13202a] text-white",
  framed: "bg-white text-[#13202a]",
  stack: "bg-white text-[#13202a]",
}

type CardBodyProps = {
  variant: CardVariant
  program: ClubProgramItem
  visual: ProgramVisual
}

function ProgramCardBody({ variant, program, visual }: CardBodyProps) {
  const image = visual.image

  if (variant === "overlay" && image) {
    return (
      <>
        <CardPhoto url={image.url} alt={image.caption} className="absolute inset-0 -z-10" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(19,32,42,0)_15%,rgba(19,32,42,0.6)_55%,rgba(19,32,42,0.92)_100%)]" />
        <div className="mt-auto flex w-full flex-col p-6 sm:p-8">
          <CardText program={program} category={visual.category} size="lg" tone="light" />
          <PhotoCaption caption={image.caption} className="mt-4 text-white/75" />
        </div>
      </>
    )
  }

  if (variant === "split" && image) {
    return (
      <div className="flex w-full flex-col lg:flex-row">
        <div className="flex flex-1 flex-col p-6 lg:order-1">
          <CardText program={program} category={visual.category} size="md" tone="dark" />
          <PhotoCaption caption={image.caption} className="mt-4 text-[#5b6b77]" />
        </div>
        <CardPhoto url={image.url} alt={image.caption} className="relative h-48 lg:order-2 lg:h-auto lg:w-[44%]" />
      </div>
    )
  }

  if (variant === "stack" && image) {
    return (
      <div className="flex w-full flex-col">
        <CardPhoto url={image.url} alt={image.caption} className="relative h-40 shrink-0" />
        <div className="flex flex-1 flex-col p-5">
          <CardText program={program} category={visual.category} size="sm" tone="dark" />
          <PhotoCaption caption={image.caption} className="mt-3 text-[#5b6b77]" />
        </div>
      </div>
    )
  }

  if (variant === "framed" && image) {
    return (
      <div className="flex w-full flex-col p-4 sm:p-5">
        <CardPhoto url={image.url} alt={image.caption} className="relative h-36 shrink-0 rounded-[16px]" />
        <p aria-hidden="true" className="mt-5 px-1 font-display text-[clamp(1.5rem,2.1vw,1.875rem)] font-medium leading-tight tracking-[-0.02em] text-[#3f8ccb]">
          {visual.category}
        </p>
        <div className="mt-auto px-1 pt-5">
          <CardText program={program} category={visual.category} size="sm" tone="dark" hideCategory />
          <PhotoCaption caption={image.caption} className="mt-3 text-[#5b6b77]" />
        </div>
      </div>
    )
  }

  // Ink: the English category is the visual; a small photo sits beside it when one exists.
  return (
    <div className="flex w-full flex-col p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <p aria-hidden="true" className="font-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-medium leading-[1.05] tracking-[-0.025em] text-[#7cb8e8]">
          {visual.category}
        </p>
        {image ? <CardPhoto url={image.url} alt={image.caption} className="relative size-20 shrink-0 rounded-[14px] sm:size-24" /> : null}
      </div>
      <div className="mt-auto pt-8">
        <CardText program={program} category={visual.category} size="md" tone="light" hideCategory />
        {image ? <PhotoCaption caption={image.caption} className="mt-3 text-white/70" /> : null}
      </div>
    </div>
  )
}

type CardTextProps = {
  program: ClubProgramItem
  category: string
  size: "sm" | "md" | "lg"
  tone: "light" | "dark"
  hideCategory?: boolean
}

function CardText({ program, category, size, tone, hideCategory = false }: CardTextProps) {
  const light = tone === "light"

  return (
    <div className="flex flex-col">
      {hideCategory ? (
        <span className="sr-only">{category}</span>
      ) : (
        <p className={cn("font-display text-[0.95rem] font-medium", light ? "text-[#a9d2f2]" : "text-[#3d79a8]")}>
          {category}
        </p>
      )}
      <div className="mt-1.5 flex items-start justify-between gap-4">
        <h3
          className={cn(
            "break-keep font-semibold tracking-[-0.015em] [text-wrap:balance]",
            size === "lg" ? "text-[clamp(1.5rem,2.2vw,1.875rem)] leading-[1.25]" : size === "md" ? "text-[1.375rem] leading-snug" : "text-[1.25rem] leading-snug",
          )}
        >
          <Link href="/activities" className="outline-none after:absolute after:inset-0 after:z-10 after:content-['']">
            {program.title}
            <span className="sr-only"> 활동 기록 보기</span>
          </Link>
        </h3>
        <ArrowUpRight
          aria-hidden="true"
          className={cn(
            "mt-1 size-6 shrink-0 transition-transform duration-300 motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:translate-x-1",
            light ? "text-white" : "text-[#13202a]",
          )}
        />
      </div>
      <MarkdownContent
        content={program.description}
        compact
        className={cn(
          "mt-3 max-w-[46ch] break-keep text-[0.95rem] leading-7 [text-wrap:pretty]",
          light ? "text-white/85" : "text-[#3f4f5b]",
        )}
      />
    </div>
  )
}

function CardPhoto({ url, alt, className }: { url: string; alt: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden", className)}>
      <Image
        src={resolveMediaUrl(url) || "/placeholder.svg"}
        alt={alt}
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.04]"
      />
    </div>
  )
}

function PhotoCaption({ caption, className }: { caption: string; className?: string }) {
  return <p className={cn("text-xs font-medium", className)}>사진 출처: {caption}</p>
}

type AdminButtonProps = {
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  children: ReactNode
}

function AdminButton({ label, onClick, disabled, danger, children }: AdminButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full bg-white transition-colors hover:bg-[#eef4f9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5f9fd3] disabled:opacity-50",
        danger ? "text-[#a44a4a]" : "text-[#355264]",
      )}
    >
      {children}
    </button>
  )
}
