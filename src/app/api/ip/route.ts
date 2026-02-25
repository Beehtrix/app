import { type NextRequest, NextResponse } from "next/server";

export const GET = async (request: NextRequest) => {
  const res = await fetch("https://api.ipify.org?format=json");
  const data = await res.json();

  return NextResponse.json({
    message:
      "This is the IP your container is currently using to reach the internet:",
    current_outbound_ip: data.ip,
    request_ip: request.headers.get("x-forwarded-for"),
    request_ip_2: request.headers.get("x-real-ip"),
  });
};
