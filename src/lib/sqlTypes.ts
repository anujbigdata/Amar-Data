import type { SqlValue } from 'sql.js';

export interface TableColumnSchema {
  name: string;
  type: string;
  notnull: boolean;
  pk: boolean;
}

export interface TableSchemaInfo {
  name: string;
  columns: TableColumnSchema[];
  rowCount: number;
  previewRows: SqlValue[][];
}

export interface SqlQueryTable {
  columns: string[];
  values: SqlValue[][];
}

export interface SqlRunOutput {
  success: boolean;
  result: SqlQueryTable | null;
  error?: string;
  executionTimeMs: number;
  message?: string;
}

export interface SqlValidationResult {
  passed: boolean;
  reason?: string;
  userResult: SqlQueryTable | null;
  expectedResult: SqlQueryTable | null;
  error?: string;
  executionTimeMs: number;
}

export type SqlWorkerRequest =
  | {
      id: number;
      kind: 'execute';
      setupSql: string;
      userSql: string;
    }
  | {
      id: number;
      kind: 'schema';
      setupSql: string;
    };

export type SqlWorkerSuccessResponse =
  | {
      id: number;
      ok: true;
      kind: 'execute';
      output: SqlRunOutput;
    }
  | {
      id: number;
      ok: true;
      kind: 'schema';
      tables: TableSchemaInfo[];
    };

export type SqlWorkerErrorResponse = {
  id: number;
  ok: false;
  error: string;
};

export type SqlWorkerResponse = SqlWorkerSuccessResponse | SqlWorkerErrorResponse;
