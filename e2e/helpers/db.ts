import { mysql, mysqlWithHeaders, assertIsolatedDatabase, sqlString } from './env';
import { execFileSync } from 'child_process';

export interface DbRow {
  [key: string]: string | null;
}

export function queryDbSql(sql: string): DbRow[] {
  assertIsolatedDatabase();
  const output = mysqlWithHeaders(sql);
  if (!output) return [];
  const lines = output.split('\n');
  const headers = lines[0].split('\t');
  return lines.slice(1).map((line) => {
    const parts = line.split('\t');
    return headers.reduce<DbRow>((row, header, index) => {
      row[header] = parts[index] === 'NULL' || parts[index] === undefined ? null : parts[index];
      return row;
    }, {});
  });
}

export function scalar(sql: string): string | null {
  assertIsolatedDatabase();
  const output = mysql(sql);
  if (!output) return null;
  return output.split('\n')[0] === 'NULL' ? null : output.split('\n')[0];
}

export function escapeSql(value: string): string {
  return sqlString(value);
}

/**
 * Create a disposable synthetic admin account for scoped-authorization tests.
 * The email must use the reserved academy.test suffix.
 */
export function createSyntheticAdmin(email: string, name: string, passwordHash: string): string {
  assertIsolatedDatabase();
  if (!email.endsWith('@academy.test')) throw new Error('Synthetic admin must use @academy.test');
  const uuid = crypto.randomUUID();
  if (scalar(`SELECT COUNT(*) FROM users WHERE email=${sqlString(email)}`) !== '0') {
    throw new Error(`Synthetic admin already exists: ${email}`);
  }
  mysql(`INSERT INTO users (uuid,name,email,password,is_admin,is_active,created_at,updated_at) VALUES (${sqlString(uuid)},${sqlString(name)},${sqlString(email)},${sqlString(passwordHash)},1,1,NOW(),NOW())`);
  return uuid;
}

export function deleteSyntheticAdmin(email: string): void {
  assertIsolatedDatabase();
  if (!email.endsWith('@academy.test')) throw new Error('Refusing to delete non-synthetic account');
  const uid = scalar(`SELECT id FROM users WHERE email=${sqlString(email)}`);
  if (!uid) return;
  mysql(`DELETE FROM admin_course_assignments WHERE user_id=${uid}`);
  mysql(`DELETE FROM personal_access_tokens WHERE tokenable_id=${uid}`);
  mysql(`DELETE FROM sessions WHERE user_id=${uid}`);
  mysql(`DELETE FROM users WHERE id=${uid} AND email=${sqlString(email)}`);
}

/**
 * Backwards-compatible helper for older specs. It is intentionally restricted
 * to the isolated E2E database and refuses any obvious destructive command.
 */
export function queryDbTinker<T = unknown>(phpCode: string): T {
  assertIsolatedDatabase();
  if (/\b(migrate:fresh|db:wipe|truncate|drop\s+database|drop\s+table)\b/i.test(phpCode)) {
    throw new Error('Refusing destructive database command in E2E helper.');
  }
  const script = `echo json_encode(call_user_func(function() { ${phpCode} }));`;
  const output = execFileSync('php', ['artisan', 'tinker', '--execute', script], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: { ...process.env, XDG_CONFIG_HOME: '/tmp/codex-psysh', DB_DATABASE: 'academy_e2e_test' },
  });
  const json = output.match(/(\{.*\}|\[.*\]|".*"|null|[0-9]+|true|false)/s);
  if (!json) throw new Error(`Failed to parse tinker output: ${output}`);
  return JSON.parse(json[0]) as T;
}

/**
 * Remove only records created by this run. Every cleanup predicate includes a
 * unique run prefix and ownership checks, never a broad table wipe.
 */
export function cleanupRun(runId: string): void {
  assertIsolatedDatabase();
  const prefix = sqlString(`%${runId}%`);
  mysql(`
    DELETE FROM questionnaire_answers WHERE submission_id IN (
      SELECT qs.id FROM questionnaire_submissions qs
      JOIN courses c ON c.id = qs.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM questionnaire_submissions WHERE course_id IN (
      SELECT id FROM courses WHERE title LIKE ${prefix}
    );
    DELETE FROM questionnaire_questions WHERE course_id IN (
      SELECT id FROM courses WHERE title LIKE ${prefix}
    );
    DELETE FROM certificate_download_grants WHERE certificate_id IN (
      SELECT cert.id FROM certificates cert
      JOIN courses c ON c.id = cert.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM certificates WHERE course_id IN (
      SELECT id FROM courses WHERE title LIKE ${prefix}
    );
    DELETE FROM certificate_requests WHERE round_id IN (
      SELECT r.id FROM rounds r JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM project_review_logs WHERE submission_id IN (
      SELECT s.id FROM student_project_submissions s
      JOIN rounds r ON r.id = s.round_id
      JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM project_submission_files WHERE revision_id IN (
      SELECT rev.id FROM project_submission_revisions rev
      JOIN student_project_submissions s ON s.id = rev.submission_id
      JOIN rounds r ON r.id = s.round_id
      JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM project_submission_revisions WHERE submission_id IN (
      SELECT s.id FROM student_project_submissions s
      JOIN rounds r ON r.id = s.round_id
      JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM student_project_submissions WHERE round_id IN (
      SELECT r.id FROM rounds r JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM round_enrollments WHERE round_id IN (
      SELECT r.id FROM rounds r JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM round_invitation_links WHERE round_id IN (
      SELECT r.id FROM rounds r JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM round_project_requirements WHERE round_id IN (
      SELECT r.id FROM rounds r JOIN courses c ON c.id = r.course_id
      WHERE c.title LIKE ${prefix}
    );
    DELETE FROM admin_course_assignments WHERE course_id IN (
      SELECT id FROM courses WHERE title LIKE ${prefix}
    );
    DELETE FROM course_sessions WHERE course_id IN (
      SELECT id FROM courses WHERE title LIKE ${prefix}
    );
    DELETE FROM rounds WHERE course_id IN (
      SELECT id FROM courses WHERE title LIKE ${prefix}
    );
    DELETE FROM courses WHERE title LIKE ${prefix};
  `);
}

