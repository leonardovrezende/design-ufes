import { useMemo } from 'react';
import { CheckCheck } from 'lucide-react';
import {
  exploreAxes,
  type CourseEvaluation,
  type CourseUserState,
  type CurriculumGraph,
} from '../engine/ppcEngine';
import type { AxisId } from '../types/ppc';
import { CourseRow } from './CourseRow';

interface BasicCycleGridProps {
  graph: CurriculumGraph;
  evaluations: Map<string, CourseEvaluation>;
  selectedAxes: AxisId[];
  selectedCourseCode: string | null;
  onSelectCourse: (code: string) => void;
  onSetState: (code: string, nextState: CourseUserState) => void;
  onTogglePeriod: (period: number, completeAll: boolean) => void;
}

export function BasicCycleGrid({
  graph,
  evaluations,
  selectedAxes,
  selectedCourseCode,
  onSelectCourse,
  onSetState,
  onTogglePeriod,
}: BasicCycleGridProps) {
  const periods = useMemo(() => {
    return [1, 2, 3, 4].map((p) => {
      const courses = graph.dataset.courses.filter(
        (c) => c.block === 'ciclo_basico' && c.recommendedPeriod === p
      );
      const allCompleted = courses.every(
        (c) => evaluations.get(c.code)?.userState === 'completed'
      );
      return { period: p, courses, allCompleted };
    });
  }, [graph, evaluations]);

  const foundationBasicCodes = useMemo(() => {
    if (selectedAxes.length === 0) return new Set<string>();
    return exploreAxes(graph, selectedAxes).foundationBasicCodes;
  }, [graph, selectedAxes]);

  const selectedPrereqs = useMemo(
    () =>
      new Set(
        selectedCourseCode ? graph.prerequisitesOf.get(selectedCourseCode) ?? [] : []
      ),
    [graph, selectedCourseCode]
  );
  const selectedDeps = useMemo(
    () =>
      new Set(
        selectedCourseCode ? graph.dependentsOf.get(selectedCourseCode) ?? [] : []
      ),
    [graph, selectedCourseCode]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border border-[#D6D3CB] bg-white p-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            1º ao 4º Período · 20 Obrigatórias · 1.200h
          </p>
          <h2 className="mt-0.5 text-base font-semibold text-[#141413]">
            Ciclo Básico & Trava de 900h (75%)
          </h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Cumprir 15 das 20 disciplinas (900h) destrava o acesso ao Ciclo
            Avançado.
            {selectedAxes.length > 0 && (
              <span>
                {' '}
                Disciplinas marcadas como <strong>Base dos eixos</strong> são
                pré-requisitos da combinação que você selecionou.
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {periods.map(({ period, courses, allCompleted }) => (
          <section
            key={period}
            className="border border-[#D6D3CB] bg-white p-3.5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#141413] pb-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-sm font-semibold tabular-nums text-[#141413]">
                  {period}º Período
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#78716C]">
                  300h · 5 disciplinas
                </span>
              </div>
              <button
                type="button"
                onClick={() => onTogglePeriod(period, !allCompleted)}
                className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                  allCompleted
                    ? 'border-[#141413] bg-[#141413] text-white'
                    : 'border-[#D6D3CB] bg-[#FAF9F6] text-[#44403C] hover:border-[#141413] hover:text-[#141413]'
                }`}
              >
                <CheckCheck className="h-3 w-3" />
                {allCompleted ? 'Desmarcar' : 'Marcar período'}
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {courses.map((course) => {
                const ev = evaluations.get(course.code)!;
                const role = selectedPrereqs.has(course.code)
                  ? 'prereq'
                  : selectedDeps.has(course.code)
                    ? 'dependent'
                    : foundationBasicCodes.has(course.code)
                      ? 'foundation'
                      : null;

                return (
                  <CourseRow
                    key={course.code}
                    evaluation={ev}
                    isSelected={selectedCourseCode === course.code}
                    highlightRole={role}
                    onSelect={onSelectCourse}
                    onSetState={onSetState}
                  />
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
