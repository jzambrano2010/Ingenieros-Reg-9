import { NextRequest, NextResponse } from 'next/server';
import { formatDateES } from '@/lib/license-crypto';
import {
  serverSignLicense,
  verifyAdminBearerHeader,
} from '@/lib/server-license';

export async function POST(req: NextRequest) {
  if (!verifyAdminBearerHeader(req.headers.get('authorization'))) {
    return NextResponse.json(
      { error: 'Sesión de administrador no autorizada o vencida.' },
      { status: 401 }
    );
  }

  let body: { days?: unknown; holder?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Solicitud inválida.' },
      { status: 400 }
    );
  }

  const daysNum = Number(body.days);
  if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 3650) {
    return NextResponse.json(
      { error: 'La duración debe estar entre 1 y 3650 días.' },
      { status: 400 }
    );
  }

  const holder = typeof body.holder === 'string' ? body.holder : '';

  try {
    const signed = serverSignLicense({
      days: Math.round(daysNum),
      holder,
    });
    return NextResponse.json(
      {
        key: signed.key,
        payload: signed.payload,
        publicKey: signed.publicKey,
        formattedExp: formatDateES(signed.payload.exp),
        formattedIat: formatDateES(signed.payload.iat),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'No se pudo firmar la licencia en el servidor.' },
      { status: 500 }
    );
  }
}
