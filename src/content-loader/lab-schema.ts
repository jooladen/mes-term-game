/**
 * 실습장(mes-plus2 시뮬레이터) 대조 검사 — 순수 함수 (Design simulator-link 2장).
 * 카드에 적힌 테이블·칼럼 이름이 시뮬레이터에 실제로 있는지 본다.
 */
export type LabSchema = { tables: Map<string, Set<string>>; words: Set<string> };
export type LabCheck = { dotted: number; names: number; errors: string[] };

const TABLE_DEF = /CREATE\s+(?:TABLE|VIEW)\s+([A-Z_][A-Z0-9_]*)\s*(?:\(([\s\S]*?)\n\);|AS\b)/g;
/** 칼럼 = 이름 + 타입 — 한 줄에 칼럼이 여러 개 있어도 잡는다 ("INSP_QTY NUMBER, PASS_QTY NUMBER") */
const COLUMN_DEF = /\b([A-Z_][A-Z0-9_]*)\s+(?:VARCHAR|NUMBER|INTEGER|CHAR|TEXT|DATE)\b/g;
const UPPER_WORD = /\b[A-Z][A-Z0-9_]*\b/g;
/** 검사 대상: TABLE.COLUMN */
const DOTTED = /\b([A-Z][A-Z0-9_]*)\.([A-Z][A-Z0-9_]*)\b/g;
/** 검사 대상: 밑줄이 있는 대문자 이름 (IF_FLAG 등). 밑줄 없는 낱말(MES·BOM)은 일반 낱말과 구별이 안 돼 제외 */
const SNAKE_NAME = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g;

export function parseLabSchema(html: string): LabSchema {
  const tables = new Map<string, Set<string>>();
  for (const match of html.matchAll(TABLE_DEF)) {
    const name = match[1] ?? "";
    tables.set(name, new Set([...(match[2] ?? "").matchAll(COLUMN_DEF)].map((column) => column[1] ?? "")));
  }
  return { tables, words: new Set(html.match(UPPER_WORD) ?? []) };
}

export function checkLabNames(text: string, schema: LabSchema): LabCheck {
  const errors: string[] = [];
  const dotted = new Map([...text.matchAll(DOTTED)].map((match) => [match[0], [match[1] ?? "", match[2] ?? ""] as const]));
  for (const [whole, [table, column]] of dotted) {
    const columns = schema.tables.get(table);
    if (!columns) errors.push(`[실습장] '${whole}': 테이블 ${table} 이 시뮬레이터에 없음`);
    else if (!columns.has(column)) errors.push(`[실습장] '${whole}': ${table}에 칼럼 ${column} 이 없음`);
  }
  const names = new Set(text.match(SNAKE_NAME) ?? []);
  for (const name of names) {
    if (!schema.words.has(name)) errors.push(`[실습장] '${name}': 시뮬레이터 어디에도 없는 이름`);
  }
  return { dotted: dotted.size, names: names.size, errors };
}
