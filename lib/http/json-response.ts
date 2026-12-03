import { NextResponse } from "next/server";

export const jsonResponse = (body: object, status: number) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
