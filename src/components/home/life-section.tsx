import type { ComponentProps } from "react"

import { ActivitySlider } from "@/components/home/activity-slider"
import { Reveal } from "@/components/home/reveal"
import { SectionHeader } from "@/components/home/section-header"

const PILLARS = [
  { name: "Study", text: "기초부터 차근차근, 함께 배우는 스터디" },
  { name: "Project", text: "프로젝트를 통해 쌓아가는 실전 역량" },
  { name: "Community", text: "함께하는 일상과 다양한 교류 활동" },
]

type LifeSectionProps = Omit<ComponentProps<typeof ActivitySlider>, "title">

export function LifeSection(galleryProps: LifeSectionProps) {
  return (
    <section id="with-doum" className="home-section">
      <div className="home-container">
        <SectionHeader index="With DO,UM" title="혼자보다 함께" description="코드를 배우는 순간부터 일상을 함께하는 순간까지" />

        <ul className="mt-12 grid gap-8 sm:grid-cols-3 sm:gap-6 lg:mt-16 lg:gap-10">
          {PILLARS.map((pillar, index) => (
            <Reveal key={pillar.name} as="li" delay={index * 90} distance={12} className="border-t border-[#c9dae6] pt-5">
              <p className="font-display text-[clamp(1.25rem,1.8vw,1.5rem)] font-medium text-[#13202a]">
                {pillar.name}
              </p>
              <p className="home-body mt-2">{pillar.text}</p>
            </Reveal>
          ))}
        </ul>

        <div className="mt-20 lg:mt-28">
          <ActivitySlider title="우리가 함께한 순간들" {...galleryProps} />
        </div>
      </div>
    </section>
  )
}
