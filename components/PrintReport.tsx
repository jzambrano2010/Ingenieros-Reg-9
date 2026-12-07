'use client';

import React from 'react';
import {
  AppState,
  CalcResult,
  computeAportes,
  formatARS,
  getAportesLines,
  LBL,
  TAB_KEYS,
  TAB_NAMES,
} from '@/lib/dl1332-data';

interface PrintReportProps {
  tabIndex: number;
  state: AppState;
  result: CalcResult;
}

export function PrintReport({ tabIndex, state, result }: PrintReportProps) {
  if (tabIndex < 1 || tabIndex > 6) return null;

  const keys = TAB_KEYS[tabIndex] || [];
  const aportes = computeAportes(keys, result, state);
  const aportesLines = getAportesLines(aportes, state);
  const today = new Date().toLocaleDateString('es-AR');

  const profParts = [
    state.pn,
    state.pm ? `MP ${state.pm}` : '',
    state.pe,
  ].filter((x) => x && x.trim());
  const comParts = [
    state.cn,
    state.cc ? `CUIT/DNI ${state.cc}` : '',
    state.cd,
  ].filter((x) => x && x.trim());
  const propParts = [
    state.pu,
    state.pl,
    state.pc ? `Nom. cat. ${state.pc}` : '',
    state.pd ? `Mat./dominio ${state.pd}` : '',
    state.ps ? `Sup. ${state.ps}` : '',
  ].filter((x) => x && x.trim());

  return (
    <div className="print-only hidden bg-white text-black text-[10.5pt] leading-snug">
      <div className="border-b-2 border-black pb-2 mb-3">
        <div className="flex justify-between items-baseline gap-4 font-bold">
          <span>
            Liquidación de honorarios · DL 1332-C-56 · Acta Acuerdo 14 (6°
            período) · {TAB_NAMES[tabIndex]}
          </span>
          <span className="font-normal">{today}</span>
        </div>
        {profParts.length > 0 && (
          <div className="mt-1">Profesional: {profParts.join(' · ')}</div>
        )}
        {comParts.length > 0 && (
          <div>Comitente: {comParts.join(' · ')}</div>
        )}
        {propParts.length > 0 && (
          <div>Propiedad: {propParts.join(' · ')}</div>
        )}
      </div>

      {/* Detailed breakdown */}
      {tabIndex === 6 ? (
        <div className="space-y-1 mb-4">
          {keys
            .filter((k) => (result.totals[k] || 0) > 0)
            .map((k) => (
              <div key={k} className="flex justify-between gap-4 border-b border-neutral-200 py-0.5">
                <span>{LBL[k]}</span>
                <span className="font-mono tabular-nums">
                  {formatARS(result.totals[k])}
                </span>
              </div>
            ))}
        </div>
      ) : (
        <div className="space-y-3 mb-4">
          {tabIndex === 1 &&
            (result.totals.arq > 0 ||
              result.totals.rel > 0 ||
              result.totals.r109 > 0) && (
              <div>
                <h3 className="font-bold border-b border-black pb-0.5 mb-1.5">
                  Proyecto, Dirección, Relevamientos y Representación Técnica
                </h3>
                {state.arqTasks.map((t, idx) => {
                  const det = result.arqDetails[t.id];
                  if (!det || det.lines.length === 0) return null;
                  return (
                    <div key={t.id} className="mb-2">
                      <div className="font-semibold">Tarea {idx + 1}</div>
                      {det.lines.map((l, i) => (
                        <div key={i} className="flex justify-between gap-4">
                          <span>{l.label}</span>
                          <span className="font-mono tabular-nums">
                            {formatARS(l.value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })}
                <div className="text-right font-bold mt-1">
                  Proyecto/dirección {formatARS(result.totals.arq || 0)} · Art.
                  63 {formatARS(result.totals.rel || 0)} · Art. 109{' '}
                  {formatARS(result.totals.r109 || 0)}
                </div>
              </div>
            )}

          {tabIndex === 2 && (
            <>
              {result.totals.urb > 0 && (
                <div>
                  <h3 className="font-bold border-b border-black pb-0.5 mb-1">
                    Mensura urbana (Art. 53)
                  </h3>
                  {result.urbLines.map((l, i) => (
                    <div key={i} className="flex justify-between gap-4">
                      <span>{l.label}</span>
                      <span className="font-mono tabular-nums">
                        {formatARS(l.value)}
                      </span>
                    </div>
                  ))}
                  <div className="text-right font-bold mt-1">
                    Subtotal: {formatARS(result.totals.urb)}
                  </div>
                </div>
              )}
              {result.totals.rur > 0 && (
                <div>
                  <h3 className="font-bold border-b border-black pb-0.5 mb-1">
                    Mensura rural (Art. 49)
                  </h3>
                  {result.rurLines.map((l, i) => (
                    <div key={i} className="flex justify-between gap-4">
                      <span>{l.label}</span>
                      <span className="font-mono tabular-nums">
                        {formatARS(l.value)}
                      </span>
                    </div>
                  ))}
                  <div className="text-right font-bold mt-1">
                    Subtotal: {formatARS(result.totals.rur)}
                  </div>
                </div>
              )}
              {result.totals.top > 0 && (
                <div className="flex justify-between font-bold border-b border-black pb-1">
                  <span>Topografía (Arts. 43–48)</span>
                  <span className="font-mono tabular-nums">
                    {formatARS(result.totals.top)}
                  </span>
                </div>
              )}
              {result.totals.itm > 0 && (
                <div className="flex justify-between font-bold border-b border-black pb-1">
                  <span>Otros ítems de precio unitario (Cap. III)</span>
                  <span className="font-mono tabular-nums">
                    {formatARS(result.totals.itm)}
                  </span>
                </div>
              )}
            </>
          )}

          {tabIndex === 3 && result.totals.tas > 0 && (
            <div className="flex justify-between font-bold border-b border-black pb-1">
              <span>Tasaciones y daños (Art. 97)</span>
              <span className="font-mono tabular-nums">
                {formatARS(result.totals.tas)}
              </span>
            </div>
          )}

          {tabIndex === 4 && (
            <>
              {result.totals.per > 0 && (
                <div>
                  <h3 className="font-bold border-b border-black pb-0.5 mb-1">
                    Peritaje y estudios (Arts. 109, 111, 112)
                  </h3>
                  {result.perLines.map((l, i) => (
                    <div key={i} className="flex justify-between gap-4">
                      <span>{l.label}</span>
                      <span className="font-mono tabular-nums">
                        {formatARS(l.value)}
                      </span>
                    </div>
                  ))}
                  <div className="text-right font-bold mt-1">
                    Subtotal: {formatARS(result.totals.per)}
                  </div>
                </div>
              )}
              {result.totals.rep > 0 && (
                <div className="flex justify-between font-bold border-b border-black pb-1">
                  <span>Representación técnica (Arts. 116–118)</span>
                  <span className="font-mono tabular-nums">
                    {formatARS(result.totals.rep)}
                  </span>
                </div>
              )}
              {result.totals.itp > 0 && (
                <div className="flex justify-between font-bold border-b border-black pb-1">
                  <span>Consultas, audiencias y gestiones</span>
                  <span className="font-mono tabular-nums">
                    {formatARS(result.totals.itp)}
                  </span>
                </div>
              )}
            </>
          )}

          {tabIndex === 5 && result.totals.ing > 0 && (
            <div>
              <h3 className="font-bold border-b border-black pb-0.5 mb-1">
                Obras de ingeniería (Arts. 77–79) y Representación Técnica
              </h3>
              {state.ingTasks.map((t, idx) => {
                const det = result.ingDetails[t.id];
                if (!det || det.lines.length === 0) return null;
                return (
                  <div key={t.id} className="mb-2">
                    <div className="font-semibold">
                      Tarea de Ingeniería {idx + 1}
                    </div>
                    {det.lines.map((l, i) => (
                      <div key={i} className="flex justify-between gap-4">
                        <span>{l.label}</span>
                        <span className="font-mono tabular-nums">
                          {formatARS(l.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
              <div className="text-right font-bold mt-1">
                Subtotal: {formatARS(result.totals.ing)}
              </div>
            </div>
          )}

          {result.totals['a28' + tabIndex] > 0 && (
            <div className="flex justify-between font-bold border-b border-black pb-1">
              <span>Compensaciones por tiempo — Art. 28</span>
              <span className="font-mono tabular-nums">
                {formatARS(result.totals['a28' + tabIndex])}
              </span>
            </div>
          )}
        </div>
      )}

      <div>
        <h3 className="font-bold border-b border-black pb-0.5 mb-1.5">
          Liquidación {tabIndex === 6 ? 'total' : 'de la pestaña'}
        </h3>
        {aportesLines.map((l, i) => (
          <div key={i} className="flex justify-between gap-4 py-0.5">
            <span>{l.label}</span>
            <span className="font-mono tabular-nums">{formatARS(l.value)}</span>
          </div>
        ))}
        <div className="text-right font-bold text-base border-t-2 border-black pt-1.5 mt-2">
          Costo total para el comitente: {formatARS(aportes.g)}
        </div>
      </div>
    </div>
  );
}
