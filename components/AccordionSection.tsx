'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { formatARS } from '@/lib/dl1332-data';

interface AccordionSectionProps {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  amount?: number;
  showAmount?: boolean;
  children: React.ReactNode;
}

export function AccordionSection({
  title,
  subtitle,
  open,
  onToggle,
  amount,
  showAmount = false,
  children,
}: AccordionSectionProps) {
  return (
    <section className="mb-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-300/85 shadow-[0_10px_28px_-10px_rgba(15,35,66,0.16)] overflow-hidden transition-shadow duration-150 hover:shadow-[0_14px_34px_-10px_rgba(15,35,66,0.22)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#163F70] ${
          open
            ? 'bg-[#0F2B4C] text-white'
            : 'bg-white/95 text-[#0F2B4C] hover:bg-[#F0F5FA]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <ChevronDown
            className={`w-5 h-5 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180 text-sky-200' : 'text-[#163F70]'
            }`}
          />
          <div className="min-w-0">
            <h2
              className={`text-[15.5px] font-bold tracking-tight leading-snug ${
                open ? 'text-white' : 'text-[#0F2B4C]'
              }`}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className={`text-xs mt-0.5 ${
                  open ? 'text-sky-100/85' : 'text-slate-600'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {showAmount && amount !== undefined && (
          <span
            className={`font-mono text-sm sm:text-[15px] font-semibold tabular-nums shrink-0 px-2.5 py-1 rounded-md ${
              open
                ? 'bg-white/15 text-emerald-200 border border-white/20'
                : 'bg-emerald-50 text-[#0B6649] border border-emerald-200/80'
            }`}
          >
            {formatARS(amount)}
          </span>
        )}
      </button>

      {open && (
        <div className="p-5 sm:p-6 border-t border-slate-200/80 bg-white/95">
          {children}
        </div>
      )}
    </section>
  );
}
