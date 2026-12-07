import { NextRequest, NextResponse } from 'next/server';
import {
  claimInitialAdminPassword,
  getAdminAuthStatus,
  issueAdminSessionToken,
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
      { error: 'Ingresá una clave maestra válida.' },
      { status: 400 }
    );
  }

  const res = claimInitialAdminPassword(body.password);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 409 });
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
