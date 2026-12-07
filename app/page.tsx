import { HonorariosApp } from '@/components/HonorariosApp';
import { getPublicVerificationInfo } from '@/lib/server-license';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const { publicKey, isConfiguredFromEnv } = getPublicVerificationInfo();
  return (
    <HonorariosApp
      initialPublicKey={publicKey}
      isPublicKeyFromEnv={isConfiguredFromEnv}
    />
  );
}
