export const DEFAULT_PROXY_PORT_START = 48081
export const DEFAULT_PROXY_PORT_END = 48090
export const MIN_PROXY_PORT = 1024
export const MAX_PROXY_PORT = 65535
export const MAX_PROXY_PORT_COUNT = 100

function portNumber(value, fallback) {
  if (value == null) return fallback
  if (typeof value === 'string' && !value.trim()) return fallback
  const port = Number(value)
  return Number.isInteger(port) ? port : fallback
}

export function normalizeProxyPortRange(settings = {}) {
  return {
    proxyPortStart: portNumber(settings.proxyPortStart, null),
    proxyPortEnd: portNumber(settings.proxyPortEnd, null),
  }
}

export function isAutomaticProxyPortRange(start, end) {
  return start == null && end == null
}

export function proxyPortRangeError(startValue, endValue) {
  if (isAutomaticProxyPortRange(startValue, endValue)) return ''
  const start = portNumber(startValue, Number.NaN)
  const end = portNumber(endValue, Number.NaN)
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < MIN_PROXY_PORT || start > MAX_PROXY_PORT || end < MIN_PROXY_PORT || end > MAX_PROXY_PORT) return 'port'
  if (start > end) return 'order'
  if (end - start + 1 > MAX_PROXY_PORT_COUNT) return 'size'
  return ''
}

export function assertProxyPortRange(start, end) {
  const code = proxyPortRangeError(start, end)
  if (!code) return
  const reason = {
    port: `ports must be integers from ${MIN_PROXY_PORT} to ${MAX_PROXY_PORT}`,
    order: 'the start port must not be greater than the end port',
    size: `the range must contain at most ${MAX_PROXY_PORT_COUNT} ports`,
  }[code]
  throw new RangeError(`Invalid local proxy port range: ${reason}`)
}
