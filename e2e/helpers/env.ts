import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';

export const E2E_DB_NAME = 'academy_e2e_test';
export const E2E_BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
export const E2E_FRONTEND_ORIGIN = new URL(E2E_BASE_URL).origin;
export const E2E_BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8000';

function mysqlEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  let dbPassword = process.env.E2E_DB_PASSWORD || process.env.DB_PASSWORD;
  if (!dbPassword) {
    try {
      const envFile = readFileSync(`${process.cwd()}/.env`, 'utf8');
      const match = envFile.match(/^DB_PASSWORD=(.*)$/m);
      if (match) dbPassword = match[1].replace(/^["']|["']$/g, '');
    } catch {
      // Leave undefined; mysql will report a useful authentication error.
    }
  }
  if (dbPassword) {
    env.MYSQL_PWD = dbPassword;
  }
  return env;
}

function dbUser(): string {
  return process.env.E2E_DB_USER || process.env.DB_USERNAME || 'root';
}

function dbHost(): string {
  return process.env.E2E_DB_HOST || process.env.DB_HOST || '127.0.0.1';
}

function dbPort(): string {
  return process.env.E2E_DB_PORT || process.env.DB_PORT || '3306';
}

export function mysqlArgs(sql: string): string[] {
  return [
    '--batch',
    '--raw',
    '--skip-column-names',
    '-h', dbHost(),
    '-P', dbPort(),
    '-u', dbUser(),
    E2E_DB_NAME,
    '-e', sql,
  ];
}

export function mysqlWithHeaders(sql: string): string {
  return execFileSync('mysql', [
    '--batch',
    '--raw',
    '-h', dbHost(),
    '-P', dbPort(),
    '-u', dbUser(),
    E2E_DB_NAME,
    '-e', sql,
  ], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: mysqlEnv(),
  }).trim();
}

export function mysql(sql: string): string {
  return execFileSync('mysql', mysqlArgs(sql), {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: mysqlEnv(),
  }).trim();
}

export function assertIsolatedDatabase(): void {
  const db = mysql('SELECT DATABASE();');
  if (db !== E2E_DB_NAME) {
    throw new Error(`Refusing to run E2E writes against unexpected database: ${db}`);
  }
}

export function sqlString(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

