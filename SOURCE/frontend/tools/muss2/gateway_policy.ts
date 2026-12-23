export type Endpoint = { host: string; port: number };

/** A browser can request only an endpoint explicitly entered by the server operator. */
export function acceptsTarget(allowed: Endpoint[], host: string | null, port: string | null): boolean {
  if (!host || !port || !/^\d{1,5}$/.test(port)) return false;
  const number = Number(port);
  return number > 0 && number <= 65535 && allowed.some(target => target.host.toLowerCase() === host.toLowerCase() && target.port === number);
}
