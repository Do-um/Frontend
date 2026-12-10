import { getStoredAccessToken, normalizeUserRole, requireAdminUser, requireRentalUser, type NormalizedUserRole } from "@/lib/auth"
import { compressImagesForUpload } from "@/lib/image-compression"
import { getSupabaseBrowserClient, getSupabaseStorageBucket } from "@/lib/supabase"

export type ActivityType = "MAIN" | "STUDY"

export type ActivityItem = {
  id: number
  activityId: string
  activityType: ActivityType
  description: string
  activityDate: string | null
  location: string | null
  participantNames: string[]
  participantCount: number | null
  activityImages: string[]
  createdAt: string
  updatedAt: string
}

export type ProjectItem = {
  projectId: string
  title: string
  summary: string
  description: string
  thumbnailUrl: string
  images: string[]
  tags: string[]
  teamName: string | null
  members: string[]
  period: {
    start: string | null
    end: string | null
  } | null
  links: {
    github: string | null
    demo: string | null
    notion: string | null
  } | null
  pinned: boolean
  createdAt: string
  updatedAt: string
}

export type ClubContent = {
  introTitle: string
  introLead: string
  introDescription: string
  heroBannerImageUrl: string
  activitySectionTitle: string
  historySectionTitle: string
  studyCaption: string
  studyTitle: string
  learnTitle: string
  learnDescription: string
  growTitle: string
  growDescription: string
  shareTitle: string
  shareDescription: string
  studyImageUrl: string
  createdAt: string | null
  updatedAt: string | null
}

export type ClubProgramItem = {
  id: number
  title: string
  description: string
  sortOrder: number
  createdAt: string | null
  updatedAt: string | null
}

export type RecruitContent = {
  overviewTitle: string
  overviewDescription: string
  applicationPeriodTitle: string
  applicationStart: string
  applicationEnd: string
  interviewPeriodTitle: string
  interviewStart: string
  interviewEnd: string
  targetSectionTitle: string
  targetSectionDescription: string
  targetItems: string[]
  ctaTitle: string
  ctaButtonLabel: string
  applyUrl: string
  createdAt: string | null
  updatedAt: string | null
}

export type StaffItem = {
  staffId: number
  userId: number | null
  name: string
  department: string
  role: string
  description: string
  profileImage: string
  githubUrl: string | null
  instagramUrl: string | null
}

export type RentalItem = {
  itemId: number
  name: string
  category: string
  description: string | null
  totalQuantity: number
  availableQuantity: number
  activeBorrowerNames: string[]
  itemImage: string | null
  maxRentalDays: number
  status: string
  createdAt: string
  updatedAt: string
}

export type RentalRecord = {
  rentalId: number
  itemId: number
  userId: string
  quantity: number
  startDate: string
  endDate: string
  purpose: string
  status: string
  rentedAt: string
  returnedAt: string | null
}

export type UserRentalHistoryItem = {
  rentalId: number
  itemId: number
  itemName: string
  itemImage: string | null
  quantity: number
  rentalStatus: string
  startDate: string
  endDate: string
  purpose: string
  rentedAt: string
  returnedAt: string | null
  returned: boolean
}

export type RentalScheduleEntry = {
  rentalId: number
  quantity: number
  startDate: string
  endDate: string
  purpose: string | null
  reservedByName: string | null
}

export type ManagedUser = {
  id: number
  email: string
  name: string
  profileImageUrl: string | null
  provider: string
  role: NormalizedUserRole
  createdAt: string
  updatedAt: string
}

export type ActivityWritePayload = {
  activityId: string
  activityType: ActivityType
  description: string
  activityDate: string | null
  location: string | null
  participantNames: string[]
  participantCount: number | null
  activityImages: string[]
}

export type ProjectWritePayload = {
  projectId?: string
  title: string
  summary: string
  description: string
  thumbnailUrl: string
  images: string[]
  tags: string[]
  teamName: string | null
  members: string[]
  period: {
    start: string | null
    end: string | null
  } | null
  links: {
    github: string | null
    demo: string | null
    notion: string | null
  } | null
  isPinned: boolean
}

export type ClubContentWritePayload = Omit<ClubContent, "createdAt" | "updatedAt">

export type ClubProgramWritePayload = {
  title: string
  description: string
  sortOrder: number
}

export type RecruitContentWritePayload = Omit<RecruitContent, "createdAt" | "updatedAt">

export type StaffWritePayload = {
  name: string
  department: string
  role: string
  description: string
  profileImage: string
  githubUrl: string | null
  instagramUrl: string | null
}

export type RentalCreatePayload = {
  itemId: number
  quantity: number
  startDate: string
  endDate: string
  purpose: string
}

export type RentalItemCreatePayload = {
  name: string
  category: string
  description: string
  itemImage: string
  totalQuantity: number
  maxRentalDays: number
}

export type RentalItemUpdatePayload = RentalItemCreatePayload & {
  status: string
}

type ProjectMutationResult = {
  projectId: string
}

type IntroduceRow = {
  id: number
  activity_id: string
  activity_type: string | null
  description: string
  activity_date: string | null
  location: string | null
  participant_count: number | null
  participant_names: string | null
  created_at: string
  updated_at: string
}

type LegacyIntroduceRow = Omit<IntroduceRow, "activity_type">

type IntroduceActivityImageRow = {
  id: number
  introduce_id: number
  image_url: string
  sort_order: number
}

type ProjectRow = {
  id: number
  project_id: string
  title: string
  summary: string
  description: string
  thumbnail_url: string
  team_name: string | null
  period_start: string | null
  period_end: string | null
  link_github: string | null
  link_demo: string | null
  link_notion: string | null
  is_pinned: boolean
  created_at: string
  updated_at: string
}

type ProjectImageRow = {
  project_pk: number
  image_url: string
}

type ProjectTagRow = {
  project_pk: number
  tag: string
}

type ProjectMemberRow = {
  project_pk: number
  member_name: string
}

type ClubContentRow = {
  id: number
  intro_title: string
  intro_lead: string
  intro_description: string
  activity_section_title: string
  history_section_title: string
  study_caption: string
  study_title: string
  learn_title: string
  learn_description: string
  grow_title: string
  grow_description: string
  share_title: string
  share_description: string
  hero_banner_image_url: string
  study_image_url: string
  created_at: string | null
  updated_at: string | null
}

type ClubProgramRow = {
  id: number
  title: string
  description: string
  sort_order: number
  created_at: string | null
  updated_at: string | null
}

type RecruitContentRow = {
  id: number
  overview_title: string
  overview_description: string
  application_period_title: string
  application_start: string
  application_end: string
  interview_period_title: string
  interview_start: string
  interview_end: string
  target_section_title: string
  target_section_description: string
  target_items: string
  cta_title: string
  cta_button_label: string
  apply_url: string
  created_at: string | null
  updated_at: string | null
}

type StaffRow = {
  id: number
  user_id: number | null
  name: string
  department: string
  role: string
  description: string
  profile_image: string
  github_url: string | null
  instagram_url: string | null
}

type RentalItemRow = {
  id: number
  name: string
  category: string
  description: string | null
  total_quantity: number
  available_quantity: number
  item_image: string | null
  max_rental_days: number
  status: string
  created_at: string
  updated_at: string
}

type RentalRow = {
  id: number
  rental_item_id: number
  user_id: string
  quantity: number
  start_date: string
  end_date: string
  purpose: string
  status: string
  rented_at: string
  returned_at: string | null
}

type ManagedUserRow = {
  id: number
  email: string
  name: string
  profile_image_url: string | null
  provider: string
  role: string
  created_at: string
  updated_at: string
}

type ActiveRenterByItemRow = {
  rental_item_id: number
  reserved_by_name: string | null
}

type RentalScheduleWithUserNameRow = {
  rental_id: number
  quantity: number
  start_date: string
  end_date: string
  purpose: string | null
  reserved_by_name: string | null
}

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

function getSupabase() {
  return getSupabaseBrowserClient()
}

function formatSupabaseErrorMessage(error: { message: string } | null, fallbackMessage: string) {
  const message = error?.message?.trim()

  if (!message) {
    return fallbackMessage
  }

  const normalizedMessage = message.toLowerCase()
  if (normalizedMessage.includes("permission denied") || normalizedMessage.includes("row-level security")) {
    return `${fallbackMessage} Supabase 테이블 권한 또는 RLS 정책을 확인해 주세요. Frontend/docs/supabase-rls.sql 기준으로 설정이 필요합니다.`
  }

  if (normalizedMessage.includes("bucket") && normalizedMessage.includes("not found")) {
    return `${fallbackMessage} Supabase Storage 버킷 \`images\`가 없거나 아직 생성되지 않았습니다.`
  }

  if (normalizedMessage.includes("storage") && normalizedMessage.includes("policy")) {
    return `${fallbackMessage} Supabase Storage 정책을 확인해 주세요. \`Frontend/supabase/migrations/20260320133200_frontend_storage.sql\` 또는 \`Frontend/docs/supabase-rls.sql\` 하단 예시가 필요합니다.`
  }

  return message
}

function throwIfError(error: { message: string } | null, fallbackMessage: string): asserts error is null {
  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, fallbackMessage))
  }
}

function isAccessControlErrorMessage(message: string | null | undefined) {
  const normalizedMessage = message?.toLowerCase().trim() ?? ""

  return (
    normalizedMessage.includes("permission denied") ||
    normalizedMessage.includes("row-level security") ||
    normalizedMessage.includes("supabase 테이블 권한") ||
    normalizedMessage.includes("rls 정책")
  )
}

function isMissingRpcFunctionMessage(message: string | null | undefined, functionName: string) {
  const normalizedMessage = message?.toLowerCase().trim() ?? ""
  const normalizedFunctionName = functionName.toLowerCase()

  if (!normalizedMessage.includes(normalizedFunctionName)) {
    return false
  }

  return (
    normalizedMessage.includes("does not exist") ||
    normalizedMessage.includes("schema cache") ||
    normalizedMessage.includes("could not find") ||
    normalizedMessage.includes("function")
  )
}

function splitLines(value: string | null | undefined) {
  if (!value) {
    return []
  }

  return value
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean)
}

function joinLines(values: string[]) {
  return values
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n")
}

function trimOrNull(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function uniqueNames(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map((value) => value?.trim()).filter(Boolean) as string[]))
}

function createRandomId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function createProjectId() {
  return `prj_${createRandomId().replace(/-/g, "")}`
}

const ACTIVITY_SELECT_QUERY =
  "id, activity_id, activity_type, description, activity_date, location, participant_count, participant_names, created_at, updated_at"

const LEGACY_ACTIVITY_SELECT_QUERY =
  "id, activity_id, description, activity_date, location, participant_count, participant_names, created_at, updated_at"

function normalizeActivityType(value: string | null | undefined): ActivityType {
  return value === "STUDY" ? "STUDY" : "MAIN"
}

function isMissingActivityTypeColumnError(error: { message: string } | null) {
  const normalizedMessage = error?.message?.toLowerCase().trim() ?? ""
  if (!normalizedMessage.includes("activity_type")) {
    return false
  }

  return (
    normalizedMessage.includes("does not exist") ||
    normalizedMessage.includes("schema cache") ||
    normalizedMessage.includes("could not find")
  )
}

function inferLegacyActivityType(row: IntroduceRow | LegacyIntroduceRow): ActivityType {
  const keywordSource = [row.activity_id, row.description, row.location, row.participant_names]
    .filter((value): value is string => Boolean(value))
    .join("\n")

  if (/study/i.test(keywordSource) || keywordSource.includes("스터디") || keywordSource.includes("모각코")) {
    return "STUDY"
  }

  return "MAIN"
}

function normalizeIntroduceRow(row: IntroduceRow | LegacyIntroduceRow): IntroduceRow {
  return {
    ...row,
    activity_type: "activity_type" in row ? row.activity_type : inferLegacyActivityType(row),
  }
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function isActiveRental(rental: RentalRow) {
  return rental.status === "RENTED" && rental.end_date >= todayKey()
}

function buildReservedQuantityByDate(rentals: RentalRow[]) {
  const reservedQuantityByDate = new Map<string, number>()

  rentals.filter(isActiveRental).forEach((rental) => {
    let cursor = new Date(`${rental.start_date}T00:00:00`)
    const end = new Date(`${rental.end_date}T00:00:00`)

    while (cursor <= end) {
      const key = cursor.toISOString().slice(0, 10)
      reservedQuantityByDate.set(key, (reservedQuantityByDate.get(key) ?? 0) + rental.quantity)
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)
    }
  })

  return reservedQuantityByDate
}

function getCurrentAvailableQuantity(item: RentalItemRow, rentals: RentalRow[]) {
  const reservedToday = rentals
    .filter(isActiveRental)
    .filter((rental) => rental.start_date <= todayKey() && rental.end_date >= todayKey())
    .reduce((sum, rental) => sum + rental.quantity, 0)

  return Math.max(item.total_quantity - reservedToday, 0)
}

function getMaxReservedQuantity(rentals: RentalRow[]) {
  const values = Array.from(buildReservedQuantityByDate(rentals).values())
  return values.length ? Math.max(...values) : 0
}

function mapActivity(row: IntroduceRow, imageRows: IntroduceActivityImageRow[]) {
  return {
    id: row.id,
    activityId: row.activity_id,
    activityType: normalizeActivityType(row.activity_type),
    description: row.description,
    activityDate: row.activity_date,
    location: row.location,
    participantNames: splitLines(row.participant_names),
    participantCount: row.participant_count,
    activityImages: imageRows.map((imageRow) => imageRow.image_url),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } satisfies ActivityItem
}

function mapProject(row: ProjectRow, images: ProjectImageRow[], tags: ProjectTagRow[], members: ProjectMemberRow[]) {
  return {
    projectId: row.project_id,
    title: row.title,
    summary: row.summary,
    description: row.description,
    thumbnailUrl: row.thumbnail_url,
    images: images.map((image) => image.image_url),
    tags: tags.map((tag) => tag.tag),
    teamName: row.team_name,
    members: members.map((member) => member.member_name),
    period:
      row.period_start || row.period_end
        ? {
            start: row.period_start,
            end: row.period_end,
          }
        : null,
    links:
      row.link_github || row.link_demo || row.link_notion
        ? {
            github: row.link_github,
            demo: row.link_demo,
            notion: row.link_notion,
          }
        : null,
    pinned: row.is_pinned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } satisfies ProjectItem
}

function mapClubContent(row: ClubContentRow) {
  return {
    introTitle: row.intro_title,
    introLead: row.intro_lead,
    introDescription: row.intro_description,
    heroBannerImageUrl: row.hero_banner_image_url,
    activitySectionTitle: row.activity_section_title,
    historySectionTitle: row.history_section_title,
    studyCaption: row.study_caption,
    studyTitle: row.study_title,
    learnTitle: row.learn_title,
    learnDescription: row.learn_description,
    growTitle: row.grow_title,
    growDescription: row.grow_description,
    shareTitle: row.share_title,
    shareDescription: row.share_description,
    studyImageUrl: row.study_image_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } satisfies ClubContent
}

function mapClubProgram(row: ClubProgramRow) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } satisfies ClubProgramItem
}

function mapRecruitContent(row: RecruitContentRow) {
  return {
    overviewTitle: row.overview_title,
    overviewDescription: row.overview_description,
    applicationPeriodTitle: row.application_period_title,
    applicationStart: row.application_start,
    applicationEnd: row.application_end,
    interviewPeriodTitle: row.interview_period_title,
    interviewStart: row.interview_start,
    interviewEnd: row.interview_end,
    targetSectionTitle: row.target_section_title,
    targetSectionDescription: row.target_section_description,
    targetItems: splitLines(row.target_items),
    ctaTitle: row.cta_title,
    ctaButtonLabel: row.cta_button_label,
    applyUrl: row.apply_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } satisfies RecruitContent
}

function mapStaff(row: StaffRow) {
  return {
    staffId: row.id,
    userId: row.user_id,
    name: row.name,
    department: row.department,
    role: row.role,
    description: row.description,
    profileImage: row.profile_image,
    githubUrl: row.github_url,
    instagramUrl: row.instagram_url,
  } satisfies StaffItem
}

function mapRentalItem(row: RentalItemRow, rentals: RentalRow[] | null, activeBorrowerNames: string[] = []) {
  const availableQuantity = rentals ? getCurrentAvailableQuantity(row, rentals) : Math.max(row.available_quantity, 0)

  return {
    itemId: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    totalQuantity: row.total_quantity,
    availableQuantity,
    activeBorrowerNames,
    itemImage: row.item_image,
    maxRentalDays: row.max_rental_days,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } satisfies RentalItem
}

function mapRentalRecord(row: RentalRow) {
  return {
    rentalId: row.id,
    itemId: row.rental_item_id,
    userId: row.user_id,
    quantity: row.quantity,
    startDate: row.start_date,
    endDate: row.end_date,
    purpose: row.purpose,
    status: row.status,
    rentedAt: row.rented_at,
    returnedAt: row.returned_at,
  } satisfies RentalRecord
}

function mapManagedUser(row: ManagedUserRow) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    profileImageUrl: row.profile_image_url,
    provider: row.provider,
    role: normalizeUserRole(row.role),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } satisfies ManagedUser
}

async function fetchActivityImageRows(introduceIds: number[]) {
  if (!introduceIds.length) {
    return [] as IntroduceActivityImageRow[]
  }

  const { data, error } = await getSupabase()
    .from("introduce_activity_image")
    .select("id, introduce_id, image_url, sort_order")
    .in("introduce_id", introduceIds)
    .order("introduce_id", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true })

  throwIfError(error, "활동 이미지를 불러오지 못했습니다.")
  return (data as IntroduceActivityImageRow[]) ?? []
}

async function fetchIntroduceRows(fallbackMessage: string) {
  const primaryResult = await getSupabase().from("introduce").select(ACTIVITY_SELECT_QUERY).order("created_at", { ascending: false })

  if (!primaryResult.error) {
    return (primaryResult.data as IntroduceRow[]) ?? []
  }

  if (!isMissingActivityTypeColumnError(primaryResult.error)) {
    throwIfError(primaryResult.error, fallbackMessage)
  }

  const legacyResult = await getSupabase()
    .from("introduce")
    .select(LEGACY_ACTIVITY_SELECT_QUERY)
    .order("created_at", { ascending: false })

  throwIfError(legacyResult.error, fallbackMessage)
  return ((legacyResult.data as LegacyIntroduceRow[]) ?? []).map(normalizeIntroduceRow)
}

async function insertIntroduceRow(payload: ActivityWritePayload, fallbackMessage: string) {
  const basePayload = {
    activity_id: payload.activityId.trim(),
    description: payload.description.trim(),
    activity_date: payload.activityDate,
    location: trimOrNull(payload.location),
    participant_names: joinLines(payload.participantNames),
    participant_count: payload.participantNames.length || payload.participantCount,
  }

  const primaryResult = await getSupabase()
    .from("introduce")
    .insert({
      ...basePayload,
      activity_type: payload.activityType,
    })
    .select(ACTIVITY_SELECT_QUERY)
    .single()

  if (!primaryResult.error) {
    return primaryResult.data as IntroduceRow
  }

  if (!isMissingActivityTypeColumnError(primaryResult.error)) {
    throwIfError(primaryResult.error, fallbackMessage)
  }

  const legacyResult = await getSupabase().from("introduce").insert(basePayload).select(LEGACY_ACTIVITY_SELECT_QUERY).single()

  throwIfError(legacyResult.error, fallbackMessage)
  return {
    ...(legacyResult.data as LegacyIntroduceRow),
    activity_type: payload.activityType,
  }
}

async function updateIntroduceRow(activityId: number, payload: ActivityWritePayload, fallbackMessage: string) {
  const basePayload = {
    activity_id: payload.activityId.trim(),
    description: payload.description.trim(),
    activity_date: payload.activityDate,
    location: trimOrNull(payload.location),
    participant_names: joinLines(payload.participantNames),
    participant_count: payload.participantNames.length || payload.participantCount,
  }

  const primaryResult = await getSupabase()
    .from("introduce")
    .update({
      ...basePayload,
      activity_type: payload.activityType,
    })
    .eq("id", activityId)
    .select(ACTIVITY_SELECT_QUERY)
    .single()

  if (!primaryResult.error) {
    return primaryResult.data as IntroduceRow
  }

  if (!isMissingActivityTypeColumnError(primaryResult.error)) {
    throwIfError(primaryResult.error, fallbackMessage)
  }

  const legacyResult = await getSupabase()
    .from("introduce")
    .update(basePayload)
    .eq("id", activityId)
    .select(LEGACY_ACTIVITY_SELECT_QUERY)
    .single()

  throwIfError(legacyResult.error, fallbackMessage)
  return {
    ...(legacyResult.data as LegacyIntroduceRow),
    activity_type: payload.activityType,
  }
}

async function fetchProjectRelations(projectIds: number[]) {
  if (!projectIds.length) {
    return {
      images: [] as ProjectImageRow[],
      members: [] as ProjectMemberRow[],
      tags: [] as ProjectTagRow[],
    }
  }

  const [imagesResult, tagsResult, membersResult] = await Promise.all([
    getSupabase().from("project_images").select("project_pk, image_url").in("project_pk", projectIds),
    getSupabase().from("project_tags").select("project_pk, tag").in("project_pk", projectIds),
    getSupabase().from("project_members").select("project_pk, member_name").in("project_pk", projectIds),
  ])

  throwIfError(imagesResult.error, "프로젝트 이미지를 불러오지 못했습니다.")
  throwIfError(tagsResult.error, "프로젝트 태그를 불러오지 못했습니다.")
  throwIfError(membersResult.error, "프로젝트 멤버 정보를 불러오지 못했습니다.")

  return {
    images: (imagesResult.data as ProjectImageRow[]) ?? [],
    members: (membersResult.data as ProjectMemberRow[]) ?? [],
    tags: (tagsResult.data as ProjectTagRow[]) ?? [],
  }
}

async function fetchRentalRowsByItemIds(itemIds: number[]) {
  if (!itemIds.length) {
    return [] as RentalRow[]
  }

  const { data, error } = await getSupabase()
    .from("rentals")
    .select("id, rental_item_id, user_id, quantity, start_date, end_date, purpose, status, rented_at, returned_at")
    .in("rental_item_id", itemIds)
    .eq("status", "RENTED")

  throwIfError(error, "대여 일정을 불러오지 못했습니다.")
  return (data as RentalRow[]) ?? []
}

async function fetchActiveRenterNamesByItemIds(itemIds: number[]) {
  if (!itemIds.length) {
    return new Map<number, string[]>()
  }

  const { data, error } = await getSupabase().rpc("get_active_renters_by_item_ids", {
    target_item_ids: itemIds,
  })

  throwIfError(error, "대여자 정보를 불러오지 못했습니다.")

  const namesByItem = new Map<number, string[]>()

  ;((data as ActiveRenterByItemRow[]) ?? []).forEach((row) => {
    const currentNames = namesByItem.get(row.rental_item_id) ?? []
    namesByItem.set(row.rental_item_id, uniqueNames([...currentNames, row.reserved_by_name]))
  })

  return namesByItem
}

async function upsertSingletonRow<T>(
  table: string,
  payload: Record<string, unknown>,
  selectQuery: string,
  fallbackMessage: string,
) {
  const { data: existingRow, error: existingError } = await getSupabase()
    .from(table)
    .select("id")
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle()

  throwIfError(existingError, fallbackMessage)

  if (existingRow?.id) {
    const { data, error } = await getSupabase().from(table).update(payload).eq("id", existingRow.id).select(selectQuery).single()
    throwIfError(error, fallbackMessage)
    return data as T
  }

  const { data, error } = await getSupabase().from(table).insert(payload).select(selectQuery).single()
  throwIfError(error, fallbackMessage)
  return data as T
}

export async function fetchActivities() {
  const compatibleRows = await fetchIntroduceRows("활동 데이터를 불러오지 못했습니다.")
  const compatibleImageRows = await fetchActivityImageRows(compatibleRows.map((row) => row.id))

  return compatibleRows.map((row) =>
    mapActivity(row, compatibleImageRows.filter((imageRow) => imageRow.introduce_id === row.id)),
  )
}

export async function fetchProjects() {
  const { data, error } = await getSupabase()
    .from("projects")
    .select(
      "id, project_id, title, summary, description, thumbnail_url, team_name, period_start, period_end, link_github, link_demo, link_notion, is_pinned, created_at, updated_at",
    )
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false })

  throwIfError(error, "프로젝트 데이터를 불러오지 못했습니다.")

  const rows = (data as ProjectRow[]) ?? []
  const relations = await fetchProjectRelations(rows.map((row) => row.id))

  return rows.map((row) =>
    mapProject(
      row,
      relations.images.filter((image) => image.project_pk === row.id),
      relations.tags.filter((tag) => tag.project_pk === row.id),
      relations.members.filter((member) => member.project_pk === row.id),
    ),
  )
}

export async function fetchClubContent() {
  const { data, error } = await getSupabase()
    .from("club_content")
    .select(
      "id, intro_title, intro_lead, intro_description, activity_section_title, history_section_title, study_caption, study_title, learn_title, learn_description, grow_title, grow_description, share_title, share_description, hero_banner_image_url, study_image_url, created_at, updated_at",
    )
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle()

  throwIfError(error, "동아리 소개 정보를 불러오지 못했습니다.")
  if (!data) {
    throw new Error("Supabase `club_content` 테이블에 메인 페이지 데이터가 없습니다.")
  }

  return mapClubContent(data as ClubContentRow)
}

export async function fetchClubPrograms() {
  const { data, error } = await getSupabase()
    .from("club_program")
    .select("id, title, description, sort_order, created_at, updated_at")
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true })

  throwIfError(error, "정규 활동 정보를 불러오지 못했습니다.")
  return ((data as ClubProgramRow[]) ?? []).map(mapClubProgram)
}

export async function fetchRecruitContent() {
  const { data, error } = await getSupabase()
    .from("club_recruit_content")
    .select(
      "id, overview_title, overview_description, application_period_title, application_start, application_end, interview_period_title, interview_start, interview_end, target_section_title, target_section_description, target_items, cta_title, cta_button_label, apply_url, created_at, updated_at",
    )
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle()

  throwIfError(error, "모집 페이지 정보를 불러오지 못했습니다.")
  if (!data) {
    throw new Error("Supabase `club_recruit_content` 테이블에 모집 페이지 데이터가 없습니다.")
  }

  return mapRecruitContent(data as RecruitContentRow)
}

export async function fetchStaff() {
  const { data, error } = await getSupabase()
    .from("introduce_staff")
    .select("id, user_id, name, department, role, description, profile_image, github_url, instagram_url")
    .order("id", { ascending: true })

  throwIfError(error, "운영진 정보를 불러오지 못했습니다.")
  return ((data as StaffRow[]) ?? []).map(mapStaff)
}

export async function fetchRentalItems() {
  const { data, error } = await getSupabase()
    .from("rental_items")
    .select("id, name, category, description, total_quantity, available_quantity, item_image, max_rental_days, status, created_at, updated_at")
    .order("created_at", { ascending: false })

  throwIfError(error, "대여 물품 정보를 불러오지 못했습니다.")

  const rows = (data as RentalItemRow[]) ?? []
  try {
    const rentals = await fetchRentalRowsByItemIds(rows.map((row) => row.id))
    let borrowerNamesByItem = new Map<number, string[]>()

    try {
      borrowerNamesByItem = await fetchActiveRenterNamesByItemIds(rows.map((row) => row.id))
    } catch (borrowerError) {
      const message = borrowerError instanceof Error ? borrowerError.message : null

      if (
        !isAccessControlErrorMessage(message) &&
        !isMissingRpcFunctionMessage(message, "get_active_renters_by_item_ids")
      ) {
        throw borrowerError
      }
    }

    return rows.map((row) =>
      mapRentalItem(
        row,
        rentals.filter((rental) => rental.rental_item_id === row.id),
        borrowerNamesByItem.get(row.id) ?? [],
      ),
    )
  } catch (error) {
    if (!isAccessControlErrorMessage(error instanceof Error ? error.message : null)) {
      throw error
    }

    // Guests may not have SELECT access to rentals; fall back to the synced item count.
    return rows.map((row) => mapRentalItem(row, null, []))
  }
}

export async function fetchManagedUsers(_token = getStoredAccessToken()) {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("users")
    .select("id, email, name, profile_image_url, provider, role, created_at, updated_at")
    .order("created_at", { ascending: false })

  throwIfError(error, "회원 목록을 불러오지 못했습니다.")
  return ((data as ManagedUserRow[]) ?? []).map(mapManagedUser)
}

export async function fetchMyRentalHistory(_token = getStoredAccessToken()) {
  const currentUser = await requireRentalUser()
  const { data, error } = await getSupabase()
    .from("rentals")
    .select("id, rental_item_id, user_id, quantity, start_date, end_date, purpose, status, rented_at, returned_at")
    .eq("user_id", String(currentUser.id))
    .order("rented_at", { ascending: false })

  throwIfError(error, "내 대여 내역을 불러오지 못했습니다.")

  const rentals = (data as RentalRow[]) ?? []
  const itemIds = Array.from(new Set(rentals.map((rental) => rental.rental_item_id)))
  const itemsResult = itemIds.length
    ? await getSupabase().from("rental_items").select("id, name, item_image").in("id", itemIds)
    : { data: [], error: null }

  throwIfError(itemsResult.error, "대여 물품 정보를 불러오지 못했습니다.")

  const itemById = new Map(
    (((itemsResult.data as Array<{ id: number; name: string; item_image: string | null }>) ?? [])).map((item) => [
      item.id,
      item,
    ]),
  )

  return rentals.map((rental) => {
    const item = itemById.get(rental.rental_item_id)
    const returned = rental.status === "RETURNED" || rental.end_date < todayKey()

    return {
      rentalId: rental.id,
      itemId: rental.rental_item_id,
      itemName: item?.name ?? "알 수 없는 물품",
      itemImage: item?.item_image ?? null,
      quantity: rental.quantity,
      rentalStatus: returned ? "RETURNED" : rental.status,
      startDate: rental.start_date,
      endDate: rental.end_date,
      purpose: rental.purpose,
      rentedAt: rental.rented_at,
      returnedAt: returned ? rental.returned_at ?? rental.end_date : rental.returned_at,
      returned,
    } satisfies UserRentalHistoryItem
  })
}

export async function fetchRentalSchedule(itemId: number) {
  await requireRentalUser()

  try {
    const { data, error } = await getSupabase().rpc("get_rental_schedule_with_user_names", {
      target_item_id: itemId,
    })

    throwIfError(error, "예약 일정을 불러오지 못했습니다.")

    return ((data as RentalScheduleWithUserNameRow[]) ?? []).map((rental) => ({
      rentalId: rental.rental_id,
      quantity: rental.quantity,
      startDate: rental.start_date,
      endDate: rental.end_date,
      purpose: rental.purpose,
      reservedByName: rental.reserved_by_name,
    }))
  } catch (error) {
    if (
      !isMissingRpcFunctionMessage(
        error instanceof Error ? error.message : null,
        "get_rental_schedule_with_user_names",
      )
    ) {
      throw error
    }
  }

  const { data, error } = await getSupabase()
    .from("rentals")
    .select("id, rental_item_id, user_id, quantity, start_date, end_date, purpose, status, rented_at, returned_at")
    .eq("rental_item_id", itemId)
    .eq("status", "RENTED")
    .order("start_date", { ascending: true })
    .order("rented_at", { ascending: true })

  throwIfError(error, "예약 일정을 불러오지 못했습니다.")

  const rentals = ((data as RentalRow[]) ?? []).filter(isActiveRental)
  return rentals.map((rental) => ({
    rentalId: rental.id,
    quantity: rental.quantity,
    startDate: rental.start_date,
    endDate: rental.end_date,
    purpose: rental.purpose,
    reservedByName: null,
  }))
}

export async function createActivity(payload: ActivityWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const compatibleRow = await insertIntroduceRow(payload, "활동을 저장하지 못했습니다.")

  if (payload.activityImages.length) {
    const { error: imageError } = await getSupabase().from("introduce_activity_image").insert(
      payload.activityImages.map((imageUrl, index) => ({
        introduce_id: compatibleRow.id,
        image_url: imageUrl,
        sort_order: index,
      })),
    )
    throwIfError(imageError, "활동 이미지를 저장하지 못했습니다.")
  }

  return mapActivity(compatibleRow, await fetchActivityImageRows([compatibleRow.id]))
}

export async function uploadImageFiles(files: File[], _token = getStoredAccessToken()) {
  await requireAdminUser()
  const bucket = getSupabaseStorageBucket()

  const optimizedFiles = await compressImagesForUpload(files)
  const uploadedPaths: string[] = []
  const dateSegment = todayKey()

  for (const file of optimizedFiles) {
    const extension = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")) : ".png"
    const objectPath = `images/${dateSegment}/${createRandomId()}${extension}`
    const { error } = await getSupabase().storage.from(bucket).upload(objectPath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: true,
    })

    throwIfError(error, "이미지를 업로드하지 못했습니다.")
    uploadedPaths.push(`/storage/v1/object/public/${bucket}/${objectPath}`)
  }

  return uploadedPaths
}

export async function updateActivity(activityId: number, payload: ActivityWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const compatibleRow = await updateIntroduceRow(activityId, payload, "활동을 수정하지 못했습니다.")

  const { error: compatibleDeleteImageError } = await getSupabase().from("introduce_activity_image").delete().eq("introduce_id", activityId)
  throwIfError(compatibleDeleteImageError, "기존 활동 이미지를 정리하지 못했습니다.")

  if (payload.activityImages.length) {
    const { error: compatibleInsertImageError } = await getSupabase().from("introduce_activity_image").insert(
      payload.activityImages.map((imageUrl, index) => ({
        introduce_id: activityId,
        image_url: imageUrl,
        sort_order: index,
      })),
    )
    throwIfError(compatibleInsertImageError, "활동 이미지를 저장하지 못했습니다.")
  }

  return mapActivity(compatibleRow, await fetchActivityImageRows([activityId]))
}

export async function deleteActivity(activityId: number, _token = getStoredAccessToken()) {
  await requireAdminUser()

  const { error: deleteImageError } = await getSupabase().from("introduce_activity_image").delete().eq("introduce_id", activityId)
  throwIfError(deleteImageError, "활동 이미지를 정리하지 못했습니다.")

  const { error } = await getSupabase().from("introduce").delete().eq("id", activityId)
  throwIfError(error, "활동을 삭제하지 못했습니다.")
}

export async function createProject(payload: ProjectWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const projectId = createProjectId()
  const { data, error } = await getSupabase()
    .from("projects")
    .insert({
      project_id: projectId,
      title: payload.title.trim(),
      summary: payload.summary.trim(),
      description: payload.description.trim(),
      thumbnail_url: payload.thumbnailUrl.trim(),
      team_name: trimOrNull(payload.teamName),
      period_start: payload.period?.start ?? null,
      period_end: payload.period?.end ?? null,
      link_github: trimOrNull(payload.links?.github),
      link_demo: trimOrNull(payload.links?.demo),
      link_notion: trimOrNull(payload.links?.notion),
      is_pinned: payload.isPinned,
    })
    .select("id, project_id")
    .single()

  throwIfError(error, "프로젝트를 저장하지 못했습니다.")

  const row = data as Pick<ProjectRow, "id" | "project_id">
  const [imagesResult, tagsResult, membersResult] = await Promise.all([
    payload.images.length
      ? getSupabase().from("project_images").insert(payload.images.map((imageUrl) => ({ project_pk: row.id, image_url: imageUrl })))
      : Promise.resolve({ error: null }),
    payload.tags.length
      ? getSupabase().from("project_tags").insert(payload.tags.map((tag) => ({ project_pk: row.id, tag })))
      : Promise.resolve({ error: null }),
    payload.members.length
      ? getSupabase().from("project_members").insert(payload.members.map((memberName) => ({ project_pk: row.id, member_name: memberName })))
      : Promise.resolve({ error: null }),
  ])

  throwIfError(imagesResult.error, "프로젝트 이미지를 저장하지 못했습니다.")
  throwIfError(tagsResult.error, "프로젝트 태그를 저장하지 못했습니다.")
  throwIfError(membersResult.error, "프로젝트 멤버 정보를 저장하지 못했습니다.")

  return { projectId: row.project_id } satisfies ProjectMutationResult
}

export async function updateProject(payload: ProjectWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()

  if (!payload.projectId) {
    throw new Error("수정할 프로젝트 ID가 필요합니다.")
  }

  const { data: project, error: projectError } = await getSupabase()
    .from("projects")
    .select("id, project_id")
    .eq("project_id", payload.projectId)
    .single()

  throwIfError(projectError, "프로젝트를 찾을 수 없습니다.")

  const row = project as Pick<ProjectRow, "id" | "project_id">
  const { error: updateError } = await getSupabase()
    .from("projects")
    .update({
      title: payload.title.trim(),
      summary: payload.summary.trim(),
      description: payload.description.trim(),
      thumbnail_url: payload.thumbnailUrl.trim(),
      team_name: trimOrNull(payload.teamName),
      period_start: payload.period?.start ?? null,
      period_end: payload.period?.end ?? null,
      link_github: trimOrNull(payload.links?.github),
      link_demo: trimOrNull(payload.links?.demo),
      link_notion: trimOrNull(payload.links?.notion),
      is_pinned: payload.isPinned,
    })
    .eq("id", row.id)

  throwIfError(updateError, "프로젝트를 수정하지 못했습니다.")

  const [deleteImagesResult, deleteTagsResult, deleteMembersResult] = await Promise.all([
    getSupabase().from("project_images").delete().eq("project_pk", row.id),
    getSupabase().from("project_tags").delete().eq("project_pk", row.id),
    getSupabase().from("project_members").delete().eq("project_pk", row.id),
  ])

  throwIfError(deleteImagesResult.error, "기존 프로젝트 이미지를 정리하지 못했습니다.")
  throwIfError(deleteTagsResult.error, "기존 프로젝트 태그를 정리하지 못했습니다.")
  throwIfError(deleteMembersResult.error, "기존 프로젝트 멤버 정보를 정리하지 못했습니다.")

  const [imagesResult, tagsResult, membersResult] = await Promise.all([
    payload.images.length
      ? getSupabase().from("project_images").insert(payload.images.map((imageUrl) => ({ project_pk: row.id, image_url: imageUrl })))
      : Promise.resolve({ error: null }),
    payload.tags.length
      ? getSupabase().from("project_tags").insert(payload.tags.map((tag) => ({ project_pk: row.id, tag })))
      : Promise.resolve({ error: null }),
    payload.members.length
      ? getSupabase().from("project_members").insert(payload.members.map((memberName) => ({ project_pk: row.id, member_name: memberName })))
      : Promise.resolve({ error: null }),
  ])

  throwIfError(imagesResult.error, "프로젝트 이미지를 저장하지 못했습니다.")
  throwIfError(tagsResult.error, "프로젝트 태그를 저장하지 못했습니다.")
  throwIfError(membersResult.error, "프로젝트 멤버 정보를 저장하지 못했습니다.")

  return { projectId: row.project_id } satisfies ProjectMutationResult
}

export async function deleteProject(projectId: string, _token = getStoredAccessToken()) {
  await requireAdminUser()

  const { data: project, error: projectError } = await getSupabase()
    .from("projects")
    .select("id, project_id")
    .eq("project_id", projectId)
    .single()

  throwIfError(projectError, "프로젝트를 찾을 수 없습니다.")

  const row = project as Pick<ProjectRow, "id" | "project_id">
  const [deleteImagesResult, deleteTagsResult, deleteMembersResult] = await Promise.all([
    getSupabase().from("project_images").delete().eq("project_pk", row.id),
    getSupabase().from("project_tags").delete().eq("project_pk", row.id),
    getSupabase().from("project_members").delete().eq("project_pk", row.id),
  ])

  throwIfError(deleteImagesResult.error, "프로젝트 이미지를 정리하지 못했습니다.")
  throwIfError(deleteTagsResult.error, "프로젝트 태그를 정리하지 못했습니다.")
  throwIfError(deleteMembersResult.error, "프로젝트 멤버 정보를 정리하지 못했습니다.")

  const { error } = await getSupabase().from("projects").delete().eq("id", row.id)
  throwIfError(error, "프로젝트를 삭제하지 못했습니다.")
}

export async function updateClubContent(payload: ClubContentWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const data = await upsertSingletonRow<ClubContentRow>(
    "club_content",
    {
      intro_title: payload.introTitle.trim(),
      intro_lead: payload.introLead.trim(),
      intro_description: payload.introDescription.trim(),
      activity_section_title: payload.activitySectionTitle.trim(),
      history_section_title: payload.historySectionTitle.trim(),
      study_caption: payload.studyCaption.trim(),
      study_title: payload.studyTitle.trim(),
      learn_title: payload.learnTitle.trim(),
      learn_description: payload.learnDescription.trim(),
      grow_title: payload.growTitle.trim(),
      grow_description: payload.growDescription.trim(),
      share_title: payload.shareTitle.trim(),
      share_description: payload.shareDescription.trim(),
      hero_banner_image_url: payload.heroBannerImageUrl,
      study_image_url: payload.studyImageUrl,
    },
    "id, intro_title, intro_lead, intro_description, activity_section_title, history_section_title, study_caption, study_title, learn_title, learn_description, grow_title, grow_description, share_title, share_description, hero_banner_image_url, study_image_url, created_at, updated_at",
    "동아리 소개를 저장하지 못했습니다.",
  )

  return mapClubContent(data)
}

export async function createRental(payload: RentalCreatePayload, _token = getStoredAccessToken()) {
  await requireRentalUser()
  const today = todayKey()

  if (!payload.startDate || !payload.endDate) {
    throw new Error("대여 기간을 선택해 주세요.")
  }
  if (payload.startDate < today) {
    throw new Error("오늘 이후 기간만 선택할 수 있습니다.")
  }
  if (payload.endDate < payload.startDate) {
    throw new Error("반납일은 대여 시작일 이후여야 합니다.")
  }
  if (!payload.purpose.trim()) {
    throw new Error("대여 사유를 입력해 주세요.")
  }

  const quantity = Number(payload.quantity || 1)
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("대여 수량은 1개 이상이어야 합니다.")
  }

  // create_rental locks the item, checks per-day stock, and inserts in one transaction.
  const { data, error } = await getSupabase().rpc("create_rental", {
    p_item_id: payload.itemId,
    p_quantity: quantity,
    p_start_date: payload.startDate,
    p_end_date: payload.endDate,
    p_purpose: payload.purpose.trim(),
  })

  throwIfError(error, "대여 신청 중 오류가 발생했습니다.")
  return mapRentalRecord(data as RentalRow)
}

export async function returnRental(rentalId: number, _token = getStoredAccessToken()) {
  await requireRentalUser()
  // return_rental checks ownership, updates the status, and syncs the item count in one transaction.
  const { data, error } = await getSupabase().rpc("return_rental", { p_rental_id: rentalId })

  throwIfError(error, "반납 처리 중 오류가 발생했습니다.")
  return mapRentalRecord(data as RentalRow)
}

export async function createRentalItem(payload: RentalItemCreatePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()

  if (!payload.name.trim()) {
    throw new Error("물품명은 필수입니다.")
  }
  if (!payload.category.trim()) {
    throw new Error("분류는 필수입니다.")
  }
  if (!Number.isFinite(payload.totalQuantity) || payload.totalQuantity < 0) {
    throw new Error("총 수량은 0 이상이어야 합니다.")
  }
  if (!Number.isFinite(payload.maxRentalDays) || payload.maxRentalDays <= 0) {
    throw new Error("최대 대여 기간은 1일 이상이어야 합니다.")
  }

  const { data, error } = await getSupabase()
    .from("rental_items")
    .insert({
      name: payload.name.trim(),
      category: payload.category.trim(),
      description: trimOrNull(payload.description),
      item_image: trimOrNull(payload.itemImage),
      total_quantity: payload.totalQuantity,
      available_quantity: payload.totalQuantity,
      max_rental_days: payload.maxRentalDays,
      status: "AVAILABLE",
    })
    .select("id, name, category, description, total_quantity, available_quantity, item_image, max_rental_days, status, created_at, updated_at")
    .single()

  throwIfError(error, "대여 물품을 저장하지 못했습니다.")
  return mapRentalItem(data as RentalItemRow, [])
}

export async function updateRentalItem(itemId: number, payload: RentalItemUpdatePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()

  const { error: itemError } = await getSupabase()
    .from("rental_items")
    .select("id")
    .eq("id", itemId)
    .single()

  throwIfError(itemError, "대여 물품을 찾을 수 없습니다.")

  const activeRentals = await fetchRentalRowsByItemIds([itemId])
  const maxReservedQuantity = getMaxReservedQuantity(activeRentals)
  if (payload.totalQuantity < maxReservedQuantity) {
    throw new Error(`이미 예약된 일정 수량(${maxReservedQuantity})보다 총 수량을 줄일 수 없습니다.`)
  }

  const reservedToday = activeRentals
    .filter((rental) => rental.start_date <= todayKey() && rental.end_date >= todayKey())
    .reduce((sum, rental) => sum + rental.quantity, 0)
  const nextAvailableQuantity = Math.max(payload.totalQuantity - reservedToday, 0)

  const { data, error } = await getSupabase()
    .from("rental_items")
    .update({
      name: payload.name.trim(),
      category: payload.category.trim(),
      description: trimOrNull(payload.description),
      item_image: trimOrNull(payload.itemImage),
      total_quantity: payload.totalQuantity,
      available_quantity: nextAvailableQuantity,
      max_rental_days: payload.maxRentalDays,
      status: payload.status,
    })
    .eq("id", itemId)
    .select("id, name, category, description, total_quantity, available_quantity, item_image, max_rental_days, status, created_at, updated_at")
    .single()

  throwIfError(error, "대여 물품을 수정하지 못했습니다.")
  return mapRentalItem(data as RentalItemRow, activeRentals)
}

export async function deleteRentalItem(itemId: number, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const rentals = await fetchRentalRowsByItemIds([itemId])

  if (rentals.some(isActiveRental)) {
    throw new Error("예약 또는 대여중인 기록이 있어 삭제할 수 없습니다.")
  }

  const { error } = await getSupabase().from("rental_items").delete().eq("id", itemId)
  throwIfError(error, "물품 삭제 중 오류가 발생했습니다.")
}

export async function updateManagedUserRole(userId: number, role: NormalizedUserRole, _token = getStoredAccessToken()) {
  const currentUser = await requireAdminUser()

  if (currentUser.id === userId) {
    throw new Error("본인 권한은 이 페이지에서 변경할 수 없습니다.")
  }

  const { data, error } = await getSupabase()
    .from("users")
    .update({ role })
    .eq("id", userId)
    .select("id, email, name, profile_image_url, provider, role, created_at, updated_at")
    .single()

  throwIfError(error, "권한을 변경하지 못했습니다.")
  return mapManagedUser(data as ManagedUserRow)
}

export async function deleteManagedUser(userId: number, _token = getStoredAccessToken()) {
  const currentUser = await requireAdminUser()

  if (currentUser.id === userId) {
    throw new Error("본인 계정은 이 페이지에서 삭제할 수 없습니다.")
  }

  const { error } = await getSupabase().from("users").delete().eq("id", userId)
  throwIfError(error, "회원을 삭제하지 못했습니다.")
}

export async function createClubProgram(payload: ClubProgramWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("club_program")
    .insert({
      title: payload.title.trim(),
      description: payload.description.trim(),
      sort_order: payload.sortOrder,
    })
    .select("id, title, description, sort_order, created_at, updated_at")
    .single()

  throwIfError(error, "정규 활동을 저장하지 못했습니다.")
  return mapClubProgram(data as ClubProgramRow)
}

export async function updateRecruitContent(payload: RecruitContentWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const data = await upsertSingletonRow<RecruitContentRow>(
    "club_recruit_content",
    {
      overview_title: payload.overviewTitle.trim(),
      overview_description: payload.overviewDescription.trim(),
      application_period_title: payload.applicationPeriodTitle.trim(),
      application_start: payload.applicationStart.trim(),
      application_end: payload.applicationEnd.trim(),
      interview_period_title: payload.interviewPeriodTitle.trim(),
      interview_start: payload.interviewStart.trim(),
      interview_end: payload.interviewEnd.trim(),
      target_section_title: payload.targetSectionTitle.trim(),
      target_section_description: payload.targetSectionDescription.trim(),
      target_items: joinLines(payload.targetItems),
      cta_title: payload.ctaTitle.trim(),
      cta_button_label: payload.ctaButtonLabel.trim(),
      apply_url: payload.applyUrl.trim(),
    },
    "id, overview_title, overview_description, application_period_title, application_start, application_end, interview_period_title, interview_start, interview_end, target_section_title, target_section_description, target_items, cta_title, cta_button_label, apply_url, created_at, updated_at",
    "모집 페이지를 저장하지 못했습니다.",
  )

  return mapRecruitContent(data)
}

export async function updateClubProgram(programId: number, payload: ClubProgramWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("club_program")
    .update({
      title: payload.title.trim(),
      description: payload.description.trim(),
      sort_order: payload.sortOrder,
    })
    .eq("id", programId)
    .select("id, title, description, sort_order, created_at, updated_at")
    .single()

  throwIfError(error, "정규 활동을 수정하지 못했습니다.")
  return mapClubProgram(data as ClubProgramRow)
}

export async function deleteClubProgram(programId: number, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const { error } = await getSupabase().from("club_program").delete().eq("id", programId)
  throwIfError(error, "정규 활동을 삭제하지 못했습니다.")
}

export async function createStaff(payload: StaffWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("introduce_staff")
    .insert({
      name: payload.name.trim(),
      department: payload.department.trim(),
      role: payload.role.trim(),
      description: payload.description.trim(),
      profile_image: payload.profileImage.trim(),
      github_url: trimOrNull(payload.githubUrl),
      instagram_url: trimOrNull(payload.instagramUrl),
    })
    .select("id, user_id, name, department, role, description, profile_image, github_url, instagram_url")
    .single()

  throwIfError(error, "운영진을 저장하지 못했습니다.")
  return mapStaff(data as StaffRow)
}

export async function updateStaff(staffId: number, payload: StaffWritePayload, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("introduce_staff")
    .update({
      name: payload.name.trim(),
      department: payload.department.trim(),
      role: payload.role.trim(),
      description: payload.description.trim(),
      profile_image: payload.profileImage.trim(),
      github_url: trimOrNull(payload.githubUrl),
      instagram_url: trimOrNull(payload.instagramUrl),
    })
    .eq("id", staffId)
    .select("id, user_id, name, department, role, description, profile_image, github_url, instagram_url")
    .single()

  throwIfError(error, "운영진을 수정하지 못했습니다.")
  return mapStaff(data as StaffRow)
}

export async function deleteStaff(staffId: number, _token = getStoredAccessToken()) {
  await requireAdminUser()
  const { error } = await getSupabase().from("introduce_staff").delete().eq("id", staffId)
  throwIfError(error, "운영진 삭제 중 오류가 발생했습니다.")
}

export type LoungeWallPost = {
  id: number
  content: string
  authorName: string | null
  isAnonymous: boolean
  isMine: boolean
  createdAt: string
}

// Suggestions only: admins may type any category (빙고, 챌린지 등 학기별 행사).
export const ACTIVITY_APPLICATION_CATEGORY_SUGGESTIONS = ["MT", "활동 연장", "개총·종총", "운영진 모집", "봉사활동"]

export const SEMESTER_PATTERN = /^\d{4}-[12]$/

// KST: Mar–Aug → YYYY-1, Sep–Dec → YYYY-2, Jan–Feb → (YYYY-1)-2. Same rule as the semester backfill migration.
export function getCurrentSemester(now = new Date()) {
  const [year, month] = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }).split("-").map(Number)
  if (month >= 3 && month <= 8) return `${year}-1`
  return month >= 9 ? `${year}-2` : `${year - 1}-2`
}

export type ApplicationQuestionType = "single" | "multi" | "short" | "long"

export const APPLICATION_QUESTION_TYPE_LABELS: Record<ApplicationQuestionType, string> = {
  single: "하나 고르기",
  multi: "여러 개 고르기",
  short: "짧은 답",
  long: "긴 답",
}

// Same shape the DB check is_valid_application_questions enforces.
export type ApplicationQuestion = {
  id: string
  type: ApplicationQuestionType
  label: string
  required: boolean
  options: string[]
}

export type ApplicationAnswers = Record<string, string | string[]>

export type ActivityApplication = {
  id: number
  semester: string
  category: string
  title: string
  description: string
  memoGuide: string
  deadline: string | null
  questions: ApplicationQuestion[]
  paymentRequired: boolean
  paymentAccount: string
  paymentAmount: number | null
  createdAt: string
}

export type ActivityApplicationResponse = {
  id: number
  applicationId: number
  userId: number
  userName: string
  userEmail: string
  studentId: string
  attending: boolean
  memo: string
  answers: ApplicationAnswers
  paymentConfirmed: boolean
  createdAt: string
  updatedAt: string
}

export type ActivityApplicationWritePayload = Omit<ActivityApplication, "id" | "createdAt">

type LoungeWallPostRow = {
  id: number
  content: string
  author_name: string | null
  is_anonymous: boolean
  is_mine: boolean
  created_at: string
}

type ActivityApplicationRow = {
  id: number
  semester: string
  category: string
  title: string
  description: string
  memo_guide: string
  deadline: string | null
  questions: ApplicationQuestion[] | null
  payment_required: boolean
  payment_account: string
  payment_amount: number | null
  created_at: string
}

type ActivityApplicationResponseRow = {
  id: number
  application_id: number
  user_id: number
  student_id: string | null
  attending: boolean
  memo: string
  answers: ApplicationAnswers | null
  payment_confirmed: boolean
  created_at: string
  updated_at: string
  users: { name: string; email: string } | null
}

function mapActivityApplicationResponse(row: ActivityApplicationResponseRow): ActivityApplicationResponse {
  return {
    id: row.id,
    applicationId: row.application_id,
    userId: row.user_id,
    userName: row.users?.name ?? "",
    userEmail: row.users?.email ?? "",
    studentId: row.student_id ?? "",
    attending: row.attending,
    memo: row.memo,
    answers: row.answers ?? {},
    paymentConfirmed: row.payment_confirmed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const ACTIVITY_RESPONSE_COLUMNS = "id, application_id, user_id, student_id, attending, memo, answers, payment_confirmed, created_at, updated_at, users(name, email)"

export async function fetchLoungeWallPosts() {
  // RPC hides the author of anonymous posts; the table itself is not readable.
  const { data, error } = await getSupabase().rpc("list_lounge_wall_posts")
  throwIfError(error, "담벼락 글을 불러오지 못했습니다.")

  return ((data as LoungeWallPostRow[]) ?? []).map(
    (row): LoungeWallPost => ({
      id: row.id,
      content: row.content,
      authorName: row.author_name,
      isAnonymous: row.is_anonymous,
      isMine: row.is_mine,
      createdAt: row.created_at,
    }),
  )
}

export async function createLoungeWallPost(content: string, isAnonymous: boolean) {
  if (!content.trim()) {
    throw new Error("내용을 입력해 주세요.")
  }

  const { error } = await getSupabase()
    .from("lounge_wall_posts")
    .insert({ content: content.trim(), is_anonymous: isAnonymous })
  throwIfError(error, "글 등록 중 오류가 발생했습니다.")
}

export async function deleteLoungeWallPost(postId: number) {
  const { error } = await getSupabase().rpc("delete_lounge_wall_post", { p_post_id: postId })
  throwIfError(error, "글 삭제 중 오류가 발생했습니다.")
}

export async function fetchActivityApplications() {
  const { data, error } = await getSupabase()
    .from("activity_applications")
    .select("id, semester, category, title, description, memo_guide, deadline, questions, payment_required, payment_account, payment_amount, created_at")
    .order("created_at", { ascending: false })
  throwIfError(error, "활동신청 목록을 불러오지 못했습니다.")

  return ((data as ActivityApplicationRow[]) ?? []).map(
    (row): ActivityApplication => ({
      id: row.id,
      semester: row.semester,
      category: row.category,
      title: row.title,
      description: row.description,
      memoGuide: row.memo_guide,
      deadline: row.deadline,
      questions: row.questions ?? [],
      paymentRequired: row.payment_required,
      paymentAccount: row.payment_account,
      paymentAmount: row.payment_amount,
      createdAt: row.created_at,
    }),
  )
}

// Ids are assigned here; questions are fixed once answers exist, so they never need renumbering.
function normalizeApplicationQuestions(questions: ApplicationQuestion[]) {
  return questions.map((question, index): ApplicationQuestion => {
    const isChoice = question.type === "single" || question.type === "multi"
    const options = isChoice ? Array.from(new Set(question.options.map((option) => option.trim()).filter(Boolean))) : []
    if (!question.label.trim()) {
      throw new Error(`${index + 1}번 질문 내용을 입력해 주세요.`)
    }
    if (isChoice && !options.length) {
      throw new Error(`${index + 1}번 질문의 선택지를 한 개 이상 입력해 주세요.`)
    }
    return { id: `q${index + 1}`, type: question.type, label: question.label.trim(), required: question.required, options }
  })
}

function toPaymentColumns(payload: Pick<ActivityApplication, "paymentRequired" | "paymentAccount" | "paymentAmount">) {
  if (payload.paymentRequired && !payload.paymentAccount.trim()) {
    throw new Error("입금받을 계좌를 입력해 주세요.")
  }
  if (payload.paymentAmount !== null && !(Number.isInteger(payload.paymentAmount) && payload.paymentAmount >= 0)) {
    throw new Error("금액은 0 이상의 숫자로 입력해 주세요.")
  }
  return {
    payment_required: payload.paymentRequired,
    payment_account: payload.paymentRequired ? payload.paymentAccount.trim() : "",
    payment_amount: payload.paymentRequired ? payload.paymentAmount : null,
  }
}

export async function createActivityApplication(payload: ActivityApplicationWritePayload) {
  await requireAdminUser()
  if (!payload.title.trim()) {
    throw new Error("제목을 입력해 주세요.")
  }
  if (!payload.category.trim()) {
    throw new Error("분류를 입력해 주세요.")
  }
  if (!SEMESTER_PATTERN.test(payload.semester)) {
    throw new Error("학기는 2027-1 형식으로 입력해 주세요.")
  }
  const questions = normalizeApplicationQuestions(payload.questions)

  const { error } = await getSupabase().from("activity_applications").insert({
    semester: payload.semester,
    category: payload.category.trim(),
    title: payload.title.trim(),
    description: payload.description.trim(),
    memo_guide: payload.memoGuide.trim(),
    deadline: payload.deadline || null,
    questions,
    ...toPaymentColumns(payload),
  })
  throwIfError(error, "활동신청 등록 중 오류가 발생했습니다.")
}

export async function deleteActivityApplication(applicationId: number) {
  await requireAdminUser()
  const { error } = await getSupabase().from("activity_applications").delete().eq("id", applicationId)
  throwIfError(error, "활동신청 삭제 중 오류가 발생했습니다.")
}

export async function fetchMyActivityApplicationResponses() {
  const currentUser = await requireRentalUser()
  // Admins can read every response, so filter to the caller explicitly.
  const { data, error } = await getSupabase()
    .from("activity_application_responses")
    .select(ACTIVITY_RESPONSE_COLUMNS)
    .eq("user_id", currentUser.id)
  throwIfError(error, "내 신청 내역을 불러오지 못했습니다.")

  return ((data as unknown as ActivityApplicationResponseRow[]) ?? []).map(mapActivityApplicationResponse)
}

export const STUDENT_ID_PATTERN = /^20[0-9]{6}$/

export async function submitActivityApplicationResponse(
  applicationId: number,
  studentId: string,
  attending: boolean,
  memo: string,
  answers: ApplicationAnswers,
) {
  await requireRentalUser()
  if (!STUDENT_ID_PATTERN.test(studentId)) {
    throw new Error("학번은 20으로 시작하는 8자리로 입력해 주세요. (예: 20261234)")
  }
  // One response per member per application: resubmitting overwrites the previous answer.
  // The DB trigger validates answers against the application's questions.
  const { error } = await getSupabase()
    .from("activity_application_responses")
    .upsert(
      { application_id: applicationId, student_id: studentId, attending, memo: memo.trim(), answers: attending ? answers : {} },
      { onConflict: "application_id,user_id" },
    )
  throwIfError(error, "신청 저장 중 오류가 발생했습니다. 마감된 신청인지 확인해 주세요.")
}

export async function deleteActivityApplicationResponse(responseId: number) {
  const { error } = await getSupabase().from("activity_application_responses").delete().eq("id", responseId)
  throwIfError(error, "신청 삭제 중 오류가 발생했습니다.")
}

export async function fetchAllActivityApplicationResponses() {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("activity_application_responses")
    .select(ACTIVITY_RESPONSE_COLUMNS)
    .order("created_at", { ascending: true })
  throwIfError(error, "신청 내역을 불러오지 못했습니다.")

  return ((data as unknown as ActivityApplicationResponseRow[]) ?? []).map(mapActivityApplicationResponse)
}

export type ClubMember = { id: number; name: string; department: string; entryYear: string }

export async function fetchClubMembers(semester: string) {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("club_members")
    .select("id, name, department, entry_year")
    .eq("semester", semester)
    .order("name", { ascending: true })
  throwIfError(error, "회원 명단을 불러오지 못했습니다.")

  return ((data as { id: number; name: string; department: string; entry_year: string }[]) ?? []).map(
    (row): ClubMember => ({ id: row.id, name: row.name, department: row.department, entryYear: row.entry_year }),
  )
}

// Only 이름, 학과, 학번 are sent (the RPC stores an HMAC of 학번); the roster file never leaves the browser.
export async function replaceClubMembers(semester: string, members: { name: string; department: string; studentId: string }[]) {
  await requireAdminUser()
  if (!SEMESTER_PATTERN.test(semester)) {
    throw new Error("학기는 2027-1 형식으로 입력해 주세요.")
  }
  const payload = members.map(({ name, department, studentId }) => ({ name, department, studentId }))
  const { data, error } = await getSupabase().rpc("replace_club_members", { p_semester: semester, p_members: payload })
  throwIfError(error, "회원 명단 저장 중 오류가 발생했습니다.")
  return data as number
}

export async function deleteClubMembers(semester: string) {
  await requireAdminUser()
  const { error } = await getSupabase().from("club_members").delete().eq("semester", semester)
  throwIfError(error, "회원 명단 삭제 중 오류가 발생했습니다.")
}

export type UniqueClubMember = { name: string; department: string; entryYear: string }

// Everyone who has appeared on any semester roster, deduplicated by full 학번 (HMAC) on the server.
export async function fetchUniqueClubMembers() {
  await requireAdminUser()
  const { data, error } = await getSupabase().rpc("list_unique_club_members")
  throwIfError(error, "누적 회원 명단을 불러오지 못했습니다.")
  return (data as UniqueClubMember[]) ?? []
}

// Same "24 홍길동" form the activity participant list already uses.
export const formatClubMemberLabel = (member: { entryYear: string; name: string }) => `${member.entryYear} ${member.name}`

export type ActivityApplicationTemplate = Pick<
  ActivityApplication,
  "category" | "description" | "memoGuide" | "questions" | "paymentRequired" | "paymentAccount" | "paymentAmount"
> & { id: number; name: string }

export async function fetchActivityApplicationTemplates() {
  await requireAdminUser()
  const { data, error } = await getSupabase()
    .from("activity_application_templates")
    .select("id, name, category, description, memo_guide, questions, payment_required, payment_account, payment_amount")
    .order("name", { ascending: true })
  throwIfError(error, "템플릿을 불러오지 못했습니다.")

  return (
    (data as (Pick<ActivityApplicationRow, "category" | "description" | "memo_guide" | "questions" | "payment_required" | "payment_account" | "payment_amount"> & {
      id: number
      name: string
    })[]) ?? []
  ).map(
    (row): ActivityApplicationTemplate => ({
      id: row.id,
      name: row.name,
      category: row.category,
      description: row.description,
      memoGuide: row.memo_guide,
      questions: row.questions ?? [],
      paymentRequired: row.payment_required,
      paymentAccount: row.payment_account,
      paymentAmount: row.payment_amount,
    }),
  )
}

// Saving under an existing name overwrites that template (this is how templates are edited).
export async function saveActivityApplicationTemplate(name: string, payload: Omit<ActivityApplicationTemplate, "id" | "name">) {
  await requireAdminUser()
  if (!name.trim()) {
    throw new Error("템플릿 이름을 입력해 주세요.")
  }
  const { error } = await getSupabase()
    .from("activity_application_templates")
    .upsert(
      {
        name: name.trim(),
        category: payload.category.trim(),
        description: payload.description.trim(),
        memo_guide: payload.memoGuide.trim(),
        questions: normalizeApplicationQuestions(payload.questions),
        ...toPaymentColumns(payload),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "name" },
    )
  throwIfError(error, "템플릿 저장 중 오류가 발생했습니다.")
}

export async function deleteActivityApplicationTemplate(templateId: number) {
  await requireAdminUser()
  const { error } = await getSupabase().from("activity_application_templates").delete().eq("id", templateId)
  throwIfError(error, "템플릿 삭제 중 오류가 발생했습니다.")
}

// Admin-only RPC; members cannot change payment_confirmed (DB trigger pins it).
export async function setActivityResponsePayment(responseId: number, confirmed: boolean) {
  await requireAdminUser()
  const { error } = await getSupabase().rpc("set_activity_response_payment", {
    p_response_id: responseId,
    p_confirmed: confirmed,
  })
  throwIfError(error, "입금 확인 저장 중 오류가 발생했습니다.")
}
