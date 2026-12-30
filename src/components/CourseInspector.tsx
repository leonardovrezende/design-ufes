import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  Lock,
  Unlock,
  X,
} from 'lucide-react';
import type {
  CourseEvaluation,
  CourseUserState,
  CurriculumGraph,
} from '../engine/ppcEngine';

interface CourseInspectorProps {
  graph: CurriculumGraph;
  evaluation: CourseEvaluation | null;
  allEvaluations: Map<string, CourseEvaluation>;
  onSelectCourse: (code: string) => void;
  onSetState: (code: string, nextState: CourseUserState) => void;
  onClose?: () => void;
}

const BLOCK_LABELS: Record<string, string> = {
  ciclo_basico: 'Ciclo Básico · Obrigatória',
  profissionalizante: 'Ciclo Avançado · Profissionalizante',
  transversal: 'Formação Transversal · Optativa',
  extensao_pic: 'Extensão · Projeto Integrado à Comunidade',
};

export function CourseInspector({
  graph,
  evaluation,
  allEvaluations,
  onSelectCourse,
  onSetState,
  onClose,
}: CourseInspectorProps) {
  if (!evaluation) {
    return (
      <div className="flex h-full flex-col justify-between p-5 text-[#57534E]">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Ficha da disciplina
          </p>
          <h2 className="mt-2 text-lg font-semibold text-[#141413]">
            Selecione uma disciplina para inspecionar
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            Clique em qualquer disciplina na grade ou nas cadeias de progressão
            para ler a ementa oficial, conferir a distribuição T·E·L·X, ver os
            pré-requisitos exatos e descobrir o que ela desbloqueia no PPC 2020.
          </p>

          <div className="mt-6 border-t border-[#E5E3DC] pt-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#141413]">
              Legenda de estados
            </p>
            <ul className="mt-3 space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <span className="inline-flex h-4 w-4 items-center justify-center bg-[#141413] text-white">
                  <Check className="h-3 w-3" />
                </span>
                <span>
                  <strong>Cursada</strong> — conta na carga horária vencida e
                  libera pré-requisitos.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-flex h-4 w-4 items-center justify-center border border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]">
                  <Bookmark className="h-2.5 w-2.5" />
                </span>
                <span>
                  <strong>Planejada</strong> — projeta integralização e indica o
                  que será liberado.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-[#15803D] ml-1 mr-1" />
                <span>
                  <strong>Liberada</strong> — todos os pré-requisitos e horas
                  mínimas cumpridos.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-[#B45309] ml-1 mr-1" />
                <span>
                  <strong>Libera c/ planejadas</strong> — dependerá de cursar o
                  que você planejou.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-[#78716C] ml-0.5" />
                <span>
                  <strong>Travada</strong> — faltam pré-requisitos ou carga
                  horária vencida.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-6 border-t border-[#E5E3DC] pt-3 font-mono text-[10px] leading-relaxed text-[#78716C]">
          Fonte: PPC Design Ufes 2020 (versão oficial 14/03/2026 · 200
          disciplinas). Os 9 Eixos Temáticos orientam o percurso, mas não
          constam no Histórico nem no Diploma (p. 22).
        </p>
      </div>
    );
  }

  const {
    course,
    userState,
    availability,
    missingPrerequisiteCodes,
    orphanPrerequisiteCodes,
    missingHours,
    hasOrderWarning,
  } = evaluation;

  const axis = course.axisId ? graph.axesById.get(course.axisId) : undefined;
  const directPrereqs = graph.prerequisitesOf.get(course.code) ?? [];
  const directDeps = graph.dependentsOf.get(course.code) ?? [];
  const dist = course.distribution;
  const totalDist =
    dist.teorica + dist.exercicios + dist.laboratorio + dist.extensao || 1;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white">
      {/* Header */}
      <div className="border-b border-[#E5E3DC] p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-[#141413] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#141413]">
              {course.code}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57534E]">
              {BLOCK_LABELS[course.block]}
            </span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha"
              className="p-1 text-[#57534E] hover:bg-[#F7F6F2] hover:text-[#141413]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <h2 className="mt-2.5 text-lg font-semibold leading-snug text-[#141413]">
          {course.name}
        </h2>

        {/* Axis badge */}
        {axis && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[11px] font-medium"
              style={{ borderColor: axis.color, color: axis.color }}
            >
              <span
                className="h-2 w-2"
                style={{ backgroundColor: axis.color }}
              />
              Eixo {axis.code} · {axis.name}
            </span>
            {course.axisOrigin === 'inferido_ementa' && (
              <span className="font-mono text-[10px] text-[#78716C]">
                (vínculo inferido pela ementa)
              </span>
            )}
          </div>
        )}

        {/* Metadata table */}
        <div className="mt-4 grid grid-cols-3 gap-px border border-[#E5E3DC] bg-[#E5E3DC] text-xs">
          <div className="bg-[#FAF9F6] px-2.5 py-2">
            <div className="font-mono text-[10px] uppercase text-[#78716C]">
              Carga Horária
            </div>
            <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#141413]">
              {course.hours}h · {course.credits} cr
            </div>
          </div>
          <div className="bg-[#FAF9F6] px-2.5 py-2">
            <div className="font-mono text-[10px] uppercase text-[#78716C]">
              Período
            </div>
            <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#141413]">
              {course.recommendedPeriod ? `${course.recommendedPeriod}º período` : 'Livre'}
            </div>
          </div>
          <div className="bg-[#FAF9F6] px-2.5 py-2">
            <div className="font-mono text-[10px] uppercase text-[#78716C]">
              Tipo
            </div>
            <div className="mt-0.5 font-mono font-semibold text-[#141413]">
              {course.mandatory ? 'Obrigatória' : 'Optativa'}
            </div>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-[#57534E]">{course.department}</p>

        {/* T-E-L-X distribution */}
        <div className="mt-3">
          <div className="flex h-1.5 w-full overflow-hidden bg-[#ECEAE4]">
            {dist.teorica > 0 && (
              <div
                style={{ width: `${(dist.teorica / totalDist) * 100}%` }}
                className="bg-[#141413]"
                title={`Teórica: ${dist.teorica}h`}
              />
            )}
            {dist.exercicios > 0 && (
              <div
                style={{ width: `${(dist.exercicios / totalDist) * 100}%` }}
                className="bg-[#57534E]"
                title={`Exercícios: ${dist.exercicios}h`}
              />
            )}
            {dist.laboratorio > 0 && (
              <div
                style={{ width: `${(dist.laboratorio / totalDist) * 100}%` }}
                className="bg-[#1D4ED8]"
                title={`Laboratório: ${dist.laboratorio}h`}
              />
            )}
            {dist.extensao > 0 && (
              <div
                style={{ width: `${(dist.extensao / totalDist) * 100}%` }}
                className="bg-[#15803D]"
                title={`Extensão: ${dist.extensao}h`}
              />
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] tabular-nums text-[#78716C]">
            <span>T {dist.teorica}h</span>
            <span>E {dist.exercicios}h</span>
            <span>L {dist.laboratorio}h</span>
            <span>X {dist.extensao}h</span>
          </div>
        </div>

        {/* Segmented simulation control */}
        <div className="mt-4 grid grid-cols-3 border border-[#141413] text-xs font-medium">
          {(
            [
              { id: 'none', label: 'Não cursada' },
              { id: 'planned', label: 'Planejada' },
              { id: 'completed', label: 'Cursada' },
            ] as { id: CourseUserState; label: string }[]
          ).map((opt, idx) => {
            const active = userState === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetState(course.code, opt.id)}
                className={`py-2 text-center transition-colors ${
                  idx > 0 ? 'border-l border-[#141413]' : ''
                } ${
                  active
                    ? opt.id === 'planned'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-[#141413] text-white'
                    : 'bg-white text-[#44403C] hover:bg-[#F7F6F2]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Status Banner */}
        <div className="mt-3">
          {availability === 'completed' && !hasOrderWarning && (
            <div className="flex items-center gap-2 border border-[#15803D]/40 bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534]">
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>Concluída na sua simulação ({course.hours}h computadas).</span>
            </div>
          )}
          {hasOrderWarning && (
            <div className="flex items-start gap-2 border border-[#B45309]/50 bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Marcada sem cumprir todos os pré-requisitos anteriores na
                simulação. Confira as restrições abaixo.
              </span>
            </div>
          )}
          {availability === 'available' && userState !== 'completed' && (
            <div className="flex items-center gap-2 border border-[#15803D]/40 bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534]">
              <Unlock className="h-3.5 w-3.5 shrink-0" />
              <span>Liberada para matrícula com base nas cursadas atuais.</span>
            </div>
          )}
          {availability === 'available_after_planned' && (
            <div className="flex items-center gap-2 border border-[#B45309]/40 bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
              <Unlock className="h-3.5 w-3.5 shrink-0" />
              <span>
                Será liberada após concluir as disciplinas que você planejou.
              </span>
            </div>
          )}
          {availability === 'locked' && (
            <div className="flex items-start gap-2 border border-[#D6D3CB] bg-[#F7F6F2] px-3 py-2 text-xs text-[#44403C]">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#78716C]" />
              <div>
                <p className="font-medium text-[#141413]">
                  Travada no momento
                </p>
                {missingHours && (
                  <p className="mt-0.5 font-mono text-[11px] tabular-nums">
                    • Exige{' '}
                    {missingHours.kind === 'ciclo_basico'
                      ? `${missingHours.required}h no Ciclo Básico`
                      : `${missingHours.required}h vencidas`}{' '}
                    (faltam {missingHours.missing}h)
                  </p>
                )}
                {missingPrerequisiteCodes.length > 0 && (
                  <p className="mt-0.5 font-mono text-[11px]">
                    • Faltam: {missingPrerequisiteCodes.join(', ')}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Body: Ementa + Local Graph + Discrete Audit Note */}
      <div className="space-y-5 p-5 text-sm">
        {/* Ementa */}
        <div>
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Ementa oficial (PPC 2020)
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#292524]">
            {course.ementa}
          </p>
        </div>

        {/* Prerequisites */}
        <div className="border-t border-[#E5E3DC] pt-4">
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Pré-requisitos ({directPrereqs.length + (course.prerequisiteHours ? 1 : 0)})
          </h3>

          {course.prerequisiteHours === null &&
          directPrereqs.length === 0 &&
          orphanPrerequisiteCodes.length === 0 ? (
            <p className="mt-1.5 text-xs text-[#78716C]">
              Nenhum pré-requisito listado na tabela oficial.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {course.prerequisiteHours !== null && (
                <li className="flex items-center justify-between border border-[#E5E3DC] bg-[#FAF9F6] px-2.5 py-1.5 text-xs">
                  <span>
                    {course.block === 'profissionalizante' &&
                    course.prerequisiteHours === 900
                      ? 'Trava do Ciclo Básico (75%)'
                      : 'Carga horária vencida mínima'}
                  </span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      missingHours ? 'text-[#B45309]' : 'text-[#15803D]'
                    }`}
                  >
                    {course.prerequisiteHours}h{' '}
                    {missingHours ? '(pendente)' : '✓'}
                  </span>
                </li>
              )}

              {directPrereqs.map((reqCode) => {
                const reqEval = allEvaluations.get(reqCode);
                if (!reqEval) return null;
                const done = reqEval.userState === 'completed';
                const planned = reqEval.userState === 'planned';
                return (
                  <li key={reqCode}>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(reqCode)}
                      className="flex w-full items-center justify-between gap-2 border border-[#E5E3DC] bg-white px-2.5 py-1.5 text-left text-xs hover:border-[#141413]"
                    >
                      <span className="min-w-0 truncate">
                        <span className="font-mono font-semibold text-[#57534E]">
                          {reqCode}
                        </span>{' '}
                        <span className="text-[#141413]">
                          {reqEval.course.name}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 font-mono text-[10px] font-semibold uppercase ${
                          done
                            ? 'text-[#15803D]'
                            : planned
                              ? 'text-[#1D4ED8]'
                              : 'text-[#78716C]'
                        }`}
                      >
                        {done ? 'Cursada ✓' : planned ? 'Planejada' : 'Falta'}
                      </span>
                    </button>
                  </li>
                );
              })}

              {orphanPrerequisiteCodes.map((orphanCode) => (
                <li
                  key={orphanCode}
                  className="flex items-center justify-between border border-[#B45309]/40 bg-[#FFFBEB] px-2.5 py-1.5 text-xs text-[#92400E]"
                >
                  <span className="font-mono font-semibold">{orphanCode}</span>
                  <span className="font-mono text-[10px]">
                    Código ausente na matriz mar/2026
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Direct Dependents (Unlocks) */}
        <div className="border-t border-[#E5E3DC] pt-4">
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Desbloqueia diretamente ({directDeps.length})
          </h3>
          {directDeps.length === 0 ? (
            <p className="mt-1.5 text-xs text-[#78716C]">
              Disciplina terminal (não é pré-requisito direto de outra na matriz).
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {directDeps.map((depCode) => {
                const depCourse = graph.byCode.get(depCode);
                if (!depCourse) return null;
                const depAxis = depCourse.axisId
                  ? graph.axesById.get(depCourse.axisId)
                  : undefined;
                return (
                  <li key={depCode}>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(depCode)}
                      className="flex w-full items-center justify-between gap-2 border border-[#E5E3DC] bg-white px-2.5 py-1.5 text-left text-xs hover:border-[#141413]"
                    >
                      <span className="flex min-w-0 items-center gap-1.5 truncate">
                        {depAxis && (
                          <span
                            className="h-2 w-2 shrink-0"
                            style={{ backgroundColor: depAxis.color }}
                          />
                        )}
                        <span className="font-mono font-semibold text-[#57534E]">
                          {depCode}
                        </span>
                        <span className="truncate text-[#141413]">
                          {depCourse.name}
                        </span>
                      </span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-[#78716C]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Discrete PDF Audit Note (only on the 8 affected courses) */}
        {course.auditNotes && course.auditNotes.length > 0 && (
          <div className="border-t border-[#E5E3DC] pt-4">
            {course.auditNotes.map((note, idx) => (
              <div
                key={idx}
                className="border-l-2 border-[#B45309] bg-[#FFFBEB] px-3 py-2 text-xs leading-relaxed text-[#78350F]"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                  Observação do PDF oficial (mar/2026)
                </p>
                <p className="mt-1">{note.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
