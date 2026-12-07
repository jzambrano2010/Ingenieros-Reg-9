'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { formatARS, PAYMENT_ALIAS, WA_NUMBER } from '@/lib/dl1332-data';
import { ActivationResult, LicenseStatus } from './PortalTab';

interface ModalWrapperProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalWrapper({ title, onClose, children }: ModalWrapperProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl bg-white border border-slate-300 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 bg-[#0F2B4C] px-5 py-4 text-white">
          <h3 className="text-base font-bold tracking-tight">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-sky-100 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6 text-slate-800">
          {children}
        </div>
      </div>
    </div>
  );
}

export function NavHelpModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalWrapper title="Guía Escueta de Navegación y Uso" onClose={onClose}>
      <p className="text-sm text-slate-600 mb-4">
        A continuación se detalla la estructura principal y el flujo de trabajo
        de la aplicación:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-bold text-[#0F2B4C] mb-2">
            1. Portal Inicial y Licencias Firmadas
          </h4>
          <ul className="space-y-1.5 text-[13px] text-slate-700 list-disc pl-4">
            <li>
              <strong>Rol Profesional:</strong> Activación mediante clave
              autocontenida firmada (Ed25519) que se verifica localmente sin
              internet en cualquier PC o celular.
            </li>
            <li>
              <strong>Rol Administrador:</strong> Emisión de claves firmadas con
              fecha de vencimiento y titular desde el servidor o desde tu PC sin
              conexión.
            </li>
            <li>
              <strong>Accesos Directos:</strong> Herramientas externas (IDECOR,
              CiDi, Caja Ley 8470) y Módulos Profesionales adicionales.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-bold text-[#0F2B4C] mb-2">
            2. Datos y Parámetros
          </h4>
          <ul className="space-y-1.5 text-[13px] text-slate-700 list-disc pl-4">
            <li>
              Carga de datos filiatorios (Profesional, Comitente, Propiedad).
            </li>
            <li>
              Ajuste del valor base <em>T</em> por m² y porcentajes de aportes.
            </li>
            <li>
              Carga opcional de planillas personalizadas en la sección{' '}
              <strong>Planilla de Aranceles</strong>.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-bold text-[#0F2B4C] mb-2">
            3. Módulos de Cálculo
          </h4>
          <ul className="space-y-1.5 text-[13px] text-slate-700 list-disc pl-4">
            <li>
              <strong>Arquitectura:</strong> Proyecto, Dirección, Relevamientos
              (Art. 63 + Art. 109) y Registro Diferenciado CIC.
            </li>
            <li>
              <strong>Mensuras y Topografía:</strong> Mensuras urbanas/rurales,
              subdivisión, PH y altimetría/planimetría.
            </li>
            <li>
              <strong>Tasaciones y Pericias:</strong> Avalúo de inmuebles,
              siniestros y actuaciones judiciales.
            </li>
            <li>
              <strong>Ingeniería:</strong> Obras por especialidades y
              porcentajes por avance de obra.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-bold text-[#0F2B4C] mb-2">
            4. Resultados e Impresión
          </h4>
          <ul className="space-y-1.5 text-[13px] text-slate-700 list-disc pl-4">
            <li>
              <strong>Art. 28:</strong> Carga de compensaciones por días de
              gabinete, terreno y viajes en cada pestaña.
            </li>
            <li>
              <strong>Resumen:</strong> Consolidado de honorarios, aportes
              previsionales/colegiales y costo total comitente.
            </li>
            <li>
              <strong>Impresión PDF:</strong> Genera comprobante ajustado a 1
              columna A4 con márgenes de 10 mm.
            </li>
          </ul>
        </div>
      </div>
    </ModalWrapper>
  );
}

export function AgrimensuraHonModal({
  honList,
  onClose,
}: {
  honList: [string, [string, number, number][]][];
  onClose: () => void;
}) {
  return (
    <ModalWrapper
      title="Honorarios sugeridos de agrimensura"
      onClose={onClose}
    >
      <p className="text-xs text-slate-600 mb-4">
        Octubre 2026 – Marzo 2027 · valor base ≈ $ 972.000 por módulo. Consulta
        de referencia: no se suma a la liquidación.
      </p>
      <div className="space-y-5">
        {honList.map(([category, rows]) => (
          <div key={category}>
            <h4 className="text-sm font-bold text-[#0F2B4C] border-b border-slate-200 pb-1.5 mb-2">
              {category}
            </h4>
            <table className="w-full text-[13px] border-collapse">
              <tbody>
                {rows.map(([desc, mod, val]) => (
                  <tr
                    key={desc}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="py-1.5 pr-3 text-slate-800">{desc}</td>
                    <td className="py-1.5 px-3 text-center text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      mód. {mod.toLocaleString('es-AR')}
                    </td>
                    <td className="py-1.5 pl-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatARS(val)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </ModalWrapper>
  );
}

export function LicenseModal({
  license,
  onActivate,
  onClose,
}: {
  license: LicenseStatus;
  onActivate: (key: string) => ActivationResult;
  onClose: () => void;
}) {
  const [serial, setSerial] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedAlias, setCopiedAlias] = useState(false);

  const statusText = license.ok
    ? `Licencia Activa · Vence ${license.expFormatted} (quedan ${license.left} días).`
    : license.blocked
    ? license.expiredNotice || 'Prueba gratuita vencida.'
    : `Prueba gratuita: ${license.left} día${license.left === 1 ? '' : 's'} restante${license.left === 1 ? '' : 's'} de 30.`;

  const handleActivate = () => {
    const res = onActivate(serial);
    setMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setTimeout(onClose, 900);
    }
  };

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(PAYMENT_ALIAS);
      setCopiedAlias(true);
      setTimeout(() => setCopiedAlias(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    'Hola, te envío el comprobante de pago de la licencia de Honorarios DL 1332 para recibir mi clave firmada.'
  )}`;

  return (
    <ModalWrapper title="Activar licencia firmada (sin internet)" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800">
          <div>{statusText}</div>
          {license.ok && (
            <div className="text-xs text-slate-600 mt-1">
              {license.holder ? `Titular: ${license.holder} · ` : ''}
              ID <span className="font-mono">{license.id}</span> · Verificada
              localmente con firma Ed25519
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            Clave Autocontenida Firmada (comienza con DL1332.)
          </label>
          <textarea
            rows={3}
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            placeholder="DL1332.eyJ2IjoxLCJpZCI6Ii4uLiJ9...."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-mono text-slate-900 break-all focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
          />
          <button
            type="button"
            onClick={handleActivate}
            className="rounded-lg bg-[#0D7A58] hover:bg-[#0B6649] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Validar firma y activar
          </button>
          {msg && (
            <p
              className={`text-xs font-semibold ${
                msg.ok ? 'text-[#0D7A58]' : 'text-red-700'
              }`}
            >
              {msg.text}
            </p>
          )}
        </div>

        <hr className="border-slate-200" />

        <div className="space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-slate-900">
                Pago por transferencia
              </div>
              <div className="text-slate-700">
                Alias: <strong className="font-mono">{PAYMENT_ALIAS}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyAlias}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {copiedAlias ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0D7A58]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar alias</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-lg bg-emerald-50 border border-emerald-300 px-4 py-2.5 text-emerald-950">
            Enviar comprobante a: <strong>+54 9 3525 50 9715</strong>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-[#163F70] bg-[#EEF4FB] hover:bg-[#163F70] text-[#133B6B] hover:text-white px-4 py-2.5 text-sm font-semibold transition-colors"
          >
            <span>Enviar comprobante por WhatsApp</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </ModalWrapper>
  );
}
