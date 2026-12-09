"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useState } from "react"
import { Check, PencilLine, Trash2 } from "lucide-react"

import { MarkdownContent } from "@/components/common/markdown-content"
import { Button } from "@/components/ui/button"
import { PageIntro } from "@/components/common/page-intro"
import { HeaderNav } from "@/components/header-nav"
import { SiteFooter } from "@/components/site-footer"
import { useAdminSession } from "@/hooks/use-admin-session"
import { fetchRecruitContent, updateRecruitContent, type RecruitContent, type RecruitContentWritePayload } from "@/lib/content-api"

const RecruitContentEditorDialog = dynamic(
  () => import("@/components/pages/recruit-content-editor-dialog").then((module) => module.RecruitContentEditorDialog),
  { ssr: false },
)

const defaultRecruitContent: RecruitContent = {
  overviewTitle: "",
  overviewDescription: "",
  applicationPeriodTitle: "",
  applicationStart: "",
  applicationEnd: "",
  interviewPeriodTitle: "",
  interviewStart: "",
  interviewEnd: "",
  targetSectionTitle: "",
  targetSectionDescription: "",
  targetItems: [],
  ctaTitle: "",
  ctaButtonLabel: "",
  applyUrl: "",
  createdAt: null,
  updatedAt: null,
}

const emptyRecruitContentPayload: RecruitContentWritePayload = {
  overviewTitle: "",
  overviewDescription: "",
  applicationPeriodTitle: "",
  applicationStart: "",
  applicationEnd: "",
  interviewPeriodTitle: "",
  interviewStart: "",
  interviewEnd: "",
  targetSectionTitle: "",
  targetSectionDescription: "",
  targetItems: [],
  ctaTitle: "",
  ctaButtonLabel: "",
  applyUrl: "",
}

export default function RecruitPage() {
  const [mousePosition, setMousePosition] = useState<{ x: number; y: number } | null>(null)
  const [recruitContent, setRecruitContent] = useState<RecruitContent>(defaultRecruitContent)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actionError, setActionError] = useState("")
  const [editorOpen, setEditorOpen] = useState(false)
  const [deletingContent, setDeletingContent] = useState(false)
  const { isAdmin } = useAdminSession()

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setMousePosition({ x: event.clientX, y: event.clientY })
    }

    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadRecruitContent() {
      setLoading(true)
      setError("")
      setActionError("")

      try {
        const data = await fetchRecruitContent()
        if (!cancelled) {
          setRecruitContent(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "모집 페이지 정보를 불러오지 못했습니다.")
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadRecruitContent()

    return () => {
      cancelled = true
    }
  }, [])

  const calculateLogoOffset = () => {
    if (typeof window === "undefined" || mousePosition === null) {
      return { x: 0, y: 0 }
    }

    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2
    const offsetX = ((mousePosition.x - centerX) / centerX) * 20
    const offsetY = ((mousePosition.y - centerY) / centerY) * 20

    return { x: offsetX, y: offsetY }
  }

  const logoOffset = calculateLogoOffset()
  const applyUrl = recruitContent.applyUrl.trim()

  function handleApplyClick() {
    if (!applyUrl) {
      return
    }

    window.location.href = applyUrl
  }

  async function handleRecruitContentDelete() {
    if (!window.confirm("모집 페이지 내용을 모두 삭제할까요?")) {
      return
    }

    setActionError("")
    setDeletingContent(true)

    try {
      const clearedContent = await updateRecruitContent(emptyRecruitContentPayload)
      setRecruitContent(clearedContent)
      setEditorOpen(false)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "모집 페이지 삭제 중 오류가 발생했습니다.")
    } finally {
      setDeletingContent(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-scroll lg:bg-fixed"
      style={{ backgroundImage: "url('/recruit-bg.png')" }}
    >
      <HeaderNav />

      <section className="relative overflow-hidden py-10 sm:py-16">
        <div className="mx-auto max-w-4xl px-4">
          <div className="flex items-center justify-center" style={{ minHeight: "220px" }}>
            <div className="animate-float">
              <div
                className="transition-transform duration-100 ease-out"
                style={{ transform: `translate(${logoOffset.x}px, ${logoOffset.y}px)` }}
              >
                <Image
                  src="/doum-logo-large.png"
                  alt="DO,UM"
                  width={500}
                  height={350}
                  priority
                  className="h-auto w-[min(56vw,210px)] select-none sm:w-[320px] md:w-[440px] lg:w-[500px]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="home-container home-section pb-12">
        <PageIntro
          index="Recruit"
          title={recruitContent.overviewTitle}
          description={<MarkdownContent content={recruitContent.overviewDescription} className="home-body" />}
          aside={
            isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditorOpen(true)}
                  className="w-full rounded-full border-[#d7e5ee] bg-white/80 px-4 text-[#355264] hover:bg-white sm:w-auto"
                >
                  <PencilLine className="size-4" />
                  내용 수정
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleRecruitContentDelete()}
                  disabled={deletingContent}
                  className="w-full rounded-full border-[#efc9c9] bg-white/80 px-4 text-[#a44a4a] hover:bg-[#fff5f5] sm:w-auto"
                >
                  <Trash2 className="size-4" />
                  {deletingContent ? "삭제 중..." : "내용 삭제"}
                </Button>
              </div>
            ) : null
          }
        />

        {error ? (
          <p className="mt-6 rounded-2xl border border-[#f1cccc] bg-[#fff6f6] px-4 py-3 text-sm text-[#9a3b3b]">{error}</p>
        ) : null}
        {actionError ? (
          <p className="mt-6 rounded-2xl border border-[#f1cccc] bg-[#fff6f6] px-4 py-3 text-sm text-[#9a3b3b]">
            {actionError}
          </p>
        ) : null}
        {loading ? <p className="mt-6 text-sm text-[#4a5a66]">모집 정보를 불러오는 중입니다...</p> : null}

        {/* Each block: label column on the left, content on the right, so sections read as separate units. */}
        <section className="mt-12 grid gap-6 border-t border-[#c9dae6] pt-10 lg:mt-16 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
          <div>
            <h2 className="home-subtitle">모집 일정</h2>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {[
              { title: recruitContent.applicationPeriodTitle, start: recruitContent.applicationStart, end: recruitContent.applicationEnd },
              { title: recruitContent.interviewPeriodTitle, start: recruitContent.interviewStart, end: recruitContent.interviewEnd },
            ].map((step, index) => (
              <li key={index} className="rounded-2xl border border-[#d3e1eb] bg-white/80 p-6 lg:p-7">
                <p className="text-base font-medium text-[#3d79a8]">
                  {index + 1}단계 · {step.title}
                </p>
                <p className="mt-4 text-[clamp(1.25rem,1.7vw,1.5rem)] font-semibold leading-snug text-[#13202a]">{step.start}</p>
                <p className="mt-1 text-base text-[#4a5a66]">~ {step.end}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-6 border-t border-[#c9dae6] pt-10 lg:mt-20 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
          <div>
            <h2 className="home-subtitle">{recruitContent.targetSectionTitle}</h2>
          </div>
          <div>
            <MarkdownContent content={recruitContent.targetSectionDescription} className="home-body" />
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {recruitContent.targetItems.map((item) => (
                <li key={item} className="flex items-start gap-3 rounded-2xl border border-[#d3e1eb] bg-white/80 p-6">
                  <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#3f8ccb]" />
                  <span className="text-[1.0625rem] font-medium leading-relaxed text-[#13202a]">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-16 flex flex-col items-center gap-6 rounded-3xl border border-[#cfe0ee] bg-[#e3eef7] p-8 text-center lg:mt-20 lg:p-12">
          <div>
            <h2 className="home-title">{recruitContent.ctaTitle}</h2>
            {!applyUrl ? <p className="home-body mt-3">현재 지원 링크가 아직 등록되지 않았습니다.</p> : null}
          </div>
          <Button
            onClick={handleApplyClick}
            disabled={!applyUrl}
            className="h-14 w-full shrink-0 rounded-full bg-[#13202a] px-8 text-base font-semibold text-white hover:bg-[#2b3d4b] disabled:bg-[#9fb0bc] sm:w-auto"
          >
            {recruitContent.ctaButtonLabel}
          </Button>
        </section>
      </main>

      <SiteFooter />

      <RecruitContentEditorDialog
        open={editorOpen}
        content={recruitContent}
        onOpenChange={setEditorOpen}
        onSaved={setRecruitContent}
      />
    </div>
  )
}
