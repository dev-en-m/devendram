export const FILTERS = [
  { value: "all", label: "All" },
  { value: "chrome", label: "Chrome" },
  { value: "x", label: "X" },
];

export function bySource(rows, source) {
  return source === "all" ? rows : rows.filter((row) => row.source === source);
}
