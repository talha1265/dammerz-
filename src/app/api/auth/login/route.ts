import { NextRequest, NextResponse } from "next/server";
import { loadWorkspaceState } from "@/lib/db/workspace-store";
import { defaultOwnerAccount, sampleTemplateState, productTemplateState, UserAccount } from "@/lib/data/mock-db";
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password, workspaceId = "default", fallbackUsers } = body as {
      username: string;
      password: string;
      workspaceId?: string;
      fallbackUsers?: UserAccount[];
    };

    if (!username || !password) {
      return NextResponse.json({ success: false, error: "Username and password are required." }, { status: 400 });
    }

    const dbState = await loadWorkspaceState(workspaceId);
    const candidateUsers: UserAccount[] =
      dbState?.users && dbState.users.length > 0
        ? dbState.users
        : fallbackUsers && fallbackUsers.length > 0
        ? fallbackUsers
        : [...sampleTemplateState.users, ...productTemplateState.users, defaultOwnerAccount];

    const matched = candidateUsers.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase()
    );

    if (!matched || !verifyPassword(password, matched.password)) {
      return NextResponse.json({ success: false, error: "Invalid username/email or password." }, { status: 401 });
    }

    if (matched.status === "disabled") {
      return NextResponse.json(
        { success: false, error: "This login has been disabled by the Owner. Contact your administrator." },
        { status: 403 }
      );
    }

    const token = signSessionToken({
      id: matched.id,
      name: matched.name,
      username: matched.username,
      role: matched.role,
      assignedSite: matched.assignedSite,
    });

    const safeUser = {
      id: matched.id,
      name: matched.name,
      username: matched.username,
      role: matched.role,
      assignedSite: matched.assignedSite,
      phone: matched.phone,
      status: matched.status,
      createdAt: matched.createdAt,
    };

    const res = NextResponse.json({ success: true, user: safeUser });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Authentication error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
