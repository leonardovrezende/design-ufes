import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type {
  CourseEvaluation,
  CourseUserState,
  CurriculumGraph,
} from '../engine/ppcEngine';
import { CourseRow } from './CourseRow';
import {
  matchesStatusFilter,
  StatusFilterBar,
  type CourseStatusFilter,
} from './StatusFilterBar';

interface TransversalAndPicProps {
  graph: CurriculumGraph;
  evaluations: Map<string, CourseEvaluation>;
  selectedCourseCode: string | null;
  onSelectCourse: (code: string) => void;
  onSetState: (code: string, nextState: CourseUserState) => void;
}

export function TransversalAndPic({
  graph,
  evaluations,
  selectedCourseCode,
  onSelectCourse,
  onSetState,
}: TransversalAndPicProps) {
  const [query, setQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<CourseStatusFilter>('all');

  const picCourses = useMemo(
    () =>
      graph.dataset.courses
        .filter((c) => c.block === 'extensao_pic')
        .sort((a, b) => (a.recommendedPeriod ?? 9) - (b.recommendedPeriod ?? 9)),
    [graph]
  );

  const transversalCourses = useMemo(
    () => graph.dataset.courses.filter((c) => c.block === 'transversal'),
    [graph]
  );

  const departments = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of transversalCourses) {
      counts.set(c.department, (counts.get(c.department) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [transversalCourses]);

  const filteredTransversal = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transversalCourses
      .filter((c) => {
        if (selectedDept !== 'ALL' && c.department !== selectedDept) return false;
        const ev = evaluations.get(c.code)!;
        if (q) {
          const hay = `${c.code} ${c.name} ${c.department} ${c.ementa}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return matchesStatusFilter(ev, statusFilter);
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [transversalCourses, selectedDept, query, statusFilter, evaluations]);

  return (
    <div className="space-y-6">
      {/* Extensão Obrigatória: PIC 1-4 */}
      <section className="border border-[#D6D3CB] bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#141413] pb-2">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
              Extensão Obrigatória (Lei nº 13.005) · 240h
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-[#141413]">
              Projetos Integrados à Comunidade (PIC 1 a 4)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#57534E]">
            Travas progressivas: 1.140h · 1.320h · 1.560h · 1.740h
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {picCourses.map((course) => (
            <CourseRow
              key={course.code}
              evaluation={evaluations.get(course.code)!}
              isSelected={selectedCourseCode === course.code}
              onSelect={onSelectCourse}
              onSetState={onSetState}
            />
          ))}
        </div>
      </section>

      {/* Formação Transversal: 91 Optativas */}
      <section className="space-y-4">
        <div className="border border-[#D6D3CB] bg-white p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                Optativas Interdisciplinares · Mínimo 240h · 16 Departamentos
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-[#141413]">
                Formação Transversal ({transversalCourses.length} disciplinas)
              </h2>
              <p className="mt-1 text-xs text-[#57534E]">
                A maioria (84 de 91) libera já com 300h vencidas. Atenção às 7
                disciplinas com carga diferente de 60h (30h, 45h, 90h, 105h ou
                115h).
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar transversal por nome, código ou ementa..."
                className="w-full border border-[#D6D3CB] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              aria-label="Filtrar por departamento"
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full border border-[#D6D3CB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
            >
              <option value="ALL">
                Todos os departamentos ({transversalCourses.length})
              </option>
              {departments.map(([dept, count]) => (
                <option key={dept} value={dept}>
                  {dept} ({count})
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <StatusFilterBar
              value={statusFilter}
              onChange={setStatusFilter}
              size="sm"
            />
            <span className="font-mono text-[11px] tabular-nums text-[#78716C]">
              Exibindo {filteredTransversal.length} de {transversalCourses.length}
            </span>
          </div>
        </div>

        {filteredTransversal.length === 0 ? (
          <div className="border border-[#D6D3CB] bg-white p-8 text-center text-sm text-[#57534E]">
            Nenhuma disciplina transversal encontrada com os filtros atuais.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filteredTransversal.map((course) => (
              <CourseRow
                key={course.code}
                evaluation={evaluations.get(course.code)!}
                isSelected={selectedCourseCode === course.code}
                onSelect={onSelectCourse}
                onSetState={onSetState}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
