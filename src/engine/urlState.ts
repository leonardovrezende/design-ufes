import type { AxisId } from '../types/ppc';
import {
  createEmptyTrajectory,
  normalizeTrajectory,
  type CurriculumGraph,
  type StudentTrajectory,
} from './ppcEngine';

const STORAGE_KEY = 'ppc-design-ufes-2020:trajectory:v1';

export function encodeTrajectoryToSearch(trajectory: StudentTrajectory): string {
  const params = new URLSearchParams();
  if (trajectory.completed.length > 0) {
    params.set('c', trajectory.completed.join(','));
  }
  if (trajectory.planned.length > 0) {
    params.set('p', trajectory.planned.join(','));
  }
  if (trajectory.selectedAxes.length > 0) {
    params.set('e', trajectory.selectedAxes.join(','));
  }
  if (trajectory.complementaryHours > 0) {
    params.set('ac', String(trajectory.complementaryHours));
  }
  const str = params.toString();
  return str ? `?${str}` : '';
}

export function decodeTrajectoryFromSearch(
  graph: CurriculumGraph,
  search: string
): StudentTrajectory | null {
  const cleaned = search.startsWith('?') || search.startsWith('#')
    ? search.slice(1)
    : search;
  if (!cleaned) return null;

  const params = new URLSearchParams(cleaned);
  const hasAny =
    params.has('c') || params.has('p') || params.has('e') || params.has('ac');
  if (!hasAny) return null;

  const splitList = (val: string | null): string[] =>
    val
      ? val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const acRaw = params.get('ac');
  const ac = acRaw ? Number(acRaw) : 0;

  return normalizeTrajectory(graph, {
    completed: splitList(params.get('c')),
    planned: splitList(params.get('p')),
    selectedAxes: splitList(params.get('e')) as AxisId[],
    complementaryHours: Number.isFinite(ac) ? ac : 0,
  });
}

export function loadTrajectoryFromStorage(
  graph: CurriculumGraph
): StudentTrajectory {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyTrajectory();
    const parsed = JSON.parse(raw) as Partial<StudentTrajectory>;
    return normalizeTrajectory(graph, parsed);
  } catch {
    return createEmptyTrajectory();
  }
}

export function saveTrajectoryToStorage(trajectory: StudentTrajectory): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trajectory));
  } catch {
    // Ignore storage quota / private mode errors
  }
}
