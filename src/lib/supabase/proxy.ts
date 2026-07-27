import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv, getPublicEnv } from "@/lib/env";
import {
  canAccessPath,
  isProtectedAppPath,
  landingPathForRole,
  type AppRole,
} from "@/features/auth/authorization";

export async function updateSession(request: NextRequest) {
  if (!hasSupabaseEnv()) {
    return NextResponse.next({ request });
  }

  const env = getPublicEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (isProtectedAppPath(request.nextUrl.pathname)) {
    if (!userId) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/dang-nhap";
      loginUrl.searchParams.set("next", request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", userId)
      .single();

    if (!profile?.is_active) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/dang-nhap";
      loginUrl.searchParams.set("error", "inactive");
      return NextResponse.redirect(loginUrl);
    }

    const role = profile.role as AppRole;
    if (!canAccessPath(role, request.nextUrl.pathname)) {
      const deniedUrl = request.nextUrl.clone();
      deniedUrl.pathname = landingPathForRole(role);
      deniedUrl.searchParams.set("error", "forbidden");
      return NextResponse.redirect(deniedUrl);
    }
  }

  return response;
}
