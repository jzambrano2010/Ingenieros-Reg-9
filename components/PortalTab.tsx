'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  SearchCheck,
  Server,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  MODULE_EXTERNAL_LINKS,
  PORTAL_LINKS,
  WA_NUMBER,
} from '@/lib/dl1332-data';
import {
  derivePublicKeyFromPrivate,
  formatDateES,
  LicensePayload,
  signLicenseKey,
  verifyLicenseKey,
} from '@/lib/license-crypto';
import { AccordionSection } from './AccordionSection';

export interface LicenseStatus {
  ok: boolean;
  left: number;
  blocked: boolean;
  expFormatted?: string;
  iatFormatted?: string;
  holder?: string;
  id?: string;
  durationDays?: number;
  expiredNotice?: string;
}

export interface ActivationResult {
  ok: boolean;
  message: string;
  payload?: LicensePayload;
}

interface AdminStatusInfo {
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
  hasEnvPrivateKey: boolean;
  publicKey: string;
}

interface GeneratedLicenseView {
  key: string;
  payload: LicensePayload;
  formattedExp: string;
  formattedIat: string;
  publicKey: string;
}

interface PortalTabProps {
  license: LicenseStatus;
  publicKey: string;
  isPublicKeyFromEnv: boolean;
  onOpenModule: () => void;
  onOpenLicModal: () => void;
  onActivateKey: (key: string) => ActivationResult;
  onClearLicense: () => void;
}

const DURATION_PRESETS = [30, 60, 90, 180, 365];

export function PortalTab({
  license,
  publicKey,
  isPublicKeyFromEnv,
  onOpenModule,
  onOpenLicModal,
  onActivateKey,
  onClearLicense,
}: PortalTabProps) {
  const [heroExpanded, setHeroExpanded] = useState(false);
  const [openSec, setOpenSec] = useState<Record<string, boolean>>({
    tools: false,
    modules: false,
    lic: false,
  });
  const [role, setRole] = useState<'profesional' | 'admin'>('profesional');

  // Profesional activation state
  const [profKey, setProfKey] = useState('');
  const [profMsg, setProfMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  // Admin mode & auth state (Bearer token kept strictly in memory, never localStorage)
  const [signMode, setSignMode] = useState<'server' | 'offline_pc'>('server');
  const [adminStatus, setAdminStatus] = useState<AdminStatusInfo | null>(null);
  const [adminStatusError, setAdminStatusError] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminPass, setAdminPass] = useState('');
  const [adminPassConfirm, setAdminPassConfirm] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [adminErr, setAdminErr] = useState('');

  // Local PC offline signing key (strictly in memory, never persisted)
  const [localPrivKey, setLocalPrivKey] = useState('');

  // Generation form state
  const [holderInput, setHolderInput] = useState('');
  const [daysInput, setDaysInput] = useState('60');
  const [genLoading, setGenLoading] = useState(false);
  const [genResult, setGenResult] = useState<GeneratedLicenseView | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Production keypair generator (shown on demand to authenticated admin)
  const [newKeyPair, setNewKeyPair] = useState<{
    privateKey: string;
    publicKey: string;
  } | null>(null);
  const [keypairLoading, setKeypairLoading] = useState(false);

  // Offline key inspector
  const [inspectInput, setInspectInput] = useState('');

  const toggle = (k: string) =>
    setOpenSec((prev) => ({ ...prev, [k]: !prev[k] }));

  useEffect(() => {
    if (role !== 'admin' || !openSec.lic) return;
    let cancelled = false;
    fetch('/api/admin/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AdminStatusInfo | null) => {
        if (!cancelled) {
          if (data) {
            setAdminStatus(data);
            setAdminStatusError(false);
          } else {
            setAdminStatusError(true);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setAdminStatusError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [role, openSec.lic]);

  const adminStatusLoading =
    role === 'admin' && openSec.lic && adminStatus === null && !adminStatusError;

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleProfActivate = () => {
    const res = onActivateKey(profKey);
    setProfMsg({ ok: res.ok, text: res.message });
    if (res.ok) setProfKey('');
  };

  const handleAdminSetup = async () => {
    setAdminErr('');
    if (adminPass.length < 8) {
      setAdminErr('La clave maestra debe tener al menos 8 caracteres.');
      return;
    }
    if (adminPass !== adminPassConfirm) {
      setAdminErr('Las claves ingresadas no coinciden.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminErr(data.error || 'No se pudo configurar la clave.');
        return;
      }
      setAdminToken(data.token);
      if (data.status) setAdminStatus(data.status);
      setAdminPass('');
      setAdminPassConfirm('');
    } catch {
      setAdminErr('No hay conexión con el servidor. Podés usar el modo "Firmar desde mi PC".');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async () => {
    setAdminErr('');
    if (!adminPass) {
      setAdminErr('Ingresá la clave maestra.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminErr(data.error || 'Clave maestra incorrecta.');
        return;
      }
      setAdminToken(data.token);
      if (data.status) setAdminStatus(data.status);
      setAdminPass('');
    } catch {
      setAdminErr('Sin conexión con el servidor. Cambiá a "Firmar desde mi PC" para emitir sin internet.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGenerateServerKey = async () => {
    if (!adminToken) return;
    setAdminErr('');
    const daysNum = Number(daysInput);
    if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 3650) {
      setAdminErr('Ingresá una duración válida entre 1 y 3650 días.');
      return;
    }
    setGenLoading(true);
    try {
      const res = await fetch('/api/license/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          days: Math.round(daysNum),
          holder: holderInput.trim(),
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setAdminToken(null);
        setAdminErr('Tu sesión venció. Volvé a iniciar sesión.');
        return;
      }
      if (!res.ok) {
        setAdminErr(data.error || 'No se pudo generar la clave.');
        return;
      }
      setGenResult({
        key: data.key,
        payload: data.payload,
        formattedExp: data.formattedExp,
        formattedIat: data.formattedIat,
        publicKey: data.publicKey,
      });
    } catch {
      setAdminErr('Error de red al contactar el servidor.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleGenerateLocalOfflineKey = () => {
    setAdminErr('');
    const daysNum = Number(daysInput);
    if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 3650) {
      setAdminErr('Ingresá una duración válida entre 1 y 3650 días.');
      return;
    }
    try {
      const signed = signLicenseKey(localPrivKey, {
        days: Math.round(daysNum),
        holder: holderInput.trim(),
      });
      setGenResult({
        key: signed.key,
        payload: signed.payload,
        formattedExp: formatDateES(signed.payload.exp),
        formattedIat: formatDateES(signed.payload.iat),
        publicKey: signed.publicKey,
      });
    } catch (err) {
      setAdminErr(
        err instanceof Error
          ? err.message
          : 'Clave privada Ed25519 inválida.'
      );
    }
  };

  const handleGenerateProductionPair = async () => {
    if (!adminToken) return;
    setAdminErr('');
    setKeypairLoading(true);
    try {
      const res = await fetch('/api/license/keypair', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = await res.json();
      if (res.status === 401) {
        setAdminToken(null);
        setAdminErr('Tu sesión venció. Volvé a iniciar sesión.');
        return;
      }
      if (!res.ok) {
        setAdminErr(data.error || 'No se pudo generar el par de claves.');
        return;
      }
      setNewKeyPair({ privateKey: data.privateKey, publicKey: data.publicKey });
    } catch {
      setAdminErr('No se pudo generar el par de claves.');
    } finally {
      setKeypairLoading(false);
    }
  };

  const derivedLocalPubKey = localPrivKey.trim()
    ? derivePublicKeyFromPrivate(localPrivKey)
    : null;
  const localPubMatchesApp =
    Boolean(derivedLocalPubKey) &&
    Boolean(publicKey) &&
    derivedLocalPubKey === publicKey;

  const inspectResult = inspectInput.trim()
    ? verifyLicenseKey(inspectInput, publicKey)
    : null;

  const licenseLabel = license.ok
    ? `Licencia Activa · Vence ${license.expFormatted} (quedan ${license.left} día${license.left === 1 ? '' : 's'}).`
    : license.blocked
    ? license.expiredNotice || 'Prueba gratuita vencida.'
    : `Prueba gratuita: ${license.left} día${license.left === 1 ? '' : 's'} restante${license.left === 1 ? '' : 's'} de 30.`;

  const whatsappShareUrl = genResult
    ? `https://wa.me/?text=${encodeURIComponent(
        `Tu clave de licencia firmada para Honorarios DL 1332 (válida sin internet hasta el ${genResult.formattedExp}${
          genResult.payload.h ? ` · ${genResult.payload.h}` : ''
        }):\n\n${genResult.key}`
      )}`
    : '';

  const supportWaUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    'Hola, te consulto por la licencia de Honorarios DL 1332.'
  )}`;

  return (
    <div className="space-y-4">
      {/* Hero Banner with no fill so the background image shows through cleanly */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-[#0F2B4C]/45 bg-transparent">
        <div className="relative z-10 p-6 sm:p-8 text-[#061529]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-wide text-[#081A30] mb-2 [text-shadow:0_0_8px_rgba(255,255,255,1),0_1px_3px_rgba(255,255,255,1)]">
                Provincia de Córdoba · Decreto Ley 1332-C-56 · Acta Acuerdo N° 14
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#061529] [text-wrap:balance] [text-shadow:0_0_14px_rgba(255,255,255,1),0_1px_4px_rgba(255,255,255,1)]">
                Bienvenidos
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] font-bold text-[#081A30] leading-relaxed [text-shadow:0_0_10px_rgba(255,255,255,1),0_1px_3px_rgba(255,255,255,1)]">
                Herramienta profesional para liquidación de honorarios, aportes
                previsionales y colegiales, y accesos directos de uso diario para
                Ingenieros Civiles.
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={onOpenModule}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#0D7A58] hover:bg-[#0B684B] active:scale-[0.99] text-white font-semibold text-sm px-5 py-3 shadow-md shadow-slate-950/20 transition-all cursor-pointer whitespace-nowrap"
              >
                <Calculator className="w-4 h-4 shrink-0" />
                <span>Abrir Cálculo DL 1332</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>

          {/* Expandable App de ayuda a profesionales */}
          <div className="mt-6 rounded-xl bg-white/75 backdrop-blur-sm border border-[#0F2B4C]/20 overflow-hidden shadow-xs">
            <button
              type="button"
              onClick={() => setHeroExpanded((v) => !v)}
              aria-expanded={heroExpanded}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[#0F2B4C] hover:bg-white/60 transition-colors cursor-pointer"
            >
              <span className="font-bold text-[15px]">
                App de ayuda a profesionales
              </span>
              <ChevronDown
                className={`w-5 h-5 text-[#163F70] transition-transform duration-150 ${
                  heroExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {heroExpanded && (
              <div className="px-4 pb-4 pt-1 border-t border-[#0F2B4C]/15 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-lg bg-white/85 border border-slate-200 p-4">
                    <h3 className="text-sm font-bold text-[#0F2B4C] flex items-center gap-2 mb-1.5">
                      <Globe className="w-4 h-4 shrink-0 text-[#163F70]" />
                      <span>1. Accesos Directos Gratuitos</span>
                    </h3>
                    <p className="text-[13px] text-slate-800 leading-relaxed">
                      Accedé rápidamente a las plataformas institucionales
                      habituales:{' '}
                      <strong className="text-[#081A30]">
                        CIDI, CIC, CAJA 8470, IDECOR, etc.
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-lg bg-white/85 border border-slate-200 p-4">
                    <h3 className="text-sm font-bold text-[#0F2B4C] flex items-center gap-2 mb-1.5">
                      <Wrench className="w-4 h-4 shrink-0 text-[#163F70]" />
                      <span>2. Módulos y Apps Útiles</span>
                    </h3>
                    <ul className="space-y-1 text-[13px] text-slate-800">
                      <li>
                        <strong className="text-[#081A30]">a)</strong>{' '}
                        Presupuesto de Honorarios (DL 1332)
                      </li>
                      <li>
                        <strong className="text-[#081A30]">b)</strong> Cálculo
                        de materiales de tareas de obra simples
                      </li>
                      <li>
                        <strong className="text-[#081A30]">c)</strong>{' '}
                        Presupuestador Completo de Obras de Arquitectura
                      </li>
                      <li>
                        <strong className="text-[#081A30]">d)</strong> Análisis
                        de documentos para Tareas en Catastro
                      </li>
                      <li className="italic text-slate-600">
                        e) Próximamente otras...
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg bg-amber-50/95 border border-amber-300 px-4 py-2.5 text-[13px] text-amber-950">
                  <strong className="text-amber-950">Advertencia:</strong>{' '}
                  verificá los resultados con las planillas oficiales vigentes.
                  Por aclaraciones, dirigirse al dato de contacto que figura en
                  «Licencia».
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Herramientas Digitales y Plataformas Web */}
      <AccordionSection
        title="Herramientas Digitales y Plataformas Web"
        subtitle="Gratuito · Requiere inicio de sesión propio"
        open={openSec.tools}
        onToggle={() => toggle('tools')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PORTAL_LINKS.map(([name, url]) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-[#EDF4FC] hover:border-[#163F70]/50 px-4 py-3 text-[13.5px] font-semibold text-[#133B6B] transition-all"
            >
              <span className="leading-snug">{name}</span>
              <ExternalLink className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#133B6B] transition-colors" />
            </a>
          ))}
        </div>
      </AccordionSection>

      {/* Módulos de servicios profesionales */}
      <AccordionSection
        title="Módulos de servicios profesionales"
        open={openSec.modules}
        onToggle={() => toggle('modules')}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenModule}
            className="group flex items-center justify-between gap-3 rounded-lg border-2 border-[#163F70] bg-[#EEF4FB] hover:bg-[#163F70] px-4 py-3.5 text-left transition-colors cursor-pointer md:col-span-2"
          >
            <div>
              <div className="text-[14.5px] font-bold text-[#0F2B4C] group-hover:text-white transition-colors">
                Cálculo de presupuesto de honorarios (DL 1332)
              </div>
              <div className="text-xs text-slate-600 group-hover:text-sky-100 mt-0.5 transition-colors">
                Tocá para habilitar todas las pestañas de cálculo, aportes y
                resumen
              </div>
            </div>
            <ArrowRight className="w-5 h-5 shrink-0 text-[#163F70] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </button>

          {MODULE_EXTERNAL_LINKS.map(([name, url]) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-[#EDF4FC] hover:border-[#163F70]/50 px-4 py-3 text-[13.5px] font-semibold text-[#133B6B] transition-all"
            >
              <span className="leading-snug">{name}</span>
              <ExternalLink className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#133B6B] transition-colors" />
            </a>
          ))}
        </div>
      </AccordionSection>

      {/* Licencia */}
      <AccordionSection
        title="Licencia"
        subtitle={licenseLabel}
        open={openSec.lic}
        onToggle={() => toggle('lic')}
      >
        <div className="space-y-4">
          {/* Status bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F4F7FB] border border-slate-200 px-4 py-3">
            <div className="flex items-start gap-2.5 text-sm font-semibold text-slate-800">
              <ShieldCheck
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  license.ok
                    ? 'text-[#0D7A58]'
                    : license.blocked
                    ? 'text-red-700'
                    : 'text-[#163F70]'
                }`}
              />
              <div>
                <div>{licenseLabel}</div>
                {license.ok && (
                  <div className="text-xs font-normal text-slate-600 mt-0.5">
                    {license.holder ? `Titular: ${license.holder} · ` : ''}
                    ID {license.id} · Firma Ed25519 verificada sin internet
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenLicModal}
                className="rounded-lg border border-[#163F70] bg-white hover:bg-[#163F70] text-[#163F70] hover:text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Ver Estado / Cargar Clave
              </button>
              <a
                href={supportWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Contacto
              </a>
            </div>
          </div>

          {/* Role Switcher */}
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[#EDF3FA] border border-slate-200 px-4 py-3">
            <span className="text-sm font-bold text-[#0F2B4C]">Rol Actual:</span>
            <div className="inline-flex rounded-lg bg-white p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setRole('profesional')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  role === 'profesional'
                    ? 'bg-[#0F2B4C] text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Profesional
              </button>
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  role === 'admin'
                    ? 'bg-[#0F2B4C] text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Administrador
              </button>
            </div>
          </div>

          {role === 'profesional' ? (
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3.5">
              <h3 className="text-sm font-bold text-[#0F2B4C] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#163F70]" />
                <span>Modo Profesional — Activar Clave Firmada (sin internet)</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pegá tu clave autocontenida firmada (comienza con{' '}
                <code className="font-mono font-semibold text-slate-800">
                  DL1332.
                </code>
                ). La validación es 100% local en tu computadora o celular y no
                requiere conexión a internet.
              </p>

              <div className="flex flex-col gap-2.5">
                <textarea
                  rows={2}
                  value={profKey}
                  onChange={(e) => setProfKey(e.target.value)}
                  placeholder="DL1332.eyJ2IjoxLCJpZCI6Ii4uLiJ9...."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-mono text-slate-900 break-all focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleProfActivate}
                    className="rounded-lg bg-[#0D7A58] hover:bg-[#0B6649] text-white px-5 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Validar y Activar
                  </button>

                  {license.ok && (
                    <button
                      type="button"
                      onClick={onClearLicense}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Quitar licencia de este equipo</span>
                    </button>
                  )}
                </div>
              </div>

              {profMsg && (
                <p
                  className={`text-xs font-semibold ${
                    profMsg.ok ? 'text-[#0D7A58]' : 'text-red-700'
                  }`}
                >
                  {profMsg.text}
                </p>
              )}

              {license.ok && (
                <div className="rounded-lg bg-emerald-50/80 border border-emerald-200 px-4 py-3 text-xs text-emerald-950 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div>
                    <strong>ID de licencia:</strong>{' '}
                    <span className="font-mono">{license.id}</span>
                  </div>
                  {license.holder && (
                    <div>
                      <strong>Titular:</strong> {license.holder}
                    </div>
                  )}
                  <div>
                    <strong>Emitida:</strong> {license.iatFormatted}
                  </div>
                  <div>
                    <strong>Vencimiento:</strong> {license.expFormatted} (
                    {license.left} días restantes)
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Signing Mode Switcher */}
              <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <h3 className="text-sm font-bold text-[#0F2B4C] flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#163F70]" />
                    <span>
                      Panel de Administrador — Generador de Claves Firmadas
                    </span>
                  </h3>

                  <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setSignMode('server');
                        setAdminErr('');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        signMode === 'server'
                          ? 'bg-[#0F2B4C] text-white'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <Server className="w-3.5 h-3.5" />
                      <span>Servidor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSignMode('offline_pc');
                        setAdminErr('');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        signMode === 'offline_pc'
                          ? 'bg-[#0F2B4C] text-white'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <Laptop className="w-3.5 h-3.5" />
                      <span>Firmar desde mi PC (sin internet)</span>
                    </button>
                  </div>
                </div>

                {/* MODE A: Server-authenticated generator */}
                {signMode === 'server' && (
                  <>
                    {!adminToken ? (
                      <div className="space-y-3">
                        {adminStatusLoading ? (
                          <p className="text-xs text-slate-600">
                            Verificando estado del panel de administrador...
                          </p>
                        ) : adminStatus && !adminStatus.configured ? (
                          <div className="space-y-3">
                            <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950">
                              <strong>Configuración inicial:</strong> definí una
                              clave maestra de administrador (mínimo 8
                              caracteres) para habilitar el generador de
                              licencias. En producción, configurá{' '}
                              <code className="font-mono">
                                ADMIN_MASTER_PASSWORD
                              </code>{' '}
                              en los secretos del servidor.
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="password"
                                value={adminPass}
                                onChange={(e) => setAdminPass(e.target.value)}
                                placeholder="Nueva clave maestra (mín. 8 caracteres)"
                                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                              />
                              <input
                                type="password"
                                value={adminPassConfirm}
                                onChange={(e) =>
                                  setAdminPassConfirm(e.target.value)
                                }
                                placeholder="Confirmar clave maestra"
                                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={authLoading}
                              onClick={handleAdminSetup}
                              className="rounded-lg bg-[#0F2B4C] hover:bg-[#163F70] disabled:opacity-60 text-white px-5 py-2 text-sm font-semibold transition-colors cursor-pointer"
                            >
                              {authLoading
                                ? 'Guardando...'
                                : 'Configurar clave y entrar'}
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <p className="text-xs text-slate-600">
                              Ingresá tu clave maestra de administrador para
                              emitir licencias firmadas desde el servidor:
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <input
                                type="password"
                                value={adminPass}
                                onChange={(e) => setAdminPass(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleAdminLogin();
                                }}
                                placeholder="Clave maestra de administrador"
                                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                              />
                              <button
                                type="button"
                                disabled={authLoading}
                                onClick={handleAdminLogin}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F2B4C] hover:bg-[#163F70] disabled:opacity-60 text-white px-5 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Lock className="w-4 h-4" />
                                <span>
                                  {authLoading ? 'Verificando...' : 'Ingresar'}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs text-emerald-950">
                          <span className="font-semibold">
                            Sesión de administrador verificada (firma Ed25519 en
                            el servidor)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAdminToken(null);
                              setNewKeyPair(null);
                            }}
                            className="inline-flex items-center gap-1 text-emerald-900 hover:text-red-700 font-semibold cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Cerrar sesión</span>
                          </button>
                        </div>

                        {/* License Parameters Form */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label className="flex flex-col gap-1">
                            <span className="text-xs font-semibold text-slate-700">
                              Titular / Profesional / MP (opcional)
                            </span>
                            <input
                              type="text"
                              maxLength={48}
                              value={holderInput}
                              onChange={(e) => setHolderInput(e.target.value)}
                              placeholder="Ej: Ing. Juan Pérez · MP 4521"
                              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                            />
                          </label>

                          <div className="flex flex-col gap-1">
                            <span className="text-xs font-semibold text-slate-700">
                              Vigencia (días)
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {DURATION_PRESETS.map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => setDaysInput(String(d))}
                                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                                    daysInput === String(d)
                                      ? 'bg-[#0F2B4C] text-white border-[#0F2B4C]'
                                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                                  }`}
                                >
                                  {d}d
                                </button>
                              ))}
                              <input
                                type="number"
                                min={1}
                                max={3650}
                                value={daysInput}
                                onChange={(e) => setDaysInput(e.target.value)}
                                className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 tabular-nums focus:border-[#163F70] focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={genLoading}
                          onClick={handleGenerateServerKey}
                          className="rounded-lg bg-[#0D7A58] hover:bg-[#0B6649] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                        >
                          {genLoading
                            ? 'Firmando licencia...'
                            : `Generar y Firmar Clave (${daysInput || 60} días)`}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* MODE B: Local PC Offline Signer */}
                {signMode === 'offline_pc' && (
                  <div className="space-y-3.5">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Pegá tu <strong>Clave Privada Ed25519</strong> para firmar
                      claves directamente desde tu PC sin usar internet ni
                      enviar la clave a ningún servidor (solo vive en memoria
                      mientras esta pestaña está abierta).
                    </p>

                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-slate-700">
                        Clave Privada Ed25519 (base64url, 32 bytes)
                      </span>
                      <input
                        type="password"
                        value={localPrivKey}
                        onChange={(e) => setLocalPrivKey(e.target.value)}
                        placeholder="Pegá aquí tu LICENSE_PRIVATE_KEY"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                      />
                    </label>

                    {localPrivKey.trim() && (
                      <div
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold border ${
                          !derivedLocalPubKey
                            ? 'bg-red-50 border-red-200 text-red-800'
                            : localPubMatchesApp
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-300 text-amber-950'
                        }`}
                      >
                        {!derivedLocalPubKey
                          ? 'La clave privada ingresada no tiene un formato Ed25519 válido.'
                          : localPubMatchesApp
                          ? 'Coincide exactamente con la Clave Pública de esta app: las claves que firmes funcionarán sin internet en cualquier equipo.'
                          : 'Clave privada válida, pero su clave pública derivada difiere de la configurada actualmente en esta app. Configurá la misma Clave Pública en NEXT_PUBLIC_LICENSE_PUBLIC_KEY.'}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-slate-700">
                          Titular / Profesional / MP (opcional)
                        </span>
                        <input
                          type="text"
                          maxLength={48}
                          value={holderInput}
                          onChange={(e) => setHolderInput(e.target.value)}
                          placeholder="Ej: Ing. Juan Pérez · MP 4521"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                        />
                      </label>

                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-slate-700">
                          Vigencia (días)
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {DURATION_PRESETS.map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setDaysInput(String(d))}
                              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                                daysInput === String(d)
                                  ? 'bg-[#0F2B4C] text-white border-[#0F2B4C]'
                                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {d}d
                            </button>
                          ))}
                          <input
                            type="number"
                            min={1}
                            max={3650}
                            value={daysInput}
                            onChange={(e) => setDaysInput(e.target.value)}
                            className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 tabular-nums focus:border-[#163F70] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={!derivedLocalPubKey}
                        onClick={handleGenerateLocalOfflineKey}
                        className="rounded-lg bg-[#0D7A58] hover:bg-[#0B6649] disabled:opacity-50 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Firmar Clave Localmente ({daysInput || 60} días)
                      </button>
                      {localPrivKey && (
                        <button
                          type="button"
                          onClick={() => setLocalPrivKey('')}
                          className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                        >
                          Limpiar clave privada de memoria
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {adminErr && (
                  <p className="text-xs font-semibold text-red-700">
                    {adminErr}
                  </p>
                )}

                {/* Generated Signed Key Result */}
                {genResult && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-4 space-y-3 text-emerald-950">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-emerald-900">
                        Clave Autocontenida Firmada (Ed25519) · Lista para uso
                        sin internet
                      </div>
                      <div className="text-xs font-mono text-emerald-800">
                        ID {genResult.payload.id} · Vence{' '}
                        {genResult.formattedExp}
                      </div>
                    </div>

                    <div className="rounded-lg bg-white border border-emerald-200 p-3 font-mono text-xs break-all select-all text-slate-900">
                      {genResult.key}
                    </div>

                    <div className="text-xs text-emerald-900 flex flex-wrap gap-x-4 gap-y-1">
                      <span>
                        <strong>Emisión:</strong> {genResult.formattedIat}
                      </span>
                      <span>
                        <strong>Vencimiento:</strong> {genResult.formattedExp} (
                        {genResult.payload.d} días)
                      </span>
                      {genResult.payload.h && (
                        <span>
                          <strong>Titular:</strong> {genResult.payload.h}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(genResult.key, 'gen')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2B4C] hover:bg-[#163F70] text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {copiedId === 'gen' ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copiada</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar Clave</span>
                          </>
                        )}
                      </button>

                      <a
                        href={whatsappShareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500 bg-white hover:bg-emerald-100 text-emerald-950 px-3.5 py-2 text-xs font-semibold transition-colors"
                      >
                        <span>Enviar por WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Offline Key Inspector */}
              <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                <h4 className="text-sm font-bold text-[#0F2B4C] flex items-center gap-2">
                  <SearchCheck className="w-4 h-4 text-[#163F70]" />
                  <span>Inspector y Verificador Offline</span>
                </h4>
                <input
                  type="text"
                  value={inspectInput}
                  onChange={(e) => setInspectInput(e.target.value)}
                  placeholder="Pegá cualquier clave DL1332.... para verificar su firma digital y vencimiento"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20"
                />
                {inspectResult && (
                  <div
                    className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                      inspectResult.valid
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    {inspectResult.valid ? (
                      <div className="space-y-1">
                        <div className="font-bold">
                          Firma Ed25519 VÁLIDA · Activa ({inspectResult.daysLeft}{' '}
                          días restantes)
                        </div>
                        <div>
                          ID{' '}
                          <span className="font-mono">
                            {inspectResult.payload.id}
                          </span>{' '}
                          · Emisión {inspectResult.formattedIat} · Vence{' '}
                          {inspectResult.formattedExp}
                          {inspectResult.payload.h
                            ? ` · Titular: ${inspectResult.payload.h}`
                            : ''}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <strong>No válida:</strong> {inspectResult.message}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Public Key & Permanent Setup Card */}
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0F2B4C]">
                    Clave Pública de Verificación (Offline)
                  </h4>
                  <span className="text-xs font-semibold text-slate-600">
                    {isPublicKeyFromEnv || adminStatus?.hasEnvPrivateKey
                      ? 'Configurada en variables de entorno'
                      : 'Modo vista previa (temporal en memoria)'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <code className="flex-1 min-w-0 rounded-md bg-white border border-slate-200 px-3 py-1.5 text-xs font-mono text-slate-800 break-all">
                    {publicKey || 'No disponible'}
                  </code>
                  {publicKey && (
                    <button
                      type="button"
                      onClick={() => copyText(publicKey, 'pub')}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer shrink-0"
                    >
                      {copiedId === 'pub' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0D7A58]" />
                          <span>Copiada</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Para que las claves emitidas desde tu PC funcionen de forma
                  permanente tras cada despliegue o reinicio, generá un par de
                  claves definitivo y guardá{' '}
                  <code className="font-mono">LICENSE_PRIVATE_KEY</code> y{' '}
                  <code className="font-mono">
                    NEXT_PUBLIC_LICENSE_PUBLIC_KEY
                  </code>{' '}
                  en la configuración de secretos (Settings → Secrets).
                </p>

                {adminToken && (
                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      disabled={keypairLoading}
                      onClick={handleGenerateProductionPair}
                      className="rounded-lg border border-[#163F70] bg-white hover:bg-[#EEF4FB] text-[#0F2B4C] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {keypairLoading
                        ? 'Generando par Ed25519...'
                        : 'Generar nuevo par de claves Ed25519 para Producción'}
                    </button>

                    {newKeyPair && (
                      <div className="rounded-lg bg-white border border-amber-300 p-3.5 space-y-2.5 text-xs">
                        <div className="font-bold text-amber-950">
                          Guardá estas dos claves en un lugar seguro (la clave
                          privada no se almacena en el código):
                        </div>
                        <div className="space-y-1">
                          <div className="font-semibold text-slate-700">
                            LICENSE_PRIVATE_KEY (secreta — solo en tu PC y
                            Secrets):
                          </div>
                          <div className="flex items-center gap-2">
                            <code className="flex-1 rounded bg-slate-50 border border-slate-200 px-2.5 py-1.5 font-mono break-all text-slate-900">
                              {newKeyPair.privateKey}
                            </code>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(newKeyPair.privateKey, 'newpriv')
                              }
                              className="rounded border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                            >
                              {copiedId === 'newpriv' ? 'Copiada' : 'Copiar'}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="font-semibold text-slate-700">
                            NEXT_PUBLIC_LICENSE_PUBLIC_KEY (pública — para
                            verificar sin internet):
                          </div>
                          <div className="flex items-center gap-2">
                            <code className="flex-1 rounded bg-slate-50 border border-slate-200 px-2.5 py-1.5 font-mono break-all text-slate-900">
                              {newKeyPair.publicKey}
                            </code>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(newKeyPair.publicKey, 'newpub')
                              }
                              className="rounded border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                            >
                              {copiedId === 'newpub' ? 'Copiada' : 'Copiar'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </AccordionSection>
    </div>
  );
}
