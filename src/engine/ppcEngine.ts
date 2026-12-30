import type {
  AxisId,
  Course,
  CourseBlock,
  PpcDataset,
  ThematicAxis,
} from '../types/ppc';

export type CourseUserState = 'completed' | 'planned' | 'none';

export type CourseAvailability =
  | 'completed'
  | 'available'
  | 'available_after_planned'
  | 'locked';

export interface StudentTrajectory {
  completed: string[];
  planned: string[];
  complementaryHours: number;
  selectedAxes: AxisId[];
}

export interface HoursRequirementStatus {
  kind: 'ciclo_basico' | 'total';
  required: number;
  current: number;
  missing: number;
}

export interface CourseEvaluation {
  course: Course;
  userState: CourseUserState;
  availability: CourseAvailability;
  missingPrerequisiteCodes: string[];
  missingPrerequisiteCodesAfterPlanned: string[];
  orphanPrerequisiteCodes: string[];
  missingHours: HoursRequirementStatus | null;
  missingHoursAfterPlanned: HoursRequirementStatus | null;
  /** True if the course is marked completed/planned while its prerequisites are unmet */
  hasOrderWarning: boolean;
}

export interface BlockProgress {
  id: CourseBlock | 'atividades_complementares';
  label: string;
  requiredHours: number;
  completedHours: number;
  plannedHours: number;
  effectiveCompletedHours: number;
  effectiveProjectedHours: number;
  extraCompletedHours: number;
  completedPercent: number;
  projectedPercent: number;
  fulfilled: boolean;
  fulfilledWithPlanned: boolean;
}

export interface BasicCycleGateStatus {
  requiredHours: number;
  completedHours: number;
  projectedHours: number;
  unlocked: boolean;
  unlockedWithPlanned: boolean;
  remainingToUnlock: number;
  remainingWithPlanned: number;
}

export interface IntegralizationSummary {
  totalRequiredHours: number;
  effectiveCompletedHours: number;
  effectiveProjectedHours: number;
  rawCompletedCourseHours: number;
  rawProjectedCourseHours: number;
  complementaryHours: number;
  completedPercent: number;
  projectedPercent: number;
  completedCoursesCount: number;
  plannedCoursesCount: number;
  basicCycleGate: BasicCycleGateStatus;
  blocks: {
    ciclo_basico: BlockProgress;
    profissionalizante: BlockProgress;
    transversal: BlockProgress;
    extensao_pic: BlockProgress;
    atividades_complementares: BlockProgress;
  };
  readyToGraduate: boolean;
  readyToGraduateWithPlanned: boolean;
}

export interface CurriculumGraph {
  dataset: PpcDataset;
  byCode: ReadonlyMap<string, Course>;
  axesById: ReadonlyMap<AxisId, ThematicAxis>;
  /** code -> direct prerequisite codes present in dataset */
  prerequisitesOf: ReadonlyMap<string, string[]>;
  /** code -> direct dependent codes (courses that require `code`) */
  dependentsOf: ReadonlyMap<string, string[]>;
}

export interface ProgressionChain {
  id: string;
  axisId: AxisId | null;
  codes: string[];
}

export function createEmptyTrajectory(): StudentTrajectory {
  return {
    completed: [],
    planned: [],
    complementaryHours: 0,
    selectedAxes: [],
  };
}

export function createCurriculumGraph(dataset: PpcDataset): CurriculumGraph {
  const byCode = new Map<string, Course>();
  for (const course of dataset.courses) {
    byCode.set(course.code, course);
  }

  const axesById = new Map<AxisId, ThematicAxis>();
  for (const axis of dataset.axes) {
    axesById.set(axis.id, axis);
  }

  const prerequisitesOf = new Map<string, string[]>();
  const dependentsOf = new Map<string, string[]>();

  for (const course of dataset.courses) {
    prerequisitesOf.set(course.code, []);
    dependentsOf.set(course.code, []);
  }

  for (const course of dataset.courses) {
    const validPrereqs: string[] = [];
    for (const prereqCode of course.prerequisiteCodes) {
      if (byCode.has(prereqCode)) {
        validPrereqs.push(prereqCode);
        dependentsOf.get(prereqCode)!.push(course.code);
      }
    }
    prerequisitesOf.set(course.code, validPrereqs);
  }

  return {
    dataset,
    byCode,
    axesById,
    prerequisitesOf,
    dependentsOf,
  };
}

/**
 * Normalizes a StudentTrajectory: deduplicates, removes unknown codes,
 * ensures `completed` and `planned` are disjoint (completed wins),
 * and clamps complementary hours >= 0.
 */
export function normalizeTrajectory(
  graph: CurriculumGraph,
  input: Partial<StudentTrajectory>
): StudentTrajectory {
  const completedSet = new Set<string>();
  for (const code of input.completed ?? []) {
    if (graph.byCode.has(code)) completedSet.add(code);
  }

  const plannedSet = new Set<string>();
  for (const code of input.planned ?? []) {
    if (graph.byCode.has(code) && !completedSet.has(code)) {
      plannedSet.add(code);
    }
  }

  const axesSet = new Set<AxisId>();
  for (const axis of input.selectedAxes ?? []) {
    if (graph.axesById.has(axis)) axesSet.add(axis);
  }

  const compRaw = Number(input.complementaryHours ?? 0);
  const complementaryHours = Number.isFinite(compRaw)
    ? Math.max(0, Math.min(999, Math.round(compRaw)))
    : 0;

  return {
    completed: Array.from(completedSet),
    planned: Array.from(plannedSet),
    complementaryHours,
    selectedAxes: Array.from(axesSet),
  };
}

function makeBlockProgress(
  id: CourseBlock | 'atividades_complementares',
  label: string,
  requiredHours: number,
  completedHours: number,
  plannedHours: number
): BlockProgress {
  const projectedHours = completedHours + plannedHours;
  const effectiveCompletedHours = Math.min(completedHours, requiredHours);
  const effectiveProjectedHours = Math.min(projectedHours, requiredHours);
  const extraCompletedHours = Math.max(0, completedHours - requiredHours);

  return {
    id,
    label,
    requiredHours,
    completedHours,
    plannedHours,
    effectiveCompletedHours,
    effectiveProjectedHours,
    extraCompletedHours,
    completedPercent:
      requiredHours > 0
        ? Math.min(100, Math.round((effectiveCompletedHours / requiredHours) * 100))
        : 100,
    projectedPercent:
      requiredHours > 0
        ? Math.min(100, Math.round((effectiveProjectedHours / requiredHours) * 100))
        : 100,
    fulfilled: completedHours >= requiredHours,
    fulfilledWithPlanned: projectedHours >= requiredHours,
  };
}

export function computeIntegralization(
  graph: CurriculumGraph,
  rawTrajectory: StudentTrajectory
): IntegralizationSummary {
  const trajectory = normalizeTrajectory(graph, rawTrajectory);
  const rules = graph.dataset.rules;

  const completedByBlock: Record<CourseBlock, number> = {
    ciclo_basico: 0,
    profissionalizante: 0,
    transversal: 0,
    extensao_pic: 0,
  };

  const plannedByBlock: Record<CourseBlock, number> = {
    ciclo_basico: 0,
    profissionalizante: 0,
    transversal: 0,
    extensao_pic: 0,
  };

  for (const code of trajectory.completed) {
    const course = graph.byCode.get(code);
    if (course) completedByBlock[course.block] += course.hours;
  }

  for (const code of trajectory.planned) {
    const course = graph.byCode.get(code);
    if (course) plannedByBlock[course.block] += course.hours;
  }

  const blocks = {
    ciclo_basico: makeBlockProgress(
      'ciclo_basico',
      rules.blocks.ciclo_basico.label,
      rules.blocks.ciclo_basico.requiredHours,
      completedByBlock.ciclo_basico,
      plannedByBlock.ciclo_basico
    ),
    profissionalizante: makeBlockProgress(
      'profissionalizante',
      rules.blocks.profissionalizante.label,
      rules.blocks.profissionalizante.requiredHours,
      completedByBlock.profissionalizante,
      plannedByBlock.profissionalizante
    ),
    transversal: makeBlockProgress(
      'transversal',
      rules.blocks.transversal.label,
      rules.blocks.transversal.requiredHours,
      completedByBlock.transversal,
      plannedByBlock.transversal
    ),
    extensao_pic: makeBlockProgress(
      'extensao_pic',
      rules.blocks.extensao_pic.label,
      rules.blocks.extensao_pic.requiredHours,
      completedByBlock.extensao_pic,
      plannedByBlock.extensao_pic
    ),
    atividades_complementares: makeBlockProgress(
      'atividades_complementares',
      rules.blocks.atividades_complementares.label,
      rules.blocks.atividades_complementares.requiredHours,
      trajectory.complementaryHours,
      0
    ),
  };

  const allBlocks = Object.values(blocks);
  const effectiveCompletedHours = allBlocks.reduce(
    (sum, b) => sum + b.effectiveCompletedHours,
    0
  );
  const effectiveProjectedHours = allBlocks.reduce(
    (sum, b) => sum + b.effectiveProjectedHours,
    0
  );

  const rawCompletedCourseHours =
    completedByBlock.ciclo_basico +
    completedByBlock.profissionalizante +
    completedByBlock.transversal +
    completedByBlock.extensao_pic;

  const rawProjectedCourseHours =
    rawCompletedCourseHours +
    plannedByBlock.ciclo_basico +
    plannedByBlock.profissionalizante +
    plannedByBlock.transversal +
    plannedByBlock.extensao_pic;

  const gateReq = rules.basicCycleGateHours;
  const basicCompleted = completedByBlock.ciclo_basico;
  const basicProjected = basicCompleted + plannedByBlock.ciclo_basico;

  const basicCycleGate: BasicCycleGateStatus = {
    requiredHours: gateReq,
    completedHours: basicCompleted,
    projectedHours: basicProjected,
    unlocked: basicCompleted >= gateReq,
    unlockedWithPlanned: basicProjected >= gateReq,
    remainingToUnlock: Math.max(0, gateReq - basicCompleted),
    remainingWithPlanned: Math.max(0, gateReq - basicProjected),
  };

  return {
    totalRequiredHours: rules.totalHours,
    effectiveCompletedHours,
    effectiveProjectedHours,
    rawCompletedCourseHours,
    rawProjectedCourseHours,
    complementaryHours: trajectory.complementaryHours,
    completedPercent: Math.min(
      100,
      Math.round((effectiveCompletedHours / rules.totalHours) * 100)
    ),
    projectedPercent: Math.min(
      100,
      Math.round((effectiveProjectedHours / rules.totalHours) * 100)
    ),
    completedCoursesCount: trajectory.completed.length,
    plannedCoursesCount: trajectory.planned.length,
    basicCycleGate,
    blocks,
    readyToGraduate: allBlocks.every((b) => b.fulfilled),
    readyToGraduateWithPlanned: allBlocks.every((b) => b.fulfilledWithPlanned),
  };
}

function checkHoursRequirement(
  course: Course,
  basicHours: number,
  totalCourseHours: number,
  basicCycleGateHours: number
): HoursRequirementStatus | null {
  if (course.prerequisiteHours === null) return null;

  // PPC p. 19: advancing to Ciclo Avançado requires 900h (75%) of Ciclo Básico.
  // For profissionalizantes whose table gate is exactly 900h, enforce Ciclo Básico hours directly.
  if (
    course.block === 'profissionalizante' &&
    course.prerequisiteHours === basicCycleGateHours
  ) {
    if (basicHours < basicCycleGateHours) {
      return {
        kind: 'ciclo_basico',
        required: basicCycleGateHours,
        current: basicHours,
        missing: basicCycleGateHours - basicHours,
      };
    }
    return null;
  }

  // For higher thresholds (e.g., 1000h, 1200h, PIC 1140h-1740h), require both
  // the Ciclo Básico 900h gate (when block is advanced) AND the total hours threshold.
  if (
    (course.block === 'profissionalizante' || course.block === 'extensao_pic') &&
    course.prerequisiteHours >= basicCycleGateHours &&
    basicHours < basicCycleGateHours
  ) {
    return {
      kind: 'ciclo_basico',
      required: basicCycleGateHours,
      current: basicHours,
      missing: basicCycleGateHours - basicHours,
    };
  }

  if (totalCourseHours < course.prerequisiteHours) {
    return {
      kind: 'total',
      required: course.prerequisiteHours,
      current: totalCourseHours,
      missing: course.prerequisiteHours - totalCourseHours,
    };
  }

  return null;
}

function evaluateCourseInternal(
  graph: CurriculumGraph,
  code: string,
  summary: IntegralizationSummary,
  completedSet: ReadonlySet<string>,
  plannedSet: ReadonlySet<string>,
  projectedSet: ReadonlySet<string>
): CourseEvaluation {
  const course = graph.byCode.get(code);
  if (!course) {
    throw new Error(`Disciplina não encontrada no PPC 2020: ${code}`);
  }

  const userState: CourseUserState = completedSet.has(code)
    ? 'completed'
    : plannedSet.has(code)
      ? 'planned'
      : 'none';

  const orphanPrerequisiteCodes: string[] = [];
  const missingPrerequisiteCodes: string[] = [];
  const missingPrerequisiteCodesAfterPlanned: string[] = [];

  for (const reqCode of course.prerequisiteCodes) {
    if (!graph.byCode.has(reqCode)) {
      orphanPrerequisiteCodes.push(reqCode);
      continue;
    }
    if (!completedSet.has(reqCode)) {
      missingPrerequisiteCodes.push(reqCode);
    }
    if (!projectedSet.has(reqCode)) {
      missingPrerequisiteCodesAfterPlanned.push(reqCode);
    }
  }

  const gateHours = graph.dataset.rules.basicCycleGateHours;

  // Exclude self hours if the course itself is completed/planned when checking order warnings
  const selfBasicDelta =
    course.block === 'ciclo_basico' && completedSet.has(code) ? course.hours : 0;
  const selfTotalDelta = completedSet.has(code) ? course.hours : 0;

  const missingHours = checkHoursRequirement(
    course,
    summary.basicCycleGate.completedHours - selfBasicDelta,
    summary.rawCompletedCourseHours - selfTotalDelta,
    gateHours
  );

  const selfProjBasicDelta =
    course.block === 'ciclo_basico' && projectedSet.has(code) ? course.hours : 0;
  const selfProjTotalDelta = projectedSet.has(code) ? course.hours : 0;

  const missingHoursAfterPlanned = checkHoursRequirement(
    course,
    summary.basicCycleGate.projectedHours - selfProjBasicDelta,
    summary.rawProjectedCourseHours - selfProjTotalDelta,
    gateHours
  );

  const unlockedNow =
    missingPrerequisiteCodes.length === 0 && missingHours === null;
  const unlockedAfterPlanned =
    missingPrerequisiteCodesAfterPlanned.length === 0 &&
    missingHoursAfterPlanned === null;

  let availability: CourseAvailability;
  if (userState === 'completed') {
    availability = 'completed';
  } else if (unlockedNow) {
    availability = 'available';
  } else if (unlockedAfterPlanned) {
    availability = 'available_after_planned';
  } else {
    availability = 'locked';
  }

  const hasOrderWarning =
    (userState === 'completed' && !unlockedNow) ||
    (userState === 'planned' && !unlockedAfterPlanned);

  return {
    course,
    userState,
    availability,
    missingPrerequisiteCodes,
    missingPrerequisiteCodesAfterPlanned,
    orphanPrerequisiteCodes,
    missingHours,
    missingHoursAfterPlanned,
    hasOrderWarning,
  };
}

export function evaluateCourse(
  graph: CurriculumGraph,
  code: string,
  rawTrajectory: StudentTrajectory,
  cachedSummary?: IntegralizationSummary
): CourseEvaluation {
  const trajectory = normalizeTrajectory(graph, rawTrajectory);
  const summary = cachedSummary ?? computeIntegralization(graph, trajectory);
  const completedSet = new Set(trajectory.completed);
  const plannedSet = new Set(trajectory.planned);
  const projectedSet = new Set([...trajectory.completed, ...trajectory.planned]);

  return evaluateCourseInternal(
    graph,
    code,
    summary,
    completedSet,
    plannedSet,
    projectedSet
  );
}

export function evaluateAllCourses(
  graph: CurriculumGraph,
  trajectory: StudentTrajectory
): Map<string, CourseEvaluation> {
  const normalized = normalizeTrajectory(graph, trajectory);
  const summary = computeIntegralization(graph, normalized);
  const completedSet = new Set(normalized.completed);
  const plannedSet = new Set(normalized.planned);
  const projectedSet = new Set([...normalized.completed, ...normalized.planned]);
  const result = new Map<string, CourseEvaluation>();

  for (const course of graph.dataset.courses) {
    result.set(
      course.code,
      evaluateCourseInternal(
        graph,
        course.code,
        summary,
        completedSet,
        plannedSet,
        projectedSet
      )
    );
  }
  return result;
}

/** All transitive prerequisite codes leading to `code` */
export function getAncestors(graph: CurriculumGraph, code: string): string[] {
  const visited = new Set<string>();
  const stack = [...(graph.prerequisitesOf.get(code) ?? [])];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const parent of graph.prerequisitesOf.get(cur) ?? []) {
      if (!visited.has(parent)) stack.push(parent);
    }
  }
  return Array.from(visited);
}

/** All transitive dependent codes unlocked by `code` */
export function getDescendants(graph: CurriculumGraph, code: string): string[] {
  const visited = new Set<string>();
  const stack = [...(graph.dependentsOf.get(code) ?? [])];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const child of graph.dependentsOf.get(cur) ?? []) {
      if (!visited.has(child)) stack.push(child);
    }
  }
  return Array.from(visited);
}

/**
 * Given a set of selected thematic axes (1 or more, or empty for all),
 * returns:
 * - matching profissionalizantes
 * - Ciclo Básico foundation courses that directly or transitively feed them
 * - multi-step progression chains within the selected courses
 */
export function exploreAxes(
  graph: CurriculumGraph,
  selectedAxes: AxisId[]
): {
  courses: Course[];
  foundationBasicCodes: Set<string>;
  progressionChains: ProgressionChain[];
} {
  const axisSet = new Set(selectedAxes);
  const profCourses = graph.dataset.courses.filter((c) => {
    if (c.block !== 'profissionalizante') return false;
    if (axisSet.size === 0) return true;
    return c.axisId !== null && axisSet.has(c.axisId);
  });

  const profCodeSet = new Set(profCourses.map((c) => c.code));
  const foundationBasicCodes = new Set<string>();

  for (const c of profCourses) {
    for (const anc of getAncestors(graph, c.code)) {
      const ancCourse = graph.byCode.get(anc);
      if (ancCourse?.block === 'ciclo_basico') {
        foundationBasicCodes.add(anc);
      }
    }
  }

  // Extract maximal directed progression chains (length >= 2) within selected profissionalizantes
  const chains: ProgressionChain[] = [];

  // Find roots of chains inside profCourses (have a dependent inside profCourses, no prereq inside profCourses)
  const roots = profCourses.filter((c) => {
    const prereqsInSet = (graph.prerequisitesOf.get(c.code) ?? []).filter((p) =>
      profCodeSet.has(p)
    );
    const depsInSet = (graph.dependentsOf.get(c.code) ?? []).filter((d) =>
      profCodeSet.has(d)
    );
    return prereqsInSet.length === 0 && depsInSet.length > 0;
  });

  function dfs(current: string, path: string[]) {
    const nexts = (graph.dependentsOf.get(current) ?? []).filter((d) =>
      profCodeSet.has(d)
    );
    if (nexts.length === 0) {
      if (path.length >= 2) {
        const rootCourse = graph.byCode.get(path[0])!;
        chains.push({
          id: path.join('->'),
          axisId: rootCourse.axisId,
          codes: [...path],
        });
      }
      return;
    }
    for (const nxt of nexts) {
      if (!path.includes(nxt)) {
        dfs(nxt, [...path, nxt]);
      }
    }
  }

  for (const root of roots) {
    dfs(root.code, [root.code]);
  }

  return {
    courses: profCourses,
    foundationBasicCodes,
    progressionChains: chains,
  };
}

/**
 * Cycles or sets a course's state in the student trajectory cleanly.
 */
export function setCourseState(
  graph: CurriculumGraph,
  trajectory: StudentTrajectory,
  code: string,
  nextState: CourseUserState
): StudentTrajectory {
  if (!graph.byCode.has(code)) return trajectory;
  const completed = trajectory.completed.filter((c) => c !== code);
  const planned = trajectory.planned.filter((c) => c !== code);

  if (nextState === 'completed') {
    completed.push(code);
  } else if (nextState === 'planned') {
    planned.push(code);
  }

  return {
    ...trajectory,
    completed,
    planned,
  };
}

/**
 * Quick helper: mark all Ciclo Básico courses up to a given period (1..4) as completed.
 */
export function completeBasicUpToPeriod(
  graph: CurriculumGraph,
  trajectory: StudentTrajectory,
  maxPeriod: number
): StudentTrajectory {
  const toComplete = new Set(trajectory.completed);
  for (const course of graph.dataset.courses) {
    if (
      course.block === 'ciclo_basico' &&
      course.recommendedPeriod !== null &&
      course.recommendedPeriod <= maxPeriod
    ) {
      toComplete.add(course.code);
    }
  }
  const planned = trajectory.planned.filter((c) => !toComplete.has(c));
  return {
    ...trajectory,
    completed: Array.from(toComplete),
    planned,
  };
}
