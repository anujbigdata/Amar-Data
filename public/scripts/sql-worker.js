// Local-only SQL engine worker. Loads sql.js from same-origin static assets and
// bounds query execution so expensive queries cannot freeze the page.

const MAX_SETUP_SQL_LENGTH = 50000;
const MAX_USER_SQL_LENGTH = 20000;
const MAX_RESULT_ROWS = 1000;
const MAX_RESULT_COLUMNS = 50;
const MAX_STATEMENTS = 50;
const MAX_CELL_LENGTH = 2000;
const MAX_STRING_LENGTH = 10000;
const MAX_SCHEMA_TABLES = 100;
const MAX_ERROR_LENGTH = 500;
const MAX_DB_PAGES = 16384; // ~64 MB upper bound for in-memory SQLite WASM DB

function sanitizeCellValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    return value.length > MAX_CELL_LENGTH
      ? `${value.slice(0, MAX_CELL_LENGTH)}... [truncated]`
      : value;
  }
  if (value instanceof Uint8Array) {
    if (value.byteLength <= MAX_CELL_LENGTH) return value;
    return `[blob:${value.byteLength} bytes (truncated)]`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  const str = String(value);
  return str.length > MAX_CELL_LENGTH
    ? `${str.slice(0, MAX_CELL_LENGTH)}... [truncated]`
    : str;
}

let sqlJsPromise = null;

function errorMessage(err) {
  const message = err instanceof Error ? err.message : String(err);
  return message.length > MAX_ERROR_LENGTH ? `${message.slice(0, MAX_ERROR_LENGTH)}...` : message;
}

function loadSqlJs() {
  if (sqlJsPromise) return sqlJsPromise;

  sqlJsPromise = (async () => {
    if (typeof self.initSqlJs !== 'function') {
      importScripts('/wasm/sql-wasm-browser.js');
    }
    if (typeof self.initSqlJs !== 'function') {
      throw new Error('sql.js loader did not initialize.');
    }
    return self.initSqlJs({
      locateFile: (file) => `/wasm/${file}`,
    });
  })().catch((err) => {
    sqlJsPromise = null;
    throw err;
  });

  return sqlJsPromise;
}

function toBoundedCount(value, max) {
  const num = Math.trunc(Number(value));
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(max, num);
}

function soundex(input) {
  if (input === null || input === undefined) return null;
  const s = String(input).toUpperCase().replace(/[^A-Z]/g, '');
  if (!s) return '0000';
  const map = {
    B: '1', F: '1', P: '1', V: '1',
    C: '2', G: '2', J: '2', K: '2', Q: '2', S: '2', X: '2', Z: '2',
    D: '3', T: '3',
    L: '4',
    M: '5', N: '5',
    R: '6',
  };
  let code = s[0];
  let prev = map[s[0]] ?? '';
  for (let i = 1; i < s.length && code.length < 4; i++) {
    const ch = s[i];
    const mapped = map[ch] ?? '';
    if (mapped && mapped !== prev) {
      code += mapped;
    }
    if (ch !== 'H' && ch !== 'W') {
      prev = mapped;
    }
  }
  return code.padEnd(4, '0');
}

function parseDateValue(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

function formatUtcDate(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatUtcDateTime(d) {
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return `${formatUtcDate(d)} ${hh}:${mm}:${ss}`;
}

function registerCompatFunctions(db) {
  const concatFn = (...args) =>
    args.some((a) => a === null || a === undefined)
      ? null
      : args.map((a) => String(a)).join('').slice(0, MAX_STRING_LENGTH);

  // Register common MySQL arities for CONCAT & CONCAT_WS
  db.create_function('CONCAT', (a, b) => concatFn(a, b));
  db.create_function('CONCAT', (a, b, c) => concatFn(a, b, c));
  db.create_function('CONCAT', (a, b, c, d) => concatFn(a, b, c, d));
  db.create_function('CONCAT', (a, b, c, d, e) => concatFn(a, b, c, d, e));

  const concatWsFn = (sep, ...parts) => {
    if (sep === null || sep === undefined) return null;
    return parts
      .filter((p) => p !== null && p !== undefined)
      .map(String)
      .join(String(sep))
      .slice(0, MAX_STRING_LENGTH);
  };
  db.create_function('CONCAT_WS', (s, a, b) => concatWsFn(s, a, b));
  db.create_function('CONCAT_WS', (s, a, b, c) => concatWsFn(s, a, b, c));
  db.create_function('CONCAT_WS', (s, a, b, c, d) => concatWsFn(s, a, b, c, d));

  db.create_function('REVERSE', (s) =>
    s === null || s === undefined ? null : String(s).split('').reverse().join('').slice(0, MAX_STRING_LENGTH)
  );
  db.create_function('REPEAT', (s, n) => {
    if (s === null || s === undefined || n === null || n === undefined) return null;
    const str = String(s);
    const count = Math.min(1000, toBoundedCount(n, 1000));
    if (!str || !count) return '';
    const repeatCount = Math.min(count, Math.ceil(MAX_STRING_LENGTH / str.length));
    return str.repeat(repeatCount).slice(0, MAX_STRING_LENGTH);
  });
  db.create_function('LEFT', (s, n) => {
    if (s === null || s === undefined || n === null || n === undefined) return null;
    return String(s).slice(0, toBoundedCount(n, MAX_STRING_LENGTH));
  });
  db.create_function('RIGHT', (s, n) => {
    if (s === null || s === undefined || n === null || n === undefined) return null;
    const count = toBoundedCount(n, MAX_STRING_LENGTH);
    return count === 0 ? '' : String(s).slice(-count);
  });
  db.create_function('LPAD', (s, len, pad) => {
    if (s === null || len === null || pad === null || s === undefined || len === undefined || pad === undefined) {
      return null;
    }
    const str = String(s);
    const target = toBoundedCount(len, MAX_STRING_LENGTH);
    if (str.length >= target) return str.slice(0, target);
    const padStr = String(pad) || ' ';
    const needed = target - str.length;
    return padStr.repeat(Math.ceil(needed / padStr.length)).slice(0, needed) + str;
  });
  db.create_function('RPAD', (s, len, pad) => {
    if (s === null || len === null || pad === null || s === undefined || len === undefined || pad === undefined) {
      return null;
    }
    const str = String(s);
    const target = toBoundedCount(len, MAX_STRING_LENGTH);
    if (str.length >= target) return str.slice(0, target);
    const padStr = String(pad) || ' ';
    const needed = target - str.length;
    return str + padStr.repeat(Math.ceil(needed / padStr.length)).slice(0, needed);
  });
  db.create_function('LOCATE', (sub, str) => {
    if (sub === null || str === null || sub === undefined || str === undefined) return null;
    const idx = String(str).toLowerCase().indexOf(String(sub).toLowerCase());
    return idx === -1 ? 0 : idx + 1;
  });
  db.create_function('LOCATE', (sub, str, start) => {
    if (sub === null || str === null || start === null || sub === undefined || str === undefined || start === undefined) {
      return null;
    }
    const pos = Math.max(0, Math.trunc(Number(start)) - 1 || 0);
    const idx = String(str).toLowerCase().indexOf(String(sub).toLowerCase(), pos);
    return idx === -1 ? 0 : idx + 1;
  });
  db.create_function('SOUNDEX', (s) => soundex(s));

  // Numeric MySQL-compatible helpers
  const roundHalfAwayFromZero = (num, dec) => {
    if (!Number.isFinite(num) || !Number.isFinite(dec)) return null;
    const boundedDec = Math.max(-15, Math.min(15, Math.trunc(dec)));
    if (boundedDec >= 0) {
      const factor = Math.pow(10, boundedDec);
      const scaled = num * factor;
      return (scaled >= 0 ? Math.floor(scaled + 0.5) : -Math.floor(-scaled + 0.5)) / factor;
    }
    const factor = Math.pow(10, -boundedDec);
    const scaled = num / factor;
    return (scaled >= 0 ? Math.floor(scaled + 0.5) : -Math.floor(-scaled + 0.5)) * factor;
  };
  db.create_function('ROUND', (x) =>
    x === null ? null : roundHalfAwayFromZero(Number(x), 0)
  );
  db.create_function('ROUND', (x, d) =>
    x === null || d === null ? null : roundHalfAwayFromZero(Number(x), Number(d))
  );
  db.create_function('MOD', (x, y) => {
    if (x === null || y === null || Number(y) === 0) return null;
    return Number(x) % Number(y);
  });
  db.create_function('TRUNCATE', (x, d) => {
    if (x === null || d === null) return null;
    const num = Number(x);
    const dec = Math.trunc(Number(d));
    if (dec >= 0) {
      const factor = Math.pow(10, Math.min(dec, 15));
      return Math.trunc(num * factor) / factor;
    }
    const factor = Math.pow(10, Math.min(-dec, 15));
    return Math.trunc(num / factor) * factor;
  });
  db.create_function('CEIL', (x) => (x === null ? null : Math.ceil(Number(x))));
  db.create_function('CEILING', (x) => (x === null ? null : Math.ceil(Number(x))));
  db.create_function('FLOOR', (x) => (x === null ? null : Math.floor(Number(x))));
  db.create_function('POWER', (a, b) =>
    a === null || b === null ? null : Math.pow(Number(a), Number(b))
  );
  db.create_function('SQRT', (x) =>
    x === null || Number(x) < 0 ? null : Math.sqrt(Number(x))
  );

  // Date & Time MySQL-compatible helpers
  db.create_function('CURDATE', () => formatUtcDate(new Date()));
  db.create_function('NOW', () => formatUtcDateTime(new Date()));
  db.create_function('YEAR', (v) => {
    const d = parseDateValue(v);
    return d ? d.getUTCFullYear() : null;
  });
  db.create_function('MONTH', (v) => {
    const d = parseDateValue(v);
    return d ? d.getUTCMonth() + 1 : null;
  });
  db.create_function('DAY', (v) => {
    const d = parseDateValue(v);
    return d ? d.getUTCDate() : null;
  });
  db.create_function('DAYNAME', (v) => {
    const d = parseDateValue(v);
    if (!d) return null;
    return [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ][d.getUTCDay()];
  });
  db.create_function('LAST_DAY', (v) => {
    const d = parseDateValue(v);
    if (!d) return null;
    const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
    return formatUtcDate(end);
  });
  db.create_function('DATEDIFF', (d1, d2) => {
    const a = parseDateValue(d1);
    const b = parseDateValue(d2);
    if (!a || !b) return null;
    return Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
  });

  // Control Flow helper: MySQL IF(condition, trueVal, falseVal)
  db.create_function('IF', (cond, trueVal, falseVal) => {
    const truthy = Boolean(cond) && Number(cond) !== 0;
    return truthy ? trueVal : falseVal;
  });
}

async function runExecute(setupSql, userSql) {
  const start = performance.now();
  const elapsed = () => Math.round((performance.now() - start) * 10) / 10;
  const trimmed = typeof userSql === 'string' ? userSql.trim() : '';

  if (!trimmed) {
    return {
      success: false,
      result: null,
      error: 'Please enter a SQL query before running.',
      executionTimeMs: 0,
    };
  }
  if (typeof setupSql !== 'string' || setupSql.length > MAX_SETUP_SQL_LENGTH) {
    return {
      success: false,
      result: null,
      error: 'The setup SQL is missing or too large to execute safely.',
      executionTimeMs: 0,
    };
  }
  if (trimmed.length > MAX_USER_SQL_LENGTH) {
    return {
      success: false,
      result: null,
      error: `Query is too long (maximum ${MAX_USER_SQL_LENGTH} characters).`,
      executionTimeMs: 0,
    };
  }

  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  try {
    db.run(`PRAGMA max_page_count = ${MAX_DB_PAGES};`);
    registerCompatFunctions(db);
    if (setupSql.trim()) {
      db.run(setupSql);
    }

    let lastResult = null;
    let truncatedRows = false;
    let truncatedCols = false;
    let stmtCount = 0;

    for (const stmt of db.iterateStatements(trimmed)) {
      stmtCount += 1;
      if (stmtCount > MAX_STATEMENTS) {
        stmt.free();
        throw new Error(`Too many SQL statements in one run (maximum ${MAX_STATEMENTS}).`);
      }
      try {
        const allColumns = stmt.getColumnNames();
        if (allColumns.length > 0) {
          if (allColumns.length > MAX_RESULT_COLUMNS) {
            truncatedCols = true;
          }
          const columns = allColumns
            .slice(0, MAX_RESULT_COLUMNS)
            .map((col) => String(col).slice(0, MAX_CELL_LENGTH));
          const values = [];
          while (stmt.step()) {
            if (values.length >= MAX_RESULT_ROWS) {
              truncatedRows = true;
              break;
            }
            values.push(stmt.get().slice(0, MAX_RESULT_COLUMNS).map(sanitizeCellValue));
          }
          lastResult = { columns, values };
        } else {
          stmt.step();
        }
      } finally {
        stmt.free();
      }
    }

    const executionTimeMs = elapsed();
    if (!lastResult) {
      return {
        success: true,
        result: null,
        executionTimeMs,
        message: 'Statement executed successfully (0 result sets returned).',
      };
    }

    const notices = [];
    if (truncatedRows) notices.push(`rows limited to ${MAX_RESULT_ROWS}`);
    if (truncatedCols) notices.push(`columns limited to ${MAX_RESULT_COLUMNS}`);

    return {
      success: true,
      result: lastResult,
      executionTimeMs,
      message: notices.length > 0 ? `Result truncated (${notices.join(', ')}).` : undefined,
    };
  } catch (err) {
    return {
      success: false,
      result: null,
      error: errorMessage(err),
      executionTimeMs: elapsed(),
    };
  } finally {
    db.close();
  }
}

async function runSchema(setupSql) {
  if (typeof setupSql !== 'string' || setupSql.length > MAX_SETUP_SQL_LENGTH) {
    throw new Error('The setup SQL is missing or too large to inspect safely.');
  }

  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  try {
    db.run(`PRAGMA max_page_count = ${MAX_DB_PAGES};`);
    if (setupSql.trim()) {
      db.run(setupSql);
    }

    const tablesRes = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
    );

    if (tablesRes.length === 0) return [];

    const tableNames = tablesRes[0].values.slice(0, MAX_SCHEMA_TABLES).map((row) => String(row[0]));
    return tableNames.map((tableName) => {
      const safeName = tableName.replace(/"/g, '""');
      const infoRes = db.exec(`PRAGMA table_info("${safeName}");`);
      const columns =
        infoRes[0]?.values.map((row) => ({
          name: String(row[1]),
          type: String(row[2] || 'TEXT'),
          notnull: Number(row[3]) === 1,
          pk: Number(row[5]) === 1,
        })) ?? [];

      const countRes = db.exec(`SELECT COUNT(*) FROM "${safeName}";`);
      const rowCount = Number(countRes[0]?.values[0]?.[0] ?? 0);

      const previewRes = db.exec(`SELECT * FROM "${safeName}" LIMIT 3;`);
      const previewRows = (previewRes[0]?.values ?? []).map((row) =>
        row.slice(0, MAX_RESULT_COLUMNS).map(sanitizeCellValue)
      );

      return {
        name: tableName,
        columns,
        rowCount,
        previewRows,
      };
    });
  } finally {
    db.close();
  }
}

self.onmessage = (event) => {
  const data = event.data;
  if (
    !data ||
    typeof data !== 'object' ||
    !Number.isSafeInteger(data.id) ||
    data.id <= 0 ||
    typeof data.kind !== 'string'
  ) {
    return;
  }

  const { id, kind } = data;
  void (async () => {
    try {
      if (kind === 'execute') {
        const output = await runExecute(data.setupSql, data.userSql);
        self.postMessage({ id, ok: true, kind: 'execute', output });
        return;
      }
      if (kind === 'schema') {
        const tables = await runSchema(data.setupSql);
        self.postMessage({ id, ok: true, kind: 'schema', tables });
        return;
      }
      self.postMessage({ id, ok: false, error: 'Unsupported SQL engine request.' });
    } catch (err) {
      self.postMessage({ id, ok: false, error: errorMessage(err) });
    }
  })();
};
