'use client';

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { HelpCircle, RefreshCw } from 'lucide-react';
import {
  AppState,
  computeAll,
  computeAportes,
  createInitialState,
  DEFAULT_DEST,
  DEFAULT_HON,
  formatARS,
  LBL,
  TAB_KEYS,
  TAB_NAMES,
} from '@/lib/dl1332-data';
import {
  LicensePayload,
  normalizeSignedKey,
  verifyLicenseKey,
} from '@/lib/license-crypto';
import { BackgroundLayer } from './BackgroundLayer';
import { PortalTab, LicenseStatus, ActivationResult } from './PortalTab';
import { CalculatorTabs } from './CalculatorTabs';
import { AgrimensuraHonModal, LicenseModal, NavHelpModal } from './Modals';
import { PrintReport } from './PrintReport';

type TabId = 'P' | 0 | 1 | 2 | 3 | 4 | 5 | 6;

const INITIAL_OPEN: Record<string, boolean> = {
  d_prof: false,
  d_prop: false,
  d_param: false,
  d_planilla: false,
  arq: false,
  urb: false,
  rur: false,
  top: false,
  itm: false,
  tas: false,
  per: false,
  rep: false,
  itp: false,
  ing: false,
  a281: false,
  a282: false,
  a283: false,
  a284: false,
  a285: false,
};

const SIGNED_KEY_STORAGE = 'dl_signed_key';
const PUBKEY_CACHE_STORAGE = 'dl_verify_pubkey';
const TRIAL_START_STORAGE = 'dl_ini';

const SERVER_STORAGE_SNAPSHOT = '||';
const storageListeners = new Set<() => void>();

function subscribeStorage(cb: () => void) {
  storageListeners.add(cb);
  const onStorage = () => cb();
  window.addEventListener('storage', onStorage);
  return () => {
    storageListeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

function notifyStorageListeners() {
  storageListeners.forEach((cb) => cb());
}

function readStorageSnapshot(): string {
  let ini = '';
  let signedKey = '';
  let cachedPub = '';
  try {
    ini = localStorage.getItem(TRIAL_START_STORAGE) || '';
    if (!ini) {
      ini = String(Date.now());
      localStorage.setItem(TRIAL_START_STORAGE, ini);
    }
    signedKey = localStorage.getItem(SIGNED_KEY_STORAGE) || '';
    cachedPub = localStorage.getItem(PUBKEY_CACHE_STORAGE) || '';
  } catch {
    // ignore storage restrictions
  }
  return `${ini}|${signedKey}|${cachedPub}`;
}

interface HonorariosAppProps {
  initialPublicKey: string;
  isPublicKeyFromEnv: boolean;
}

export function HonorariosApp({
  initialPublicKey,
  isPublicKeyFromEnv,
}: HonorariosAppProps) {
  const [activeTab, setActiveTab] = useState<TabId>('P');
  const [modUnlocked, setModUnlocked] = useState(false);
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [destList, setDestList] = useState<[string, number][]>(DEFAULT_DEST);
  const [honList, setHonList] =
    useState<[string, [string, number, number][]][]>(DEFAULT_HON);
  const [openSections, setOpenSections] =
    useState<Record<string, boolean>>(INITIAL_OPEN);

  const [shown, setShown] = useState(false);
  const [stale, setStale] = useState(false);

  // Resolve public verification key (env build-time -> server initial prop -> offline cache)
  const envPublicKey = (process.env.NEXT_PUBLIC_LICENSE_PUBLIC_KEY || '').trim();
  const basePublicKey = envPublicKey || initialPublicKey;

  useEffect(() => {
    if (!basePublicKey) return;
    try {
      const existing = localStorage.getItem(PUBKEY_CACHE_STORAGE);
      if (existing !== basePublicKey) {
        localStorage.setItem(PUBKEY_CACHE_STORAGE, basePublicKey);
        notifyStorageListeners();
      }
    } catch {
      // ignore
    }
  }, [basePublicKey]);

  const storageSnap = useSyncExternalStore(
    subscribeStorage,
    readStorageSnapshot,
    () => SERVER_STORAGE_SNAPSHOT
  );

  const [nowMs] = useState<number>(() => Date.now());

  const [iniStr, storedSignedKey, cachedPubKey] = storageSnap.split('|');
  const activePublicKey = basePublicKey || cachedPubKey || '';

  const license: LicenseStatus = useMemo(() => {
    const ini = Number(iniStr) || 0;
    const trialDaysLeft = ini
      ? 30 - Math.floor((nowMs - ini) / 86400000)
      : 30;

    if (storedSignedKey && activePublicKey) {
      const verified = verifyLicenseKey(storedSignedKey, activePublicKey, nowMs);
      if (verified.valid) {
        return {
          ok: true,
          left: verified.daysLeft,
          blocked: false,
          expFormatted: verified.formattedExp,
          iatFormatted: verified.formattedIat,
          holder: verified.payload.h,
          id: verified.payload.id,
          durationDays: verified.payload.d,
          expiredNotice: undefined,
        };
      }
      if (verified.reason === 'expired') {
        const blocked = trialDaysLeft <= 0;
        return {
          ok: false,
          left: Math.max(0, trialDaysLeft),
          blocked,
          expFormatted: verified.formattedExp,
          holder: verified.payload?.h,
          id: verified.payload?.id,
          expiredNotice: verified.message,
        };
      }
    }

    return {
      ok: false,
      left: Math.max(0, trialDaysLeft),
      blocked: trialDaysLeft <= 0,
    };
  }, [iniStr, storedSignedKey, activePublicKey, nowMs]);

  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showHonModal, setShowHonModal] = useState(false);
  const [showLicModal, setShowLicModal] = useState(false);

  const result = useMemo(
    () => computeAll(state, destList),
    [state, destList]
  );

  const consolidatedAll = useMemo(
    () => computeAportes(Object.keys(LBL), result, state),
    [result, state]
  );

  const handleUpdateState = (updater: (prev: AppState) => AppState) => {
    setState(updater);
    if (shown) setStale(true);
  };

  const handleActivateKey = useCallback(
    (rawKey: string): ActivationResult => {
      const cleaned = normalizeSignedKey(rawKey);
      const verification = verifyLicenseKey(cleaned, activePublicKey);
      if (!verification.valid) {
        return {
          ok: false,
          message: verification.message,
        };
      }
      try {
        localStorage.setItem(SIGNED_KEY_STORAGE, verification.key);
        if (activePublicKey) {
          localStorage.setItem(PUBKEY_CACHE_STORAGE, activePublicKey);
        }
      } catch {
        // ignore storage errors
      }
      notifyStorageListeners();
      return {
        ok: true,
        message: `Licencia firmada activada sin internet hasta el ${verification.formattedExp} (${verification.daysLeft} días).`,
        payload: verification.payload as LicensePayload,
      };
    },
    [activePublicKey]
  );

  const handleClearLicense = useCallback(() => {
    try {
      localStorage.removeItem(SIGNED_KEY_STORAGE);
    } catch {
      // ignore
    }
    notifyStorageListeners();
  }, []);

  const handleTabChange = (next: TabId) => {
    if (next !== 'P' && next >= 1 && next <= 6 && license.blocked) {
      setShowLicModal(true);
      return;
    }
    setActiveTab(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenModule = () => {
    setModUnlocked(true);
    handleTabChange(0);
  };

  const handleCalculate = () => {
    setShown(true);
    setStale(false);
    setOpenSections((prev) => {
      const next = { ...prev };
      for (let i = 1; i <= 5; i++) {
        for (const k of TAB_KEYS[i]) {
          if ((result.totals[k] || 0) > 0) {
            next[k === 'rel' || k === 'r109' ? 'arq' : k] = true;
          }
        }
      }
      return next;
    });
  };

  const handlePrint = () => {
    handleCalculate();
    setTimeout(() => {
      window.print();
    }, 90);
  };

  const handleToggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleUploadAranceles = (data: {
    T?: string | number;
    valor_base?: string | number;
    T0?: string | number;
    rc?: number | string;
    rr?: number | string;
    rk?: number | string;
    r1?: number | string;
    r2?: number | string;
    r3?: number | string;
    DEST?: [string, number][];
    HON?: [string, [string, number, number][]][];
  }) => {
    handleUpdateState((prev) => {
      const next = { ...prev };
      const tVal = data.T ?? data.valor_base ?? data.T0;
      if (tVal !== undefined) {
        next.T =
          typeof tVal === 'number'
            ? tVal.toLocaleString('es-AR')
            : String(tVal);
      }
      if (data.rc !== undefined) next.rc = String(data.rc);
      if (data.rr !== undefined) next.rr = String(data.rr);
      if (data.rk !== undefined) next.rk = String(data.rk);
      if (data.r1 !== undefined) next.r1 = String(data.r1);
      if (data.r2 !== undefined) next.r2 = String(data.r2);
      if (data.r3 !== undefined) next.r3 = String(data.r3);
      return next;
    });
    if (Array.isArray(data.DEST) && data.DEST.length > 0) {
      setDestList(data.DEST);
    }
    if (Array.isArray(data.HON) && data.HON.length > 0) {
      setHonList(data.HON);
    }
  };

  const navItems: { id: TabId; label: string; hidden?: boolean }[] = [
    { id: 'P', label: 'Portal' },
    ...TAB_NAMES.map((label, idx) => ({
      id: idx as TabId,
      label,
      hidden: !modUnlocked,
    })),
  ];

  const totalAportes =
    consolidatedAll.cb +
    consolidatedAll.cr +
    consolidatedAll.rd +
    consolidatedAll.co;

  return (
    <div className="min-h-screen relative pb-24">
      <BackgroundLayer />

      {/* Expired trial banner */}
      {license.blocked && (
        <div className="no-print relative z-20 bg-red-700 text-white px-4 py-2.5 text-center text-sm font-medium flex flex-wrap items-center justify-center gap-3">
          <span>
            {license.expiredNotice ||
              'La prueba gratuita de 30 días expiró: las pestañas de cálculo están bloqueadas.'}
          </span>
          <button
            type="button"
            onClick={() => setShowLicModal(true)}
            className="rounded-md bg-white text-red-800 font-semibold px-3 py-1 text-xs hover:bg-red-50 transition-colors cursor-pointer"
          >
            Activar licencia
          </button>
        </div>
      )}

      {/* Prominent Elevated Institutional Header */}
      <header className="no-print sticky top-0 z-30 bg-[#0F2B4C]/96 backdrop-blur-md text-white shadow-[0_6px_22px_-6px_rgba(8,22,42,0.45)] border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <h1 className="text-base sm:text-xl font-bold tracking-tight text-white truncate">
            Aplicación Utilidad para Ingenieros Civiles
          </h1>

          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4 shrink-0 text-sky-200" />
            <span>Ayuda de Navegación</span>
          </button>
        </div>

        {/* Clean High-Contrast Navigation Tab Ribbon */}
        <div className="bg-white/95 backdrop-blur-md border-t border-slate-200/80">
          <nav
            aria-label="Secciones de la aplicación"
            className="max-w-5xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-1.5 overflow-x-auto"
          >
            {navItems
              .filter((item) => !item.hidden)
              .map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={String(item.id)}
                    type="button"
                    onClick={() => handleTabChange(item.id)}
                    className={`px-3.5 py-2 rounded-lg text-[13.5px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0F2B4C] text-white shadow-sm'
                        : 'text-slate-700 hover:bg-[#EAF1F8] hover:text-[#0F2B4C]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="no-print relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={String(activeTab)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'P' ? (
              <PortalTab
                license={license}
                publicKey={activePublicKey}
                isPublicKeyFromEnv={isPublicKeyFromEnv}
                onOpenModule={handleOpenModule}
                onOpenLicModal={() => setShowLicModal(true)}
                onActivateKey={handleActivateKey}
                onClearLicense={handleClearLicense}
              />
            ) : (
              <CalculatorTabs
                activeTab={activeTab}
                state={state}
                result={result}
                shown={shown}
                destList={destList}
                openSections={openSections}
                onToggleSection={handleToggleSection}
                onUpdateState={handleUpdateState}
                onUploadAranceles={handleUploadAranceles}
                onCalculate={handleCalculate}
                onPrint={handlePrint}
                onShowHon={() => setShowHonModal(true)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Sticky Bottom Totals Bar (visible after calculating) */}
      {shown && (
        <div
          className={`no-print fixed bottom-0 inset-x-0 z-30 shadow-[0_-6px_24px_rgba(15,23,42,0.22)] transition-colors duration-150 ${
            stale ? 'bg-[#B45309] text-white' : 'bg-[#0B6649] text-white'
          }`}
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
            {stale ? (
              <>
                <span className="text-sm font-semibold">
                  Resultados desactualizados
                </span>
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white text-slate-900 font-bold text-xs sm:text-sm px-4 py-1.5 hover:bg-amber-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Calcular de nuevo</span>
                </button>
              </>
            ) : (
              <>
                <div className="text-xs sm:text-sm text-emerald-50 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span>
                    Honorarios{' '}
                    <strong className="font-mono text-white tabular-nums">
                      {formatARS(consolidatedAll.h)}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="opacity-60">
                    ·
                  </span>
                  <span>
                    Aportes{' '}
                    <strong className="font-mono text-white tabular-nums">
                      {formatARS(totalAportes)}
                    </strong>
                  </span>
                </div>
                <div className="text-xs sm:text-sm flex items-baseline gap-2">
                  <span className="text-emerald-100">
                    Costo total comitente
                  </span>
                  <strong className="font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                    {formatARS(consolidatedAll.g)}
                  </strong>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Printable Formal A4 Liquidation Sheet */}
      {typeof activeTab === 'number' && activeTab >= 1 && (
        <PrintReport tabIndex={activeTab} state={state} result={result} />
      )}

      {/* Modals */}
      {showHelpModal && (
        <NavHelpModal onClose={() => setShowHelpModal(false)} />
      )}
      {showHonModal && (
        <AgrimensuraHonModal
          honList={honList}
          onClose={() => setShowHonModal(false)}
        />
      )}
      {showLicModal && (
        <LicenseModal
          license={license}
          onActivate={handleActivateKey}
          onClose={() => setShowLicModal(false)}
        />
      )}
    </div>
  );
}
