import { ExternalLink, X } from 'lucide-react';
import type { PpcDataset } from '../types/ppc';

interface MethodologyModalProps {
  open: boolean;
  dataset: PpcDataset;
  onClose: () => void;
}

export function MethodologyModal({
  open,
  dataset,
  onClose,
}: MethodologyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="methodology-title"
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto border border-[#141413] bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E3DC] pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
              Nota metodológica · Fontes oficiais
            </p>
            <h2
              id="methodology-title"
              className="mt-1 text-lg font-semibold text-[#141413]"
            >
              Modelagem do PPC 2020 como grafo com restrições
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar nota metodológica"
            className="p-1 text-[#57534E] hover:bg-[#F7F6F2] hover:text-[#141413]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#292524]">
          <p>
            Este protótipo foi construído a partir dos dados reais do{' '}
            <strong>Projeto Pedagógico de Curso (PPC 2020)</strong> do
            Bacharelado em Design da Ufes (código <code>9501</code>), na versão
            oficial atualizada em <strong>14/03/2026</strong> (225 páginas, 200
            disciplinas ativas).
          </p>

          <div className="border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 text-xs">
            <p className="font-mono font-semibold uppercase tracking-wider text-[#141413]">
              Regras formais de integralização (Quadro Resumo, p. 27)
            </p>
            <ul className="mt-2 space-y-1 font-mono text-[11px] tabular-nums text-[#44403C]">
              <li>• Ciclo Básico (obrigatórias): 1.200h (20 × 60h) — trava de 75% (900h) para o Ciclo Avançado</li>
              <li>• Optativas Profissionalizantes: mínimo 540h (85 ofertáveis na matriz)</li>
              <li>• Formação Transversal: mínimo 240h (91 optativas em 16 departamentos; corrige o erro de digitação “480h” no 1º parágrafo do site)</li>
              <li>• Extensão — PIC 1 a 4 (obrigatórias): 240h (travas em 1.140h, 1.320h, 1.560h e 1.740h)</li>
              <li>• Atividades Complementares: mínimo 180h (ao longo de todo o curso)</li>
              <li>• TCC e Estágio Supervisionado: 0h obrigatórias (ambos opcionais, p. 207)</li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#141413]">
              Achados de auditoria do PDF de março/2026
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-[#44403C]">
              {dataset.meta.notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-[#E5E3DC] pt-4 text-xs">
            <a
              href={dataset.meta.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#141413] px-3 py-1.5 font-mono font-medium text-[#141413] hover:bg-[#141413] hover:text-white"
            >
              PDF Oficial PPC 2020 (mar/2026)
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={dataset.meta.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#D6D3CB] px-3 py-1.5 font-mono font-medium text-[#44403C] hover:border-[#141413] hover:text-[#141413]"
            >
              Página Organização Curricular
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
