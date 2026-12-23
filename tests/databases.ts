export const WORKERS = 4
export const databaseUrl = (worker: number | string) =>
  `postgresql://devvault:devvault@localhost:5441/devvault_test_${worker}`
