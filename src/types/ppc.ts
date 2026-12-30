export type CourseBlock =
  | 'ciclo_basico'
  | 'profissionalizante'
  | 'transversal'
  | 'extensao_pic';

export type AxisId =
  | 'imagem'
  | 'interacao'
  | 'informacao'
  | 'gestao'
  | 'grafico'
  | 'teoria'
  | 'produtos'
  | 'educacao'
  | 'moda';

export type AxisOrigin = 'ppc_oficial' | 'inferido_ementa';

export interface ThematicAxis {
  id: AxisId;
  code: string; // e.g., "01" .. "09"
  name: string;
  shortName: string;
  description: string;
  color: string; // restrained editorial accent hex
}

export interface HoursDistribution {
  teorica: number;
  exercicios: number;
  laboratorio: number;
  extensao: number;
}

export interface DataAuditNote {
  type: 'orphan_prerequisite' | 'duplicate_offering';
  message: string;
  relatedCodes: string[];
}

export interface Course {
  code: string;
  name: string;
  block: CourseBlock;
  mandatory: boolean;
  recommendedPeriod: number | null; // 1..8 or null if flexible
  department: string;
  credits: number;
  hours: number;
  distribution: HoursDistribution;
  prerequisiteCodes: string[]; // course codes required
  prerequisiteHours: number | null; // "Carga horária vencida" in official table
  axisId: AxisId | null;
  axisOrigin: AxisOrigin | null;
  ementa: string;
  auditNotes?: DataAuditNote[];
}

export interface CurriculumRules {
  courseCode: string;
  courseName: string;
  ppcVersion: string;
  pdfUpdatedAt: string;
  totalHours: number;
  minYears: number;
  maxYears: number;
  minSemesterHours: number;
  maxSemesterHours: number;
  basicCycleGateHours: number; // 900h (75% of 1200h Ciclo Básico)
  blocks: {
    ciclo_basico: { label: string; requiredHours: number; mandatory: true };
    profissionalizante: { label: string; requiredHours: number; mandatory: false };
    transversal: { label: string; requiredHours: number; mandatory: false };
    extensao_pic: { label: string; requiredHours: number; mandatory: true };
    atividades_complementares: { label: string; requiredHours: number; mandatory: true };
  };
  tccHours: number;
  mandatoryInternshipHours: number;
}

export interface PpcDataset {
  meta: {
    sourceUrl: string;
    pdfUrl: string;
    pdfUpdatedAt: string;
    extractedAt: string;
    notes: string[];
  };
  rules: CurriculumRules;
  axes: ThematicAxis[];
  courses: Course[];
}
