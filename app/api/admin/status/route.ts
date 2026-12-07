import { NextResponse } from 'next/server';
import { getAdminAuthStatus } from '@/lib/server-license';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getAdminAuthStatus(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
