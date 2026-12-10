"use client"

import { useEffect, useMemo, useState } from "react"

import { PageIntro } from "@/components/common/page-intro"
import { HeaderNav } from "@/components/header-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  deleteClubMembers,
  fetchClubMembers,
  fetchUniqueClubMembers,
  getCurrentSemester,
  replaceClubMembers,
  SEMESTER_PATTERN,
  type ClubMember,
} from "@/lib/content-api"
import { parseRosterFile, type RosterSheetResult } from "@/lib/member-roster-xlsx"

const panelClassName = "rounded-2xl border border-[#d3e1eb] bg-white/80 p-6"

function MemberTable({ members }: { members: { name: string; department: string; entryYear: string }[] }) {
  return (
    <div className="mt-4 max-h-[28rem] overflow-auto">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 border-b border-[#e3edf2] bg-white text-xs text-[#677680]">
          <tr>
            <th className="py-2 pr-3 font-semibold">이름</th>
            <th className="py-2 pr-3 font-semibold">학과</th>
            <th className="py-2 font-semibold">학번</th>
          </tr>
        </thead>
        <tbody>
          {members.map((member, index) => (
            <tr key={index} className="border-b border-[#eef3f6]">
              <td className="py-2 pr-3 text-[#13202a]">{member.name}</td>
              <td className="py-2 pr-3 text-[#243440]">{member.department}</td>
              <td className="py-2 text-[#243440]">{member.entryYear}학번</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Route is server-guarded by requireServerAdminUser; RLS and the RPC admin check are the data boundary.
export function AdminMembersPage() {
  const [semester, setSemester] = useState(getCurrentSemester)
  const [members, setMembers] = useState<ClubMember[]>([])
  const [cumulativeCount, setCumulativeCount] = useState<number | null>(null)
  const [sheetResults, setSheetResults] = useState<RosterSheetResult[] | null>(null)
  const [sheetIndex, setSheetIndex] = useState(0)
  const preview = sheetResults?.[sheetIndex] ?? null
  const [fileInputKey, setFileInputKey] = useState(0)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const isValidSemester = SEMESTER_PATTERN.test(semester)
  const [view, setView] = useState<"year" | "name">("year")

  const loadCumulative = () =>
    fetchUniqueClubMembers()
      .then((list) => setCumulativeCount(list.length))
      .catch(() => setCumulativeCount(null))

  useEffect(() => {
    void loadCumulative()
  }, [])

  useEffect(() => {
    if (!isValidSemester) {
      setMembers([])
      return
    }
    fetchClubMembers(semester)
      .then(setMembers)
      .catch((err) => setError(err instanceof Error ? err.message : "회원 명단을 불러오지 못했습니다."))
  }, [semester, isValidSemester])

  const entryYearSummary = useMemo(() => {
    const counts = new Map<string, number>()
    for (const member of members) counts.set(member.entryYear, (counts.get(member.entryYear) ?? 0) + 1)
    return Array.from(counts).sort(([left], [right]) => right.localeCompare(left))
  }, [members])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await action()
      setMembers(await fetchClubMembers(semester))
      await loadCumulative()
    } catch (err) {
      setError(err instanceof Error ? err.message : "처리 중 오류가 발생했습니다.")
    } finally {
      setBusy(false)
    }
  }

  function resetUpload() {
    setSheetResults(null)
    setSheetIndex(0)
    setFileInputKey((key) => key + 1)
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-scroll lg:bg-fixed"
      style={{ backgroundImage: "url('/recruit-bg.png')" }}
    >
      <HeaderNav />
      <main className="home-container home-section space-y-8 pb-20">
        <PageIntro
          index="Admin"
          title="회원 명단"
          description="명단 엑셀을 올리면 이 브라우저 안에서 이름, 학과, 학번만 뽑아 보냅니다. 학번은 입학년도 두 자리와 누적 집계용 암호화 값으로만 저장되고, 엑셀 파일과 나머지 열(전화번호, 회비 등)은 서버로 보내지 않습니다."
        />

        {error ? <p className="rounded-xl bg-[#fbe9e9] px-4 py-3 text-sm text-[#9a3b3b]">{error}</p> : null}
        <p className={`${panelClassName} text-sm text-[#243440]`}>
          두음 누적 회원 <strong className="text-lg text-[#13202a]">{cumulativeCount ?? "-"}</strong>명
          <span className="ml-2 text-xs text-[#677680]">모든 학기 명단에서 학번(8자리)이 같으면 한 명으로 셉니다.</span>
        </p>

        {notice ? <p className="rounded-xl bg-[#e7f4ec] px-4 py-3 text-sm text-[#2f6b45]">{notice}</p> : null}

        <section className={`${panelClassName} space-y-4`}>
          <h2 className="home-subtitle">명단 업로드</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              aria-label="학기"
              value={semester}
              onChange={(event) => {
                setSemester(event.target.value.trim())
                resetUpload()
              }}
              placeholder="학기 (예: 2027-1)"
              className="bg-white"
            />
            <Input
              key={fileInputKey}
              aria-label="명단 엑셀 파일"
              type="file"
              accept=".xlsx"
              disabled={busy || !isValidSemester}
              onChange={(event) => {
                const file = event.target.files?.[0]
                setError("")
                setNotice("")
                setSheetResults(null)
                setSheetIndex(0)
                if (!file) return
                parseRosterFile(file)
                  .then(setSheetResults)
                  .catch((err) => setError(err instanceof Error ? err.message : "엑셀을 읽지 못했습니다."))
              }}
              className="bg-white"
            />
          </div>
          {!isValidSemester ? <p className="text-sm text-[#9a3b3b]">학기는 2027-1 형식으로 입력해 주세요.</p> : null}
          <p className="text-xs text-[#677680]">
            모든 시트에서 이름, 학번, 학과 머리글이 있는 시트를 찾습니다. 학번은 20으로 시작하는 8자리여야 합니다.
          </p>

          {preview ? (
            <div className="rounded-xl border border-[#e3edf2] bg-white p-4">
              {sheetResults && sheetResults.length > 1 ? (
                <select
                  aria-label="명단 시트 선택"
                  value={sheetIndex}
                  onChange={(event) => setSheetIndex(Number(event.target.value))}
                  className="mb-3 h-10 rounded-md border border-input bg-white px-3 text-sm"
                >
                  {sheetResults.map((result, index) => (
                    <option key={result.sheetName} value={index}>
                      {result.sheetName}
                    </option>
                  ))}
                </select>
              ) : null}
              <p className="text-sm text-[#243440]">
                [{preview.sheetName}] {preview.members.length}명 추출
                {preview.skippedRows.length ? ` · 제외 ${preview.skippedRows.length}행` : ""}
              </p>
              {preview.skippedRows.length ? (
                <ul className="mt-2 space-y-1 text-xs text-[#9a3b3b]">
                  {Object.entries(Object.groupBy(preview.skippedRows, (skipped) => skipped.reason)).map(([reason, rows]) => (
                    <li key={reason}>
                      {reason}: {rows?.map((skipped) => skipped.row).join(", ")}행
                    </li>
                  ))}
                </ul>
              ) : null}
              <MemberTable members={preview.members} />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" disabled={busy} onClick={resetUpload} className="rounded-full bg-white">
                  취소
                </Button>
                <Button
                  disabled={busy || !preview.members.length}
                  onClick={() => {
                    if (members.length && !window.confirm(`${semester} 명단 ${members.length}명을 새 명단으로 교체할까요?`)) return
                    void run(async () => {
                      const saved = await replaceClubMembers(semester, preview.members)
                      resetUpload()
                      setNotice(`${semester} 명단 ${saved}명을 저장했습니다.`)
                    })
                  }}
                  className="rounded-full"
                >
                  {members.length ? `${semester} 명단 교체` : `${semester} 명단 저장`}
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        <section className={panelClassName}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="home-subtitle">{semester} 명단</h2>
              <p className="mt-1 text-sm text-[#4a5a66]">
                전체 {members.length}명
                {entryYearSummary.map(([entryYear, count]) => ` · ${entryYear}학번 ${count}`).join("")}
              </p>
            </div>
            {members.length ? (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`${semester} 명단을 모두 삭제할까요?`)) {
                    void run(() => deleteClubMembers(semester))
                  }
                }}
                className="rounded-full border-[#efc9c9] bg-white text-[#a44a4a] hover:bg-[#fff5f5]"
              >
                명단 삭제
              </Button>
            ) : null}
          </div>
          {members.length ? (
            <>
              <div role="group" aria-label="명단 보기 방식" className="mt-4 inline-flex rounded-full border border-[#dbe7ef] bg-white p-1">
                {(
                  [
                    ["year", "학번별"],
                    ["name", "가나다순"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={view === value}
                    onClick={() => setView(value)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium ${view === value ? "bg-[#1f2730] text-white" : "text-[#4a5a66]"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {view === "name" ? (
                <MemberTable members={[...members].sort((left, right) => left.name.localeCompare(right.name, "ko"))} />
              ) : (
                // Collapsed per 학번 so a long roster stays short; open only the year you need.
                entryYearSummary.map(([entryYear, count]) => (
                  <details key={entryYear} className="mt-3 rounded-xl border border-[#e3edf2] bg-white px-4 py-3">
                    <summary className="cursor-pointer text-sm font-semibold text-[#13202a]">
                      {entryYear}학번 <span className="font-normal text-[#677680]">{count}명</span>
                    </summary>
                    <MemberTable
                      members={members
                        .filter((member) => member.entryYear === entryYear)
                        .sort((left, right) => left.name.localeCompare(right.name, "ko"))}
                    />
                  </details>
                ))
              )}
            </>
          ) : (
            <p className="mt-4 text-sm text-[#677680]">이 학기에 저장된 명단이 없습니다.</p>
          )}
        </section>
      </main>
    </div>
  )
}
