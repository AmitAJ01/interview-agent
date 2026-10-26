import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const path = request.nextUrl.pathname;
  const isProtectedPath = path.startsWith("/dashboard") || 
                          path.startsWith("/jobs") || 
                          path.startsWith("/resumes") || 
                          path.startsWith("/practice") || 
                          path.startsWith("/interviews") || 
                          path.startsWith("/knowledge") || 
                          path.startsWith("/code-editor") || 
                          path.startsWith("/settings");

  const isAuthPath = path.startsWith("/login") || 
                     path.startsWith("/signup") || 
                     path.startsWith("/reset-password");

  // Check for guest/demo session cookie
  const isDemoSession = request.cookies.get("interviewos_demo_user")?.value === "true";

  // If Supabase is not configured, support demo mode directly
  if (!isSupabaseConfigured()) {
    if (isProtectedPath && !isDemoSession) {
      // In unconfigured demo mode, we set the demo session cookie automatically
      // so reviewers can immediately interact with the product
      const response = NextResponse.next({ request });
      response.cookies.set("interviewos_demo_user", "true", { path: "/" });
      return response;
    }
    return supabaseResponse;
  }

  // When Supabase is configured, use official Supabase session management
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Do not run getUser on static assets
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthenticated = Boolean(user) || isDemoSession;

  if (isProtectedPath && !isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", path);
    return NextResponse.redirect(url);
  }

  if (isAuthPath && isAuthenticated && !request.nextUrl.searchParams.has("force")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
