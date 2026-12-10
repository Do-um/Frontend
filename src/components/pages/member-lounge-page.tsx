"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { PageIntro } from "@/components/common/page-intro"
import { HeaderNav } from "@/components/header-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useAdminSession } from "@/hooks/use-admin-session"
import {
  createLoungeWallPost,
  deleteActivityApplicationResponse,
  deleteLoungeWallPost,
  fetchActivityApplications,
  fetchLoungeWallPosts,
  fetchMyActivityApplicationResponses,
  submitActivityApplicationResponse,
  type ActivityApplication,
  type ActivityApplicationResponse,
  type ApplicationAnswers,
  type ApplicationQuestion,
  type LoungeWallPost,
} from "@/lib/content-api"

const panelClassName = "rounded-2xl border border-[#d3e1eb] bg-white/80 p-6"
function formatDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value))
}

// Deadlines are KST dates; the DB enforces the same cutoff.
function todayKey() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" })
}

function isClosed(application: ActivityApplication) {
  return Boolean(application.deadline && application.deadline < todayKey())
}

const LOUNGE_SECTIONS = {
  wall: { title: "담벼락", description: "피드백, 고쳐야 할 점, 건의사항을 자유롭게 남겨 주세요.", Section: WallSection },
  applications: {
    title: "활동신청",
    description: "MT, 활동 연장, 개총·종총, 운영진 모집, 봉사활동 참여 여부를 여기서 바로 제출해 주세요.",
    Section: ActivityApplicationSection,
  },
} as const

export function MemberLoungePage({ section }: { section: keyof typeof LOUNGE_SECTIONS }) {
  const { isAdmin, isDoumMember, isLoggedIn, loading: sessionLoading } = useAdminSession()
  const { title, description, Section } = LOUNGE_SECTIONS[section]
  const canEnter = isLoggedIn && (isDoumMember || isAdmin)

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-scroll lg:bg-fixed"
      style={{ backgroundImage: "url('/recruit-bg.png')" }}
    >
      <HeaderNav />
      {sessionLoading ? null : canEnter ? (
        <main className="home-container home-section pb-20">
          <PageIntro className="mb-10" index="Member Lounge" title={title} description={description} />
          <Section isAdmin={isAdmin} />
        </main>
      ) : (
        <main className="home-container home-section pb-20 text-center">
          <h1 className="home-subtitle">{isLoggedIn ? "두음 회원만 이용할 수 있습니다" : "로그인이 필요합니다"}</h1>
          <p className="mt-4 text-sm text-[#677680]">
            {isLoggedIn ? "회원 권한이 필요하면 운영진에게 문의해 주세요." : "멤버 라운지는 두음 회원 로그인 후 이용할 수 있습니다."}
          </p>
          <Button asChild className="mt-8 h-11 rounded-full bg-[#1f2730] px-6 text-white hover:bg-[#2c3743]">
            {isLoggedIn ? <Link href="/">홈으로 이동</Link> : <Link href={`/login?next=${encodeURIComponent(`/lounge/${section}`)}`}>로그인하러 가기</Link>}
          </Button>
        </main>
      )}
    </div>
  )
}

function ActivityApplicationSection() {
  const [applications, setApplications] = useState<ActivityApplication[]>([])
  const [myResponses, setMyResponses] = useState<ActivityApplicationResponse[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState("")

  async function load() {
    try {
      const [nextApplications, nextResponses] = await Promise.all([
        fetchActivityApplications(),
        fetchMyActivityApplicationResponses(),
      ])
      setApplications(nextApplications)
      setMyResponses(nextResponses)
    } catch (err) {
      setError(err instanceof Error ? err.message : "활동신청 목록을 불러오지 못했습니다.")
    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  if (!loaded) {
    return null
  }

  return (
    <section className="space-y-4">
      {error ? <p className="rounded-xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">{error}</p> : null}
      {applications.length ? (
        // Open applications first; within each group the API order (newest first) is kept.
        [...applications]
          .sort((left, right) => Number(isClosed(left)) - Number(isClosed(right)))
          .map((application) => (
          <ApplicationCard
            key={application.id}
            application={application}
            myResponse={myResponses.find((response) => response.applicationId === application.id) ?? null}
            // Prefill 학번 from any earlier submission so members type it once.
            defaultStudentId={myResponses.find((response) => response.studentId)?.studentId ?? ""}
            onChanged={load}
          />
        ))
      ) : (
        <p className={`${panelClassName} text-sm text-[#677680]`}>진행 중인 활동신청이 없습니다.</p>
      )}
    </section>
  )
}

function ApplicationCard({
  application,
  myResponse,
  defaultStudentId,
  onChanged,
}: {
  application: ActivityApplication
  myResponse: ActivityApplicationResponse | null
  defaultStudentId: string
  onChanged: () => Promise<void>
}) {
  const [attending, setAttending] = useState(myResponse?.attending ?? true)
  const [memo, setMemo] = useState(myResponse?.memo ?? "")
  const [studentId, setStudentId] = useState(myResponse?.studentId || defaultStudentId)
  const [answers, setAnswers] = useState<ApplicationAnswers>(myResponse?.answers ?? {})
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const closed = isClosed(application)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError("")
    try {
      await action()
      await onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : "처리 중 오류가 발생했습니다.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className={panelClassName}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[#e1eef9] px-2.5 py-0.5 text-xs font-semibold text-[#355264]">
          {application.category}
        </span>
        <h2 className="text-lg font-semibold text-[#13202a]">{application.title}</h2>
        {myResponse ? (
          <span className="rounded-full bg-[#e3f3e8] px-2.5 py-0.5 text-xs font-semibold text-[#3d6b4c]">
            제출함 · {myResponse.attending ? "참여" : "불참"}
          </span>
        ) : null}
        {application.paymentRequired && myResponse?.attending ? (
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${myResponse.paymentConfirmed ? "bg-[#e3f3e8] text-[#3d6b4c]" : "bg-[#fdf3e1] text-[#8a6420]"}`}
          >
            {myResponse.paymentConfirmed ? "입금 확인됨" : "입금 확인 전"}
          </span>
        ) : null}
      </div>
      {application.description ? (
        <p className="mt-2 whitespace-pre-line text-sm text-[#4a5a66]">{application.description}</p>
      ) : null}
      {application.paymentRequired ? (
        <div className="mt-3 rounded-xl border border-[#f0e2c4] bg-[#fffaf0] px-4 py-3 text-sm text-[#5a4a2a]">
          <p className="font-semibold">
            입금 안내{application.paymentAmount !== null ? ` · ${application.paymentAmount.toLocaleString("ko-KR")}원` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="select-all break-all">{application.paymentAccount}</span>
            <button
              type="button"
              onClick={() => void navigator.clipboard?.writeText(application.paymentAccount)}
              className="rounded-full border border-[#e6d3a8] bg-white px-2.5 py-0.5 text-xs font-medium hover:bg-[#fff5e0]"
            >
              복사
            </button>
          </div>
          <p className="mt-1 text-xs text-[#8a7650]">참여로 제출한 뒤 입금해 주세요. 관리자가 확인하면 "입금 확인됨"으로 바뀝니다.</p>
        </div>
      ) : null}
      {application.deadline ? (
        <p className="mt-2 text-xs text-[#677680]">
          {closed ? "마감됨" : "마감"} · {application.deadline}
        </p>
      ) : null}

      {error ? <p className="mt-4 rounded-xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">{error}</p> : null}

      {closed ? null : (
        <form
          className="mt-5 space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void run(() => submitActivityApplicationResponse(application.id, studentId, attending, memo, answers))
          }}
        >
          <label className="block space-y-1">
            <span className="text-sm font-semibold text-[#243440]">
              학번<span className="ml-1 text-[#a44a4a]">*</span>
            </span>
            <Input
              required
              inputMode="numeric"
              pattern="20[0-9]{6}"
              maxLength={8}
              title="20으로 시작하는 8자리 (예: 20261234)"
              value={studentId}
              onChange={(event) => setStudentId(event.target.value.replace(/[^0-9]/g, ""))}
              placeholder="20261234"
              className="max-w-48 bg-white"
            />
          </label>
          <fieldset className="flex gap-4 text-sm text-[#243440]">
            <legend className="sr-only">참여 여부</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name={`attending-${application.id}`} checked={attending} onChange={() => setAttending(true)} />
              참여
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name={`attending-${application.id}`} checked={!attending} onChange={() => setAttending(false)} />
              불참
            </label>
          </fieldset>
          {attending
            ? application.questions.map((question) => (
                <QuestionField
                  key={question.id}
                  name={`${application.id}-${question.id}`}
                  question={question}
                  value={answers[question.id]}
                  onChange={(value) => setAnswers((current) => ({ ...current, [question.id]: value }))}
                />
              ))
            : null}
          <Textarea
            aria-label="메모"
            maxLength={1000}
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            placeholder={application.memoGuide || "메모 (선택)"}
            className="min-h-20 bg-white"
          />
          <div className="flex justify-end gap-2">
            {myResponse ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("제출한 신청을 취소할까요?")) {
                    void run(() => deleteActivityApplicationResponse(myResponse.id))
                  }
                }}
                className="rounded-full border-[#efc9c9] bg-white text-[#a44a4a] hover:bg-[#fff5f5]"
              >
                신청 취소
              </Button>
            ) : null}
            <Button type="submit" disabled={busy} className="rounded-full">
              {myResponse ? "수정해서 다시 제출" : "제출"}
            </Button>
          </div>
        </form>
      )}
    </article>
  )
}

function QuestionField({
  name,
  question,
  value,
  onChange,
}: {
  name: string
  question: ApplicationQuestion
  value: string | string[] | undefined
  onChange: (value: string | string[]) => void
}) {
  const label = (
    <>
      {question.label}
      {question.required ? <span className="ml-1 text-[#a44a4a]">*</span> : null}
    </>
  )

  if (question.type === "single" || question.type === "multi") {
    const selected = Array.isArray(value) ? value : value ? [value] : []
    return (
      <fieldset className="space-y-2 rounded-xl border border-[#e3edf2] bg-white px-4 py-3">
        <legend className="px-1 text-sm font-semibold text-[#243440]">{label}</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#243440]">
          {question.options.map((option) => (
            <label key={option} className="flex items-center gap-2">
              <input
                type={question.type === "single" ? "radio" : "checkbox"}
                name={name}
                required={question.type === "single" && question.required}
                checked={selected.includes(option)}
                onChange={(event) =>
                  onChange(
                    question.type === "single"
                      ? option
                      : event.target.checked
                        ? question.options.filter((item) => item === option || selected.includes(item))
                        : selected.filter((item) => item !== option),
                  )
                }
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
    )
  }

  const text = typeof value === "string" ? value : ""
  return (
    <label className="block space-y-1">
      <span className="text-sm font-semibold text-[#243440]">{label}</span>
      {question.type === "short" ? (
        <Input
          required={question.required}
          maxLength={200}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          className="bg-white"
        />
      ) : (
        <Textarea
          required={question.required}
          maxLength={2000}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-20 bg-white"
        />
      )}
    </label>
  )
}

function WallSection({ isAdmin }: { isAdmin: boolean }) {
  const [posts, setPosts] = useState<LoungeWallPost[]>([])
  const [content, setContent] = useState("")
  const [isAnonymous, setIsAnonymous] = useState(true)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      setPosts(await fetchLoungeWallPosts())
    } catch (err) {
      setError(err instanceof Error ? err.message : "담벼락 글을 불러오지 못했습니다.")
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError("")
    try {
      await action()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "처리 중 오류가 발생했습니다.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={panelClassName}>
      {error ? <p className="mb-4 rounded-xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">{error}</p> : null}

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault()
          void run(async () => {
            await createLoungeWallPost(content, isAnonymous)
            setContent("")
          })
        }}
      >
        <Textarea
          aria-label="담벼락 글"
          required
          maxLength={2000}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="내용을 입력해 주세요."
          className="min-h-28 bg-white"
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-[#355264]">
            <input type="checkbox" checked={isAnonymous} onChange={(event) => setIsAnonymous(event.target.checked)} />
            익명으로 작성
          </label>
          <Button type="submit" disabled={busy || !content.trim()} className="rounded-full">
            등록
          </Button>
        </div>
      </form>

      {posts.length ? (
        <ul className="mt-6 space-y-3">
          {posts.map((post) => (
            <li key={post.id} className="rounded-xl border border-[#e3edf2] bg-[#f8fbfd] px-4 py-4">
              <div className="flex items-center justify-between gap-3 text-xs text-[#677680]">
                <span>
                  <span className="font-semibold text-[#355264]">{post.isAnonymous ? "익명" : post.authorName}</span>
                  {" · "}
                  {formatDate(post.createdAt)}
                </span>
                {post.isMine || isAdmin ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("이 글을 삭제할까요?")) {
                        void run(() => deleteLoungeWallPost(post.id))
                      }
                    }}
                    className="text-[#a44a4a] hover:underline"
                  >
                    삭제
                  </button>
                ) : null}
              </div>
              <p className="mt-2 whitespace-pre-line break-words text-sm text-[#243440]">{post.content}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-[#677680]">아직 글이 없습니다.</p>
      )}
    </section>
  )
}
