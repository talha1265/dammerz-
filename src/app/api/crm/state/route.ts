import { NextRequest, NextResponse } from "next/server";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/db/workspace-store";
import { hashPassword } from "@/lib/auth";
import type { MockState } from "@/lib/data/mock-db";

export async function GET(req: NextRequest) {
  try {
    const workspaceId = req.nextUrl.searchParams.get("workspace") || "default";
    const state = await loadWorkspaceState(workspaceId);
    return NextResponse.json({
      success: true,
      syncedFromDb: Boolean(state),
      state,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Database read failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const workspaceId = (body.workspaceId as string) || "default";
    const incomingState = body.state as MockState;
    if (!incomingState) {
      return NextResponse.json({ success: false, error: "Missing state payload" }, { status: 400 });
    }

    // Hash any newly added plaintext passwords before persisting to PostgreSQL
    const sanitizedState: MockState = {
      ...incomingState,
      users: (incomingState.users || []).map((u) => ({
        ...u,
        password: u.password && !u.password.startsWith("scrypt$") ? hashPassword(u.password) : u.password,
      })),
    };

    const saved = await saveWorkspaceState(workspaceId, sanitizedState);
    return NextResponse.json({
      success: true,
      persistedToDb: saved,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Database write failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
