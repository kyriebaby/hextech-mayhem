import { NextResponse } from "next/server";
import { getChampionBundle } from "@/lib/data";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> },
) {
  const { key } = await context.params;
  const bundle = getChampionBundle(key);
  if (!bundle) {
    return NextResponse.json(
      {
        error: `「${key}」尚未同步到本地缓存，请先运行 npm run sync 再重试`,
      },
      { status: 404 },
    );
  }
  return NextResponse.json(bundle);
}
