import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  DEFAULT_PROXY_PORT_END,
  DEFAULT_PROXY_PORT_START,
  MAX_PROXY_PORT_COUNT,
  assertProxyPortRange,
  isAutomaticProxyPortRange,
  normalizeProxyPortRange,
  proxyPortRangeError,
} from './proxyPortRange.js'

test('legacy or missing panel config lets the operating system choose the proxy port', () => {
  assert.deepEqual(normalizeProxyPortRange({}), {
    proxyPortStart: null,
    proxyPortEnd: null,
  })
  assert.equal(isAutomaticProxyPortRange(null, null), true)
  assert.equal(DEFAULT_PROXY_PORT_START, 48081)
  assert.equal(DEFAULT_PROXY_PORT_END, 48090)
})

test('a valid persisted proxy port range survives normalization', () => {
  assert.deepEqual(normalizeProxyPortRange({ proxyPortStart: 40081, proxyPortEnd: 40090 }), {
    proxyPortStart: 40081,
    proxyPortEnd: 40090,
  })
  assert.equal(isAutomaticProxyPortRange(40081, 40090), false)
  assert.equal(proxyPortRangeError(40081, 40090), '')
})

test('unsafe proxy port ranges are rejected before saving', () => {
  assert.equal(proxyPortRangeError(1023, 1030), 'port')
  assert.equal(proxyPortRangeError(40081, 65536), 'port')
  assert.equal(proxyPortRangeError(40090, 40081), 'order')
  assert.equal(proxyPortRangeError(40081, 40081 + MAX_PROXY_PORT_COUNT - 1), '')
  assert.equal(proxyPortRangeError(40081, 40081 + MAX_PROXY_PORT_COUNT), 'size')
  assert.equal(proxyPortRangeError(40081.5, 40090), 'port')
  assert.equal(proxyPortRangeError(null, null), '')
  assert.equal(proxyPortRangeError(null, 40090), 'port')
  assert.throws(() => assertProxyPortRange(40090, 40081), /start port/)
})

test('the shared panel config and panel settings page are wired to the proxy range', () => {
  const settings = readFileSync(new URL('./useDesktopSettings.js', import.meta.url), 'utf8')
  const panel = readFileSync(new URL('../../components/m3e/PanelOptions.vue', import.meta.url), 'utf8')
  const backend = readFileSync(new URL('../../../../src-tauri/src/desktop_settings.rs', import.meta.url), 'utf8')
  const proxy = readFileSync(new URL('../../../../src-tauri/src/proxy_server.rs', import.meta.url), 'utf8')

  assert.match(settings, /proxyPortStart: null/)
  assert.match(settings, /assertProxyPortRange\(normalized\.proxyPortStart, normalized\.proxyPortEnd\)/)
  assert.match(panel, /data-panel-option="proxyPortRange"/)
  assert.match(backend, /const SETTINGS_FILE: &str = "desktop-settings\.json"/)
  assert.match(backend, /pub fn proxy_port_range\(\) -> Option<std::ops::RangeInclusive<u16>>/)
  assert.match(proxy, /crate::desktop_settings::proxy_port_range\(\)/)
  assert.match(proxy, /TcpListener::bind\(SocketAddr::from\(\(\s*\[127, 0, 0, 1\],\s*0,?\s*\)\)\)/)
  assert.match(proxy, /pub async fn get_proxy_url_command\(app: AppHandle\) -> Result<String, String>/)
})
