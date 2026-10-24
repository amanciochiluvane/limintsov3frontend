// Leitura de dumps do mysqldump: extrai as linhas dos INSERT INTO `tabela` VALUES (...),(...);
// Implementa as regras de escape do MySQL (\' \" \\ \n \r \t \0 \Z) e valores NULL/números.

export type SqlValue = string | number | null;

const ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t', '0': '\0', Z: '\x1a', b: '\b' };

/** Percorre o dump e devolve as linhas de cada tabela pedida (null = todas). */
export function parseInserts(sql: string, tables: string[] | null = null): Map<string, SqlValue[][]> {
  const out = new Map<string, SqlValue[][]>();
  const wanted = tables ? new Set(tables) : null;
  const re = /INSERT INTO `([^`]+)` VALUES\s*/g; // MariaDB põe uma quebra de linha depois de VALUES
  let m: RegExpExecArray | null;
  while ((m = re.exec(sql))) {
    const table = m[1];
    const { rows, end } = parseValues(sql, re.lastIndex);
    re.lastIndex = end;
    if (wanted && !wanted.has(table)) continue;
    const list = out.get(table) ?? [];
    for (const r of rows) list.push(r);
    out.set(table, list);
  }
  return out;
}

/** Lê "(...),(...);" a partir de `pos`. */
export function parseValues(sql: string, pos: number): { rows: SqlValue[][]; end: number } {
  const rows: SqlValue[][] = [];
  let i = pos;
  const n = sql.length;
  while (i < n) {
    while (sql[i] === ' ' || sql[i] === '\n' || sql[i] === ',') i++;
    if (sql[i] === ';') return { rows, end: i + 1 };
    if (sql[i] !== '(') throw new Error(`Esperado "(" na posição ${i}: ${sql.slice(i, i + 40)}`);
    i++;
    const row: SqlValue[] = [];
    for (;;) {
      while (sql[i] === ' ') i++;
      const c = sql[i];
      if (c === "'") {
        i++;
        let s = '';
        let start = i;
        for (;;) {
          const ch = sql[i];
          if (ch === '\\') {
            s += sql.slice(start, i);
            const e = sql[i + 1];
            s += ESCAPES[e] ?? e;
            i += 2;
            start = i;
          } else if (ch === "'") {
            if (sql[i + 1] === "'") { s += sql.slice(start, i) + "'"; i += 2; start = i; continue; }
            s += sql.slice(start, i);
            i++;
            break;
          } else if (i >= n) {
            throw new Error('Texto sem fim no dump');
          } else i++;
        }
        row.push(s);
      } else if (sql.startsWith('NULL', i)) {
        row.push(null);
        i += 4;
      } else {
        let j = i;
        while (j < n && sql[j] !== ',' && sql[j] !== ')') j++;
        const raw = sql.slice(i, j).trim();
        const num = Number(raw);
        row.push(Number.isFinite(num) ? num : raw);
        i = j;
      }
      while (sql[i] === ' ') i++;
      if (sql[i] === ',') { i++; continue; }
      if (sql[i] === ')') { i++; break; }
      throw new Error(`Separador inesperado na posição ${i}: ${sql.slice(i, i + 40)}`);
    }
    rows.push(row);
  }
  return { rows, end: i };
}

/** Nomes das colunas a partir do CREATE TABLE (para indexar as linhas por nome). */
export function columnsOf(sql: string, table: string): string[] {
  const start = sql.indexOf(`CREATE TABLE \`${table}\` (`);
  if (start < 0) throw new Error(`Sem CREATE TABLE para ${table}`);
  const end = sql.indexOf(') ENGINE', start);
  return sql
    .slice(start, end)
    .split('\n')
    .map((l) => l.trim().match(/^`([^`]+)`/)?.[1])
    .filter((c): c is string => !!c);
}

export function rowsAsObjects(sql: string, table: string, rows: SqlValue[][]): Record<string, SqlValue>[] {
  const cols = columnsOf(sql, table);
  return rows.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i]])));
}
