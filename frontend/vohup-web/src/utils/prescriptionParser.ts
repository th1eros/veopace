import {
  calculateSummaryFromNodes,
  flattenSteps,
  formatNodesToLanguage,
  type DistanceUnit,
  type DurationUnit,
  type ParsedPrescriptionResult,
  type PrescriptionIssue,
  type RecoveryMode,
  type WorkoutGroup,
  type WorkoutNode,
  type WorkoutStep,
  type Zone,
} from '../types/workoutPrescription';

type TokenKind =
  | 'LPAREN'
  | 'RPAREN'
  | 'PLUS'
  | 'REPEAT_X'
  | 'NUMBER'
  | 'DURATION_MIN'
  | 'DURATION_SEC'
  | 'DIST_KM'
  | 'DIST_M'
  | 'ZONE'
  | 'INVALID_ZONE'
  | 'REC'
  | 'STAND'
  | 'WALK'
  | 'JOG'
  | 'PACE'
  | 'UNKNOWN';

interface Token {
  kind: TokenKind;
  value: string;
  raw: string;
  pos: number;
}

let seqId = 1;
function nextId(prefix: string): string {
  seqId += 1;
  return `${prefix}-${seqId}`;
}

function tokenize(input: string): { tokens: Token[]; errors: PrescriptionIssue[] } {
  const tokens: Token[] = [];
  const errors: PrescriptionIssue[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ kind: 'LPAREN', value: '(', raw: ch, pos: i });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ kind: 'RPAREN', value: ')', raw: ch, pos: i });
      i += 1;
      continue;
    }

    if (ch === '+') {
      tokens.push({ kind: 'PLUS', value: '+', raw: ch, pos: i });
      i += 1;
      continue;
    }

    if (ch === '-' && i + 1 < n && /\d/.test(input[i + 1])) {
      let j = i + 1;
      while (j < n && /[\d.,]/.test(input[j])) j += 1;
      const rawNum = input.slice(i, j);
      errors.push({
        segment: rawNum,
        reason: 'Duração, distância ou repetição não pode ser negativa ou igual a zero.',
        index: i,
      });
      tokens.push({ kind: 'NUMBER', value: rawNum, raw: rawNum, pos: i });
      i = j;
      continue;
    }

    if (/\d/.test(ch)) {
      let j = i;
      while (j < n && /[\d.,]/.test(input[j])) j += 1;
      const numStr = input.slice(i, j).replace(',', '.');

      // Verifica ritmo no formato mm:ss/km ou mm:ss
      if (j < n && input[j] === ':') {
        let k = j + 1;
        while (k < n && /[\d./a-zA-Z]/.test(input[k])) k += 1;
        const paceRaw = input.slice(i, k);
        tokens.push({ kind: 'PACE', value: paceRaw, raw: paceRaw, pos: i });
        i = k;
        continue;
      }

      if (j < n && input[j] === "'") {
        tokens.push({ kind: 'DURATION_MIN', value: numStr, raw: `${input.slice(i, j)}'`, pos: i });
        i = j + 1;
        continue;
      }

      if (j < n && input[j] === '"') {
        tokens.push({ kind: 'DURATION_SEC', value: numStr, raw: `${input.slice(i, j)}"`, pos: i });
        i = j + 1;
        continue;
      }

      tokens.push({ kind: 'NUMBER', value: numStr, raw: input.slice(i, j), pos: i });
      i = j;
      continue;
    }

    if (/[a-zA-ZÀ-ÿ]/.test(ch)) {
      let j = i;
      while (j < n && /[a-zA-ZÀ-ÿ0-9]/.test(input[j])) j += 1;
      const word = input.slice(i, j);
      const upper = word.toUpperCase();
      const lower = word.toLowerCase();

      if (lower === 'x') {
        tokens.push({ kind: 'REPEAT_X', value: 'x', raw: word, pos: i });
      } else if (lower === 'km') {
        tokens.push({ kind: 'DIST_KM', value: 'km', raw: word, pos: i });
      } else if (lower === 'm') {
        tokens.push({ kind: 'DIST_M', value: 'm', raw: word, pos: i });
      } else if (/^Z[1-5]$/.test(upper)) {
        tokens.push({ kind: 'ZONE', value: upper, raw: word, pos: i });
      } else if (/^Z\d+$/.test(upper)) {
        tokens.push({ kind: 'INVALID_ZONE', value: upper, raw: word, pos: i });
      } else if (upper === 'REC' || lower === 'recuperacao' || lower === 'recuperação') {
        tokens.push({ kind: 'REC', value: 'REC', raw: word, pos: i });
      } else if (lower === 'parado' || lower === 'off') {
        tokens.push({ kind: 'STAND', value: 'stand', raw: word, pos: i });
      } else if (lower === 'caminhando' || lower === 'walk') {
        tokens.push({ kind: 'WALK', value: 'walk', raw: word, pos: i });
      } else if (lower === 'trotando' || lower === 'jog' || lower === 'trote') {
        tokens.push({ kind: 'JOG', value: 'jog', raw: word, pos: i });
      } else {
        tokens.push({ kind: 'UNKNOWN', value: word, raw: word, pos: i });
      }
      i = j;
      continue;
    }

    tokens.push({ kind: 'UNKNOWN', value: ch, raw: ch, pos: i });
    i += 1;
  }

  return { tokens, errors };
}

export function parsePrescriptionLanguage(rawInput: string): ParsedPrescriptionResult {
  // Parser determinístico com validação sintática e semântica em duas passagens
  const trimmed = rawInput.trim();
  if (!trimmed) {
    const emptySummary = calculateSummaryFromNodes([]);
    return { nodes: [], steps: [], summary: emptySummary, errors: [] };
  }

  const { tokens, errors } = tokenize(trimmed);
  let cursor = 0;

  const peek = (offset = 0): Token | undefined => tokens[cursor + offset];
  const consume = (): Token | undefined => {
    const t = tokens[cursor];
    cursor += 1;
    return t;
  };

  const validatePositiveNumber = (valStr: string, rawSegment: string, label: string): number | null => {
    const num = Number(valStr);
    if (Number.isNaN(num) || num <= 0) {
      errors.push({
        segment: rawSegment,
        reason: `${label} deve ser maior que zero.`,
      });
      return null;
    }
    return num;
  };

  const parseStep = (parentGroupId: string | null): WorkoutStep | null => {
    let distanceValue: number | undefined;
    let distanceUnit: DistanceUnit | undefined;
    let durationValue: number | undefined;
    let durationUnit: DurationUnit | undefined;
    let zone: Zone | undefined;
    let targetPace: string | undefined;
    let isRecovery = false;
    let recoveryMode: RecoveryMode | undefined;
    let recoveryZone: Zone | undefined;
    const stepTokens: Token[] = [];

    while (cursor < tokens.length) {
      const t = peek();
      if (!t || t.kind === 'PLUS' || t.kind === 'RPAREN') break;

      if (t.kind === 'LPAREN') {
        errors.push({
          segment: t.raw,
          reason: 'Operador de agrupamento "(" inesperado dentro de uma etapa sem "+" separador.',
        });
        stepTokens.push(consume()!);
        continue;
      }

      const tok = consume()!;
      stepTokens.push(tok);

      if (tok.kind === 'DURATION_MIN') {
        const parsed = validatePositiveNumber(tok.value, tok.raw, 'Duração');
        if (parsed !== null) {
          durationValue = parsed;
          durationUnit = 'min';
        }
      } else if (tok.kind === 'DURATION_SEC') {
        const parsed = validatePositiveNumber(tok.value, tok.raw, 'Duração');
        if (parsed !== null) {
          durationValue = parsed;
          durationUnit = 's';
        }
      } else if (tok.kind === 'NUMBER') {
        const next = peek();
        if (next && (next.kind === 'DIST_KM' || next.kind === 'DIST_M')) {
          const distTok = consume()!;
          stepTokens.push(distTok);
          const parsed = validatePositiveNumber(tok.value, `${tok.raw} ${distTok.raw}`, 'Distância');
          if (parsed !== null) {
            distanceValue = parsed;
            distanceUnit = distTok.kind === 'DIST_KM' ? 'km' : 'm';
          }
        } else if (next && (next.kind === 'DURATION_MIN' || next.kind === 'DURATION_SEC')) {
          const durTok = consume()!;
          stepTokens.push(durTok);
          const parsed = validatePositiveNumber(tok.value, `${tok.raw} ${durTok.raw}`, 'Duração');
          if (parsed !== null) {
            durationValue = parsed;
            durationUnit = durTok.kind === 'DURATION_SEC' ? 's' : 'min';
          }
        } else {
          const num = Number(tok.value);
          if (!Number.isNaN(num) && num <= 0) {
            errors.push({
              segment: tok.raw,
              reason: `Valor numérico "${tok.raw}" inválido; deve ser maior que zero.`,
            });
          } else {
            errors.push({
              segment: tok.raw,
              reason: `Unidade ausente ou desconhecida após "${tok.raw}". Use ', ", m, km ou x.`,
            });
          }
        }
      } else if (tok.kind === 'DIST_KM' || tok.kind === 'DIST_M') {
        errors.push({
          segment: tok.raw,
          reason: `Unidade "${tok.raw}" sem valor numérico anterior.`,
        });
      } else if (tok.kind === 'ZONE') {
        const z = tok.value as Zone;
        if (isRecovery) {
          recoveryZone = z;
        } else {
          zone = z;
        }
      } else if (tok.kind === 'INVALID_ZONE') {
        errors.push({
          segment: tok.raw,
          reason: `Zona "${tok.raw}" inexistente. As zonas válidas são Z1 a Z5.`,
        });
      } else if (tok.kind === 'PACE') {
        targetPace = tok.value;
      } else if (tok.kind === 'REC') {
        isRecovery = true;
        if (zone && !recoveryZone) {
          recoveryZone = zone;
          zone = undefined;
        }
      } else if (tok.kind === 'STAND') {
        isRecovery = true;
        recoveryMode = 'stand';
      } else if (tok.kind === 'WALK') {
        isRecovery = true;
        recoveryMode = 'walk';
      } else if (tok.kind === 'JOG') {
        isRecovery = true;
        recoveryMode = 'jog';
      } else if (tok.kind === 'REPEAT_X') {
        errors.push({
          segment: tok.raw,
          reason: 'Repetição "x" sem quantidade válida ou sem agrupamento/etapa alvo.',
        });
      } else if (tok.kind === 'UNKNOWN') {
        errors.push({
          segment: tok.raw,
          reason: `Trecho ou unidade desconhecida: "${tok.raw}".`,
        });
      }
    }

    const segmentText = stepTokens.map((x) => x.raw).join(' ').trim();

    if (isRecovery) {
      if (recoveryMode === 'stand' && (zone || recoveryZone)) {
        errors.push({
          segment: segmentText,
          reason: 'Recuperação passiva ("parado") não pode possuir zona de intensidade.',
        });
        zone = undefined;
        recoveryZone = undefined;
      }

      if (recoveryMode === 'stand' && targetPace) {
        errors.push({
          segment: segmentText,
          reason: 'Recuperação passiva ("parado") não pode possuir ritmo-alvo de esforço.',
        });
      }

      if (durationValue === undefined && distanceValue === undefined) {
        errors.push({
          segment: segmentText,
          reason: 'Recuperação ("REC") deve especificar duração (\' / ") ou distância (m / km).',
        });
      }

      return {
        id: nextId('step'),
        nodeType: 'step',
        kind: 'recovery',
        repeatCount: 1,
        distanceValue,
        distanceUnit,
        durationValue,
        durationUnit,
        recoveryMode: recoveryMode ?? 'stand',
        recoveryZone,
        parentGroupId,
      };
    }

    if (zone && recoveryMode) {
      errors.push({
        segment: segmentText,
        reason: `Combinação ambígua entre zona de esforço "${zone}" e modo de recuperação "${recoveryMode}".`,
      });
    }

    return {
      id: nextId('step'),
      nodeType: 'step',
      kind: 'run',
      repeatCount: 1,
      distanceValue,
      distanceUnit,
      durationValue,
      durationUnit,
      zone,
      targetPace,
      parentGroupId,
    };
  };

  const parseSequence = (stopAtRparen: boolean, parentGroupId: string | null): WorkoutNode[] => {
    const nodes: WorkoutNode[] = [];
    let expectOperand = true;

    while (cursor < tokens.length) {
      const t = peek()!;

      if (t.kind === 'RPAREN') {
        if (stopAtRparen) {
          break;
        }
        errors.push({
          segment: ')',
          reason: 'Parêntese de fechamento ")" sem parêntese de abertura "(" correspondente.',
        });
        consume();
        continue;
      }

      if (t.kind === 'PLUS') {
        if (expectOperand || nodes.length === 0) {
          errors.push({
            segment: '+',
            reason: 'Operador "+" sem operando válido antes ou depois dele.',
          });
        }
        consume();
        expectOperand = true;
        if (cursor >= tokens.length || (stopAtRparen && peek()?.kind === 'RPAREN')) {
          errors.push({
            segment: '+',
            reason: 'Operador "+" sem operando após o símbolo.',
          });
        }
        continue;
      }

      if (!expectOperand && nodes.length > 0) {
        errors.push({
          segment: `${formatNodesToLanguage(nodes.slice(-1))} ... ${t.raw}`,
          reason: `Etapas consecutivas sem operador "+" separador próximo a "${t.raw}".`,
        });
      }

      // Verifica padrão "<numero> x (<bloco>)" ou "<numero> x <etapa>"
      if (t.kind === 'NUMBER' && peek(1)?.kind === 'REPEAT_X') {
        const repTok = consume()!;
        const xTok = consume()!;
        const repNum = Number(repTok.value);
        let validReps = 1;
        if (Number.isNaN(repNum) || !Number.isInteger(repNum) || repNum <= 0) {
          errors.push({
            segment: `${repTok.raw} ${xTok.raw}`,
            reason: `Quantidade de repetições "${repTok.raw}" inválida; use número inteiro maior que zero.`,
          });
        } else {
          validReps = repNum;
        }

        const afterX = peek();
        if (!afterX || afterX.kind === 'PLUS' || afterX.kind === 'RPAREN') {
          errors.push({
            segment: `${repTok.raw} ${xTok.raw}`,
            reason: `Repetição "${repTok.raw} x" sem bloco ou etapa após o "x".`,
          });
          expectOperand = false;
          continue;
        }

        if (afterX.kind === 'LPAREN') {
          consume(); // '('
          const groupId = nextId('grp');
          const children = parseSequence(true, groupId);
          const closing = peek();
          if (closing?.kind === 'RPAREN') {
            consume();
          } else {
            errors.push({
              segment: `${repTok.raw} ${xTok.raw} (${children.length > 0 ? '...' : ''}`,
              reason: 'Agrupamento com parênteses não fechado; adicione ")" para concluir o bloco.',
            });
          }

          const groupNode: WorkoutGroup = {
            id: groupId,
            nodeType: 'group',
            repeatCount: validReps,
            children,
            parentGroupId,
          };
          nodes.push(groupNode);
          expectOperand = false;
          continue;
        }

        const singleStep = parseStep(parentGroupId);
        if (singleStep) {
          singleStep.repeatCount = validReps;
          nodes.push(singleStep);
        }
        expectOperand = false;
        continue;
      }

      if (t.kind === 'LPAREN') {
        consume(); // '('
        const groupId = nextId('grp');
        const children = parseSequence(true, groupId);
        const closing = peek();
        if (closing?.kind === 'RPAREN') {
          consume();
        } else {
          errors.push({
            segment: `(${children.length > 0 ? '...' : ''}`,
            reason: 'Parênteses não fechados; falta ")" para encerrar o grupo.',
          });
        }

        const groupNode: WorkoutGroup = {
          id: groupId,
          nodeType: 'group',
          repeatCount: 1,
          children,
          parentGroupId,
        };
        nodes.push(groupNode);
        expectOperand = false;
        continue;
      }

      const step = parseStep(parentGroupId);
      if (step) {
        nodes.push(step);
      }
      expectOperand = false;
    }

    return nodes;
  };

  const nodes = parseSequence(false, null);
  const steps = flattenSteps(nodes);
  const summary = calculateSummaryFromNodes(nodes);

  return {
    nodes,
    steps,
    summary,
    errors,
  };
}