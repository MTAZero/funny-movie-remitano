/**
 * mongodb-memory-server prints this when Node < 20.19; prefer `nvm use` per ../.nvmrc.
 * Filter only that line so real warnings still show.
 */
const originalWarn: typeof console.warn = console.warn.bind(console);
console.warn = (...args: Parameters<typeof console.warn>) => {
  const first: unknown = args[0];
  if (
    typeof first === 'string' &&
    first.includes('Using NodeJS below 20.19.0')
  ) {
    return;
  }
  originalWarn.apply(console, args);
};
