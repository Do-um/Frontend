"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import { PencilLine, Plus, Trash2 } from "lucide-react"

import { AboutSection } from "@/components/home/about-section"
import { ImpactSection } from "@/components/home/impact-section"
import { JoinSection } from "@/components/home/join-section"
import { LifeSection } from "@/components/home/life-section"
import { WhatWeDoSection } from "@/components/home/what-we-do-section"
import { HeaderNav } from "@/components/header-nav"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"
import { useAdminSession } from "@/hooks/use-admin-session"
import {
  deleteActivity,
  deleteClubProgram,
  fetchActivities,
  fetchClubContent,
  fetchClubPrograms,
  updateClubContent,
  type ActivityItem,
  type ClubContent,
  type ClubProgramItem,
  type ClubContentWritePayload,
} from "@/lib/content-api"
import { resolveMediaUrl } from "@/lib/media"
import { getStartYearFromRangeValue } from "@/lib/year-filter"

const ClubContentEditorDialog = dynamic(
  () => import("@/components/pages/club-content-editor-dialog").then((module) => module.ClubContentEditorDialog),
  { ssr: false },
)
const ClubProgramEditorDialog = dynamic(
  () => import("@/components/pages/club-program-editor-dialog").then((module) => module.ClubProgramEditorDialog),
  { ssr: false },
)

const defaultClubContent: ClubContent = {
  introTitle: "",
  introLead: "",
  introDescription: "",
  heroBannerImageUrl: "",
  activitySectionTitle: "",
  historySectionTitle: "",
  studyCaption: "",
  studyTitle: "",
  learnTitle: "",
  learnDescription: "",
  growTitle: "",
  growDescription: "",
  shareTitle: "",
  shareDescription: "",
  studyImageUrl: "",
  createdAt: null,
  updatedAt: null,
}

const emptyClubContentPayload: ClubContentWritePayload = {
  introTitle: "",
  introLead: "",
  introDescription: "",
  heroBannerImageUrl: "",
  activitySectionTitle: "",
  historySectionTitle: "",
  studyCaption: "",
  studyTitle: "",
  learnTitle: "",
  learnDescription: "",
  growTitle: "",
  growDescription: "",
  shareTitle: "",
  shareDescription: "",
  studyImageUrl: "",
}

function compareActivities(left: ActivityItem, right: ActivityItem) {
  const leftStartYear = Number(getStartYearFromRangeValue(left.activityDate) ?? getStartYearFromRangeValue(left.createdAt) ?? 0)
  const rightStartYear = Number(getStartYearFromRangeValue(right.activityDate) ?? getStartYearFromRangeValue(right.createdAt) ?? 0)

  if (leftStartYear !== rightStartYear) {
    return rightStartYear - leftStartYear
  }

  return right.createdAt.localeCompare(left.createdAt)
}

export default function Home() {
  const { isAdmin } = useAdminSession()
  const [clubContent, setClubContent] = useState<ClubContent>(defaultClubContent)
  const [programs, setPrograms] = useState<ClubProgramItem[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [mutationError, setMutationError] = useState("")
  const [contentEditorOpen, setContentEditorOpen] = useState(false)
  const [deletingProgramId, setDeletingProgramId] = useState<number | null>(null)
  const [deletingActivityId, setDeletingActivityId] = useState<number | null>(null)
  const [deletingClubContent, setDeletingClubContent] = useState(false)
  const [programEditorState, setProgramEditorState] = useState<{
    mode: "create" | "edit"
    program: ClubProgramItem | null
  } | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadHome() {
      setLoading(true)
      setError("")

      try {
        const [nextContent, nextPrograms, nextActivities] = await Promise.all([
          fetchClubContent(),
          fetchClubPrograms(),
          fetchActivities(),
        ])

        if (cancelled) {
          return
        }

        setClubContent(nextContent)
        setPrograms(nextPrograms)
        setActivities(nextActivities)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "동아리 페이지 정보를 불러오지 못했습니다.")
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadHome()

    return () => {
      cancelled = true
    }
  }, [])

  const mainActivities = useMemo(() => {
    return activities.filter((activity) => activity.activityType === "MAIN")
  }, [activities])

  const displayedActivities = useMemo(() => [...mainActivities].sort(compareActivities).slice(0, 8), [mainActivities])

  function handleProgramSaved(savedProgram: ClubProgramItem) {
    setMutationError("")
    setPrograms((current) =>
      [...current.filter((item) => item.id !== savedProgram.id), savedProgram].sort(
        (left, right) => left.sortOrder - right.sortOrder || left.id - right.id,
      ),
    )
  }

  async function handleProgramDelete(target: ClubProgramItem) {
    if (!window.confirm(`"${target.title}" 정규 활동을 삭제할까요?`)) {
      return
    }

    setMutationError("")
    setDeletingProgramId(target.id)

    try {
      await deleteClubProgram(target.id)
      setPrograms((current) => current.filter((item) => item.id !== target.id))

      if (programEditorState?.program?.id === target.id) {
        setProgramEditorState(null)
      }
    } catch (err) {
      setMutationError(err instanceof Error ? err.message : "정규 활동 삭제 중 오류가 발생했습니다.")
    } finally {
      setDeletingProgramId(null)
    }
  }

  async function handleActivityDelete(target: ActivityItem) {
    if (!window.confirm(`"${target.activityId}" 히스토리를 삭제할까요?`)) {
      return
    }

    setMutationError("")
    setDeletingActivityId(target.id)

    try {
      await deleteActivity(target.id)
      setActivities((current) => current.filter((item) => item.id !== target.id))
    } catch (err) {
      setMutationError(err instanceof Error ? err.message : "히스토리 삭제 중 오류가 발생했습니다.")
    } finally {
      setDeletingActivityId(null)
    }
  }

  async function handleClubContentDelete() {
    if (!window.confirm("메인 페이지 소개 내용을 모두 삭제할까요?")) {
      return
    }

    setMutationError("")
    setDeletingClubContent(true)

    try {
      const clearedContent = await updateClubContent(emptyClubContentPayload)
      setClubContent(clearedContent)
      setContentEditorOpen(false)
    } catch (err) {
      setMutationError(err instanceof Error ? err.message : "메인 페이지 소개 삭제 중 오류가 발생했습니다.")
    } finally {
      setDeletingClubContent(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-[#f4f7f9] bg-cover bg-center bg-no-repeat bg-scroll text-[#13202a] lg:bg-fixed"
      style={{ backgroundImage: "url('/home-bg.png')" }}
    >
      <section>
        <HeaderNav />
        <div className="relative flex min-h-[calc(100svh-76px)] flex-col items-center justify-center px-4 pb-10 pt-4 sm:px-8 sm:pt-6">
          <Image
            src={resolveMediaUrl(clubContent.heroBannerImageUrl) || "/hero-banner.svg"}
            alt="DO,UM 배너"
            width={1200}
            height={200}
            className="animate-float w-full max-w-6xl object-contain"
            priority
          />
          <Button
            onClick={() => {
              document.getElementById("about")?.scrollIntoView({ behavior: "smooth" })
            }}
            className="mt-6 h-11 w-full max-w-[11.5rem] rounded-full bg-[#7CB8E8] px-5 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#6AA8D8] hover:shadow-lg sm:h-12 sm:max-w-[12.5rem] sm:px-6 sm:text-[0.95rem]"
          >
            시작하기
          </Button>
        </div>
      </section>

      <AboutSection
        values={[clubContent.learnTitle || "Learn", clubContent.growTitle || "Grow", clubContent.shareTitle || "Share"]}
        notice={
          mutationError ? (
            <p className="mb-10 rounded-2xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">{mutationError}</p>
          ) : null
        }
        adminActions={
          isAdmin ? (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setContentEditorOpen(true)}
                className="rounded-full border-[#c9d8e3] bg-white px-4 text-[#355264] hover:bg-[#eef4f9]"
              >
                <PencilLine className="size-4" />
                내용/이미지 수정
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleClubContentDelete()}
                disabled={deletingClubContent}
                className="rounded-full border-[#efc9c9] bg-white px-4 text-[#a44a4a] hover:bg-[#fff5f5]"
              >
                <Trash2 className="size-4" />
                {deletingClubContent ? "삭제 중..." : "내용 삭제"}
              </Button>
            </div>
          ) : null
        }
      />

      <WhatWeDoSection
        sectionLabel={clubContent.activitySectionTitle}
        loading={loading}
        error={error}
        programs={programs}
        mainActivities={mainActivities}
        isAdmin={isAdmin}
        deletingProgramId={deletingProgramId}
        onEdit={(program) => setProgramEditorState({ mode: "edit", program })}
        onDelete={(program) => void handleProgramDelete(program)}
        adminAction={
          isAdmin ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setProgramEditorState({ mode: "create", program: null })}
              className="rounded-full border-[#c9d8e3] bg-white px-4 text-[#355264] hover:bg-[#eef4f9]"
            >
              <Plus className="size-4" />
              추가하기
            </Button>
          ) : null
        }
      />

      <ImpactSection activities={mainActivities} loading={loading} error={error} isAdmin={isAdmin} />

      <LifeSection
        activities={displayedActivities}
        isAdmin={isAdmin}
        deletingActivityId={deletingActivityId}
        onDelete={(activity) => void handleActivityDelete(activity)}
      />

      <JoinSection />

      <SiteFooter />

      <ClubContentEditorDialog
        open={contentEditorOpen}
        content={clubContent}
        onOpenChange={setContentEditorOpen}
        onSaved={setClubContent}
      />

      <ClubProgramEditorDialog
        open={Boolean(programEditorState)}
        mode={programEditorState?.mode ?? "create"}
        program={programEditorState?.program}
        onOpenChange={(open) => {
          if (!open) {
            setProgramEditorState(null)
          }
        }}
        onSaved={handleProgramSaved}
      />
    </div>
  )
}
