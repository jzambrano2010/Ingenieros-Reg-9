'use client';

import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Plus,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AppState,
  ArqTask,
  Art28State,
  CalcResult,
  CAT,
  computeAportes,
  createInitialArqTask,
  createInitialIngTask,
  formatARS,
  getAportesLines,
  IngTask,
  LBL,
  R63,
  TAB_KEYS,
  TAS,
  UnitItem,
} from '@/lib/dl1332-data';
import { AccordionSection } from './AccordionSection';
import {
  Art28Section,
  BreakdownBox,
  CheckboxInput,
  MoneyInput,
  NumberInput,
  SelectInput,
  TextInput,
} from './FormControls';

interface TabToolbarProps {
  onCalculate: () => void;
  onPrint: () => void;
  extraAction?: React.ReactNode;
}

function TabToolbar({ onCalculate, onPrint, extraAction }: TabToolbarProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/92 backdrop-blur-md border border-slate-300/80 px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onCalculate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0D7A58] hover:bg-[#0B6649] active:scale-[0.99] text-white font-semibold text-sm px-5 py-2.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
        >
          <Calculator className="w-4 h-4 shrink-0" />
          <span>Calcular</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-2 rounded-lg border border-[#163F70] bg-white hover:bg-[#EEF4FB] text-[#0F2B4C] font-semibold text-sm px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Printer className="w-4 h-4 shrink-0" />
          <span>Imprimir PDF</span>
        </button>
      </div>
      {extraAction}
    </div>
  );
}

function TabTotalCard({
  tabIndex,
  result,
  state,
  shown,
}: {
  tabIndex: number;
  result: CalcResult;
  state: AppState;
  shown: boolean;
}) {
  if (!shown) return null;
  const keys = TAB_KEYS[tabIndex] || [];
  const a = computeAportes(keys, result, state);
  const activeItems = keys.filter((k) => (result.totals[k] || 0) > 0);
  const aportesLines = getAportesLines(a, state).slice(1);

  return (
    <div className="mt-4 rounded-xl bg-white/95 backdrop-blur-md border-2 border-[#0D7A58] shadow-[0_10px_28px_-10px_rgba(13,122,88,0.22)] p-5 space-y-2.5">
      <div className="text-xs font-semibold text-slate-600">
        {activeItems.length > 0
          ? activeItems
              .map((k) => `${LBL[k]}: ${formatARS(result.totals[k])}`)
              .join(' · ')
          : 'Sin honorarios cargados'}
      </div>
      <div className="space-y-1 border-t border-slate-200 pt-2.5">
        {aportesLines.map((line, i) => (
          <div
            key={i}
            className="flex items-baseline justify-between gap-4 text-[13.5px] text-slate-700"
          >
            <span>{line.label}</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
              {formatARS(line.value)}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-t-2 border-emerald-200 pt-3">
        <span className="text-base font-bold text-[#0F2B4C]">
          Costo total comitente
        </span>
        <span className="font-mono text-xl font-bold text-[#0B6649] tabular-nums">
          {formatARS(a.g)}
        </span>
      </div>
    </div>
  );
}

interface CalculatorTabsProps {
  activeTab: number; // 0..6
  state: AppState;
  result: CalcResult;
  shown: boolean;
  destList: [string, number][];
  openSections: Record<string, boolean>;
  onToggleSection: (key: string) => void;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onUploadAranceles: (data: {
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
  }) => void;
  onCalculate: () => void;
  onPrint: () => void;
  onShowHon: () => void;
}

export function CalculatorTabs({
  activeTab,
  state,
  result,
  shown,
  destList,
  openSections,
  onToggleSection,
  onUpdateState,
  onUploadAranceles,
  onCalculate,
  onPrint,
  onShowHon,
}: CalculatorTabsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const setField = <K extends keyof AppState>(field: K, value: AppState[K]) => {
    onUpdateState((prev) => ({ ...prev, [field]: value }));
  };

  const setArt28 = (tabIdx: number, next: Art28State) => {
    onUpdateState((prev) => ({
      ...prev,
      a28: { ...prev.a28, [tabIdx]: next },
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const txt = String(ev.target?.result || '');
        let data: Record<string, unknown> | null = null;
        if (file.name.endsWith('.json') || txt.trim().startsWith('{')) {
          data = JSON.parse(txt);
        } else {
          const matches = txt.match(/[\d.]+/g);
          if (matches && matches.length > 0) {
            data = { T: matches[0] };
          }
        }
        if (data) {
          onUploadAranceles(data);
          setUploadStatus({
            ok: true,
            text: `Planilla cargada: ${file.name}`,
          });
        } else {
          throw new Error('Formato no reconocido');
        }
      } catch {
        setUploadStatus({
          ok: false,
          text: 'Error al procesar el archivo',
        });
      }
    };
    reader.readAsText(file);
  };

  // Arq task helpers
  const updateArqTask = (id: number, patch: Partial<ArqTask>) => {
    onUpdateState((prev) => ({
      ...prev,
      arqTasks: prev.arqTasks.map((t) => {
        if (t.id !== id) return t;
        const merged = { ...t, ...patch };
        if (!merged.dt) merged.rep116 = false;
        return merged;
      }),
    }));
  };

  const addArqTask = () => {
    onUpdateState((prev) => {
      const nextId =
        prev.arqTasks.reduce((m, t) => Math.max(m, t.id), 0) + 1;
      return {
        ...prev,
        arqTasks: [...prev.arqTasks, createInitialArqTask(nextId)],
      };
    });
  };

  const removeArqTask = (id: number) => {
    onUpdateState((prev) => ({
      ...prev,
      arqTasks: prev.arqTasks.filter((t) => t.id !== id),
    }));
  };

  // Ing task helpers
  const updateIngTask = (id: number, patch: Partial<IngTask>) => {
    onUpdateState((prev) => ({
      ...prev,
      ingTasks: prev.ingTasks.map((t) =>
        t.id === id ? { ...t, ...patch } : t
      ),
    }));
  };

  const addIngTask = () => {
    onUpdateState((prev) => {
      const nextId =
        prev.ingTasks.reduce((m, t) => Math.max(m, t.id), 0) + 1;
      return {
        ...prev,
        ingTasks: [...prev.ingTasks, createInitialIngTask(nextId)],
      };
    });
  };

  const removeIngTask = (id: number) => {
    onUpdateState((prev) => ({
      ...prev,
      ingTasks: prev.ingTasks.filter((t) => t.id !== id),
    }));
  };

  // Unit items helpers
  const addUnitItem = (kind: 'm' | 'p') => {
    const key = kind === 'm' ? 'itemsM' : 'itemsP';
    onUpdateState((prev) => {
      const list = prev[key];
      const nextId = list.reduce((m, it) => Math.max(m, it.id), 0) + 1;
      return {
        ...prev,
        [key]: [...list, { id: nextId, s: 0, q: '1' }],
      };
    });
  };

  const updateUnitItem = (
    kind: 'm' | 'p',
    id: number,
    patch: Partial<UnitItem>
  ) => {
    const key = kind === 'm' ? 'itemsM' : 'itemsP';
    onUpdateState((prev) => ({
      ...prev,
      [key]: prev[key].map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const removeUnitItem = (kind: 'm' | 'p', id: number) => {
    const key = kind === 'm' ? 'itemsM' : 'itemsP';
    onUpdateState((prev) => ({
      ...prev,
      [key]: prev[key].filter((it) => it.id !== id),
    }));
  };

  // TAB 0: DATOS
  if (activeTab === 0) {
    return (
      <div>
        <AccordionSection
          title="Profesional y comitente"
          open={!!openSections.d_prof}
          onToggle={() => onToggleSection('d_prof')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <TextInput
              label="Profesional"
              value={state.pn}
              onChange={(v) => setField('pn', v)}
            />
            <TextInput
              label="Matrícula (MP)"
              value={state.pm}
              onChange={(v) => setField('pm', v)}
            />
            <TextInput
              label="Especialidad"
              value={state.pe}
              onChange={(v) => setField('pe', v)}
            />
            <TextInput
              label="Comitente / razón social"
              value={state.cn}
              onChange={(v) => setField('cn', v)}
            />
            <TextInput
              label="CUIT / DNI"
              value={state.cc}
              onChange={(v) => setField('cc', v)}
            />
            <TextInput
              label="Domicilio"
              value={state.cd}
              onChange={(v) => setField('cd', v)}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Propiedad"
          open={!!openSections.d_prop}
          onToggle={() => onToggleSection('d_prop')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <TextInput
              label="Ubicación / dirección"
              value={state.pu}
              onChange={(v) => setField('pu', v)}
            />
            <TextInput
              label="Localidad / departamento"
              value={state.pl}
              onChange={(v) => setField('pl', v)}
            />
            <TextInput
              label="Nomenclatura catastral"
              value={state.pc}
              onChange={(v) => setField('pc', v)}
            />
            <TextInput
              label="Matrícula / dominio"
              value={state.pd}
              onChange={(v) => setField('pd', v)}
            />
            <TextInput
              label="Superficie del inmueble"
              value={state.ps}
              onChange={(v) => setField('ps', v)}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Parámetros vigentes"
          open={!!openSections.d_param}
          onToggle={() => onToggleSection('d_param')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <MoneyInput
              label="T · valor base por m² (Acta 14)"
              value={state.T}
              onChange={(v) => setField('T', v)}
            />
            <NumberInput
              label="Caja Ley 8470 (%)"
              value={state.rc}
              onChange={(v) => setField('rc', v)}
            />
            <NumberInput
              label="Caja para relevamientos, a cargo del comitente (%)"
              value={state.rr}
              onChange={(v) => setField('rr', v)}
            />
            <NumberInput
              label="Visado Colegio (%)"
              value={state.rk}
              onChange={(v) => setField('rk', v)}
            />
            <NumberInput
              label="Recargo arbustos/malezas (%)"
              value={state.r1}
              onChange={(v) => setField('r1', v)}
            />
            <NumberInput
              label="Recargo montes/serranía (%)"
              value={state.r2}
              onChange={(v) => setField('r2', v)}
            />
            <NumberInput
              label="Recargo cenagoso/montaña (%)"
              value={state.r3}
              onChange={(v) => setField('r3', v)}
            />
          </div>
          <p className="mt-3 text-xs text-slate-600">
            Los aportes y los recargos del Art. 57 no figuran en las planillas
            adjuntas: son editables, verifíquelos.
          </p>
        </AccordionSection>

        <AccordionSection
          title="Planilla de Aranceles"
          open={!!openSections.d_planilla}
          onToggle={() => onToggleSection('d_planilla')}
        >
          <div className="rounded-lg bg-[#F4F8FC] border border-slate-200 p-4 text-sm text-slate-800 space-y-1">
            <div className="font-bold text-[#0F2B4C]">
              Liquidación de honorarios, aportes y costo total para el
              comitente.
            </div>
            <div>
              <strong>Vigencia:</strong> Acta Acuerdo N° 14, 6° período de
              convergencia · 01/10/2026 – 31/03/2027
            </div>
            <div>
              <strong>Entorno:</strong> Provincia de Córdoba · Decreto Ley
              1332-C-56 · valor base $ 972.000/m²
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2B4C] hover:bg-[#163F70] text-white font-semibold text-sm px-4 py-2.5 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>
                Subir Planilla de aranceles vigentes y valores por m²
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.js,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            {uploadStatus && (
              <span
                className={`text-xs font-semibold ${
                  uploadStatus.ok ? 'text-[#0D7A58]' : 'text-red-700'
                }`}
              >
                {uploadStatus.text}
              </span>
            )}
          </div>
          <p className="mt-2.5 text-xs font-semibold text-slate-600">
            Utilizar en caso de que se necesite calcular distinto al Acta 14 6to
            período de convergencia.
          </p>
        </AccordionSection>
      </div>
    );
  }

  // TAB 1: ARQUITECTURA
  if (activeTab === 1) {
    const arqHeaderTotal =
      (result.totals.arq || 0) +
      (result.totals.rel || 0) +
      (result.totals.r109 || 0);

    return (
      <div>
        <TabToolbar onCalculate={onCalculate} onPrint={onPrint} />

        <AccordionSection
          title="Proyecto y dirección técnica (Arts. 78–86), Relevamiento (Art. 63, 109) y Representación Técnica (Art. 116)"
          open={!!openSections.arq}
          onToggle={() => onToggleSection('arq')}
          amount={arqHeaderTotal}
          showAmount={shown}
        >
          <div className="space-y-4">
            {state.arqTasks.map((task, idx) => {
              const isProj = task.k === 0 || task.k === 5;
              const det = result.arqDetails[task.id];
              return (
                <div
                  key={task.id}
                  className="rounded-xl border border-slate-200 bg-[#F9FBFD] p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3 mb-4">
                    <h3 className="text-sm font-bold text-[#0F2B4C]">
                      Tarea {idx + 1}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeArqTask(task.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Borrar Tarea</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <SelectInput
                      label="Intervención"
                      value={task.k}
                      onChange={(k) => updateArqTask(task.id, { k })}
                      options={[
                        ['Proyecto y dirección (Art. 78)', 0],
                        [
                          'Art. 116) Representación Técnica de empresas constructoras',
                          5,
                        ],
                        ...R63.map(
                          (r, j) => [r.n, j + 1] as [string, number]
                        ),
                      ]}
                    />
                    <SelectInput
                      label="Clase de obra (Art. 76)"
                      value={task.c}
                      onChange={(c) => updateArqTask(task.id, { c })}
                      options={[
                        ['1ª clase · obras en general', 1],
                        ['2ª clase · muebles, decoración', 2],
                      ]}
                    />
                    <SelectInput
                      label="Destino (valor/m²)"
                      value={task.d}
                      onChange={(d) => updateArqTask(task.id, { d })}
                      options={destList.map((x, j) => [
                        x[0] + (x[1] ? ` (${x[1]})` : ''),
                        j,
                      ])}
                    />
                    <SelectInput
                      label="Zona sísmica"
                      value={task.z}
                      onChange={(z) => updateArqTask(task.id, { z })}
                      options={[
                        ['Zona 0', 0],
                        ['Zona 1 en adelante (+10%)', 1],
                      ]}
                    />
                    <NumberInput
                      label="Superficie cubierta (m²)"
                      value={task.cub}
                      onChange={(cub) => updateArqTask(task.id, { cub })}
                    />
                    <NumberInput
                      label="Semicubierta (m², computa 50%)"
                      value={task.semi}
                      onChange={(semi) => updateArqTask(task.id, { semi })}
                    />
                    <MoneyInput
                      label="Monto de obra manual / presupuesto (anula m²·$)"
                      value={task.man}
                      onChange={(man) => updateArqTask(task.id, { man })}
                    />
                    <NumberInput
                      label="% de avance de obra (dirección / conducción)"
                      value={task.av}
                      onChange={(av) => updateArqTask(task.id, { av })}
                    />
                    {isProj && (
                      <SelectInput
                        label="Etapa de proyecto (Art. 79)"
                        value={task.e}
                        onChange={(e) => updateArqTask(task.id, { e })}
                        options={[
                          ['Proyecto completo (60%)', 60],
                          ['Planos generales y detalles (40%)', 40],
                          ['Croquis + anteproyecto (20%)', 20],
                          ['Croquis preliminares (5%)', 5],
                          ['Sin proyecto, solo dirección', 0],
                        ]}
                      />
                    )}
                  </div>

                  {isProj ? (
                    <div className="mt-4 pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <CheckboxInput
                        label="Dirección Técnica (40% de Honorario Base Art. 78)"
                        note="(luces de H°A° > 5,50 m o Luces de Estr.Met. > 10 m)"
                        checked={task.dt}
                        onChange={(dt) => updateArqTask(task.id, { dt })}
                      />
                      <CheckboxInput
                        label="Conducción Técnica (4% de Monto de Obra)"
                        checked={task.ct}
                        onChange={(ct) => updateArqTask(task.id, { ct })}
                      />
                      <CheckboxInput
                        label="Representación Técnica (Art. 116)"
                        checked={task.rep116}
                        disabled={!task.dt}
                        onChange={(rep116) =>
                          updateArqTask(task.id, { rep116 })
                        }
                      />
                      <CheckboxInput
                        label="Ajuste alzado >75% (−10% dirección, Art. 80)"
                        checked={task.alz}
                        onChange={(alz) => updateArqTask(task.id, { alz })}
                      />
                      <CheckboxInput
                        label="Vivienda económica ≤60 m² (−50%, 1ª clase)"
                        checked={task.econ}
                        onChange={(econ) => updateArqTask(task.id, { econ })}
                      />
                      <CheckboxInput
                        label="Tramitación municipal/crédito (+0,3%, Art. 86)"
                        checked={task.tram}
                        onChange={(tram) => updateArqTask(task.id, { tram })}
                      />
                      <CheckboxInput
                        label="Administración directa (+10%, Art. 80)"
                        checked={task.adm}
                        onChange={(adm) => updateArqTask(task.id, { adm })}
                      />
                    </div>
                  ) : (
                    <div className="mt-4 pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <CheckboxInput
                        label="Venta en propiedad horizontal (+15% s/Art. 63)"
                        checked={task.ph}
                        onChange={(ph) => updateArqTask(task.id, { ph })}
                      />
                      <SelectInput
                        label="Registro Diferenciado CIC (Acta Acuerdo 9)"
                        value={task.rd}
                        onChange={(rd) => updateArqTask(task.id, { rd })}
                        options={[
                          ['Vivienda (0,25 a 1% según m² totales)', 0],
                          ['Galpón / tinglado (0,50 o 1%)', 1],
                          ['Vivienda de interés social ≤35 pts (exenta)', 2],
                          ['Otra construcción (1%)', 3],
                        ]}
                      />
                    </div>
                  )}

                  <BreakdownBox lines={det?.lines || []} visible={shown} />
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={addArqTask}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#163F70] bg-[#EEF4FB] hover:bg-[#163F70] text-[#0F2B4C] hover:text-white font-semibold text-sm px-4 py-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar tarea de arquitectura</span>
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-600">
            Relevamientos: se aplica obligatoriamente Art. 63 + Art. 109 sobre
            el monto de obra, y se discrimina el Registro Diferenciado (Acta
            Acuerdo 9) dentro de los aportes al CIC.
          </p>
        </AccordionSection>

        <Art28Section
          tabIndex={1}
          data={state.a28[1]}
          onChange={setArt28}
          open={!!openSections.a281}
          onToggle={() => onToggleSection('a281')}
          amount={result.totals.a281 || 0}
          showAmount={shown}
        />

        <TabTotalCard
          tabIndex={1}
          result={result}
          state={state}
          shown={shown}
        />
      </div>
    );
  }

  // TAB 2: MENSURAS
  if (activeTab === 2) {
    const comb = state.u_sub || state.u_ph;
    return (
      <div>
        <TabToolbar
          onCalculate={onCalculate}
          onPrint={onPrint}
          extraAction={
            <button
              type="button"
              onClick={onShowHon}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-[#F4F8FC] hover:bg-[#E7F0FA] text-[#0F2B4C] font-semibold text-xs sm:text-sm px-3.5 py-2 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0 text-[#163F70]" />
              <span>
                Consultar honorarios sugeridos de agrimensura (Oct 2026)
              </span>
            </button>
          }
        />

        <AccordionSection
          title="Mensura urbana (Art. 53 · Protocolo V02)"
          open={!!openSections.urb}
          onToggle={() => onToggleSection('urb')}
          amount={result.totals.urb || 0}
          showAmount={shown}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <SelectInput
              label="Tipo de mensura"
              value={state.u_t}
              onChange={(v) => setField('u_t', v)}
              options={[
                ['Mensura particular (general)', 0],
                ['Posesión – juicio prescripción (sede judicial)', 0],
                ['Posesión – saneamiento de títulos Ley 9150', 0],
                ['Parcial – concesión de uso', 0],
                ['Parcial – servidumbre', 0],
                ['Parcial – desafectación dominio público', 0],
                ['Parcial – expropiación', 0],
                ['Parcial – transferencia al Estado', 0],
                ['Derechos de superficie', 0],
                ['Inscripción de título en RGP', 0],
                ['Posesión – prescripción en sede administrativa', 1],
                ['Judicial – mensura y deslinde', 1],
                ['Judicial – simple mensura', 1],
              ]}
            />
            <SelectInput
              label="Tipo y estado del terreno (Art. 57)"
              value={state.te}
              onChange={(v) => setField('te', v)}
              options={[
                ['Firme, llano y limpio', 0],
                ['Arbustos y/o malezas', 1],
                ['Montes o serranía', 2],
                ['Cenagoso o montaña', 3],
              ]}
            />
            <NumberInput
              label="LU · perímetro parcela (m)"
              value={state.u_lu}
              onChange={(v) => setField('u_lu', v)}
            />
            <NumberInput
              label="P · perímetro edificación (m)"
              value={state.u_p}
              onChange={(v) => setField('u_p', v)}
            />
            <NumberInput
              label="SM · sup. cubierta mejoras (m²)"
              value={state.u_sm}
              onChange={(v) => setField('u_sm', v)}
            />
            {!comb && (
              <NumberInput
                label="CPM · parcelas (0–20)"
                value={state.u_cp}
                onChange={(v) => setField('u_cp', v)}
              />
            )}
            <MoneyInput
              label="VV · valor venal libre de mejoras (Art. 56)"
              value={state.u_vv}
              onChange={(v) => setField('u_vv', v)}
            />
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <CheckboxInput
              label="Combinar con Subdivisión urbana (Art. 52)"
              checked={state.u_sub}
              onChange={(v) => setField('u_sub', v)}
            />
            <CheckboxInput
              label="Combinar con Subdivisión en PH"
              checked={state.u_ph}
              onChange={(v) => setField('u_ph', v)}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            <NumberInput
              label="Subdivisión: n° de lotes"
              value={state.u_nl}
              onChange={(v) => setField('u_nl', v)}
            />
            <SelectInput
              label="Manzana / lotes"
              value={state.u_ir}
              onChange={(v) => setField('u_ir', v)}
              options={[
                ['Rectangulares', 0],
                ['Irregulares', 1],
              ]}
            />
            <div className="pb-2">
              <CheckboxInput
                label="Incluir amojonamiento de lotes"
                checked={state.u_am}
                onChange={(v) => setField('u_am', v)}
              />
            </div>
            <NumberInput
              label="PH: CUF · unidades funcionales"
              value={state.u_cuf}
              onChange={(v) => setField('u_cuf', v)}
            />
            <NumberInput
              label="PH: NP · n° de plantas"
              value={state.u_np}
              onChange={(v) => setField('u_np', v)}
            />
            <NumberInput
              label="PH: SCT · sup. cubierta total (m²)"
              value={state.u_sct}
              onChange={(v) => setField('u_sct', v)}
            />
          </div>

          <p className="mt-3 text-xs text-slate-600">
            HM = 2.305·(LU+P) + A56, mínimo Art. 53 $875.540. Con tareas
            combinadas no se aplica el adicional DGC (Res. 793/17). Mínimo del
            protocolo: 2·gabinete + 2·terreno.
          </p>
          <BreakdownBox lines={result.urbLines} visible={shown} />
        </AccordionSection>

        <AccordionSection
          title="Mensura rural (Art. 49)"
          open={!!openSections.rur}
          onToggle={() => onToggleSection('rur')}
          amount={result.totals.rur || 0}
          showAmount={shown}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <NumberInput
              label="L · longitud de perímetro (km)"
              value={state.r_l}
              onChange={(v) => setField('r_l', v)}
            />
            <MoneyInput
              label="Valor venal (Art. 56)"
              value={state.r_vv}
              onChange={(v) => setField('r_vv', v)}
            />
            <CheckboxInput
              label="S(ha) < P(hn): adicional por km"
              checked={state.r_sp}
              onChange={(v) => setField('r_sp', v)}
            />
            <CheckboxInput
              label="Judicial / pericial (+25%, Art. 66)"
              checked={state.r_j}
              onChange={(v) => setField('r_j', v)}
            />
          </div>
          <p className="mt-3 text-xs text-slate-600">
            H = a + b·L + A (+ adicional por km). El recargo de terreno usa el
            selector de terreno de mensura urbana. Art. 50 y 60 no figuran en
            las planillas.
          </p>
          <BreakdownBox lines={result.rurLines} visible={shown} />
        </AccordionSection>

        <AccordionSection
          title="Topografía (Arts. 43–48)"
          open={!!openSections.top}
          onToggle={() => onToggleSection('top')}
          amount={result.totals.top || 0}
          showAmount={shown}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            <SelectInput
              label="Método"
              value={state.tm}
              onChange={(v) => setField('tm', v)}
              options={[
                ['Art. 43 nivelación sin planimetría, con perfiles', 0],
                ['Art. 43 nivelación sin planimetría, sin perfiles', 1],
                ['Art. 44 nivelación con planimetría, con perfiles', 2],
                ['Art. 44 nivelación con planimetría, sin perfiles', 3],
                ['Art. 45 taquimétrico', 4],
                ['Art. 47 hidrográfico', 5],
                ['Art. 48 a) camino, nivelación sin perfil', 6],
                ['Art. 48 b) camino, nivelación con perfil c/50 m', 7],
                ['Art. 48 c) camino, taquimétrico faja 400 m', 8],
              ]}
            />
            <NumberInput
              label="Cantidad n · S (ha) · puntos · km"
              value={state.tq}
              onChange={(v) => setField('tq', v)}
            />
            <SelectInput
              label="Escala (Art. 45)"
              value={state.tk}
              onChange={(v) => setField('tk', v)}
              options={[
                ['1:10000', 8623],
                ['1:5000', 14455],
                ['1:2000', 20204],
                ['1:1000', 43283],
                ['1:500', 86579],
              ]}
            />
            <div className="pb-2">
              <CheckboxInput
                label="Sin curvas de nivel (−20%)"
                checked={state.tc}
                onChange={(v) => setField('tc', v)}
              />
            </div>
            <MoneyInput
              label="Valor venal (Adicional A, opcional)"
              value={state.tv}
              onChange={(v) => setField('tv', v)}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Otros ítems de precio unitario (Cap. III)"
          open={!!openSections.itm}
          onToggle={() => onToggleSection('itm')}
          amount={result.totals.itm || 0}
          showAmount={shown}
        >
          <div className="space-y-3">
            {state.itemsM.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 bg-[#F9FBFD] p-3.5 grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-3 items-end"
              >
                <SelectInput
                  label="Concepto"
                  value={item.s}
                  onChange={(s) => updateUnitItem('m', item.id, { s })}
                  options={CAT.m.map((c, i) => [
                    `${c[0]} — ${formatARS(c[1])}`,
                    i,
                  ])}
                />
                <NumberInput
                  label="Cantidad"
                  value={item.q}
                  onChange={(q) => updateUnitItem('m', item.id, { q })}
                />
                <button
                  type="button"
                  onClick={() => removeUnitItem('m', item.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Borrar</span>
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => addUnitItem('m')}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#163F70] bg-[#EEF4FB] hover:bg-[#163F70] text-[#0F2B4C] hover:text-white font-semibold text-sm px-4 py-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar ítem</span>
          </button>
        </AccordionSection>

        <Art28Section
          tabIndex={2}
          data={state.a28[2]}
          onChange={setArt28}
          open={!!openSections.a282}
          onToggle={() => onToggleSection('a282')}
          amount={result.totals.a282 || 0}
          showAmount={shown}
        />

        <TabTotalCard
          tabIndex={2}
          result={result}
          state={state}
          shown={shown}
        />
      </div>
    );
  }

  // TAB 3: TASACIONES
  if (activeTab === 3) {
    return (
      <div>
        <TabToolbar onCalculate={onCalculate} onPrint={onPrint} />

        <AccordionSection
          title="Tasaciones y daños (Art. 97)"
          open={!!openSections.tas}
          onToggle={() => onToggleSection('tas')}
          amount={result.totals.tas || 0}
          showAmount={shown}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectInput
              label="Tipo"
              value={state.t_t}
              onChange={(v) => setField('t_t', v)}
              options={TAS.map((t, i) => [t[0], i])}
            />
            <MoneyInput
              label="Valor de la cosa tasada"
              value={state.t_v}
              onChange={(v) => setField('t_v', v)}
            />
          </div>
          <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <CheckboxInput
              label="Extraordinaria (+50%)"
              checked={state.t_x}
              onChange={(v) => setField('t_x', v)}
            />
            <CheckboxInput
              label="Dictamen judicial (+25%, Art. 100)"
              checked={state.t_j}
              onChange={(v) => setField('t_j', v)}
            />
            <CheckboxInput
              label="Daños por comparación antes/después (+25%)"
              checked={state.t_a}
              onChange={(v) => setField('t_a', v)}
            />
          </div>
          <p className="mt-3 text-xs text-slate-600">
            Escala acumulativa por tramos con mínimo. Si hay mediciones o
            cómputos se suma el Cap. III (Art. 99).
          </p>
        </AccordionSection>

        <Art28Section
          tabIndex={3}
          data={state.a28[3]}
          onChange={setArt28}
          open={!!openSections.a283}
          onToggle={() => onToggleSection('a283')}
          amount={result.totals.a283 || 0}
          showAmount={shown}
        />

        <TabTotalCard
          tabIndex={3}
          result={result}
          state={state}
          shown={shown}
        />
      </div>
    );
  }

  // TAB 4: PERICIAS Y REP.
  if (activeTab === 4) {
    return (
      <div>
        <TabToolbar onCalculate={onCalculate} onPrint={onPrint} />

        <AccordionSection
          title="Peritaje y estudios (Arts. 109, 111, 112)"
          open={!!openSections.per}
          onToggle={() => onToggleSection('per')}
          amount={result.totals.per || 0}
          showAmount={shown}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <MoneyInput
              label="Valor en juego del peritaje (Art. 112)"
              value={state.v112}
              onChange={(v) => setField('v112', v)}
            />
            <MoneyInput
              label="Valor del bien en estudio (Art. 109)"
              value={state.v109}
              onChange={(v) => setField('v109', v)}
            />
            <SelectInput
              label="Adicional pericial judicial s/109 (Art. 107)"
              value={state.j109}
              onChange={(v) => setField('j109', v)}
              options={[
                ['Ninguno', 0],
                ['25%', 25],
                ['50%', 50],
              ]}
            />
            <MoneyInput
              label="Honorarios ajenos (asistencia técnica, 10%, Art. 111)"
              value={state.v111}
              onChange={(v) => setField('v111', v)}
            />
          </div>
          <BreakdownBox lines={result.perLines} visible={shown} />
        </AccordionSection>

        <AccordionSection
          title="Representación técnica (Arts. 116–118)"
          open={!!openSections.rep}
          onToggle={() => onToggleSection('rep')}
          amount={result.totals.rep || 0}
          showAmount={shown}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SelectInput
              label="Comitente / tipo"
              value={state.rt}
              onChange={(v) => setField('rt', v)}
              options={[
                ['Estado (Art. 116)', 0],
                ['Privado, 80% (Art. 117)', 1],
                ['Empresa proveedora (Art. 118)', 2],
              ]}
            />
            <MoneyInput
              label="Costo certificado / provisión"
              value={state.rc_v}
              onChange={(v) => setField('rc_v', v)}
            />
            <MoneyInput
              label="Adicionales de obra certificados (+1%)"
              value={state.rc_a}
              onChange={(v) => setField('rc_a', v)}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Consultas, audiencias y gestiones"
          open={!!openSections.itp}
          onToggle={() => onToggleSection('itp')}
          amount={result.totals.itp || 0}
          showAmount={shown}
        >
          <div className="space-y-3">
            {state.itemsP.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 bg-[#F9FBFD] p-3.5 grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-3 items-end"
              >
                <SelectInput
                  label="Concepto"
                  value={item.s}
                  onChange={(s) => updateUnitItem('p', item.id, { s })}
                  options={CAT.p.map((c, i) => [
                    `${c[0]} — ${formatARS(c[1])}`,
                    i,
                  ])}
                />
                <NumberInput
                  label="Cantidad"
                  value={item.q}
                  onChange={(q) => updateUnitItem('p', item.id, { q })}
                />
                <button
                  type="button"
                  onClick={() => removeUnitItem('p', item.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Borrar</span>
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => addUnitItem('p')}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#163F70] bg-[#EEF4FB] hover:bg-[#163F70] text-[#0F2B4C] hover:text-white font-semibold text-sm px-4 py-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar ítem</span>
          </button>
        </AccordionSection>

        <Art28Section
          tabIndex={4}
          data={state.a28[4]}
          onChange={setArt28}
          open={!!openSections.a284}
          onToggle={() => onToggleSection('a284')}
          amount={result.totals.a284 || 0}
          showAmount={shown}
        />

        <TabTotalCard
          tabIndex={4}
          result={result}
          state={state}
          shown={shown}
        />
      </div>
    );
  }

  // TAB 5: INGENIERÍA
  if (activeTab === 5) {
    return (
      <div>
        <TabToolbar onCalculate={onCalculate} onPrint={onPrint} />

        <AccordionSection
          title="Obras de ingeniería (Arts. 77–79) y Representación Técnica (Art. 116)"
          open={!!openSections.ing}
          onToggle={() => onToggleSection('ing')}
          amount={result.totals.ing || 0}
          showAmount={shown}
        >
          <div className="space-y-4">
            {state.ingTasks.map((task, idx) => {
              const isInst = task.t === 2;
              const det = result.ingDetails[task.id];
              return (
                <div
                  key={task.id}
                  className="rounded-xl border border-slate-200 bg-[#F9FBFD] p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3 mb-4">
                    <h3 className="text-sm font-bold text-[#0F2B4C]">
                      Tarea de Ingeniería {idx + 1}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeIngTask(task.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Borrar Tarea</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <SelectInput
                      label="Tipo"
                      value={task.t}
                      onChange={(t) => updateIngTask(task.id, { t })}
                      options={[
                        ['Ingeniería (Art. 78.2)', 0],
                        ['Ingeniería especializada · construcción', 1],
                        [
                          'Ingeniería especializada · instalación (H = A·x + B·y)',
                          2,
                        ],
                      ]}
                    />
                    <SelectInput
                      label="Clase"
                      value={task.c}
                      onChange={(c) => updateIngTask(task.id, { c })}
                      options={[
                        ['1ª', 0],
                        ['2ª', 1],
                        ['3ª', 2],
                      ]}
                    />
                    {!isInst ? (
                      <MoneyInput
                        label="Costo definitivo de la obra"
                        value={task.m}
                        onChange={(m) => updateIngTask(task.id, { m })}
                      />
                    ) : (
                      <>
                        <MoneyInput
                          label="x · costo equipos (elem. primarios)"
                          value={task.x}
                          onChange={(x) => updateIngTask(task.id, { x })}
                        />
                        <MoneyInput
                          label="y · costo instalación (elem. secundarios)"
                          value={task.y}
                          onChange={(y) => updateIngTask(task.id, { y })}
                        />
                      </>
                    )}
                    <SelectInput
                      label="Alcance (Art. 79 b)"
                      value={task.e}
                      onChange={(e) => updateIngTask(task.id, { e })}
                      options={[
                        ['Croquis + anteproyecto + proyecto (70%)', 70],
                        ['Croquis + anteproyecto (40%)', 40],
                        ['Croquis (10%)', 10],
                        ['Solo dirección', 0],
                      ]}
                    />
                    <NumberInput
                      label="% de avance de dirección"
                      value={task.av}
                      onChange={(av) => updateIngTask(task.id, { av })}
                    />
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <CheckboxInput
                      label="Incluye dirección (30%)"
                      checked={task.d}
                      onChange={(d) => updateIngTask(task.id, { d })}
                    />
                    <CheckboxInput
                      label="Representación Técnica (Art. 116)"
                      checked={task.rep116}
                      onChange={(rep116) =>
                        updateIngTask(task.id, { rep116 })
                      }
                    />
                  </div>

                  <BreakdownBox lines={det?.lines || []} visible={shown} />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addIngTask}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#163F70] bg-[#EEF4FB] hover:bg-[#163F70] text-[#0F2B4C] hover:text-white font-semibold text-sm px-4 py-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar tarea de ingeniería</span>
          </button>
        </AccordionSection>

        <Art28Section
          tabIndex={5}
          data={state.a28[5]}
          onChange={setArt28}
          open={!!openSections.a285}
          onToggle={() => onToggleSection('a285')}
          amount={result.totals.a285 || 0}
          showAmount={shown}
        />

        <TabTotalCard
          tabIndex={5}
          result={result}
          state={state}
          shown={shown}
        />
      </div>
    );
  }

  // TAB 6: RESUMEN
  const allKeys = Object.keys(LBL);
  const consolidated = computeAportes(allKeys, result, state);
  const aportesLines = getAportesLines(consolidated, state);
  const nonZeroRows = allKeys.filter((k) => (result.totals[k] || 0) > 0);

  return (
    <div>
      <TabToolbar onCalculate={onCalculate} onPrint={onPrint} />

      <section className="rounded-xl bg-white/95 backdrop-blur-md border border-slate-300/85 shadow-[0_12px_32px_-10px_rgba(15,35,66,0.18)] overflow-hidden">
        <div className="bg-[#0F2B4C] px-5 py-4 text-white">
          <h2 className="text-base font-bold tracking-tight">
            Resumen Consolidado de Liquidación
          </h2>
          <p className="text-xs text-sky-100/85 mt-0.5">
            Consolida todas las pestañas, incluidas las compensaciones del Art.
            28 cargadas en cada una.
          </p>
        </div>

        <div className="p-5 sm:p-6">
          {!shown ? (
            <div className="rounded-lg bg-[#F4F8FC] border border-slate-200 px-5 py-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                Presioná <strong>Calcular</strong> para consolidar los
                honorarios y aportes de todas las pestañas.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <tbody>
                    {nonZeroRows.map((k) => (
                      <tr
                        key={k}
                        className="border-b border-slate-200 hover:bg-slate-50/80"
                      >
                        <td className="py-2.5 pr-4 text-slate-800">{LBL[k]}</td>
                        <td className="py-2.5 pl-4 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                          {formatARS(result.totals[k])}
                        </td>
                      </tr>
                    ))}
                    {aportesLines.map((line, i) => (
                      <tr
                        key={`ap-${i}`}
                        className={`border-b border-slate-200 ${
                          i === 0 ? 'bg-[#F0F5FA] font-bold text-[#0F2B4C]' : ''
                        }`}
                      >
                        <td className="py-2.5 pr-4">
                          {i === 0 ? 'Honorarios totales' : line.label}
                        </td>
                        <td className="py-2.5 pl-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                          {formatARS(line.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 rounded-xl bg-emerald-50/90 border-2 border-[#0D7A58] px-5 py-4 flex flex-wrap items-baseline justify-between gap-3">
                <span className="text-base sm:text-lg font-bold text-[#0F2B4C]">
                  Costo total para el comitente
                </span>
                <span className="font-mono text-xl sm:text-2xl font-bold text-[#0B6649] tabular-nums">
                  {formatARS(consolidated.g)}
                </span>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
