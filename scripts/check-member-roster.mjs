// Self-check (Node 22.18+): python3 scripts/make-roster-fixture.py /tmp/r.xlsx && node scripts/check-member-roster.mjs /tmp/r.xlsx
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

import { extractRosterMembers, parseRosterFile } from "../src/lib/member-roster-xlsx.ts"

const results = await parseRosterFile(new File([await readFile(process.argv[2])], "r.xlsx"))

// The prefixed non-roster tab is skipped; the roster tab is found by its headers.
assert.equal(results.length, 1)
assert.equal(results[0].sheetName, "2026-2 명단")
assert.deepEqual(results[0].members, [
  { name: "홍길동", department: "소프트웨어학부", entryYear: "24", studentId: "20241234" },
  { name: "김&테스트", department: "경영학부", entryYear: "23", studentId: "20235678" },
])
assert.deepEqual(results[0].skippedRows, [
  { row: 6, reason: "이름 빈 칸" },
  { row: 7, reason: "학번 형식 (숫자 4자, 20으로 시작 안 함)" },
])
assert.ok(!JSON.stringify(results).includes("010"), "phone must not leak")
assert.throws(() => extractRosterMembers([["a", "b"]]), /머리글/)
console.log("roster ok")

// Round trip: an exported response sheet (header 학과(부), text 학번) re-uploads as a roster.
const { buildXlsx } = await import("../src/lib/xlsx-writer.ts")
const exported = buildXlsx(
  [
    ["이름", "학번", "학과(부)", "전화번호", "하고 싶은 말"],
    ["박<두음>&", "20261234", "경영학부", "010-1234-5678", "=1+1"],
  ],
  "활동 연장/2026-2",
)
const [roundTrip] = await parseRosterFile(new File([exported], "export.xlsx"))
assert.equal(roundTrip.sheetName, "활동 연장 2026-2")
assert.deepEqual(roundTrip.members, [{ name: "박<두음>&", department: "경영학부", entryYear: "26", studentId: "20261234" }])
console.log("export round trip ok")
