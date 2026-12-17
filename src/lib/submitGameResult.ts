"use client";

export interface SubmitGameResultPayload {
  activitySlug: string;
  score: number;
  wpm?: number;
  accuracy?: number;
  moves?: number;
  timeMs?: number;
  resultId: string;
  casual?: boolean;
}

export interface SubmitGameResultResponse {
  success: boolean;
  pointsEarned: number;
  duplicate?: boolean;
  casual?: boolean;
  isGuest?: boolean;
  message?: string;
  dailyChallengeCompleted?: boolean;
  error?: string;
}

export function createRunResultId(slug: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${slug}-${crypto.randomUUID()}`;
  }
  return `${slug}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const submittedClientResults = new Map<string, SubmitGameResultResponse>();

export async function submitGameResultOnce(
  payload: SubmitGameResultPayload
): Promise<SubmitGameResultResponse> {
  const existing = submittedClientResults.get(payload.resultId);
  if (existing) {
    return { ...existing, duplicate: true, pointsEarned: 0 };
  }

  try {
    const res = await fetch("/api/games/result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as SubmitGameResultResponse;
    if (res.ok && data.success) {
      submittedClientResults.set(payload.resultId, data);
      return data;
    }
    return {
      success: false,
      pointsEarned: 0,
      error: data.error || "Failed to save score.",
    };
  } catch {
    return {
      success: false,
      pointsEarned: 0,
      error: "Offline or server unavailable — score kept locally.",
    };
  }
}
