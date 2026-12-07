import { NextRequest, NextResponse } from 'next/server';
import { generateEd25519KeyPair } from '@/lib/license-crypto';
import { verifyAdminBearerHeader } from '@/lib/server-license';

export async function POST(req: NextRequest) {
  if (!verifyAdminBearerHeader(req.headers.get('authorization'))) {
    return NextResponse.json(
      { error: 'Sesión de administrador no autorizada o vencida.' },
      { status: 401 }
    );
  }

  const pair = generateEd25519KeyPair();
  return NextResponse.json(pair, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
