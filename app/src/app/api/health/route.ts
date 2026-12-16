import { NextResponse } from "next/server";
import { packagedRevision } from "@/lib/deployment-revision";
import { version } from "../../../../package.json";

export const dynamic = "force-dynamic";

export function GET() {
  const deployed = process.env.VERCEL === "1";
  const gitRevision = process.env.VERCEL_GIT_COMMIT_SHA?.trim() ?? "";
  const revision = [packagedRevision, gitRevision].find((value) =>
    /^[0-9a-f]{40}$/.test(value),
  );
  return NextResponse.json(
    {
      status: "ok",
      version,
      sha: revision ?? (deployed ? "unavailable" : "local"),
      region:
        process.env.VERCEL_REGION?.trim() ||
        (deployed ? "unavailable" : "local"),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
