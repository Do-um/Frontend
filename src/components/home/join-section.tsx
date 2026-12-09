import Link from "next/link"

import { Reveal } from "@/components/home/reveal"

// Closing beat of the home story: echoes the About copy ("함께 성장하다") and hands off to the recruit page.
export function JoinSection() {
  return (
    <section id="join" className="home-section">
      <div className="home-container">
        <Reveal
          distance={24}
          className="flex flex-col gap-8 border-t border-[#c9dae6] pt-12 lg:flex-row lg:items-end lg:justify-between lg:pt-16"
        >
          <div>
            <p className="home-index">Join DO,UM</p>
            <h2 className="home-title mt-4">이제 함께 성장할 차례</h2>
            <p className="home-body mt-4">모집 일정과 지원 방법은 모집 페이지에서 확인할 수 있습니다.</p>
          </div>
          <Link
            href="/recruit"
            className="inline-flex h-14 shrink-0 items-center justify-center self-start rounded-full bg-[#13202a] px-8 text-base font-semibold text-white transition-colors hover:bg-[#2b3d4b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5f9fd3] lg:self-auto"
          >
            지원하러 가기
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
