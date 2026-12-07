'use client';

import React from 'react';
import {
  formatARS,
  formatMoneyInput,
  LineItem,
  Art28State,
} from '@/lib/dl1332-data';
import { AccordionSection } from './AccordionSection';

const baseInputClasses =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus:border-[#163F70] focus:outline-none focus:ring-2 focus:ring-[#163F70]/20 disabled:bg-slate-100 disabled:text-slate-400';

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 min-w-0">
      <span className="text-[12.5px] font-semibold text-slate-700 leading-tight">
        {label}
      </span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={baseInputClasses}
      />
    </label>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  placeholder = '0',
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 min-w-0">
      <span className="text-[12.5px] font-semibold text-slate-700 leading-tight">
        {label}
      </span>
      <input
        type="number"
        step="any"
        min="0"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${baseInputClasses} font-mono tabular-nums`}
      />
    </label>
  );
}

export function MoneyInput({
  label,
  value,
  onChange,
  placeholder = '0,00',
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 min-w-0">
      <span className="text-[12.5px] font-semibold text-slate-700 leading-tight">
        {label}
      </span>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(formatMoneyInput(e.target.value))}
        className={`${baseInputClasses} font-mono tabular-nums`}
      />
    </label>
  );
}

export function SelectInput({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
  options: [string, number][];
}) {
  return (
    <label className="flex flex-col gap-1.5 min-w-0">
      <span className="text-[12.5px] font-semibold text-slate-700 leading-tight">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={baseInputClasses}
      >
        {options.map(([text, val], idx) => (
          <option key={`${val}-${idx}`} value={val}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckboxInput({
  label,
  checked,
  onChange,
  disabled,
  note,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  note?: string;
}) {
  return (
    <div className="flex flex-col">
      <label
        className={`inline-flex items-start gap-2.5 text-[13.5px] select-none ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-400 text-[#163F70] focus:ring-[#163F70]"
        />
        <span className="text-slate-800 font-medium leading-snug">{label}</span>
      </label>
      {note && (
        <span className="text-[11px] italic text-slate-500 pl-6.5 mt-0.5">
          {note}
        </span>
      )}
    </div>
  );
}

export function BreakdownBox({
  lines,
  visible,
}: {
  lines: LineItem[];
  visible: boolean;
}) {
  if (!visible || lines.length === 0) return null;
  return (
    <div className="mt-4 rounded-lg bg-[#F4F8FC] border border-slate-200/90 px-4 py-3 space-y-1.5">
      {lines.map((line, i) => (
        <div
          key={`${line.label}-${i}`}
          className="flex items-baseline justify-between gap-4 text-[13px] text-slate-700"
        >
          <span>{line.label}</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
            {formatARS(line.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Art28Section({
  tabIndex,
  data,
  onChange,
  open,
  onToggle,
  amount,
  showAmount,
}: {
  tabIndex: number;
  data: Art28State;
  onChange: (tabIndex: number, next: Art28State) => void;
  open: boolean;
  onToggle: () => void;
  amount: number;
  showAmount: boolean;
}) {
  return (
    <AccordionSection
      title="Compensaciones por tiempo — Art. 28"
      open={open}
      onToggle={onToggle}
      amount={amount}
      showAmount={showAmount}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <NumberInput
          label="Días de gabinete ($174.964 c/u)"
          value={data.dg}
          onChange={(dg) => onChange(tabIndex, { ...data, dg })}
        />
        <NumberInput
          label="Días de terreno (10 primeros $188.683 · 20 sig. $160.911 · exceso $129.459)"
          value={data.dt}
          onChange={(dt) => onChange(tabIndex, { ...data, dt })}
        />
        <NumberInput
          label="Días de viaje ($78.692 c/u)"
          value={data.dv}
          onChange={(dv) => onChange(tabIndex, { ...data, dv })}
        />
      </div>
      <p className="mt-3 text-xs text-slate-600">
        Los gastos especiales y viáticos reales los abona el comitente aparte
        (Arts. 27 y 68).
      </p>
    </AccordionSection>
  );
}
