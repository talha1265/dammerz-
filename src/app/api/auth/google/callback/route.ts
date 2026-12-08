import { NextRequest, NextResponse } from "next/server";
import { loadWorkspaceState } from "@/lib/db/workspace-store";
import { defaultOwnerAccount, sampleTemplateState, productTemplateState, UserAccount } from "@/lib/data/mock-db";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  const origin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : req.nextUrl.origin || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const code = req.nextUrl.searchParams.get("code");
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_oauth_failed", origin));
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(new URL("/dashboard?auth_error=google_token_failed", origin));
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const googleUser = (await userRes.json()) as { email?: string; name?: string };
    if (!googleUser.email) {
      return NextResponse.redirect(new URL("/dashboard?auth_error=google_email_missing", origin));
    }

    const dbState = await loadWorkspaceState("default");
    const candidateUsers: UserAccount[] =
      dbState?.users && dbState.users.length > 0
        ? dbState.users
        : [...sampleTemplateState.users, ...productTemplateState.users, defaultOwnerAccount];

    const matched = candidateUsers.find(
      (u) => u.username.toLowerCase() === googleUser.email!.toLowerCase()
    );

    if (!matched) {
      return NextResponse.redirect(
        new URL(`/dashboard?auth_error=google_unregistered&email=${encodeURIComponent(googleUser.email)}`, origin)
      );
    }

    if (matched.status === "disabled") {
      return NextResponse.redirect(new URL("/dashboard?auth_error=account_disabled", origin));
    }

    const token = signSessionToken({
      id: matched.id,
      name: matched.name || googleUser.name || matched.username,
      username: matched.username,
      role: matched.role,
      assignedSite: matched.assignedSite,
    });

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    const res = NextResponse.redirect(new URL("/dashboard", origin));
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_oauth_failed", origin));
  }
}
