// Self-check (Node 22.18+): node scripts/check-region-districts.mjs
import assert from "node:assert/strict"

import { composeLocation, parseLocation, REGION_DISTRICTS, SEOUL_PROVINCE } from "../src/lib/region-districts.ts"
import { inferVolunteerRegionCodeFromLocation, VOLUNTEER_REGION_DEFINITIONS } from "../src/lib/volunteer-region-map.ts"

for (const region of VOLUNTEER_REGION_DEFINITIONS) {
  assert.ok(region.provinceName && region.provinceName in REGION_DISTRICTS, `missing ${region.provinceName}`)
  const districts = REGION_DISTRICTS[region.provinceName]
  for (const district of districts.length ? districts : [""]) {
    const parts = {
      province: region.provinceName,
      district,
      dong: region.provinceName === SEOUL_PROVINCE ? "정릉동" : "",
      detail: "국민대학교 미래관",
    }
    const location = composeLocation(parts)
    assert.equal(inferVolunteerRegionCodeFromLocation(location), region.regionCode, location)
    assert.deepEqual(parseLocation(location), parts, location)
  }
}

assert.deepEqual(parseLocation("서울 국민대학교"), { province: "", district: "", dong: "", detail: "서울 국민대학교" })
console.log("region-districts ok")
