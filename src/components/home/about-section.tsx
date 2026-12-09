import type { ReactNode } from "react"

import { Reveal } from "@/components/home/reveal"

const VALUE_LABELS = ["학습", "성장", "나눔"]

type AboutSectionProps = {
  /** Learn / Grow / Share titles from club content. */
  values: string[]
  notice?: ReactNode
  adminActions?: ReactNode
}

export function AboutSection({ values, notice, adminActions }: AboutSectionProps) {
  return (
    <section id="about" className="home-section">
      <div className="home-container">
        {notice}

        <p className="home-index">About DO,UM</p>
        <div>

        {/* Columns run node-centre to node-centre (row inset + half a w-28 item): headline centres between LEARN–GROW, intro between GROW–SHARE. */}
        <Reveal distance={24} className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-x-0 lg:px-[calc(min(3.5vw,3.125rem)+3.5rem)]">
          <div className="lg:-ml-[7px]">
            <h2 className="break-keep text-[clamp(2rem,4.2vw,3.75rem)] font-semibold leading-[1.3] tracking-[-0.025em] text-[#13202a]">
              배우고, 나누며,
              <br />
              함께 성장합니다
            </h2>
          </div>

          <div className="lg:justify-self-center lg:pt-3">
            <p className="home-body lg:text-[1.125rem] lg:leading-[1.65]">
              두음은 국민대학교 학생들이 함께 배우고 나누기 위해 만든 <br className="hidden lg:block" />
              SW 교육 봉사 동아리입니다.
            </p>
            <p className="home-body mt-5 lg:text-[1.125rem] lg:leading-[1.65]">
              스터디와 교육 봉사, 프로젝트, 다양한 교류를 통해 <br className="hidden lg:block" />
              함께 성장하는 경험을 만들어갑니다.
            </p>
            {adminActions}
          </div>
        </Reveal>

        <Reveal delay={120} distance={12} className="relative mt-14 lg:mx-[min(3.5vw,3.125rem)] lg:mt-16">
          {/* Dashed connector runs between the first and last node centres (items are w-28, so inset by half). */}
          <span aria-hidden="true" className="value-flow absolute left-14 right-14 top-[calc(1.25rem+1rem+1.75rem-1.5px)]" />
          <ol aria-label="두음의 핵심 가치" className="relative flex justify-between">
            {values.map((value, index) => (
              <li key={value} className="flex w-28 flex-col items-center">
                <span className="font-display text-sm leading-5 tracking-[0.18em] text-[#5b8fbb] uppercase">{value}</span>
                <span aria-hidden="true" className="mt-4 grid size-14 place-items-center rounded-full bg-[#e1eef9]">
                  <span className="size-4 rounded-full bg-[#7fb2dd]" />
                </span>
                <span className="mt-4 text-lg font-semibold text-[#2c3e50]">{VALUE_LABELS[index]}</span>
              </li>
            ))}
          </ol>
        </Reveal>
        </div>
      </div>
    </section>
  )
}
