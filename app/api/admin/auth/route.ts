import { NextRequest, NextResponse } from 'next/server';
import {
  getAdminAuthStatus,
  issueAdminSessionToken,
  verifyAdminPassword,
} from '@/lib/server-license';

export async function POST(req: NextRequest) {
  let body: { password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Cuerpo de solicitud inválido.' },
      { status: 400 }
    );
  }

  if (typeof body.password !== 'string') {
    return NextResponse.json(
      { error: 'Ingresá la clave maestra.' },
      { status: 400 }
    );
  }

  const forwarded = req.headers.get('x-forwarded-for') || '';
  const clientKey = forwarded.split(',')[0]?.trim() || 'local';
  const result = verifyAdminPassword(body.password, clientKey);

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status || 401 }
    );
  }

  const token = issueAdminSessionToken();
  return NextResponse.json(
    {
      token,
      status: getAdminAuthStatus(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
