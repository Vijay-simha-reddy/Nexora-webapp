import { NextResponse, type NextRequest } from "next/server";

/** Convenience redirect only. Every API call is authenticated and authorised on the server. */
export function proxy(request: NextRequest) {
  if (request.cookies.has("sid")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/", "/(overview|agents|integrations|analytics|usage|settings|docs)/:path*"],
};
