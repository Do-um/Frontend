// Reads the club roster .xlsx entirely in the browser and keeps only 이름, 학과, 학번.
// No dependency: .xlsx is a zip of XML, unpacked with the platform DecompressionStream.

// studentId goes only to the replace_club_members RPC, which stores its HMAC, never the value.
export type RosterMember = { name: string; department: string; entryYear: string; studentId: string }
export type RosterSkippedRow = { row: number; reason: string }
export type RosterParseResult = { members: RosterMember[]; skippedRows: RosterSkippedRow[] }

const NOT_XLSX = "엑셀(.xlsx) 파일만 올릴 수 있습니다."
const MAX_ENTRY_BYTES = 50 * 1024 * 1024
const utf8 = new TextDecoder()

function openZip(buffer: ArrayBuffer) {
  const view = new DataView(buffer)
  let eocd = -1
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error(NOT_XLSX)

  const entries = new Map<string, { method: number; size: number; rawSize: number; local: number }>()
  let p = view.getUint32(eocd + 16, true)
  for (let i = view.getUint16(eocd + 10, true); i > 0; i--) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error(NOT_XLSX)
    const nameLength = view.getUint16(p + 28, true)
    entries.set(utf8.decode(new Uint8Array(buffer, p + 46, nameLength)), {
      method: view.getUint16(p + 10, true),
      size: view.getUint32(p + 20, true),
      rawSize: view.getUint32(p + 24, true),
      local: view.getUint32(p + 42, true),
    })
    p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true)
  }

  return async (name: string) => {
    const entry = entries.get(name.replace(/^\//, ""))
    if (!entry) return null
    if (entry.rawSize > MAX_ENTRY_BYTES) throw new Error("엑셀 파일이 너무 큽니다.")
    const start = entry.local + 30 + view.getUint16(entry.local + 26, true) + view.getUint16(entry.local + 28, true)
    const data = new Uint8Array(buffer, start, entry.size)
    if (entry.method === 0) return utf8.decode(data)
    if (entry.method !== 8) throw new Error(NOT_XLSX)
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()
  }
}

function decodeXml(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos);/gi, (_, entity: string) => {
    if (entity[0] === "#") {
      return String.fromCodePoint(entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1)))
    }
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[entity.toLowerCase()] ?? ""
  })
}

// Concatenates <t> runs; <rPh> holds phonetic hints, not cell text.
function readText(xml: string) {
  return decodeXml(
    Array.from(xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g), (match) => match[1]).join(""),
  )
}

function columnIndex(reference: string) {
  let index = 0
  for (const letter of reference.replace(/[0-9]/g, "")) index = index * 26 + letter.charCodeAt(0) - 64
  return index - 1
}

function readAttribute(attributes: string, name: string) {
  return attributes.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]
}

// Some writers (e.g. .NET exports) prefix every tag (<x:row>); drop tag prefixes so one set of patterns fits all.
const stripTagPrefixes = (xml: string) => xml.replace(/<(\/?)[A-Za-z][\w.-]*:(?=[A-Za-z])/g, "<$1")

export type RosterSheet = { name: string; rows: string[][] }

// Returns every sheet in tab order; rows are indexed by Excel row number - 1 so callers can report real row numbers.
export async function readSheets(buffer: ArrayBuffer): Promise<RosterSheet[]> {
  const readRaw = openZip(buffer)
  const read = async (name: string) => {
    const xml = await readRaw(name)
    return xml === null ? null : stripTagPrefixes(xml)
  }
  const workbook = await read("xl/workbook.xml")
  const relations = await read("xl/_rels/workbook.xml.rels")
  if (!workbook || !relations) throw new Error(NOT_XLSX)

  const relationTags = Array.from(relations.matchAll(/<Relationship\b[^>]*>/g), (match) => match[0])
  const sharedXml = (await read("xl/sharedStrings.xml")) ?? ""
  const sharedStrings = Array.from(sharedXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g), (match) => readText(match[1]))

  const sheets: RosterSheet[] = []
  for (const [sheetTag] of workbook.matchAll(/<sheet\b[^>]*>/g)) {
    const relationId = sheetTag.match(/\s[A-Za-z][\w.-]*:id="([^"]*)"/)?.[1]
    const relation = relationTags.find((tag) => readAttribute(tag, "Id") === relationId)
    const target = relation ? readAttribute(relation, "Target") : undefined
    const sheet = target ? await read(target.startsWith("/") ? target : `xl/${target}`) : null
    if (!sheet) continue

    const rows: string[][] = []
    for (const rowMatch of sheet.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const rowIndex = Number(readAttribute(rowMatch[1], "r") ?? rows.length + 1) - 1
      const cells: string[] = []
      for (const cellMatch of (rowMatch[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const reference = readAttribute(cellMatch[1], "r")
        const type = readAttribute(cellMatch[1], "t")
        const body = cellMatch[2] ?? ""
        const value = decodeXml(body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/)?.[1] ?? "")
        cells[reference ? columnIndex(reference) : cells.length] =
          type === "s" ? (sharedStrings[Number(value)] ?? "") : type === "inlineStr" ? readText(body) : value
      }
      rows[rowIndex] = Array.from(cells, (cell) => cell ?? "")
    }
    sheets.push({ name: decodeXml(readAttribute(sheetTag, "name") ?? `시트${sheets.length + 1}`), rows: Array.from(rows, (row) => row ?? []) })
  }
  if (!sheets.length) throw new Error(NOT_XLSX)
  return sheets
}

const normalizeHeader = (value: string) => value.replace(/\s/g, "")

// Numeric cells can arrive as "20252291.0" or "2.0252291E7" depending on the writer.
function normalizeStudentId(value: string) {
  const compact = value.replace(/[\s-]/g, "")
  const numeric = /^[0-9.]+(e\+?[0-9]+)?$/i.test(compact) ? Number(compact) : NaN
  return Number.isSafeInteger(numeric) ? String(numeric) : compact
}

function describeShape(value: string) {
  if (!value) return "빈 칸"
  return `${/^[0-9]+$/.test(value) ? "숫자" : "문자 포함"} ${value.length}자${/^20/.test(value) ? "" : ", 20으로 시작 안 함"}`
}

export function extractRosterMembers(rows: string[][]): RosterParseResult {
  const headerRow = rows.findIndex((row) => row.map(normalizeHeader).includes("이름") && row.map(normalizeHeader).includes("학번"))
  if (headerRow < 0) throw new Error("이름, 학번 열이 있는 머리글 행을 찾지 못했습니다.")

  const header = rows[headerRow].map(normalizeHeader)
  const nameColumn = header.indexOf("이름")
  const studentIdColumn = header.indexOf("학번")
  const departmentColumn = header.findIndex((cell) => /^(학과|학부)/.test(cell))
  if (departmentColumn < 0) throw new Error("학과 열을 찾지 못했습니다.")

  const members: RosterMember[] = []
  const skippedRows: RosterSkippedRow[] = []
  rows.slice(headerRow + 1).forEach((row, offset) => {
    if (row.every((cell) => !cell.trim())) return
    const name = (row[nameColumn] ?? "").trim()
    const department = (row[departmentColumn] ?? "").trim()
    const studentId = normalizeStudentId(row[studentIdColumn] ?? "")
    // Reasons describe only the shape of a value, never the value itself.
    const reason = !name
      ? "이름 빈 칸"
      : name.length > 50
        ? "이름 50자 초과"
        : !department
          ? "학과 빈 칸"
          : department.length > 100
            ? "학과 100자 초과"
            : !/^20[0-9]{6}$/.test(studentId)
              ? `학번 형식 (${describeShape(studentId)})`
              : null
    if (reason) {
      skippedRows.push({ row: headerRow + offset + 2, reason })
      return
    }
    members.push({ name, department, entryYear: studentId.slice(2, 4), studentId })
  })
  return { members, skippedRows }
}

export type RosterSheetResult = RosterParseResult & { sheetName: string }

// Every tab with 이름/학번/학과 headers is offered, so a multi-semester workbook can pick its tab.
export async function parseRosterFile(file: File): Promise<RosterSheetResult[]> {
  if (!file.name.toLowerCase().endsWith(".xlsx")) throw new Error(NOT_XLSX)
  const sheets = await readSheets(await file.arrayBuffer())
  const results: RosterSheetResult[] = []
  const errors: string[] = []
  for (const sheet of sheets) {
    try {
      results.push({ sheetName: sheet.name, ...extractRosterMembers(sheet.rows) })
    } catch (err) {
      errors.push(`${sheet.name}: ${err instanceof Error ? err.message : "읽기 실패"}`)
    }
  }
  if (!results.length) throw new Error(`명단 시트를 찾지 못했습니다. (${errors.join(" / ")})`)
  return results
}
