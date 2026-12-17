import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { pickSurpriseActivity } from "@/lib/algorithms/surprise";
import { getActivityPlayUrl, getArcadeGameSpec } from "@/lib/gameRegistry";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    let body: { category?: string; maxDurationMinutes?: number; excludedSlugs?: string[] } = {};
    try {
      body = await req.json();
    } catch {
      // empty body is fine
    }

    const { category, maxDurationMinutes, excludedSlugs = [] } = body;

    let activity = await pickSurpriseActivity({
      userId,
      category,
      maxDurationMinutes,
      excludedSlugs,
    });

    // Ensure unimplemented Arcade 48 entries are never selected if ever present
    if (activity) {
      const spec = getArcadeGameSpec(activity.slug);
      if (spec && !spec.implemented) {
        activity = await pickSurpriseActivity({
          userId,
          category,
          maxDurationMinutes,
          excludedSlugs: [...excludedSlugs, activity.slug],
        });
      }
    }

    if (!activity) {
      return NextResponse.json(
        { error: "No activities available" },
        { status: 404 }
      );
    }

    const targetUrl = getActivityPlayUrl(activity);

    return NextResponse.json({
      activity,
      targetUrl,
    });
  } catch (error) {
    console.error("Surprise error:", error);
    return NextResponse.json(
      { error: "Failed to pick surprise activity" },
      { status: 500 }
    );
  }
}
