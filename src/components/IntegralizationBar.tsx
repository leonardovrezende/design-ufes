import { Check, Lock, Minus, Plus, Unlock } from 'lucide-react';
import type { BlockProgress, IntegralizationSummary } from '../engine/ppcEngine';

interface IntegralizationBarProps {
  summary: IntegralizationSummary;
  onChangeComplementaryHours: (nextHours: number) => void;
  onNavigateBlock?: (block: BlockProgress['id']) => void;
}

export function IntegralizationBar({
  summary,
  onChangeComplementaryHours,
  onNavigateBlock,
}: IntegralizationBarProps) {
  const { basicCycleGate, blocks } = summary;

  const blockItems: {
    data: BlockProgress;
    shortLabel: string;
    gateMarkerPercent?: number;
  }[] = [
    {
      data: blocks.ciclo_basico,
      shortLabel: 'Ciclo Básico',
      gateMarkerPercent: 75, // 900h / 1200h
    },
    { data: blocks.profissionalizante, shortLabel: 'Profissionalizantes' },
    { data: blocks.transversal, shortLabel: 'Transversais' },
    { data: blocks.extensao_pic, shortLabel: 'Extensão · PIC' },
    { data: blocks.atividades_complementares, shortLabel: 'Complementares' },
  ];

  return (
    <section
      aria-label="Resumo de integralização curricular"
      className="border-b border-[#141413] bg-white"
    >
      <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6">
        {/* Top strip: Total integralization + 900h Basic Cycle Gate status */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E3DC]">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#57534E]">
                Integralização
              </span>
              <span className="font-mono text-lg font-semibold tabular-nums text-[#141413]">
                {summary.effectiveCompletedHours}h
              </span>
              {summary.effectiveProjectedHours > summary.effectiveCompletedHours && (
                <span className="font-mono text-xs font-medium tabular-nums text-[#1D4ED8]">
                  → {summary.effectiveProjectedHours}h c/ planejadas
                </span>
              )}
              <span className="font-mono text-xs tabular-nums text-[#78716C]">
                / {summary.totalRequiredHours}h ({summary.completedPercent}%)
              </span>
            </div>

            {summary.readyToGraduate ? (
              <span className="inline-flex items-center gap-1 border border-[#15803D] bg-[#F0FDF4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#15803D]">
                <Check className="h-3 w-3" /> Integralização completa
              </span>
            ) : summary.readyToGraduateWithPlanned ? (
              <span className="inline-flex items-center gap-1 border border-[#1D4ED8] bg-[#EFF6FF] px-2 py-0.5 font-mono text-[11px] font-medium text-[#1D4ED8]">
                Integraliza com planejadas
              </span>
            ) : null}
          </div>

          {/* 900h Gate indicator */}
          <div className="flex items-center gap-2">
            {basicCycleGate.unlocked ? (
              <span className="inline-flex items-center gap-1.5 border border-[#15803D]/40 bg-[#F0FDF4] px-2.5 py-1 font-mono text-[11px] font-medium text-[#166534]">
                <Unlock className="h-3.5 w-3.5" />
                Trava do Ciclo Básico liberada ({basicCycleGate.completedHours}h / 900h)
              </span>
            ) : basicCycleGate.unlockedWithPlanned ? (
              <span className="inline-flex items-center gap-1.5 border border-[#B45309]/40 bg-[#FFFBEB] px-2.5 py-1 font-mono text-[11px] font-medium text-[#92400E]">
                <Unlock className="h-3.5 w-3.5" />
                Libera com planejadas ({basicCycleGate.completedHours}h →{' '}
                {basicCycleGate.projectedHours}h / 900h)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 border border-[#D6D3CB] bg-[#F7F6F2] px-2.5 py-1 font-mono text-[11px] font-medium text-[#44403C]">
                <Lock className="h-3.5 w-3.5 text-[#78716C]" />
                Trava 75% do Básico: faltam{' '}
                <strong className="tabular-nums text-[#141413]">
                  {basicCycleGate.remainingToUnlock}h
                </strong>{' '}
                (para 900h)
              </span>
            )}
          </div>
        </div>

        {/* 5 Official Blocks Grid */}
        <div className="mt-3 grid grid-cols-2 gap-px border border-[#E5E3DC] bg-[#E5E3DC] sm:grid-cols-3 lg:grid-cols-5">
          {blockItems.map(({ data, shortLabel, gateMarkerPercent }) => {
            const isComp = data.id === 'atividades_complementares';
            const plannedDelta = Math.max(
              0,
              data.projectedPercent - data.completedPercent
            );

            return (
              <div
                key={data.id}
                className={`flex flex-col justify-between bg-white px-3 py-2.5 ${
                  isComp ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  {onNavigateBlock && !isComp ? (
                    <button
                      type="button"
                      onClick={() => onNavigateBlock(data.id)}
                      className="text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-[#44403C] hover:text-[#141413] hover:underline underline-offset-2"
                    >
                      {shortLabel}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#44403C]">
                      {shortLabel}
                    </span>
                  )}

                  {data.fulfilled && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[#15803D]"
                      aria-label="Bloco completo"
                    />
                  )}
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <div className="font-mono text-xs tabular-nums">
                    <span className="font-semibold text-[#141413]">
                      {data.completedHours}h
                    </span>
                    {data.plannedHours > 0 && (
                      <span className="text-[#1D4ED8]">
                        +{data.plannedHours}h
                      </span>
                    )}
                    <span className="text-[#78716C]">
                      {' '}
                      / {data.requiredHours}h
                    </span>
                  </div>

                  {isComp ? (
                    <div className="inline-flex items-center border border-[#D6D3CB]">
                      <button
                        type="button"
                        aria-label="Diminuir 15 horas complementares"
                        onClick={() =>
                          onChangeComplementaryHours(
                            Math.max(0, summary.complementaryHours - 15)
                          )
                        }
                        className="px-1.5 py-0.5 text-[#44403C] hover:bg-[#F7F6F2] disabled:opacity-30"
                        disabled={summary.complementaryHours <= 0}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Adicionar 15 horas complementares"
                        onClick={() =>
                          onChangeComplementaryHours(
                            Math.min(360, summary.complementaryHours + 15)
                          )
                        }
                        className="border-l border-[#D6D3CB] px-1.5 py-0.5 text-[#44403C] hover:bg-[#F7F6F2]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  ) : data.extraCompletedHours > 0 ? (
                    <span className="font-mono text-[10px] text-[#78716C]">
                      +{data.extraCompletedHours}h extra
                    </span>
                  ) : null}
                </div>

                {/* Progress Bar with optional 75% gate tick */}
                <div className="relative mt-2 h-1.5 w-full bg-[#ECEAE4]">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#141413] transition-all duration-200"
                    style={{ width: `${data.completedPercent}%` }}
                  />
                  {plannedDelta > 0 && (
                    <div
                      className="bg-planned-stripe absolute inset-y-0 transition-all duration-200"
                      style={{
                        left: `${data.completedPercent}%`,
                        width: `${plannedDelta}%`,
                      }}
                    />
                  )}
                  {gateMarkerPercent !== undefined && (
                    <div
                      title="Trava de 900h (75% do Ciclo Básico)"
                      className="absolute -top-0.5 -bottom-0.5 w-[2px] bg-[#B45309]"
                      style={{ left: `${gateMarkerPercent}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
