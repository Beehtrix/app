import { type NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const disabled = () => process.env.BETTER_AUTH_URL?.startsWith("https://app.");

export function GET(request: NextRequest) {
  if (disabled()) return new NextResponse(null, { status: 404 });
  return NextResponse.json(
    {
      method: request.method,
      url: request.url,
      headers: Object.fromEntries(request.headers),
    },
    { headers: { "x-echo-method": request.method } },
  );
}

export function HEAD(request: NextRequest) {
  if (disabled()) return new NextResponse(null, { status: 404 });
  return new NextResponse(null, {
    headers: {
      "x-echo-method": request.method,
      "x-echo-header-names": Array.from(request.headers.keys()).join(","),
    },
  });
}
