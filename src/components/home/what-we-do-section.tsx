import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"

import { ProgramBento } from "@/components/home/program-bento"
import { SectionHeader } from "@/components/home/section-header"

type WhatWeDoSectionProps = ComponentProps<typeof ProgramBento> & {
  sectionLabel: string
  loading: boolean
  error: string
  adminAction?: ReactNode
}

export function WhatWeDoSection({ sectionLabel, loading, error, adminAction, ...bentoProps }: WhatWeDoSectionProps) {
  return (
    <section id="activities" className="home-section">
      <div className="home-container">
        <SectionHeader
          index="What we do"
          title={sectionLabel || "정규 활동"}
          aside={
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/activities" className="home-link">
                전체 활동 기록 보기
              </Link>
              {adminAction}
            </div>
          }
          className="mb-10 lg:mb-14"
        />

        {loading ? (
          <p className="home-body">동아리 정보를 불러오는 중입니다...</p>
        ) : error ? (
          <p className="rounded-2xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">{error}</p>
        ) : (
          <ProgramBento {...bentoProps} />
        )}
      </div>
    </section>
  )
}
