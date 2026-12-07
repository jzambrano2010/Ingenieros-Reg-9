'use client';

import Image from 'next/image';
import bgPhoto from '../public/assets/aistudio/Screenshot_2_67d7c903.jpg';

export function BackgroundLayer() {
  return (
    <div
      aria-hidden="true"
      className="no-print fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      <Image
        src={bgPhoto}
        alt="Fondo institucional Colegio de Ingenieros Civiles de Córdoba"
        fill
        priority
        sizes="100vw"
        referrerPolicy="no-referrer"
        className="object-cover object-center"
      />
    </div>
  );
}
