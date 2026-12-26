import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/serverAuth";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/admin")) {
    const auth = await requireAdmin(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/admin/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};