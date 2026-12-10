"use client"

import { useEffect, useRef, useState } from "react"

import { MarkdownSupportNote } from "@/components/common/markdown-support-note"
import { Button } from "@/components/ui/button"
import { ImageDropzoneField } from "@/components/image-dropzone-field"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { getStoredAccessToken } from "@/lib/auth"
import {
  createActivity,
  fetchUniqueClubMembers,
  formatClubMemberLabel,
  updateActivity,
  type ActivityItem,
  type ActivityType,
  type ActivityWritePayload,
  uploadImageFiles,
} from "@/lib/content-api"
import {
  createAssetsFromFiles,
  createAssetsFromUrls,
  revokeAsset,
  revokeAssets,
  type LocalImageAsset,
} from "@/lib/image-assets"
import {
  composeLocation,
  parseLocation,
  REGION_DISTRICTS,
  SEOUL_PROVINCE,
  type LocationParts,
} from "@/lib/region-districts"

type ActivityEditorDialogProps = {
  open: boolean
  mode: "create" | "edit"
  activity?: ActivityItem | null
  activityType?: ActivityType
  onOpenChange: (open: boolean) => void
  onSaved: (activity: ActivityItem) => void
}

type ActivityFormState = LocationParts & {
  activityId: string
  description: string
  startDate: string
  endDate: string
  participantNames: string
}

const emptyFormState: ActivityFormState = {
  activityId: "",
  description: "",
  startDate: "",
  endDate: "",
  province: "",
  district: "",
  dong: "",
  detail: "",
  participantNames: "",
}

const selectClassName =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

function toParticipantNames(value: string) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function toDateInputValue(value: string | null | undefined, boundary: "start" | "end") {
  const trimmed = value?.trim()

  if (!trimmed) {
    return ""
  }

  if (/^\d{4}$/.test(trimmed)) {
    return boundary === "start" ? `${trimmed}-01-01` : `${trimmed}-12-31`
  }

  const normalized = trimmed.replace(/\./g, "-").replace(/\//g, "-")
  const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/

  if (isoDatePattern.test(normalized)) {
    return normalized
  }

  const dateTimePrefix = normalized.slice(0, 10)
  if (isoDatePattern.test(dateTimePrefix)) {
    return dateTimePrefix
  }

  return ""
}

function toDateRangeFormState(value: string | null | undefined) {
  const trimmed = value?.trim()

  if (!trimmed) {
    return {
      startDate: "",
      endDate: "",
    }
  }

  const parts = trimmed
    .split("~")
    .map((part) => part.trim())
    .filter(Boolean)

  if (parts.length >= 2) {
    return {
      startDate: toDateInputValue(parts[0], "start"),
      endDate: toDateInputValue(parts[1], "end"),
    }
  }

  const singleDate = toDateInputValue(trimmed, "start")

  return {
    startDate: singleDate,
    endDate: singleDate,
  }
}

function buildActivityDateValue(startDate: string, endDate: string) {
  const normalizedStart = startDate.trim()
  const normalizedEnd = endDate.trim()

  if (normalizedStart && normalizedEnd) {
    if (normalizedStart === normalizedEnd) {
      return normalizedStart
    }

    return `${normalizedStart} ~ ${normalizedEnd}`
  }

  return normalizedStart || normalizedEnd || null
}

export function ActivityEditorDialog({
  open,
  mode,
  activity,
  activityType = "MAIN",
  onOpenChange,
  onSaved,
}: ActivityEditorDialogProps) {
  const [form, setForm] = useState<ActivityFormState>(emptyFormState)
  const [imageAssets, setImageAssets] = useState<LocalImageAsset[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const imageAssetsRef = useRef<LocalImageAsset[]>([])
  const [rosterLabels, setRosterLabels] = useState<string[]>([])
  const [rosterPick, setRosterPick] = useState("")

  useEffect(() => {
    if (!open) return
    // Roster is optional: without it (or before its migration) the textarea still works.
    fetchUniqueClubMembers()
      .then((members) => setRosterLabels(Array.from(new Set(members.map(formatClubMemberLabel)))))
      .catch(() => setRosterLabels([]))
  }, [open])

  function addRosterParticipant(value = rosterPick) {
    const label = value.trim()
    if (!label) return
    setForm((current) =>
      toParticipantNames(current.participantNames).includes(label)
        ? current
        : {
            ...current,
            participantNames: [...toParticipantNames(current.participantNames), label].join("\n"),
          },
    )
    setRosterPick("")
  }

  useEffect(() => {
    imageAssetsRef.current = imageAssets
  }, [imageAssets])

  useEffect(() => {
    return () => {
      revokeAssets(imageAssetsRef.current)
    }
  }, [])

  useEffect(() => {
    if (!open) {
      revokeAssets(imageAssetsRef.current)
      setForm(emptyFormState)
      setImageAssets([])
      setError("")
      return
    }

    if (mode === "edit" && activity) {
      revokeAssets(imageAssetsRef.current)
      const { startDate, endDate } = toDateRangeFormState(activity.activityDate)

      setForm({
        activityId: activity.activityId,
        description: activity.description,
        startDate,
        endDate,
        ...parseLocation(activity.location),
        participantNames: activity.participantNames.join("\n"),
      })
      setImageAssets(createAssetsFromUrls(activity.activityImages))
      setError("")
      return
    }

    revokeAssets(imageAssetsRef.current)
    setForm(emptyFormState)
    setImageAssets([])
    setError("")
  }, [open, mode, activity])

  async function handleSubmit() {
    const token = getStoredAccessToken()
    if (!token) {
      setError("관리자 로그인이 필요합니다.")
      return
    }

    // 지도는 장소 문자열 맨 앞의 시·도 정식 명칭으로 지역을 판정한다.
    if (!form.province || (REGION_DISTRICTS[form.province].length && !form.district)) {
      setError("활동 장소의 시·도와 시·군·구를 선택해 주세요.")
      return
    }
    if (form.province === SEOUL_PROVINCE && !form.dong.trim().endsWith("동")) {
      setError("서울은 동까지 입력해 주세요. (예: 정릉동)")
      return
    }

    const payload: ActivityWritePayload = {
      activityId: form.activityId.trim(),
      activityType: activity?.activityType ?? activityType,
      description: form.description.trim(),
      activityDate: buildActivityDateValue(form.startDate, form.endDate),
      location: composeLocation(form),
      participantNames: toParticipantNames(form.participantNames),
      participantCount: null,
      activityImages: [],
    }

    setSubmitting(true)
    setError("")

    try {
      const newFiles = imageAssets.filter((asset) => asset.file).map((asset) => asset.file as File)
      const uploadedUrls = newFiles.length ? await uploadImageFiles(newFiles, token) : []
      let uploadedIndex = 0

      payload.activityImages = imageAssets
        .map((asset) => {
          if (asset.persistedUrl) {
            return asset.persistedUrl
          }

          const nextUrl = uploadedUrls[uploadedIndex]
          uploadedIndex += 1
          return nextUrl
        })
        .filter((url): url is string => Boolean(url))

      const saved =
        mode === "edit" && activity
          ? await updateActivity(activity.id, payload, token)
          : await createActivity(payload, token)

      onSaved(saved)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "활동 저장 중 오류가 발생했습니다.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-[28px] border-0 bg-[#f7faf7] p-0 sm:!max-w-[820px]">
        <div className="p-6 sm:p-8">
          <DialogHeader className="text-left">
            <DialogTitle className="text-2xl font-bold text-[#1b2832]">
              {mode === "edit" ? "활동 수정" : "활동 추가"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-6 text-[#667782]">
              활동 이름, 설명, 참여자 이름과 이미지를 입력하면 즉시 활동 페이지에 반영됩니다.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-6 space-y-4">
            <section className="rounded-[24px] border border-[#dbe7ea] bg-white/80 p-4 shadow-[0_12px_30px_rgba(47,74,91,0.05)] sm:p-5">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-[#243845]">기본 정보</h3>
                <p className="mt-1 text-xs leading-5 text-[#748690]">
                  카드 제목과 활동 메타데이터에 함께 반영되는 정보입니다. 날짜는 저장 후 `2024 ~ 2025` 형식으로
                  표시됩니다.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 sm:col-span-2">
                  <span className="text-sm font-semibold text-[#243845]">활동명</span>
                  <Input
                    value={form.activityId}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        activityId: event.target.value,
                      }))
                    }
                    placeholder="2025-2 강북엔트리"
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-semibold text-[#243845]">시작일</span>
                  <Input
                    type="date"
                    value={form.startDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        startDate: event.target.value,
                      }))
                    }
                    placeholder="년도-월-일"
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-semibold text-[#243845]">종료일</span>
                  <Input
                    type="date"
                    value={form.endDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        endDate: event.target.value,
                      }))
                    }
                    placeholder="년도-월-일"
                  />
                </label>

                <fieldset className="space-y-2 sm:col-span-2">
                  <legend className="text-sm font-semibold text-[#243845]">활동 장소</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      aria-label="시·도"
                      required
                      value={form.province}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          province: event.target.value,
                          district: "",
                          dong: "",
                        }))
                      }
                      className={selectClassName}
                    >
                      <option value="">시·도 선택</option>
                      {Object.keys(REGION_DISTRICTS).map((province) => (
                        <option key={province} value={province}>
                          {province}
                        </option>
                      ))}
                    </select>
                    {form.province && REGION_DISTRICTS[form.province].length ? (
                      <select
                        aria-label="시·군·구"
                        required
                        value={form.district}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            district: event.target.value,
                          }))
                        }
                        className={selectClassName}
                      >
                        <option value="">시·군·구 선택</option>
                        {REGION_DISTRICTS[form.province].map((district) => (
                          <option key={district} value={district}>
                            {district}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    {form.province === SEOUL_PROVINCE ? (
                      <Input
                        aria-label="동"
                        required
                        value={form.dong}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            dong: event.target.value,
                          }))
                        }
                        placeholder="동 (예: 정릉동)"
                      />
                    ) : null}
                    <Input
                      aria-label="상세 장소"
                      value={form.detail}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          detail: event.target.value,
                        }))
                      }
                      placeholder="상세 장소 (예: 국민대학교 미래관)"
                    />
                  </div>
                </fieldset>
              </div>
            </section>

            <section className="rounded-[24px] border border-[#dbe7ea] bg-white/80 p-4 shadow-[0_12px_30px_rgba(47,74,91,0.05)] sm:p-5">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-[#243845]">스토리 내용</h3>
                <p className="mt-1 text-xs leading-5 text-[#748690]">
                  홈의 히스토리 카드와 활동 상세 화면에 표시되는 설명과 참여자 정보를 수정합니다.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 sm:col-span-2">
                  <span className="text-sm font-semibold text-[#243845]">활동 설명</span>
                  <Textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    className="min-h-[160px]"
                    placeholder="활동의 목적, 진행 방식, 현장 분위기를 설명해 주세요."
                  />
                  <MarkdownSupportNote />
                </label>

                <label className="space-y-2 sm:col-span-2">
                  <span className="text-sm font-semibold text-[#243845]">참여자 이름</span>
                  <div className="flex gap-2">
                    <Input
                      aria-label="명단에서 참여자 찾기"
                      list="activity-roster-members"
                      value={rosterPick}
                      onChange={(event) => setRosterPick(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault()
                          addRosterParticipant()
                        }
                      }}
                      placeholder={
                        rosterLabels.length ? "명단에서 이름 검색 (예: 24 홍길동)" : "참여자 입력 (예: 24 홍길동)"
                      }
                    />
                    <datalist id="activity-roster-members">
                      {rosterLabels.map((label) => (
                        <option key={label} value={label} />
                      ))}
                    </datalist>
                    <Button type="button" variant="outline" onClick={() => addRosterParticipant()} className="shrink-0">
                      추가
                    </Button>
                    {/* Club-wide events are recorded as the single participant "두음". */}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => addRosterParticipant("두음")}
                      className="shrink-0"
                    >
                      단체(두음)
                    </Button>
                  </div>
                  <Textarea
                    value={form.participantNames}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        participantNames: event.target.value,
                      }))
                    }
                    className="min-h-[132px]"
                    placeholder={"한 줄에 한 명씩 입력하세요.\n24 홍길동\n23 김국민"}
                  />
                </label>
              </div>
            </section>

            <section className="rounded-[24px] border border-[#dbe7ea] bg-white/80 p-4 shadow-[0_12px_30px_rgba(47,74,91,0.05)] sm:p-5">
              <ImageDropzoneField
                label="활동 이미지"
                description="히스토리 카드와 상세 화면에 보일 이미지를 추가하세요. 미리보기를 작게 정리해 두어 빠르게 검토할 수 있습니다."
                items={imageAssets}
                compact
                onFilesSelected={(files) => {
                  setImageAssets((current) => [...current, ...createAssetsFromFiles(files)])
                }}
                onRemove={(id) => {
                  setImageAssets((current) => {
                    const target = current.find((item) => item.id === id)
                    if (target) {
                      revokeAsset(target)
                    }
                    return current.filter((item) => item.id !== id)
                  })
                }}
              />
            </section>
          </div>

          {error ? <p className="mt-4 text-sm text-red-500">{error}</p> : null}

          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              취소
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="rounded-full bg-[#1f2730] px-5 text-white hover:bg-[#2c3743]"
            >
              {submitting ? "저장 중..." : mode === "edit" ? "수정 저장" : "추가하기"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
