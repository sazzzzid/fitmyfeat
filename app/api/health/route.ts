import { connection } from "next/server";
import { healthReport } from "@/lib/health";

/** 200 whenever this server answers. `apiReachable` is reported, not required. */
export async function GET() {
  await connection();
  const report = await healthReport(process.env.NEXT_PUBLIC_API_URL);
  return Response.json(report, { headers: { "Cache-Control": "no-store" } });
}
