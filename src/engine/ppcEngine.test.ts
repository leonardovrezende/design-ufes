import { describe, expect, it } from 'vitest';
import { ppcDataset } from '../data';
import {
  completeBasicUpToPeriod,
  computeIntegralization,
  createCurriculumGraph,
  createEmptyTrajectory,
  evaluateAllCourses,
  evaluateCourse,
  exploreAxes,
  getAncestors,
  getDescendants,
  setCourseState,
} from './ppcEngine';
import {
  decodeTrajectoryFromSearch,
  encodeTrajectoryToSearch,
} from './urlState';

const graph = createCurriculumGraph(ppcDataset);

describe('PPC 2020 Dataset Integrity', () => {
  it('contains the exact 200 official disciplines from the March 2026 PDF', () => {
    expect(ppcDataset.courses).toHaveLength(200);
    expect(ppcDataset.axes).toHaveLength(9);

    const byBlock = {
      ciclo_basico: 0,
      profissionalizante: 0,
      transversal: 0,
      extensao_pic: 0,
    };
    for (const c of ppcDataset.courses) {
      byBlock[c.block] += 1;
      expect(c.ementa.length).toBeGreaterThan(10);
      expect(c.hours).toBeGreaterThan(0);
    }

    expect(byBlock).toEqual({
      ciclo_basico: 20,
      profissionalizante: 85,
      transversal: 91,
      extensao_pic: 4,
    });
  });

  it('matches exact official graduation hour targets totaling 2400h', () => {
    const r = ppcDataset.rules;
    expect(r.totalHours).toBe(2400);
    expect(r.basicCycleGateHours).toBe(900);
    const sum =
      r.blocks.ciclo_basico.requiredHours +
      r.blocks.profissionalizante.requiredHours +
      r.blocks.transversal.requiredHours +
      r.blocks.extensao_pic.requiredHours +
      r.blocks.atividades_complementares.requiredHours;
    expect(sum).toBe(2400);
    expect(r.tccHours).toBe(0);
    expect(r.mandatoryInternshipHours).toBe(0);
  });
});

describe('Basic Cycle Gate (75% = 900h) & Prerequisite Graph', () => {
  it('starts with 1st-period Ciclo Básico courses available and dependent courses locked', () => {
    const empty = createEmptyTrajectory();
    // 1st period: no prerequisites
    expect(evaluateCourse(graph, 'DDI15175', empty).availability).toBe('available');
    expect(evaluateCourse(graph, 'DDI15174', empty).availability).toBe('available');
    expect(evaluateCourse(graph, 'DDI15176', empty).availability).toBe('available');

    // 2nd period Fotografia requires DDI15174 + DDI15175
    const foto = evaluateCourse(graph, 'DDI15179', empty);
    expect(foto.availability).toBe('locked');
    expect(foto.missingPrerequisiteCodes).toEqual(['DDI15174', 'DDI15175']);

    // 5th period Profissionalizante with 900h gate is locked
    const cognicao = evaluateCourse(graph, 'DDI15582', empty);
    expect(cognicao.availability).toBe('locked');
    expect(cognicao.missingHours).toEqual({
      kind: 'ciclo_basico',
      required: 900,
      current: 0,
      missing: 900,
    });
  });

  it('unlocks Ciclo Básico 900h gate at exactly 15 basic courses (3 full periods)', () => {
    const afterP2 = completeBasicUpToPeriod(graph, createEmptyTrajectory(), 2);
    const sumP2 = computeIntegralization(graph, afterP2);
    expect(sumP2.basicCycleGate.completedHours).toBe(600);
    expect(sumP2.basicCycleGate.unlocked).toBe(false);
    expect(sumP2.basicCycleGate.remainingToUnlock).toBe(300);

    // Transversal with 300h requirement IS already unlocked at 600h!
    const multimeios = evaluateCourse(graph, 'DAV13873', afterP2);
    expect(multimeios.availability).toBe('available');

    // Profissionalizante with 900h gate is still locked at 600h
    expect(evaluateCourse(graph, 'DDI15582', afterP2).availability).toBe('locked');

    // Monitoria em Design Computacional (2º período) only requires DDI15176, NO 900h gate
    expect(evaluateCourse(graph, 'DDI15592', afterP2).availability).toBe('available');

    // Completing 3 periods = 15 * 60h = 900h unlocks the gate!
    const afterP3 = completeBasicUpToPeriod(graph, createEmptyTrajectory(), 3);
    const sumP3 = computeIntegralization(graph, afterP3);
    expect(sumP3.basicCycleGate.completedHours).toBe(900);
    expect(sumP3.basicCycleGate.unlocked).toBe(true);
    expect(evaluateCourse(graph, 'DDI15582', afterP3).availability).toBe('available');

    // Design de Tipos Básico (DDI15200) needs 900h AND Tipografia (DDI15178, 2º per) -> unlocked!
    expect(evaluateCourse(graph, 'DDI15200', afterP3).availability).toBe('available');

    // Design de Tipos Intermediário (FTA15201) still needs DDI15200
    const tiposInter = evaluateCourse(graph, 'FTA15201', afterP3);
    expect(tiposInter.availability).toBe('locked');
    expect(tiposInter.missingPrerequisiteCodes).toEqual(['DDI15200']);

    // If student PLANNED DDI15200, FTA15201 becomes available_after_planned!
    const withPlannedTipos = setCourseState(graph, afterP3, 'DDI15200', 'planned');
    expect(evaluateCourse(graph, 'FTA15201', withPlannedTipos).availability).toBe(
      'available_after_planned'
    );
  });

  it('enforces progressive PIC hour thresholds (1140h, 1320h, 1560h, 1740h)', () => {
    const afterP4 = completeBasicUpToPeriod(graph, createEmptyTrajectory(), 4);
    // 1200h completed -> PIC 1 (1140h) unlocked, PIC 2 (1320h) locked (needs 120h more)
    expect(evaluateCourse(graph, 'FTA15302', afterP4).availability).toBe('available');
    const pic2 = evaluateCourse(graph, 'FTA15303', afterP4);
    expect(pic2.availability).toBe('locked');
    expect(pic2.missingHours).toEqual({
      kind: 'total',
      required: 1320,
      current: 1200,
      missing: 120,
    });
  });

  it('surfaces orphan prerequisites from the March 2026 PDF without throwing', () => {
    const afterP4 = completeBasicUpToPeriod(graph, createEmptyTrajectory(), 4);
    const jogos2 = evaluateCourse(graph, 'FTA15229', afterP4);
    expect(jogos2.orphanPrerequisiteCodes).toEqual(['DDI15228']);
    expect(jogos2.course.auditNotes?.[0]?.type).toBe('orphan_prerequisite');
    // Real constraints (900h) are met, so student is not silently deadlocked
    expect(jogos2.availability).toBe('available');
  });

  it('does not allow excess hours in one block to offset missing hours in another block', () => {
    let traj = completeBasicUpToPeriod(graph, createEmptyTrajectory(), 4);
    // Add 10 profissionalizantes (600h, 60h over the 540h requirement)
    const profs = ppcDataset.courses
      .filter((c) => c.block === 'profissionalizante' && c.hours === 60)
      .slice(0, 10);
    for (const p of profs) {
      traj = setCourseState(graph, traj, p.code, 'completed');
    }
    const sum = computeIntegralization(graph, traj);
    expect(sum.blocks.profissionalizante.completedHours).toBe(600);
    expect(sum.blocks.profissionalizante.effectiveCompletedHours).toBe(540);
    expect(sum.blocks.profissionalizante.extraCompletedHours).toBe(60);
    // Effective total = 1200 (basic) + 540 (prof cap) = 1740h (not 1800h)
    expect(sum.effectiveCompletedHours).toBe(1740);
    expect(sum.rawCompletedCourseHours).toBe(1800);
    expect(sum.readyToGraduate).toBe(false);
  });

  it('reaches readyToGraduate when all 5 blocks hit their exact minimums', () => {
    let traj = completeBasicUpToPeriod(graph, createEmptyTrajectory(), 4);
    const profs = ppcDataset.courses
      .filter((c) => c.block === 'profissionalizante' && c.hours === 60)
      .slice(0, 9);
    const trans = ppcDataset.courses
      .filter((c) => c.block === 'transversal' && c.hours === 60)
      .slice(0, 4);
    const pics = ppcDataset.courses.filter((c) => c.block === 'extensao_pic');

    for (const c of [...profs, ...trans, ...pics]) {
      traj = setCourseState(graph, traj, c.code, 'completed');
    }
    traj = { ...traj, complementaryHours: 180 };

    const sum = computeIntegralization(graph, traj);
    expect(sum.effectiveCompletedHours).toBe(2400);
    expect(sum.completedPercent).toBe(100);
    expect(sum.readyToGraduate).toBe(true);
  });
});

describe('Graph Traversal & Axis Exploration', () => {
  it('computes ancestors and descendants accurately', () => {
    // Design de Tipos Avançado -> Intermediário -> Básico -> Tipografia
    const ancestors = getAncestors(graph, 'FTA15202');
    expect(ancestors).toEqual(
      expect.arrayContaining(['FTA15201', 'DDI15200', 'DDI15178'])
    );

    // Tipografia unlocks Design de Tipos Básico, Intermediário, Avançado, Editorial 1, Editorial 2, etc.
    const descendants = getDescendants(graph, 'DDI15178');
    expect(descendants).toEqual(
      expect.arrayContaining(['DDI15200', 'FTA15201', 'FTA15202', 'DDI15205', 'DDI15206'])
    );
  });

  it('combines multiple thematic axes and extracts foundation courses and progression chains', () => {
    const explored = exploreAxes(graph, ['grafico', 'informacao']);
    expect(explored.courses.length).toBe(18 + 10);
    expect(explored.courses.every((c) => c.axisId === 'grafico' || c.axisId === 'informacao')).toBe(true);
    // Foundations include Tipografia (DDI15178), Design Computacional (DDI15176), Design da Informação (DDI15182)
    expect(explored.foundationBasicCodes.has('DDI15178')).toBe(true);
    expect(explored.foundationBasicCodes.has('DDI15176')).toBe(true);
    expect(explored.foundationBasicCodes.has('DDI15182')).toBe(true);

    // Should find multi-step chains like Tipos (3 steps), Espaço Construído (3 steps), Identidade Visual (3 steps)
    const chainIds = explored.progressionChains.map((ch) => ch.codes.join('>'));
    expect(chainIds).toContain('DDI15200>FTA15201>FTA15202');
    expect(chainIds).toContain('DDI15231>FTA15232>FTA15233');
    expect(chainIds).toContain('DDI17599>DDI17600>DDI17601');
  });

  it('evaluates all 200 courses cleanly', () => {
    const evals = evaluateAllCourses(graph, createEmptyTrajectory());
    expect(evals.size).toBe(200);
  });
});

describe('URL State Serialization', () => {
  it('round-trips trajectory cleanly and filters invalid codes', () => {
    const traj = {
      completed: ['DDI15175', 'DDI15176', 'DDI15178'],
      planned: ['DDI15200', 'FTA15234'],
      complementaryHours: 90,
      selectedAxes: ['grafico', 'informacao'] as ('grafico' | 'informacao')[],
    };
    const qs = encodeTrajectoryToSearch(traj);
    const decoded = decodeTrajectoryFromSearch(graph, qs);
    expect(decoded).toEqual(traj);

    const dirty = decodeTrajectoryFromSearch(
      graph,
      '?c=DDI15175,FAKE9999&p=DDI15175,DDI15200&e=grafico,invalido&ac=120'
    );
    expect(dirty).toEqual({
      completed: ['DDI15175'],
      planned: ['DDI15200'], // DDI15175 dropped from planned because already completed
      selectedAxes: ['grafico'],
      complementaryHours: 120,
    });
  });
});
