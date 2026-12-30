import { useMemo, useState } from 'react';
import { ArrowRight, Check, GitBranch, Search, X } from 'lucide-react';
import {
  exploreAxes,
  type CourseEvaluation,
  type CourseUserState,
  type CurriculumGraph,
} from '../engine/ppcEngine';
import type { AxisId } from '../types/ppc';
import { CourseRow } from './CourseRow';
import {
  matchesStatusFilter,
  StatusFilterBar,
  type CourseStatusFilter,
} from './StatusFilterBar';

interface AxesExplorerProps {
  graph: CurriculumGraph;
  selectedAxes: AxisId[];
  evaluations: Map<string, CourseEvaluation>;
  selectedCourseCode: string | null;
  onToggleAxis: (axisId: AxisId) => void;
  onClearAxes: () => void;
  onSelectCourse: (code: string) => void;
  onSetState: (code: string, nextState: CourseUserState) => void;
}

export function AxesExplorer({
  graph,
  selectedAxes,
  evaluations,
  selectedCourseCode,
  onToggleAxis,
  onClearAxes,
  onSelectCourse,
  onSetState,
}: AxesExplorerProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CourseStatusFilter>('all');
  const [chainsExpanded, setChainsExpanded] = useState(false);

  const axisCounts = useMemo(() => {
    const counts = new Map<AxisId, number>();
    for (const c of graph.dataset.courses) {
      if (c.block === 'profissionalizante' && c.axisId) {
        counts.set(c.axisId, (counts.get(c.axisId) ?? 0) + 1);
      }
    }
    return counts;
  }, [graph]);

  const explored = useMemo(
    () => exploreAxes(graph, selectedAxes),
    [graph, selectedAxes]
  );

  // Direct graph relations for the currently inspected course
  const selectedPrereqs = useMemo(
    () => new Set(selectedCourseCode ? graph.prerequisitesOf.get(selectedCourseCode) ?? [] : []),
    [graph, selectedCourseCode]
  );
  const selectedDeps = useMemo(
    () => new Set(selectedCourseCode ? graph.dependentsOf.get(selectedCourseCode) ?? [] : []),
    [graph, selectedCourseCode]
  );

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return explored.courses.filter((c) => {
      const ev = evaluations.get(c.code)!;
      if (q) {
        const hay = `${c.code} ${c.name} ${c.ementa}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return matchesStatusFilter(ev, statusFilter);
    });
  }, [explored.courses, evaluations, query, statusFilter]);

  // Group filtered courses by axis (preserving official 01..09 order, plus open topics at end)
  const groupedByAxis = useMemo(() => {
    const groups: {
      id: string;
      code: string;
      name: string;
      description: string;
      color: string;
      courses: typeof filteredCourses;
    }[] = [];

    for (const axis of graph.dataset.axes) {
      const list = filteredCourses.filter((c) => c.axisId === axis.id);
      if (list.length > 0) {
        groups.push({
          id: axis.id,
          code: axis.code,
          name: axis.name,
          description: axis.description,
          color: axis.color,
          courses: list,
        });
      }
    }

    const openTopic = filteredCourses.filter((c) => c.axisId === null);
    if (openTopic.length > 0) {
      groups.push({
        id: 'sem_eixo',
        code: '—',
        name: 'Tópicos Especiais Gerais (sem eixo fixo)',
        description: 'Optativas de ementa aberta do Departamento de Design.',
        color: '#57534E',
        courses: openTopic,
      });
    }

    return groups;
  }, [graph, filteredCourses]);

  // Summary of student's selected/completed hours in the currently selected axes
  const axisSelectionStats = useMemo(() => {
    let completed = 0;
    let planned = 0;
    let available = 0;
    for (const c of explored.courses) {
      const ev = evaluations.get(c.code)!;
      if (ev.userState === 'completed') completed += c.hours;
      else if (ev.userState === 'planned') planned += c.hours;
      if (ev.availability === 'available') available += 1;
    }
    return { completed, planned, available };
  }, [explored.courses, evaluations]);

  const foundationBasicCourses = useMemo(
    () =>
      Array.from(explored.foundationBasicCodes)
        .map((code) => graph.byCode.get(code)!)
        .sort(
          (a, b) =>
            (a.recommendedPeriod ?? 9) - (b.recommendedPeriod ?? 9) ||
            a.name.localeCompare(b.name)
        ),
    [explored.foundationBasicCodes, graph]
  );

  return (
    <div className="space-y-6">
      {/* 9 Thematic Axes Selector */}
      <section aria-label="Seleção de Eixos Temáticos" className="border border-[#D6D3CB] bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
              Ciclo Avançado · 9 Eixos Temáticos (mín. 540h)
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-[#141413]">
              Combine 1 ou mais eixos para montar sua trajetória
            </h2>
          </div>
          {selectedAxes.length > 0 && (
            <button
              type="button"
              onClick={onClearAxes}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#57534E] hover:text-[#141413] underline underline-offset-2"
            >
              <X className="h-3 w-3" /> Limpar eixos ({selectedAxes.length})
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={onClearAxes}
            aria-pressed={selectedAxes.length === 0}
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              selectedAxes.length === 0
                ? 'border-[#141413] bg-[#141413] text-white'
                : 'border-[#D6D3CB] bg-[#FAF9F6] text-[#44403C] hover:border-[#141413]'
            }`}
          >
            <span>Todos</span>
            <span className="font-mono text-[10px] opacity-75 tabular-nums">85</span>
          </button>

          {graph.dataset.axes.map((axis) => {
            const active = selectedAxes.includes(axis.id);
            const count = axisCounts.get(axis.id) ?? 0;
            return (
              <button
                key={axis.id}
                type="button"
                onClick={() => onToggleAxis(axis.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'text-white'
                    : 'border-[#D6D3CB] bg-white text-[#141413] hover:border-[#141413]'
                }`}
                style={
                  active
                    ? { backgroundColor: axis.color, borderColor: axis.color }
                    : undefined
                }
              >
                <span
                  className="h-2.5 w-2.5 shrink-0"
                  style={{
                    backgroundColor: active ? '#FFFFFF' : axis.color,
                  }}
                />
                <span className="font-mono text-[10px] opacity-75">{axis.code}</span>
                <span>{axis.shortName}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dynamic summary of active axis combination + Ciclo Básico foundations */}
        {selectedAxes.length > 0 && (
          <div className="mt-4 border-t border-[#E5E3DC] pt-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-[#44403C]">
                Mostrando{' '}
                <strong className="font-mono tabular-nums text-[#141413]">
                  {explored.courses.length}
                </strong>{' '}
                disciplinas em{' '}
                <strong>
                  {selectedAxes
                    .map((id) => graph.axesById.get(id)?.name)
                    .filter(Boolean)
                    .join(' + ')}
                </strong>
                .
              </p>
              <p className="font-mono text-[11px] tabular-nums text-[#57534E]">
                Nestes eixos:{' '}
                <strong className="text-[#141413]">
                  {axisSelectionStats.completed}h
                </strong>{' '}
                cursadas
                {axisSelectionStats.planned > 0 && (
                  <span className="text-[#1D4ED8]">
                    {' '}
                    + {axisSelectionStats.planned}h planejadas
                  </span>
                )}{' '}
                · {axisSelectionStats.available} liberadas
              </p>
            </div>

            {foundationBasicCourses.length > 0 && (
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C]">
                  Fundamentos do Ciclo Básico que alimentam esta combinação ({foundationBasicCourses.length})
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {foundationBasicCourses.map((fc) => {
                    const ev = evaluations.get(fc.code)!;
                    const done = ev.userState === 'completed';
                    const planned = ev.userState === 'planned';
                    return (
                      <button
                        key={fc.code}
                        type="button"
                        onClick={() => onSelectCourse(fc.code)}
                        className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[11px] transition-colors ${
                          done
                            ? 'border-[#141413] bg-[#141413] text-white'
                            : planned
                              ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                              : 'border-[#D6D3CB] bg-[#FAF9F6] text-[#141413] hover:border-[#141413]'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                        <span className="font-mono text-[10px] opacity-75">
                          {fc.recommendedPeriod}º
                        </span>
                        <span>{fc.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Progression Chains Strip (always open when axes are selected; previewed + expandable when viewing all) */}
      {explored.progressionChains.length > 0 && (() => {
        const showAll = selectedAxes.length > 0 || chainsExpanded;
        const visibleChains = showAll
          ? explored.progressionChains
          : explored.progressionChains.slice(0, 2);

        return (
          <section
            aria-label="Cadeias de progressão"
            className="border border-[#D6D3CB] bg-white p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-3.5 w-3.5 text-[#57534E]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#57534E]">
                  Cadeias de progressão ({explored.progressionChains.length})
                </h3>
              </div>
              {selectedAxes.length === 0 && explored.progressionChains.length > 2 && (
                <button
                  type="button"
                  onClick={() => setChainsExpanded((v) => !v)}
                  className="font-mono text-[11px] font-medium text-[#44403C] underline underline-offset-2 hover:text-[#141413]"
                >
                  {chainsExpanded
                    ? 'Recolher cadeias'
                    : `Ver todas as ${explored.progressionChains.length} cadeias`}
                </button>
              )}
            </div>
            <div className="mt-3 space-y-2">
              {visibleChains.map((chain) => {
                const axis = chain.axisId
                  ? graph.axesById.get(chain.axisId)
                  : undefined;
                const rootBasicPrereqs = (
                  graph.prerequisitesOf.get(chain.codes[0]) ?? []
                ).filter((p) => graph.byCode.get(p)?.block === 'ciclo_basico');
                const fullNodes = [...rootBasicPrereqs.slice(0, 1), ...chain.codes];

                return (
                  <div
                    key={chain.id}
                    className="flex items-center gap-1.5 overflow-x-auto border border-[#ECEAE4] bg-[#FAF9F6] px-3 py-2"
                  >
                    {axis && (
                      <span
                        className="mr-1 h-4 w-1 shrink-0"
                        style={{ backgroundColor: axis.color }}
                        title={axis.name}
                      />
                    )}
                    {fullNodes.map((code, idx) => {
                      const ev = evaluations.get(code)!;
                      const isBasic = ev.course.block === 'ciclo_basico';
                      const active = selectedCourseCode === code;
                      let pillClass =
                        'shrink-0 border px-2 py-1 text-xs transition-colors whitespace-nowrap ';
                      if (active) {
                        pillClass +=
                          'border-[#141413] ring-1 ring-[#141413] bg-white text-[#141413] font-semibold';
                      } else if (ev.userState === 'completed') {
                        pillClass += 'border-[#141413] bg-[#141413] text-white';
                      } else if (ev.userState === 'planned') {
                        pillClass += 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]';
                      } else if (ev.availability === 'available') {
                        pillClass +=
                          'border-[#15803D]/60 bg-white text-[#141413] hover:border-[#141413]';
                      } else {
                        pillClass +=
                          'border-[#D6D3CB] bg-[#F3F1EC] text-[#57534E] hover:border-[#141413]';
                      }

                      return (
                        <div key={code} className="flex shrink-0 items-center gap-1.5">
                          {idx > 0 && (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#A8A29E]" />
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectCourse(code)}
                            className={pillClass}
                          >
                            <span className="mr-1 font-mono text-[10px] opacity-75">
                              {isBasic ? `${ev.course.recommendedPeriod}º` : ev.course.code}
                            </span>
                            <span>{ev.course.name}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Search & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar disciplina, código ou palavra da ementa..."
            className="w-full border border-[#D6D3CB] bg-white py-2 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#141413] focus:outline-none"
          />
        </div>

        <StatusFilterBar value={statusFilter} onChange={setStatusFilter} />
      </div>

      {/* Grouped Profissionalizantes List */}
      {groupedByAxis.length === 0 ? (
        <div className="border border-[#D6D3CB] bg-white p-8 text-center text-sm text-[#57534E]">
          Nenhuma disciplina profissionalizante encontrada com os filtros atuais.
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByAxis.map((group) => (
            <section key={group.id} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#141413] pb-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0"
                    style={{ backgroundColor: group.color }}
                  />
                  <span className="font-mono text-xs font-semibold text-[#57534E]">
                    {group.code}
                  </span>
                  <h3 className="text-sm font-semibold uppercase tracking-[0.04em] text-[#141413]">
                    {group.name}
                  </h3>
                  <span className="font-mono text-[11px] tabular-nums text-[#78716C]">
                    ({group.courses.length})
                  </span>
                </div>
                <p className="text-xs text-[#78716C]">{group.description}</p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {group.courses.map((course) => {
                  const ev = evaluations.get(course.code)!;
                  const axis = course.axisId
                    ? graph.axesById.get(course.axisId)
                    : undefined;
                  const role = selectedPrereqs.has(course.code)
                    ? 'prereq'
                    : selectedDeps.has(course.code)
                      ? 'dependent'
                      : null;
                  return (
                    <CourseRow
                      key={course.code}
                      evaluation={ev}
                      axis={axis}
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
      )}
    </div>
  );
}
