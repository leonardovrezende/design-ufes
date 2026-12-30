# AGENTS.md — Guia Interativo PPC 2020 · Design Ufes

Protótipo funcional (100% estático) de exploração curricular e simulação de integralização do Projeto Pedagógico de Curso (PPC 2020) do Bacharelado em Design da Ufes (cód. `9501`), desenvolvido para apresentação ao grupo **for/ma** (Formalizações Matemáticas da Cognição e Design).

## Estrutura

- `src/types/ppc.ts` — Contratos TypeScript do dataset (blocos, 9 eixos temáticos, disciplinas, distribuição T·E·L·X, notas de auditoria e regras de integralização).
- `src/data/ppc2020.json` — Dataset oficial extraído do PDF do PPC 2020 atualizado em 14/03/2026 (200 disciplinas: 20 Ciclo Básico, 85 Profissionalizantes, 91 Formação Transversal, 4 Extensão/PIC, todas com ementa oficial).
- `src/data/index.ts` — Exportação tipada de `ppcDataset`.
- `src/engine/ppcEngine.ts` — Motor puro em TypeScript: grafo dirigido de pré-requisitos, cálculo de integralização por bloco sem compensação cruzada, trava de 900h (75% do Ciclo Básico), travas progressivas de PIC (1.140h–1.740h), combinação livre de eixos e extração de cadeias de progressão.
- `src/engine/urlState.ts` — Serialização de trajetória em query string (`?c=...&p=...&e=...&ac=...`) e persistência em `localStorage`.
- `src/engine/ppcEngine.test.ts` — Testes unitários (Vitest) cobrindo integridade das 200 disciplinas, trava de 900h, PIC, excedentes entre blocos, ancestrais/descendentes, cadeias e round-trip de URL.
- `src/components/` — Interface editorial/suíça:
  - `IntegralizationBar.tsx` — Painel fixo de 2.400h com os 5 blocos e marcador da trava de 900h.
  - `AxesExplorer.tsx` — Seletor multi-eixo (9 eixos combináveis), fundamentos do Básico, cadeias de progressão e grade filtrável de Profissionalizantes.
  - `BasicCycleGrid.tsx` — Matriz 1º–4º período com destaque de pré-requisitos e bases dos eixos selecionados.
  - `TransversalAndPic.tsx` — Bloco PIC 1–4 + catálogo das 91 optativas transversais (16 departamentos).
  - `CourseInspector.tsx` — Ficha da disciplina (ementa, T·E·L·X, pré-requisitos clicáveis, desbloqueios e aviso discreto de auditoria quando aplicável).
  - `MethodologyModal.tsx` — Nota metodológica recolhível com links para o PDF oficial e achados de auditoria.

## Comandos

- `npm run dev` — Servidor de desenvolvimento Vite.
- `npm test` — Executa a suíte Vitest (`src/**/*.test.ts`).
- `npm run build` — Checagem de tipos (`tsc -b`) + build de produção (`vite build` → `dist/`).
- `npm run preview` — Serve o build de produção localmente.

## Invariantes

- **Dados 100% oficiais:** nunca inventar disciplina, código, carga horária, pré-requisito ou ementa. Toda alteração curricular deve ser conferida no PDF vigente em `design.ufes.br/organizacao-curricular-ppc-2020`.
- **Regras exatas de 2.400h (Quadro Resumo, p. 27):** 1.200h Ciclo Básico + 540h Profissionalizantes + 240h Transversais + 240h Extensão (PIC 1–4) + 180h Atividades Complementares. TCC = 0h e Estágio Supervisionado = 0h (ambos opcionais).
- **Sem compensação cruzada:** horas excedentes num bloco (ex.: >540h em Profissionalizantes) não abatem horas faltantes de outro bloco obrigatório na barra de integralização total.
- **Trava do Ciclo Básico (75% = 900h):** profissionalizantes com `prerequisiteHours === 900` exigem 900h especificamente no Ciclo Básico; limites superiores (1.000h, 1.200h, PIC 1.140h–1.740h) exigem a trava do Básico + CH total vencida.
- **100% estático:** sem backend, banco de dados ou login. Estado salvo em `localStorage` e compartilhável via query string.

## Armadilhas

- **Erro de digitação no site oficial:** o 1º parágrafo de `design.ufes.br/organizacao-curricular-ppc-2020` cita "480h" de Formação Transversal (o que somaria 2.640h), mas o PDF oficial (p. 27) e o restante da página confirmam **240h**. Sempre seguir o PDF.
- **Disciplinas fora do padrão de 60h:** `DDI11253` (30h) nas Profissionalizantes e 7 Transversais (`MUS10564` 30h, `EPR12777` 30h, `EPR07951` 45h, `FTA03585`/`FTA03592` 90h, `DTA13865` 105h, `DTA13861` 115h). Nunca calcular carga multiplicando quantidade de disciplinas por 60.
- **Inconsistências reais no PDF mar/2026:** 4 códigos de pré-requisito órfãos/externos (`DDI15228` em `FTA15229`; `FTA15209` e `FTA15224` em `DDI17602`/`DDI17604`; `DAV13869` em `DAV13894`) e 2 pares de códigos duplicados (`DDI15306`/`DDI17014` e `FTA15221`/`AID10522`). Manter preservados com aviso discreto via `auditNotes` na ficha — não apagar nem travar silenciosamente o simulador.
- **Eixos Temáticos não vão para o Diploma/Histórico (p. 22):** servem apenas como agrupamento orientador; o estudante pode combiná-los livremente. Disciplinas adicionadas após a lista textual original têm `axisOrigin: "inferido_ementa"`.
