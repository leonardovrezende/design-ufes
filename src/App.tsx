import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Info,
  RotateCcw,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { ppcDataset } from './data';
import {
  completeBasicUpToPeriod,
  computeIntegralization,
  createCurriculumGraph,
  createEmptyTrajectory,
  evaluateAllCourses,
  setCourseState,
  type BlockProgress,
  type CourseUserState,
  type StudentTrajectory,
} from './engine/ppcEngine';
import {
  decodeTrajectoryFromSearch,
  encodeTrajectoryToSearch,
  loadTrajectoryFromStorage,
  saveTrajectoryToStorage,
} from './engine/urlState';
import type { AxisId } from './types/ppc';
import { IntegralizationBar } from './components/IntegralizationBar';
import { AxesExplorer } from './components/AxesExplorer';
import { BasicCycleGrid } from './components/BasicCycleGrid';
import { TransversalAndPic } from './components/TransversalAndPic';
import { CourseInspector } from './components/CourseInspector';
import { MethodologyModal } from './components/MethodologyModal';

type WorkspaceTab = 'eixos' | 'basico' | 'transversal';

const graph = createCurriculumGraph(ppcDataset);

function loadInitialTrajectory(): {
  trajectory: StudentTrajectory;
  fromUrl: boolean;
} {
  const fromUrl = decodeTrajectoryFromSearch(graph, window.location.search);
  if (fromUrl) {
    return { trajectory: fromUrl, fromUrl: true };
  }
  return { trajectory: loadTrajectoryFromStorage(graph), fromUrl: false };
}

export default function App() {
  const initial = useMemo(() => loadInitialTrajectory(), []);
  const [loadedFromUrl, setLoadedFromUrl] = useState(initial.fromUrl);
  const [trajectory, setTrajectory] = useState<StudentTrajectory>(
    initial.trajectory
  );

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('eixos');
  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>(
    null
  );
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Persist changes to localStorage
  useEffect(() => {
    saveTrajectoryToStorage(trajectory);
  }, [trajectory]);

  const summary = useMemo(
    () => computeIntegralization(graph, trajectory),
    [trajectory]
  );

  const evaluations = useMemo(
    () => evaluateAllCourses(graph, trajectory),
    [trajectory]
  );

  const selectedEvaluation = selectedCourseCode
    ? evaluations.get(selectedCourseCode) ?? null
    : null;

  const handleSelectCourse = (code: string) => {
    setSelectedCourseCode(code);
    setMobileInspectorOpen(true);
  };

  const handleSetCourseState = (code: string, nextState: CourseUserState) => {
    setTrajectory((prev) => setCourseState(graph, prev, code, nextState));
  };

  const handleToggleAxis = (axisId: AxisId) => {
    setTrajectory((prev) => {
      const exists = prev.selectedAxes.includes(axisId);
      const selectedAxes = exists
        ? prev.selectedAxes.filter((a) => a !== axisId)
        : [...prev.selectedAxes, axisId];
      return { ...prev, selectedAxes };
    });
  };

  const handleClearAxes = () => {
    setTrajectory((prev) => ({ ...prev, selectedAxes: [] }));
  };

  const handleTogglePeriod = (period: number, completeAll: boolean) => {
    setTrajectory((prev) => {
      const periodCodes = ppcDataset.courses
        .filter((c) => c.block === 'ciclo_basico' && c.recommendedPeriod === period)
        .map((c) => c.code);
      const periodSet = new Set(periodCodes);

      if (completeAll) {
        const completed = Array.from(new Set([...prev.completed, ...periodCodes]));
        const planned = prev.planned.filter((c) => !periodSet.has(c));
        return { ...prev, completed, planned };
      } else {
        const completed = prev.completed.filter((c) => !periodSet.has(c));
        return { ...prev, completed };
      }
    });
  };

  const handleQuickPreset = (preset: 'reset' | 'basic75' | 'basic100') => {
    setLoadedFromUrl(false);
    if (window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    if (preset === 'reset') {
      setTrajectory((prev) => ({
        ...createEmptyTrajectory(),
        selectedAxes: prev.selectedAxes,
      }));
    } else if (preset === 'basic75') {
      setTrajectory((prev) => completeBasicUpToPeriod(graph, prev, 3));
    } else if (preset === 'basic100') {
      setTrajectory((prev) => completeBasicUpToPeriod(graph, prev, 4));
    }
  };

  const handleShare = async () => {
    const qs = encodeTrajectoryToSearch(trajectory);
    const shareUrl = `${window.location.origin}${window.location.pathname}${qs}`;
    window.history.replaceState(null, '', `${window.location.pathname}${qs}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // URL is already updated in address bar as fallback
    } finally {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  const handleNavigateBlock = (blockId: BlockProgress['id']) => {
    if (blockId === 'ciclo_basico') setActiveTab('basico');
    else if (blockId === 'profissionalizante') setActiveTab('eixos');
    else if (blockId === 'transversal' || blockId === 'extensao_pic') {
      setActiveTab('transversal');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141413]">
      {/* Editorial Masthead */}
      <header className="border-b border-[#141413] bg-[#F7F6F2]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#57534E]">
              <span>Ufes · Centro de Artes</span>
              <span aria-hidden="true">/</span>
              <span>PPC 2020 (mar/2026)</span>
              <span aria-hidden="true">/</span>
              <span>Cód. 9501</span>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
              Guia Interativo de Design
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick simulation presets for immediate exploration */}
            <div className="inline-flex items-center border border-[#D6D3CB] bg-white text-xs">
              <span className="hidden items-center gap-1 border-r border-[#E5E3DC] bg-[#FAF9F6] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#78716C] sm:inline-flex">
                <SlidersHorizontal className="h-3 w-3" /> Simular
              </span>
              <button
                type="button"
                onClick={() => handleQuickPreset('basic75')}
                title="Marca 1º ao 3º períodos (900h) para liberar a trava do Ciclo Avançado"
                className="px-2.5 py-1.5 font-mono text-[11px] text-[#141413] hover:bg-[#F7F6F2]"
              >
                Básico 75% (900h)
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('basic100')}
                title="Marca todo o Ciclo Básico (1.200h)"
                className="border-l border-[#D6D3CB] px-2.5 py-1.5 font-mono text-[11px] text-[#141413] hover:bg-[#F7F6F2]"
              >
                Básico 100%
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('reset')}
                title="Limpar disciplinas marcadas"
                aria-label="Zerar simulação"
                className="border-l border-[#D6D3CB] px-2 py-1.5 text-[#57534E] hover:bg-[#F7F6F2] hover:text-[#141413]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 border border-[#141413] bg-[#141413] px-3 py-1.5 font-mono text-xs font-medium text-white transition-colors hover:bg-[#292524]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#86EFAC]" /> Link copiado
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" /> Compartilhar trilha
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMethodologyOpen(true)}
              className="inline-flex items-center gap-1.5 border border-[#D6D3CB] bg-white px-2.5 py-1.5 font-mono text-xs text-[#44403C] hover:border-[#141413] hover:text-[#141413]"
              title="Nota metodológica e fontes oficiais do PPC 2020"
            >
              <Info className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Nota metodológica</span>
            </button>
          </div>
        </div>

        {loadedFromUrl && (
          <div className="border-t border-[#E5E3DC] bg-[#EFF6FF] px-4 py-1.5 text-center font-mono text-[11px] text-[#1D4ED8]">
            Trilha carregada a partir de um link compartilhado. Qualquer alteração
            atualiza seu rascunho local.
          </div>
        )}
      </header>

      {/* Sticky Integralization Progress Ledger (sticky on desktop so mobile retains full scroll space) */}
      <div className="lg:sticky lg:top-0 lg:z-20">
        <IntegralizationBar
          summary={summary}
          onChangeComplementaryHours={(nextHours) =>
            setTrajectory((prev) => ({ ...prev, complementaryHours: nextHours }))
          }
          onNavigateBlock={handleNavigateBlock}
        />
      </div>

      {/* Main Workspace + Sticky Course Dossier */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
          {/* Left Column: Navigation Tabs + Active Explorer */}
          <div className="min-w-0">
            {/* Workspace Tabs */}
            <nav
              aria-label="Seções curriculares"
              className="mb-5 flex overflow-x-auto border-b border-[#141413]"
            >
              {(
                [
                  {
                    id: 'eixos',
                    num: '01',
                    label: 'Eixos & Profissionalizantes',
                    meta: `${summary.blocks.profissionalizante.completedHours}/540h`,
                  },
                  {
                    id: 'basico',
                    num: '02',
                    label: 'Ciclo Básico (1º–4º)',
                    meta: `${summary.blocks.ciclo_basico.completedHours}/1200h`,
                  },
                  {
                    id: 'transversal',
                    num: '03',
                    label: 'Transversais & Extensão (PIC)',
                    meta: `${
                      summary.blocks.transversal.completedHours +
                      summary.blocks.extensao_pic.completedHours
                    }/480h`,
                  },
                ] as {
                  id: WorkspaceTab;
                  num: string;
                  label: string;
                  meta: string;
                }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`group flex shrink-0 items-baseline gap-2 border-t border-r border-l px-4 py-2.5 text-sm transition-colors -mb-px ${
                      active
                        ? 'border-[#141413] border-b-[#F7F6F2] bg-[#F7F6F2] font-semibold text-[#141413]'
                        : 'border-transparent text-[#57534E] hover:text-[#141413]'
                    }`}
                  >
                    <span className="font-mono text-[11px] opacity-65">
                      {tab.num}
                    </span>
                    <span>{tab.label}</span>
                    <span className="font-mono text-[11px] tabular-nums opacity-70">
                      {tab.meta}
                    </span>
                  </button>
                );
              })}
            </nav>

            {activeTab === 'eixos' && (
              <AxesExplorer
                graph={graph}
                selectedAxes={trajectory.selectedAxes}
                evaluations={evaluations}
                selectedCourseCode={selectedCourseCode}
                onToggleAxis={handleToggleAxis}
                onClearAxes={handleClearAxes}
                onSelectCourse={handleSelectCourse}
                onSetState={handleSetCourseState}
              />
            )}

            {activeTab === 'basico' && (
              <BasicCycleGrid
                graph={graph}
                evaluations={evaluations}
                selectedAxes={trajectory.selectedAxes}
                selectedCourseCode={selectedCourseCode}
                onSelectCourse={handleSelectCourse}
                onSetState={handleSetCourseState}
                onTogglePeriod={handleTogglePeriod}
              />
            )}

            {activeTab === 'transversal' && (
              <TransversalAndPic
                graph={graph}
                evaluations={evaluations}
                selectedCourseCode={selectedCourseCode}
                onSelectCourse={handleSelectCourse}
                onSetState={handleSetCourseState}
              />
            )}
          </div>

          {/* Right Column: Sticky Course Dossier (Desktop) */}
          <aside
            aria-label="Ficha da disciplina selecionada"
            className="hidden xl:block"
          >
            <div className="sticky top-[156px] flex max-h-[calc(100vh-176px)] flex-col overflow-hidden border border-[#141413] bg-white">
              <CourseInspector
                graph={graph}
                evaluation={selectedEvaluation}
                allEvaluations={evaluations}
                onSelectCourse={handleSelectCourse}
                onSetState={handleSetCourseState}
              />
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile / Tablet Slide-over Course Dossier */}
      {mobileInspectorOpen && selectedEvaluation && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-[#141413]/50 xl:hidden"
          onClick={() => setMobileInspectorOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Ficha da disciplina"
        >
          <div
            className="h-full w-full max-w-md border-l border-[#141413] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <CourseInspector
              graph={graph}
              evaluation={selectedEvaluation}
              allEvaluations={evaluations}
              onSelectCourse={handleSelectCourse}
              onSetState={handleSetCourseState}
              onClose={() => setMobileInspectorOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-12 border-t border-[#D6D3CB] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] text-[#78716C] sm:px-6">
          <span>
            Guia Interativo do PPC 2020 · Design Ufes (Cód. 9501 · 2.400h · 200
            disciplinas)
          </span>
          <span>
            Protótipo exploratório para o grupo for/ma · dados oficiais mar/2026
          </span>
        </div>
      </footer>

      {/* Discreet Methodology Modal */}
      <MethodologyModal
        open={methodologyOpen}
        dataset={ppcDataset}
        onClose={() => setMethodologyOpen(false)}
      />
    </div>
  );
}
