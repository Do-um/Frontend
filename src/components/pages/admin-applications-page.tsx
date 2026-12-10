"use client"

import { useEffect, useMemo, useState } from "react"
import { Trash2 } from "lucide-react"

import { PageIntro } from "@/components/common/page-intro"
import { HeaderNav } from "@/components/header-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  ACTIVITY_APPLICATION_CATEGORY_SUGGESTIONS,
  APPLICATION_QUESTION_TYPE_LABELS,
  createActivityApplication,
  deleteActivityApplicationTemplate,
  fetchActivityApplicationTemplates,
  saveActivityApplicationTemplate,
  setActivityResponsePayment,
  type ActivityApplicationTemplate,
  deleteActivityApplication,
  deleteActivityApplicationResponse,
  fetchActivityApplications,
  fetchAllActivityApplicationResponses,
  getCurrentSemester,
  type ActivityApplication,
  type ActivityApplicationResponse,
  type ActivityApplicationWritePayload,
  type ApplicationQuestion,
  type ApplicationQuestionType,
} from "@/lib/content-api"
import { buildXlsx } from "@/lib/xlsx-writer"

const panelClassName = "rounded-2xl border border-[#d3e1eb] bg-white/80 p-6"
const selectClassName =
  "h-10 w-full rounded-md border border-input bg-white px-3 text-sm shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

const createEmptyForm = (): ActivityApplicationWritePayload => ({
  semester: getCurrentSemester(),
  category: "",
  title: "",
  description: "",
  memoGuide: "",
  deadline: null,
  questions: [],
  paymentRequired: false,
  paymentAccount: "",
  paymentAmount: null,
})

const formatAnswer = (value: string | string[] | undefined) => (Array.isArray(value) ? value.join(", ") : value) || "-"

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("ko-KR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(
    new Date(value),
  )
}

// Route is server-guarded by requireServerAdminUser; RLS is the actual data boundary.
export function AdminApplicationsPage() {
  const [applications, setApplications] = useState<ActivityApplication[]>([])
  const [responses, setResponses] = useState<ActivityApplicationResponse[]>([])
  const [form, setForm] = useState<ActivityApplicationWritePayload>(createEmptyForm)
  const [semesterFilter, setSemesterFilter] = useState(getCurrentSemester)
  const [openId, setOpenId] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [templates, setTemplates] = useState<ActivityApplicationTemplate[]>([])
  const [templateId, setTemplateId] = useState("")

  async function load() {
    try {
      const [nextApplications, nextResponses, nextTemplates] = await Promise.all([
        fetchActivityApplications(),
        fetchAllActivityApplicationResponses(),
        fetchActivityApplicationTemplates(),
      ])
      setApplications(nextApplications)
      setResponses(nextResponses)
      setTemplates(nextTemplates)
    } catch (err) {
      setError(err instanceof Error ? err.message : "활동신청 정보를 불러오지 못했습니다.")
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

  const semesters = useMemo(
    () => Array.from(new Set([getCurrentSemester(), ...applications.map((application) => application.semester)])).sort().reverse(),
    [applications],
  )
  const categorySuggestions = useMemo(
    () => Array.from(new Set([...ACTIVITY_APPLICATION_CATEGORY_SUGGESTIONS, ...applications.map((application) => application.category)])),
    [applications],
  )
  // Within a semester, list by category so the same kind of event sits together.
  const visibleApplications = applications
    .filter((application) => application.semester === semesterFilter)
    .sort((left, right) => left.category.localeCompare(right.category, "ko") || right.createdAt.localeCompare(left.createdAt))

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-scroll lg:bg-fixed"
      style={{ backgroundImage: "url('/recruit-bg.png')" }}
    >
      <HeaderNav />
      <main className="home-container home-section space-y-8 pb-20">
        <PageIntro
          index="Admin"
          title="활동신청 관리"
          description="활동신청을 열고, 들어온 신청을 확인합니다. 6개월이 지난 신청과 응답은 매일 자동 삭제됩니다."
        />

        {error ? <p className="rounded-xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">{error}</p> : null}

        <form
          className={`${panelClassName} grid gap-3 sm:grid-cols-2`}
          onSubmit={(event) => {
            event.preventDefault()
            void run(async () => {
              await createActivityApplication(form)
              setSemesterFilter(form.semester)
              setForm(createEmptyForm())
            })
          }}
        >
          <h2 className="home-subtitle sm:col-span-2">새 활동신청</h2>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <select
              aria-label="템플릿 불러오기"
              value={templateId}
              onChange={(event) => {
                setTemplateId(event.target.value)
                const template = templates.find((item) => String(item.id) === event.target.value)
                if (template) {
                  setForm({
                    ...form,
                    category: template.category,
                    title: form.title || template.name,
                    description: template.description,
                    memoGuide: template.memoGuide,
                    questions: template.questions,
                    paymentRequired: template.paymentRequired,
                    paymentAccount: template.paymentAccount,
                    paymentAmount: template.paymentAmount,
                  })
                }
              }}
              className="h-10 rounded-md border border-input bg-white px-3 text-sm"
            >
              <option value="">템플릿 불러오기</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                const current = templates.find((item) => String(item.id) === templateId)
                const name = window.prompt("템플릿 이름 (같은 이름이면 덮어씁니다)", current?.name ?? form.category)
                if (name) void run(() => saveActivityApplicationTemplate(name, form))
              }}
              className="rounded-full bg-white"
            >
              현재 양식을 템플릿으로 저장
            </Button>
            {templateId ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("선택한 템플릿을 삭제할까요?")) {
                    void run(async () => {
                      await deleteActivityApplicationTemplate(Number(templateId))
                      setTemplateId("")
                    })
                  }
                }}
                className="rounded-full border-[#efc9c9] bg-white text-[#a44a4a] hover:bg-[#fff5f5]"
              >
                템플릿 삭제
              </Button>
            ) : null}
          </div>
          <Input
            aria-label="학기"
            required
            pattern="\d{4}-[12]"
            value={form.semester}
            onChange={(event) => setForm({ ...form, semester: event.target.value.trim() })}
            placeholder="학기 (예: 2027-1)"
            className="bg-white"
          />
          <Input
            aria-label="분류"
            required
            list="activity-application-categories"
            value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}
            placeholder="분류 (예: MT, 빙고, 챌린지)"
            className="bg-white"
          />
          <datalist id="activity-application-categories">
            {categorySuggestions.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
          <Input
            aria-label="마감일"
            type="date"
            value={form.deadline ?? ""}
            onChange={(event) => setForm({ ...form, deadline: event.target.value || null })}
            className="bg-white"
          />
          <Input
            aria-label="제목"
            required
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="제목 (예: 1학기 MT 참여 조사)"
            className="bg-white"
          />
          <Textarea
            aria-label="설명"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="설명 (일정, 장소, 회비 등)"
            className="bg-white sm:col-span-2"
          />
          <Input
            aria-label="메모 안내 문구"
            value={form.memoGuide}
            onChange={(event) => setForm({ ...form, memoGuide: event.target.value })}
            placeholder="메모 안내 문구 (예: 가능한 날짜와 못 먹는 음식을 적어 주세요)"
            className="bg-white sm:col-span-2"
          />
          <div className="space-y-2 rounded-xl border border-[#e3edf2] bg-white p-3 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-[#243440]">
              <input
                type="checkbox"
                checked={form.paymentRequired}
                onChange={(event) => setForm({ ...form, paymentRequired: event.target.checked })}
              />
              입금 필요 (참여자에게 계좌를 보여주고, 입금 여부를 여기서 체크합니다)
            </label>
            {form.paymentRequired ? (
              <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
                <Input
                  aria-label="입금 계좌"
                  required
                  maxLength={200}
                  value={form.paymentAccount}
                  onChange={(event) => setForm({ ...form, paymentAccount: event.target.value })}
                  placeholder="은행 계좌번호 예금주 (예: 카카오뱅크 3333-00-0000000 홍길동)"
                  className="bg-white"
                />
                <Input
                  aria-label="금액(원)"
                  type="number"
                  min={0}
                  step={1}
                  value={form.paymentAmount ?? ""}
                  onChange={(event) =>
                    setForm({ ...form, paymentAmount: event.target.value === "" ? null : Number(event.target.value) })
                  }
                  placeholder="금액 (원, 선택)"
                  className="bg-white"
                />
              </div>
            ) : null}
          </div>
          <div className="space-y-3 sm:col-span-2">
            <p className="text-sm font-semibold text-[#243440]">
              질문 <span className="font-normal text-[#677680]">(참여를 고른 사람에게만 보입니다. 응답이 들어오면 수정할 수 없습니다.)</span>
            </p>
            {form.questions.map((question, index) => {
              const updateQuestion = (patch: Partial<ApplicationQuestion>) =>
                setForm({ ...form, questions: form.questions.map((item, i) => (i === index ? { ...item, ...patch } : item)) })
              const isChoice = question.type === "single" || question.type === "multi"
              return (
                <div key={index} className="grid gap-2 rounded-xl border border-[#e3edf2] bg-white p-3 sm:grid-cols-[10rem_1fr_auto_auto] sm:items-center">
                  <select
                    aria-label={`${index + 1}번 질문 유형`}
                    value={question.type}
                    onChange={(event) => updateQuestion({ type: event.target.value as ApplicationQuestionType })}
                    className={selectClassName}
                  >
                    {Object.entries(APPLICATION_QUESTION_TYPE_LABELS).map(([type, label]) => (
                      <option key={type} value={type}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <Input
                    aria-label={`${index + 1}번 질문 내용`}
                    required
                    value={question.label}
                    onChange={(event) => updateQuestion({ label: event.target.value })}
                    placeholder={`${index + 1}번 질문 (예: 참여할 봉사, 가능한 요일)`}
                    className="bg-white"
                  />
                  <label className="flex items-center gap-2 text-sm text-[#355264]">
                    <input type="checkbox" checked={question.required} onChange={(event) => updateQuestion({ required: event.target.checked })} />
                    필수
                  </label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, questions: form.questions.filter((_, i) => i !== index) })}
                    className="text-xs text-[#a44a4a] hover:underline"
                  >
                    삭제
                  </button>
                  {isChoice ? (
                    <Textarea
                      aria-label={`${index + 1}번 질문 선택지`}
                      required
                      value={question.options.join("\n")}
                      onChange={(event) => updateQuestion({ options: event.target.value.split("\n") })}
                      placeholder={"선택지를 한 줄에 하나씩 (예:\n연탄 봉사 12/14\n급식 봉사 12/21)"}
                      className="min-h-20 bg-white sm:col-span-4"
                    />
                  ) : null}
                </div>
              )
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={form.questions.length >= 20}
              onClick={() =>
                setForm({
                  ...form,
                  questions: [...form.questions, { id: "", type: "multi", label: "", required: false, options: [] }],
                })
              }
              className="rounded-full bg-white"
            >
              질문 추가
            </Button>
          </div>
          <Button type="submit" disabled={busy} className="rounded-full sm:col-span-2 sm:justify-self-end">
            활동신청 열기
          </Button>
        </form>

        <div className="flex items-center justify-between gap-3">
          <h2 className="home-subtitle">{semesterFilter} 활동신청</h2>
          <select
            aria-label="학기 선택"
            value={semesterFilter}
            onChange={(event) => setSemesterFilter(event.target.value)}
            className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          >
            {semesters.map((semester) => (
              <option key={semester} value={semester}>
                {semester}
              </option>
            ))}
          </select>
        </div>

        {visibleApplications.length ? (
          visibleApplications.map((application) => {
            const applicationResponses = responses.filter((response) => response.applicationId === application.id)
            const attendingCount = applicationResponses.filter((response) => response.attending).length
            const paidCount = applicationResponses.filter((response) => response.attending && response.paymentConfirmed).length
            const isOpen = openId === application.id

            return (
              <section key={application.id} className={panelClassName}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#e1eef9] px-2.5 py-0.5 text-xs font-semibold text-[#355264]">
                        {application.category}
                      </span>
                      <h2 className="text-lg font-semibold text-[#13202a]">{application.title}</h2>
                    </div>
                    <p className="mt-1 text-sm text-[#4a5a66]">
                      참여 {attendingCount} · 불참 {applicationResponses.length - attendingCount} · 전체 {applicationResponses.length}
                      {application.paymentRequired ? ` · 입금 확인 ${paidCount}/${attendingCount}` : ""}
                      {application.deadline ? ` · 마감 ${application.deadline}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={isOpen}
                      onClick={() => setOpenId(isOpen ? null : application.id)}
                      className="rounded-full bg-white"
                    >
                      {isOpen ? "닫기" : "신청 보기"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!applicationResponses.length}
                      onClick={() => {
                        const rows = [
                          [
                            "이름",
                            "학번",
                            "참여",
                            ...(application.paymentRequired ? ["입금"] : []),
                            ...application.questions.map((question) => question.label),
                            "메모",
                            "제출 시각",
                          ],
                          ...applicationResponses.map((response) => [
                            response.userName,
                            response.studentId,
                            response.attending ? "참여" : "불참",
                            ...(application.paymentRequired ? [response.attending ? (response.paymentConfirmed ? "확인" : "미확인") : ""] : []),
                            ...application.questions.map((question) => {
                              const answer = response.answers[question.id]
                              return Array.isArray(answer) ? answer.join(", ") : (answer ?? "")
                            }),
                            response.memo,
                            formatDateTime(response.updatedAt),
                          ]),
                        ]
                        const link = document.createElement("a")
                        link.href = URL.createObjectURL(buildXlsx(rows, application.title))
                        link.download = `${application.semester} ${application.title}.xlsx`
                        link.click()
                        // Revoke later: Safari cancels the download if the URL is revoked synchronously.
                        window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
                      }}
                      className="rounded-full bg-white"
                    >
                      엑셀 받기
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      aria-label={`${application.title} 삭제`}
                      onClick={() => {
                        if (window.confirm("이 활동신청과 들어온 신청을 모두 삭제할까요?")) {
                          void run(() => deleteActivityApplication(application.id))
                        }
                      }}
                      className="rounded-full border-[#efc9c9] bg-white text-[#a44a4a] hover:bg-[#fff5f5]"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                {isOpen ? (
                  applicationResponses.length ? (
                    <>
                    {application.questions.some((question) => question.type === "single" || question.type === "multi") ? (
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        {application.questions
                          .filter((question) => question.type === "single" || question.type === "multi")
                          .map((question) => (
                            <div key={question.id} className="rounded-xl border border-[#e3edf2] bg-white p-3">
                              <p className="text-sm font-semibold text-[#13202a]">{question.label}</p>
                              <ul className="mt-2 space-y-1 text-sm text-[#243440]">
                                {question.options.map((option) => {
                                  const chosenBy = applicationResponses.filter((response) => {
                                    const answer = response.answers[question.id]
                                    return Array.isArray(answer) ? answer.includes(option) : answer === option
                                  })
                                  return (
                                    <li key={option}>
                                      <span className="font-medium">{option}</span> {chosenBy.length}명
                                      {chosenBy.length ? (
                                        <span className="text-xs text-[#677680]"> · {chosenBy.map((response) => response.userName).join(", ")}</span>
                                      ) : null}
                                    </li>
                                  )
                                })}
                              </ul>
                            </div>
                          ))}
                      </div>
                    ) : null}
                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full min-w-[36rem] text-left text-sm">
                        <thead className="border-b border-[#e3edf2] text-xs text-[#677680]">
                          <tr>
                            <th className="py-2 pr-3 font-semibold">이름</th>
                            <th className="py-2 pr-3 font-semibold">학번</th>
                            <th className="py-2 pr-3 font-semibold">참여</th>
                            {application.paymentRequired ? <th className="py-2 pr-3 font-semibold">입금</th> : null}
                            {application.questions.map((question) => (
                              <th key={question.id} className="py-2 pr-3 font-semibold">
                                {question.label}
                              </th>
                            ))}
                            <th className="py-2 pr-3 font-semibold">메모</th>
                            <th className="py-2 pr-3 font-semibold">제출</th>
                            <th className="py-2 font-semibold">
                              <span className="sr-only">삭제</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {applicationResponses.map((response) => (
                            <tr key={response.id} className="border-b border-[#eef3f6] align-top">
                              <td className="py-2 pr-3">
                                <p className="font-medium text-[#13202a]">{response.userName}</p>
                                <p className="text-xs text-[#8a9aa4]">{response.userEmail}</p>
                              </td>
                              <td className="py-2 pr-3">{response.studentId || "-"}</td>
                              <td className="py-2 pr-3">{response.attending ? "참여" : "불참"}</td>
                              {application.paymentRequired ? (
                                <td className="py-2 pr-3">
                                  {response.attending ? (
                                    <label className="flex items-center gap-1.5 whitespace-nowrap">
                                      <input
                                        type="checkbox"
                                        disabled={busy}
                                        checked={response.paymentConfirmed}
                                        onChange={(event) =>
                                          void run(() => setActivityResponsePayment(response.id, event.target.checked))
                                        }
                                      />
                                      {response.paymentConfirmed ? "확인" : "미확인"}
                                    </label>
                                  ) : (
                                    "-"
                                  )}
                                </td>
                              ) : null}
                              {application.questions.map((question) => (
                                <td key={question.id} className="whitespace-pre-line break-words py-2 pr-3 text-[#243440]">
                                  {formatAnswer(response.answers[question.id])}
                                </td>
                              ))}
                              <td className="whitespace-pre-line break-words py-2 pr-3 text-[#243440]">{response.memo || "-"}</td>
                              <td className="whitespace-nowrap py-2 pr-3 text-xs text-[#677680]">{formatDateTime(response.updatedAt)}</td>
                              <td className="py-2 text-right">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => {
                                    if (window.confirm(`${response.userName}님의 신청을 삭제할까요?`)) {
                                      void run(() => deleteActivityApplicationResponse(response.id))
                                    }
                                  }}
                                  className="text-xs text-[#a44a4a] hover:underline"
                                >
                                  삭제
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    </>
                  ) : (
                    <p className="mt-5 text-sm text-[#677680]">아직 들어온 신청이 없습니다.</p>
                  )
                ) : null}
              </section>
            )
          })
        ) : (
          <p className={`${panelClassName} text-sm text-[#677680]`}>이 학기에 등록된 활동신청이 없습니다.</p>
        )}
      </main>
    </div>
  )
}
