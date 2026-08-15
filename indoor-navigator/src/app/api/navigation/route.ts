import { NextResponse } from "next/server";
import { loadNavigationData } from "@/lib/data-loader";
export async function GET() { return NextResponse.json(await loadNavigationData()); }
