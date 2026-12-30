import { AlertTriangle, Bookmark, Check, Lock } from 'lucide-react';
import type { CourseEvaluation, CourseUserState } from '../engine/ppcEngine';
import type { ThematicAxis } from '../types/ppc';

interface CourseRowProps {
  evaluation: CourseEvaluation;
  axis?: ThematicAxis;
  isSelected: boolean;
  highlightRole?: 'prereq' | 'dependent' | 'foundation' | null;
  onSelect: (code: string) => void;
  onSetState: (code: string, nextState: CourseUserState) => void;
}

export function CourseRow({
  evaluation,
  axis,
  isSelected,
  highlightRole = null,
  onSelect,
  onSetState,
}: CourseRowProps) {
  const {
    course,
    userState,
    availability,
    missingPrerequisiteCodes,
    missingHours,
    hasOrderWarning,
  } = evaluation;

  const isCompleted = userState === 'completed';
  const isPlanned = userState === 'planned';
  const isLocked = availability === 'locked';
  const isAfterPlanned = availability === 'available_after_planned';
  const hasAuditNote = (course.auditNotes?.length ?? 0) > 0;

  const lockHint = (() => {
    const parts: string[] = [];
    if (missingHours) {
      parts.push(
        missingHours.kind === 'ciclo_basico'
          ? `Básico ≥ ${missingHours.required}h`
          : `CH ≥ ${missingHours.required}h`
      );
    }
    if (missingPrerequisiteCodes.length > 0) {
      parts.push(missingPrerequisiteCodes.slice(0, 2).join(', '));
      if (missingPrerequisiteCodes.length > 2) {
        parts.push(`+${missingPrerequisiteCodes.length - 2}`);
      }
    }
    return parts.join(' · ');
  })();

  const toggleCompleted = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSetState(course.code, isCompleted ? 'none' : 'completed');
  };

  const togglePlanned = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSetState(course.code, isPlanned ? 'none' : 'planned');
  };

  let containerClass =
    'group relative flex items-stretch border transition-colors cursor-pointer ';
  if (isSelected) {
    containerClass += 'border-[#141413] ring-1 ring-[#141413] bg-white ';
  } else if (isCompleted) {
    containerClass += 'border-[#141413] bg-[#141413] text-[#F7F6F2] ';
  } else if (isPlanned) {
    containerClass += 'border-[#1D4ED8] bg-[#EFF6FF] text-[#141413] ';
  } else if (highlightRole === 'prereq') {
    containerClass += 'border-[#B45309] bg-[#FFFBEB] text-[#141413] ';
  } else if (highlightRole === 'dependent') {
    containerClass += 'border-[#15803D] bg-[#F0FDF4] text-[#141413] ';
  } else if (highlightRole === 'foundation') {
    containerClass += 'border-[#141413]/50 bg-white text-[#141413] ';
  } else if (isLocked) {
    containerClass += 'border-[#E2DFD7] bg-[#F3F1EC] text-[#44403C] hover:border-[#A8A29E] ';
  } else {
    containerClass += 'border-[#D6D3CB] bg-white text-[#141413] hover:border-[#141413] ';
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(course.code)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(course.code);
        }
      }}
      className={containerClass}
      aria-pressed={isSelected}
    >
      {/* Axis vertical editorial bar */}
      {axis && (
        <span
          className="w-1 shrink-0"
          style={{ backgroundColor: axis.color }}
          title={`Eixo ${axis.code}: ${axis.name}`}
        />
      )}

      <div className="flex min-w-0 flex-1 items-start justify-between gap-2 px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span
              className={`font-mono text-[11px] font-semibold tracking-tight ${
                isCompleted && !isSelected
                  ? 'text-[#D6D3CB]'
                  : 'text-[#57534E]'
              }`}
            >
              {course.code}
            </span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                isCompleted && !isSelected
                  ? 'text-[#A8A29E]'
                  : 'text-[#78716C]'
              }`}
            >
              {course.hours}h
            </span>

            {highlightRole === 'foundation' && (
              <span className="border border-[#141413]/30 bg-[#F7F6F2] px-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#141413]">
                Base dos eixos
              </span>
            )}
            {highlightRole === 'prereq' && (
              <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#B45309]">
                Pré-req
              </span>
            )}
            {highlightRole === 'dependent' && (
              <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#15803D]">
                Desbloqueia
              </span>
            )}

            {hasAuditNote && (
              <span
                title="Possui observação do PDF oficial (mar/2026)"
                className="inline-flex items-center text-[#B45309]"
              >
                <AlertTriangle className="h-3 w-3" />
              </span>
            )}
          </div>

          <p
            className={`mt-0.5 text-[13px] font-medium leading-snug ${
              isCompleted && !isSelected ? 'text-white' : 'text-[#141413]'
            }`}
          >
            {course.name}
          </p>

          {/* Compact availability / lock line */}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {isCompleted ? (
              <span
                className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider ${
                  isSelected ? 'text-[#15803D]' : 'text-[#86EFAC]'
                }`}
              >
                <Check className="h-3 w-3" /> Cursada
                {hasOrderWarning && ' · fora da ordem'}
              </span>
            ) : isPlanned ? (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#1D4ED8]">
                <Bookmark className="h-3 w-3" /> Planejada
                {hasOrderWarning && ' · verificar pré-req'}
              </span>
            ) : availability === 'available' ? (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#15803D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                Liberada
              </span>
            ) : isAfterPlanned ? (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#B45309]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
                Libera c/ planejadas
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#78716C]">
                <Lock className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">{lockHint || 'Travada'}</span>
              </span>
            )}
          </div>
        </div>

        {/* 1-click simulation controls */}
        <div className="flex shrink-0 flex-col gap-1">
          <button
            type="button"
            onClick={toggleCompleted}
            title={isCompleted ? 'Remover de cursadas' : 'Marcar como cursada'}
            aria-label={
              isCompleted
                ? `Remover ${course.name} de cursadas`
                : `Marcar ${course.name} como cursada`
            }
            className={`flex h-6 w-6 items-center justify-center border transition-colors ${
              isCompleted
                ? isSelected
                  ? 'border-[#141413] bg-[#141413] text-white'
                  : 'border-white/40 bg-white text-[#141413]'
                : 'border-[#D6D3CB] bg-white text-[#57534E] hover:border-[#141413] hover:text-[#141413]'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={togglePlanned}
            title={isPlanned ? 'Remover do plano' : 'Marcar como planejada'}
            aria-label={
              isPlanned
                ? `Remover ${course.name} do plano`
                : `Planejar ${course.name}`
            }
            className={`flex h-6 w-6 items-center justify-center border transition-colors ${
              isPlanned
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : isCompleted && !isSelected
                  ? 'border-white/25 bg-transparent text-white/70 hover:border-white hover:text-white'
                  : 'border-[#D6D3CB] bg-white text-[#57534E] hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
            }`}
          >
            <Bookmark className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
