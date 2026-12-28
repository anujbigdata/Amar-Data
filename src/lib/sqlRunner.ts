import type { SqlValue } from 'sql.js';
import type {
  SqlRunOutput,
  SqlValidationResult,
  SqlWorkerRequest,
  SqlWorkerResponse,
  SqlWorkerSuccessResponse,
  TableSchemaInfo,
} from './sqlTypes';

export type {
  SqlQueryTable,
  SqlRunOutput,
  SqlValidationResult,
  TableColumnSchema,
  TableSchemaInfo,
} from './sqlTypes';

const SQL_WORKER_URL = '/scripts/sql-worker.js';
const SQL_TIMEOUT_MS = 3000;
const MAX_SETUP_SQL_LENGTH = 50000;
const MAX_USER_SQL_LENGTH = 20000;

interface PendingSqlRequest {
  resolve: (response: SqlWorkerSuccessResponse) => void;
  reject: (reason: Error) => void;
  timer: number;
}

let sqlWorker: Worker | null = null;
let nextRequestId = 1;
const pendingSqlRequests = new Map<number, PendingSqlRequest>();

function disposeSqlWorker(error: Error): void {
  const worker = sqlWorker;
  sqlWorker = null;
  if (worker) {
    worker.terminate();
  }
  for (const pending of pendingSqlRequests.values()) {
    window.clearTimeout(pending.timer);
    pending.reject(error);
  }
  pendingSqlRequests.clear();
}

function getSqlWorker(): Worker {
  if (sqlWorker) return sqlWorker;

  const worker = new Worker(SQL_WORKER_URL);
  worker.addEventListener('message', (event: MessageEvent<SqlWorkerResponse>) => {
    const data = event.data;
    if (
      !data ||
      typeof data !== 'object' ||
      !Number.isSafeInteger(data.id) ||
      data.id <= 0 ||
      typeof data.ok !== 'boolean'
    ) {
      return;
    }

    const pending = pendingSqlRequests.get(data.id);
    if (!pending) return;

    pendingSqlRequests.delete(data.id);
    window.clearTimeout(pending.timer);

    if (data.ok) {
      pending.resolve(data);
    } else {
      pending.reject(new Error(typeof data.error === 'string' && data.error ? data.error : 'SQL worker error.'));
    }
  });

  const handleWorkerFailure = () => {
    if (sqlWorker === worker) {
      disposeSqlWorker(new Error('The local SQL engine failed to load or stopped unexpectedly.'));
    }
  };
  worker.addEventListener('error', handleWorkerFailure);
  worker.addEventListener('messageerror', handleWorkerFailure);

  sqlWorker = worker;
  return worker;
}

function requestSqlWorker(
  request:
    | { kind: 'execute'; setupSql: string; userSql: string }
    | { kind: 'schema'; setupSql: string },
  timeoutMs = SQL_TIMEOUT_MS
): Promise<SqlWorkerSuccessResponse> {
  return new Promise<SqlWorkerSuccessResponse>((resolve, reject) => {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      reject(new Error('The SQL engine is unavailable in this environment.'));
      return;
    }

    let worker: Worker;
    try {
      worker = getSqlWorker();
    } catch {
      reject(new Error('Unable to start the local SQL engine worker.'));
      return;
    }

    const id = nextRequestId++;
    const timer = window.setTimeout(() => {
      if (!pendingSqlRequests.has(id)) return;
      disposeSqlWorker(
        new Error(
          `SQL query timed out after ${timeoutMs / 1000} seconds. Please simplify the query or reduce the amount of data it returns.`
        )
      );
    }, timeoutMs);

    pendingSqlRequests.set(id, {
      resolve,
      reject,
      timer,
    });

    try {
      worker.postMessage({ ...request, id } as SqlWorkerRequest);
    } catch {
      window.clearTimeout(timer);
      pendingSqlRequests.delete(id);
      disposeSqlWorker(new Error('Failed to send the query to the SQL engine worker.'));
    }
  });
}

export async function extractSchemaTables(setupSql: string): Promise<TableSchemaInfo[]> {
  if (typeof setupSql !== 'string' || setupSql.length > MAX_SETUP_SQL_LENGTH) {
    throw new Error('The setup SQL is missing or too large to inspect safely.');
  }

  const response = await requestSqlWorker({ kind: 'schema', setupSql });
  if (response.kind !== 'schema') {
    throw new Error('Unexpected response from the SQL engine worker.');
  }
  return response.tables;
}

export async function executeUserSql(setupSql: string, userSql: string): Promise<SqlRunOutput> {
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

  try {
    const response = await requestSqlWorker({ kind: 'execute', setupSql, userSql: trimmed });
    if (response.kind !== 'execute') {
      throw new Error('Unexpected response from the SQL engine worker.');
    }
    return response.output;
  } catch (err) {
    return {
      success: false,
      result: null,
      error: err instanceof Error ? err.message : 'SQL execution failed.',
      executionTimeMs: elapsed(),
    };
  }
}

function normalizeCell(value: SqlValue): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return String(value);
    return Number(value.toFixed(6)).toString();
  }
  if (value instanceof Uint8Array) {
    return `[blob:${value.byteLength}]`;
  }
  return String(value).trim();
}

function hasTopLevelOrderBy(sql: string): boolean {
  const cleaned = sql
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();
  return /\border\s+by\b/i.test(cleaned);
}

function normalizeRows(values: SqlValue[][], preserveOrder: boolean): string[] {
  const serialized = values.map((row) => JSON.stringify(row.map(normalizeCell)));
  return preserveOrder ? serialized : [...serialized].sort();
}

export async function validateSqlSolution(
  setupSql: string,
  userSql: string,
  solutionSql: string
): Promise<SqlValidationResult> {
  const userRun = await executeUserSql(setupSql, userSql);
  if (!userRun.success) {
    return {
      passed: false,
      reason: 'SQL execution error',
      userResult: null,
      expectedResult: null,
      error: userRun.error,
      executionTimeMs: userRun.executionTimeMs,
    };
  }

  const expectedRun = await executeUserSql(setupSql, solutionSql);
  if (!expectedRun.success || !expectedRun.result) {
    return {
      passed: false,
      reason: 'Reference solution failed to produce a table.',
      userResult: userRun.result,
      expectedResult: expectedRun.result,
      error: expectedRun.error,
      executionTimeMs: userRun.executionTimeMs,
    };
  }

  const userTable = userRun.result;
  const expectedTable = expectedRun.result;

  if (!userTable) {
    return {
      passed: false,
      reason: 'Your query did not return any result table. Make sure it ends with a SELECT statement.',
      userResult: null,
      expectedResult: expectedTable,
      executionTimeMs: userRun.executionTimeMs,
    };
  }

  const userCols = userTable.columns.map((c) => c.toLowerCase().trim());
  const expectedCols = expectedTable.columns.map((c) => c.toLowerCase().trim());

  if (userCols.length !== expectedCols.length) {
    return {
      passed: false,
      reason: `Column count mismatch: expected ${expectedCols.length} column(s) (${expectedTable.columns.join(', ')}), got ${userCols.length}.`,
      userResult: userTable,
      expectedResult: expectedTable,
      executionTimeMs: userRun.executionTimeMs,
    };
  }

  const colsMatch = userCols.every((col, idx) => col === expectedCols[idx]);
  if (!colsMatch) {
    return {
      passed: false,
      reason: `Column names do not match. Expected [${expectedTable.columns.join(', ')}], got [${userTable.columns.join(', ')}].`,
      userResult: userTable,
      expectedResult: expectedTable,
      executionTimeMs: userRun.executionTimeMs,
    };
  }

  if (userTable.values.length !== expectedTable.values.length) {
    return {
      passed: false,
      reason: `Row count mismatch: expected ${expectedTable.values.length} row(s), got ${userTable.values.length}.`,
      userResult: userTable,
      expectedResult: expectedTable,
      executionTimeMs: userRun.executionTimeMs,
    };
  }

  const orderSensitive = hasTopLevelOrderBy(solutionSql);
  const normUser = normalizeRows(userTable.values, orderSensitive);
  const normExpected = normalizeRows(expectedTable.values, orderSensitive);

  const rowsMatch = normUser.every((rowStr, idx) => rowStr === normExpected[idx]);
  if (!rowsMatch) {
    return {
      passed: false,
      reason: orderSensitive
        ? 'Row values or ordering do not match the expected output.'
        : 'Row values do not match the expected output.',
      userResult: userTable,
      expectedResult: expectedTable,
      executionTimeMs: userRun.executionTimeMs,
    };
  }

  return {
    passed: true,
    userResult: userTable,
    expectedResult: expectedTable,
    executionTimeMs: userRun.executionTimeMs,
  };
}
