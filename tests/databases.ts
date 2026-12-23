export const WORKERS = 4
export const databaseUrl = (worker: number | string) =>
  `postgresql://shellf:shellf@localhost:5441/shellf_test_${worker}`
