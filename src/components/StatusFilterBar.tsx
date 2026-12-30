import type { CourseEvaluation } from '../engine/ppcEngine';

export type CourseStatusFilter = 'all' | 'available' | 'active' | 'locked';

const FILTER_OPTIONS: { id: CourseStatusFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'available', label: 'Liberadas' },
  { id: 'active', label: 'Na minha trilha' },
  { id: 'locked', label: 'Travadas' },
];

export function matchesStatusFilter(
  ev: CourseEvaluation,
  filter: CourseStatusFilter
): boolean {
  if (filter === 'available') {
    return (
      ev.availability === 'available' ||
      ev.availability === 'available_after_planned'
    );
  }
  if (filter === 'active') {
    return ev.userState === 'completed' || ev.userState === 'planned';
  }
  if (filter === 'locked') {
    return ev.availability === 'locked';
  }
  return true;
}

interface StatusFilterBarProps {
  value: CourseStatusFilter;
  onChange: (next: CourseStatusFilter) => void;
  size?: 'sm' | 'md';
}

export function StatusFilterBar({
  value,
  onChange,
  size = 'md',
}: StatusFilterBarProps) {
  const padding = size === 'sm' ? 'px-3 py-1.5' : 'px-3 py-2';
  return (
    <div className="inline-flex border border-[#D6D3CB] bg-white text-xs">
      {FILTER_OPTIONS.map((f, idx) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onChange(f.id)}
          className={`${padding} font-medium transition-colors ${
            idx > 0 ? 'border-l border-[#D6D3CB]' : ''
          } ${
            value === f.id
              ? 'bg-[#141413] text-white'
              : 'text-[#44403C] hover:bg-[#F7F6F2]'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
