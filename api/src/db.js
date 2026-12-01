import postgres from "postgres";

let sql;

export function db() {
  sql ??= postgres(process.env.DATABASE_URL, { onnotice: () => {} });
  return sql;
}
