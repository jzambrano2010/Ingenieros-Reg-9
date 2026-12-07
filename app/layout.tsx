import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Honorarios DL 1332 · Utilidad para Ingenieros Civiles',
  description:
    'Aplicación de liquidación de honorarios profesionales, aportes y utilidades para Ingenieros Civiles de la Provincia de Córdoba (Decreto Ley 1332-C-56 · Acta Acuerdo 14).',
  openGraph: {
    title: 'Honorarios DL 1332 · Utilidad para Ingenieros Civiles',
    description:
      'Liquidación de honorarios profesionales, aportes y costo total para el comitente según Decreto Ley 1332-C-56.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Honorarios DL 1332 · Utilidad para Ingenieros Civiles',
    description:
      'Liquidación de honorarios profesionales, aportes y costo total para el comitente según Decreto Ley 1332-C-56.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased text-slate-900 bg-transparent selection:bg-[#163F70] selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
