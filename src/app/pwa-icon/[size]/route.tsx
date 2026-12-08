import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return ["192", "512"].map((size) => ({ size }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params
  const dimension = Number(size)
  const logo = await readFile(join(process.cwd(), "public", "logo.png"))
  const logoHeight = Math.round(dimension * 0.72)
  const logoWidth = Math.round(logoHeight * (482 / 508))

  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", width: "100%", height: "100%" }}>
        {/* ImageResponse renders this embedded asset into the installed PNG icon. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${logo.toString("base64")}`} width={logoWidth} height={logoHeight} alt="" />
      </div>
    ),
    { width: dimension, height: dimension },
  )
}
