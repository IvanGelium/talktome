// node_modules/mqtt/dist/mqtt.esm.js
let Io = Object.defineProperty
let vy = Object.getOwnPropertyDescriptor
let Sy = Object.getOwnPropertyNames
let Ey = Object.prototype.hasOwnProperty
let je = (t, e) => () => (t && (e = t(t = 0)), e)
let H = (t, e) => () => (e || t((e = { exports: {} }).exports, e), e.exports)
let Tr = (t, e) => {
  for (let r in e)
    Io(t, r, { get: e[r], enumerable: true })
}
let Ay = (t, e, r, n) => {
  if (e && typeof e == 'object' || typeof e == 'function') {
    for (let i of Sy(e)) {
      !Ey.call(t, i) && i !== r && Io(t, i, {
        get: () => e[i],
        enumerable: !(n = vy(e, i)) || n.enumerable,
      })
    }
  }
  return t
}
let ge = t => Ay(Io({}, '__esModule', { value: true }), t)
let x = je(() => {})
function To(t) {
  throw new Error(`Node.js process ${t} is not supported by JSPM core outside of Node.js`)
}
function Iy() {
  !Or || !sr || (Or = false, sr.length
    ? vt = sr.concat(vt)
    : si = -1, vt.length && rl())
}
function rl() {
  if (!Or) {
    let t = setTimeout(Iy, 0)
    Or = true
    for (let e = vt.length; e;) {
      for (sr = vt, vt = []; ++si < e;)
        sr && sr[si].run()
      si = -1, e = vt.length
    }
    sr = null, Or = false, clearTimeout(t)
  }
}
function xy(t) {
  let e = new Array(arguments.length - 1)
  if (arguments.length > 1) {
    for (let r = 1; r < arguments.length; r++)
      e[r - 1] = arguments[r]
  }
  vt.push(new nl(t, e)), vt.length === 1 && !Or && setTimeout(rl, 0)
}
function nl(t, e) {
  this.fun = t, this.array = e
}
function Le() {}
function vl(t) {
  To('_linkedBinding')
}
function Il(t) {
  To('dlopen')
}
function xl() {
  return []
}
function Pl() {
  return []
}
function Ll(t, e) {
  if (!t)
    throw new Error(e || 'assertion error')
}
function Fl() {
  return false
}
function nc() {
  return jt.now() / 1000
}
function ai(t) {
  let e = Math.floor((Date.now() - jt.now()) * 0.001); let r = jt.now() * 0.001; let n = Math.floor(r) + e; let i = Math.floor(r % 1 * 1e9)
  return t && (n = n - t[0], i = i - t[1], i < 0 && (n--, i += Po)), [n, i]
}
function St() {
  return Oo
}
function gc(t) {
  return []
}
var vt
var Or
var sr
var si
let il
let ol
let sl
let al
let ul
let ll
let cl
let fl
let dl
let hl
let pl
let gl
let yl
let bl
let ml
let _l
let wl
let Sl
let El
let Al
let Tl
let Ol
let ui
let Rl
let kl
let Cl
let Ml
let Bl
let Nl
let ql
let Dl
let Ul
let jl
let $l
let Wl
let Vl
let Hl
let zl
let Gl
let Ql
let Kl
let Yl
let Jl
let Xl
let Zl
let ec
let tc
let rc
var jt
let xo
var Po
let ic
let oc
let sc
let ac
let uc
let lc
let cc
let fc
let dc
let hc
let pc
var Oo
let Ro = je(() => {
  x()
  T()
  P()
  vt = [], Or = false, si = -1
  nl.prototype.run = function () {
    this.fun.apply(null, this.array)
  }
  il = 'browser', ol = 'x64', sl = 'browser', al = {
    PATH: '/usr/bin',
    LANG: typeof navigator < 'u'
      ? `${navigator.language}.UTF-8`
      : undefined,
    PWD: '/',
    HOME: '/home',
    TMP: '/tmp',
  }, ul = ['/usr/bin/node'], ll = [], cl = 'v16.8.0', fl = {}, dl = function (t, e) {
    console.warn((e
      ? `${e}: `
      : '') + t)
  }, hl = function (t) {
    To('binding')
  }, pl = function (t) {
    return 0
  }, gl = function () {
    return '/'
  }, yl = function (t) {}, bl = {
    name: 'node',
    sourceUrl: '',
    headersUrl: '',
    libUrl: '',
  }
  ml = true, _l = Le, wl = []
  Sl = {}, El = false, Al = {}
  Tl = Le, Ol = Le, ui = function () {
    return {}
  }, Rl = ui, kl = ui, Cl = Le, Ml = Le, Bl = Le, Nl = {}
  ql = {
    inspector: false,
    debug: false,
    uv: false,
    ipv6: false,
    tls_alpn: false,
    tls_sni: false,
    tls_ocsp: false,
    tls: false,
    cached_builtins: true,
  }, Dl = Le, Ul = Le
  jl = Le, $l = Le, Wl = Le, Vl = Le, Hl = Le, zl = undefined, Gl = undefined, Ql = undefined, Kl = Le, Yl = 2, Jl = 1, Xl = '/bin/usr/node', Zl = 9229, ec = 'node', tc = [], rc = Le, jt = {
    now: typeof performance < 'u'
      ? performance.now.bind(performance)
      : undefined,
    timing: typeof performance < 'u'
      ? performance.timing
      : undefined,
  }
  jt.now === undefined && (xo = Date.now(), jt.timing && jt.timing.navigationStart && (xo = jt.timing.navigationStart), jt.now = () => Date.now() - xo)
  Po = 1e9
  ai.bigint = function (t) {
    let e = ai(t)
    return typeof BigInt > 'u'
      ? e[0] * Po + e[1]
      : BigInt(e[0] * Po) + BigInt(e[1])
  }
  ic = 10, oc = {}, sc = 0
  ac = St, uc = St, lc = St, cc = St, fc = St, dc = Le, hc = St, pc = St
  Oo = {
    version: cl,
    versions: fl,
    arch: ol,
    platform: sl,
    browser: ml,
    release: bl,
    _rawDebug: _l,
    moduleLoadList: wl,
    binding: hl,
    _linkedBinding: vl,
    _events: oc,
    _eventsCount: sc,
    _maxListeners: ic,
    on: St,
    addListener: ac,
    once: uc,
    off: lc,
    removeListener: cc,
    removeAllListeners: fc,
    emit: dc,
    prependListener: hc,
    prependOnceListener: pc,
    listeners: gc,
    domain: Sl,
    _exiting: El,
    config: Al,
    dlopen: Il,
    uptime: nc,
    _getActiveRequests: xl,
    _getActiveHandles: Pl,
    reallyExit: Tl,
    _kill: Ol,
    cpuUsage: ui,
    resourceUsage: Rl,
    memoryUsage: kl,
    kill: Cl,
    exit: Ml,
    openStdin: Bl,
    allowedNodeEnvironmentFlags: Nl,
    assert: Ll,
    features: ql,
    _fatalExceptions: Dl,
    setUncaughtExceptionCaptureCallback: Ul,
    hasUncaughtExceptionCaptureCallback: Fl,
    emitWarning: dl,
    nextTick: xy,
    _tickCallback: jl,
    _debugProcess: $l,
    _debugEnd: Wl,
    _startProfilerIdleNotifier: Vl,
    _stopProfilerIdleNotifier: Hl,
    stdout: zl,
    stdin: Ql,
    stderr: Gl,
    abort: Kl,
    umask: pl,
    chdir: yl,
    cwd: gl,
    env: al,
    title: il,
    argv: ul,
    execArgv: ll,
    pid: Yl,
    ppid: Jl,
    execPath: Xl,
    debugPort: Zl,
    hrtime: ai,
    argv0: ec,
    _preload_modules: tc,
    setSourceMapsEnabled: rc,
  }
})
let L = {}
Tr(L, {
  _debugEnd: () => Wl,
  _debugProcess: () => $l,
  _events: () => oc,
  _eventsCount: () => sc,
  _exiting: () => El,
  _fatalExceptions: () => Dl,
  _getActiveHandles: () => Pl,
  _getActiveRequests: () => xl,
  _kill: () => Ol,
  _linkedBinding: () => vl,
  _maxListeners: () => ic,
  _preload_modules: () => tc,
  _rawDebug: () => _l,
  _startProfilerIdleNotifier: () => Vl,
  _stopProfilerIdleNotifier: () => Hl,
  _tickCallback: () => jl,
  abort: () => Kl,
  addListener: () => ac,
  allowedNodeEnvironmentFlags: () => Nl,
  arch: () => ol,
  argv: () => ul,
  argv0: () => ec,
  assert: () => Ll,
  binding: () => hl,
  browser: () => ml,
  chdir: () => yl,
  config: () => Al,
  cpuUsage: () => ui,
  cwd: () => gl,
  debugPort: () => Zl,
  default: () => Ty,
  dlopen: () => Il,
  domain: () => Sl,
  emit: () => dc,
  emitWarning: () => dl,
  env: () => al,
  execArgv: () => ll,
  execPath: () => Xl,
  exit: () => Ml,
  features: () => ql,
  hasUncaughtExceptionCaptureCallback: () => Fl,
  hrtime: () => ai,
  kill: () => Cl,
  listeners: () => gc,
  memoryUsage: () => kl,
  moduleLoadList: () => wl,
  nextTick: () => yc,
  off: () => lc,
  on: () => St,
  once: () => uc,
  openStdin: () => Bl,
  pid: () => Yl,
  platform: () => sl,
  ppid: () => Jl,
  prependListener: () => hc,
  prependOnceListener: () => pc,
  reallyExit: () => Tl,
  release: () => bl,
  removeAllListeners: () => fc,
  removeListener: () => cc,
  resourceUsage: () => Rl,
  setSourceMapsEnabled: () => rc,
  setUncaughtExceptionCaptureCallback: () => Ul,
  stderr: () => Gl,
  stdin: () => Ql,
  stdout: () => zl,
  title: () => il,
  umask: () => pl,
  uptime: () => nc,
  version: () => cl,
  versions: () => fl,
})
function yc(t, ...e) {
  Py(() => t(...e))
}
var Py
var Ty
let Et = je(() => {
  x()
  T()
  P()
  Ro()
  Ro()
  Py = typeof queueMicrotask == 'function'
    ? queueMicrotask
    : t => setTimeout(t, 0)
  Ty = { ...Oo, nextTick: yc }
})
var P = je(() => {
  Et()
})
function Oy() {
  if (bc)
    return an
  bc = true, an.byteLength = u, an.toByteArray = f, an.fromByteArray = m
  for (var t = [], e = [], r = typeof Uint8Array < 'u'
      ? Uint8Array
      : Array, n = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', i = 0, s = n.length; i < s; ++i)
    t[i] = n[i], e[n.charCodeAt(i)] = i
  e[45] = 62, e[95] = 63
  function o(g) {
    let I = g.length
    if (I % 4 > 0)
      throw new Error('Invalid string. Length must be a multiple of 4')
    let S = g.indexOf('=')
    S === -1 && (S = I)
    let b = S === I
      ? 0
      : 4 - S % 4
    return [S, b]
  }
  function u(g) {
    let I = o(g); let S = I[0]; let b = I[1]
    return (S + b) * 3 / 4 - b
  }
  function c(g, I, S) {
    return (I + S) * 3 / 4 - S
  }
  function f(g) {
    let I; let S = o(g); let b = S[0]; let _ = S[1]; let w = new r(c(g, b, _)); let R = 0; let A = _ > 0
      ? b - 4
      : b; let y
    for (y = 0; y < A; y += 4)
      I = e[g.charCodeAt(y)] << 18 | e[g.charCodeAt(y + 1)] << 12 | e[g.charCodeAt(y + 2)] << 6 | e[g.charCodeAt(y + 3)], w[R++] = I >> 16 & 255, w[R++] = I >> 8 & 255, w[R++] = I & 255
    return _ === 2 && (I = e[g.charCodeAt(y)] << 2 | e[g.charCodeAt(y + 1)] >> 4, w[R++] = I & 255), _ === 1 && (I = e[g.charCodeAt(y)] << 10 | e[g.charCodeAt(y + 1)] << 4 | e[g.charCodeAt(y + 2)] >> 2, w[R++] = I >> 8 & 255, w[R++] = I & 255), w
  }
  function d(g) {
    return t[g >> 18 & 63] + t[g >> 12 & 63] + t[g >> 6 & 63] + t[g & 63]
  }
  function h(g, I, S) {
    for (var b, _ = [], w = I; w < S; w += 3)
      b = (g[w] << 16 & 16711680) + (g[w + 1] << 8 & 65280) + (g[w + 2] & 255), _.push(d(b))
    return _.join('')
  }
  function m(g) {
    for (var I, S = g.length, b = S % 3, _ = [], w = 16383, R = 0, A = S - b; R < A; R += w) {
      _.push(h(g, R, R + w > A
        ? A
        : R + w))
    }
    return b === 1
      ? (I = g[S - 1], _.push(`${t[I >> 2] + t[I << 4 & 63]}==`))
      : b === 2 && (I = (g[S - 2] << 8) + g[S - 1], _.push(`${t[I >> 10] + t[I >> 4 & 63] + t[I << 2 & 63]}=`)), _.join('')
  }
  return an
}
function Ry() {
  if (mc)
    return li
  mc = true
  return li.read = function (t, e, r, n, i) {
    let s; let o; let u = i * 8 - n - 1; let c = (1 << u) - 1; let f = c >> 1; let d = -7; let h = r
      ? i - 1
      : 0; let m = r
      ? -1
      : 1; let g = t[e + h]
    for (h += m, s = g & (1 << -d) - 1, g >>= -d, d += u; d > 0; s = s * 256 + t[e + h], h += m, d -= 8)
      ;
    for (o = s & (1 << -d) - 1, s >>= -d, d += n; d > 0; o = o * 256 + t[e + h], h += m, d -= 8)
      ;
    if (s === 0) {
      s = 1 - f
    }
    else {
      if (s === c) {
        return o
          ? NaN
          : (g
              ? -1
              : 1) * (1 / 0)
      }
      o = o + 2 ** n, s = s - f
    }
    return (g
      ? -1
      : 1) * o * 2 ** (s - n)
  }, li.write = function (t, e, r, n, i, s) {
    let o; let u; let c; let f = s * 8 - i - 1; let d = (1 << f) - 1; let h = d >> 1; let m = i === 23
      ? 2 ** -24 - 2 ** -77
      : 0; let g = n
      ? 0
      : s - 1; let I = n
      ? 1
      : -1; let S = e < 0 || e === 0 && 1 / e < 0
      ? 1
      : 0
    for (e = Math.abs(e), isNaN(e) || e === 1 / 0
      ? (u = isNaN(e)
          ? 1
          : 0, o = d)
      : (o = Math.floor(Math.log(e) / Math.LN2), e * (c = 2 ** -o) < 1 && (o--, c *= 2), o + h >= 1
          ? e += m / c
          : e += m * 2 ** (1 - h), e * c >= 2 && (o++, c /= 2), o + h >= d
          ? (u = 0, o = d)
          : o + h >= 1
            ? (u = (e * c - 1) * 2 ** i, o = o + h)
            : (u = e * 2 ** (h - 1) * 2 ** i, o = 0)); i >= 8; t[r + g] = u & 255, g += I, u /= 256, i -= 8)
      ;
    for (o = o << i | u, f += i; f > 0; t[r + g] = o & 255, g += I, o /= 256, f -= 8)
      ;
    t[r + g - I] |= S * 128
  }, li
}
function wc() {
  if (_c)
    return ar
  _c = true
  let t = Oy(); let e = Ry(); let r = typeof Symbol == 'function' && typeof Symbol.for == 'function'
    ? Symbol.for('nodejs.util.inspect.custom')
    : null
  ar.Buffer = o, ar.SlowBuffer = _, ar.INSPECT_MAX_BYTES = 50
  let n = 2147483647
  ar.kMaxLength = n, o.TYPED_ARRAY_SUPPORT = i(), !o.TYPED_ARRAY_SUPPORT && typeof console < 'u' && typeof console.error == 'function' && console.error('This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support.')
  function i() {
    try {
      let p = new Uint8Array(1); let a = {
        foo() {
          return 42
        },
      }
      return Object.setPrototypeOf(a, Uint8Array.prototype), Object.setPrototypeOf(p, a), p.foo() === 42
    }
    catch {
      return false
    }
  }
  Object.defineProperty(o.prototype, 'parent', {
    enumerable: true,
    get() {
      if (o.isBuffer(this))
        return this.buffer
    },
  }), Object.defineProperty(o.prototype, 'offset', {
    enumerable: true,
    get() {
      if (o.isBuffer(this))
        return this.byteOffset
    },
  })
  function s(p) {
    if (p > n)
      throw new RangeError(`The value "${p}" is invalid for option "size"`)
    let a = new Uint8Array(p)
    return Object.setPrototypeOf(a, o.prototype), a
  }
  function o(p, a, l) {
    if (typeof p == 'number') {
      if (typeof a == 'string')
        throw new TypeError('The "string" argument must be of type string. Received type number')
      return d(p)
    }
    return u(p, a, l)
  }
  o.poolSize = 8192
  function u(p, a, l) {
    if (typeof p == 'string')
      return h(p, a)
    if (ArrayBuffer.isView(p))
      return g(p)
    if (p == null)
      throw new TypeError(`The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type ${typeof p}`)
    if (Ye(p, ArrayBuffer) || p && Ye(p.buffer, ArrayBuffer) || typeof SharedArrayBuffer < 'u' && (Ye(p, SharedArrayBuffer) || p && Ye(p.buffer, SharedArrayBuffer)))
      return I(p, a, l)
    if (typeof p == 'number')
      throw new TypeError('The "value" argument must not be of type number. Received type number')
    let E = p.valueOf && p.valueOf()
    if (E != null && E !== p)
      return o.from(E, a, l)
    let C = S(p)
    if (C)
      return C
    if (typeof Symbol < 'u' && Symbol.toPrimitive != null && typeof p[Symbol.toPrimitive] == 'function')
      return o.from(p[Symbol.toPrimitive]('string'), a, l)
    throw new TypeError(`The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type ${typeof p}`)
  }
  o.from = function (p, a, l) {
    return u(p, a, l)
  }, Object.setPrototypeOf(o.prototype, Uint8Array.prototype), Object.setPrototypeOf(o, Uint8Array)
  function c(p) {
    if (typeof p != 'number')
      throw new TypeError('"size" argument must be of type number')
    if (p < 0)
      throw new RangeError(`The value "${p}" is invalid for option "size"`)
  }
  function f(p, a, l) {
    return c(p), p <= 0
      ? s(p)
      : a !== undefined
        ? typeof l == 'string'
          ? s(p).fill(a, l)
          : s(p).fill(a)
        : s(p)
  }
  o.alloc = function (p, a, l) {
    return f(p, a, l)
  }
  function d(p) {
    return c(p), s(p < 0
      ? 0
      : b(p) | 0)
  }
  o.allocUnsafe = function (p) {
    return d(p)
  }, o.allocUnsafeSlow = function (p) {
    return d(p)
  }
  function h(p, a) {
    if ((typeof a != 'string' || a === '') && (a = 'utf8'), !o.isEncoding(a))
      throw new TypeError(`Unknown encoding: ${a}`)
    let l = w(p, a) | 0; let E = s(l); let C = E.write(p, a)
    return C !== l && (E = E.slice(0, C)), E
  }
  function m(p) {
    let a = p.length < 0
      ? 0
      : b(p.length) | 0; let l = s(a)
    for (let E = 0; E < a; E += 1)
      l[E] = p[E] & 255
    return l
  }
  function g(p) {
    if (Ye(p, Uint8Array)) {
      let a = new Uint8Array(p)
      return I(a.buffer, a.byteOffset, a.byteLength)
    }
    return m(p)
  }
  function I(p, a, l) {
    if (a < 0 || p.byteLength < a)
      throw new RangeError('"offset" is outside of buffer bounds')
    if (p.byteLength < a + (l || 0))
      throw new RangeError('"length" is outside of buffer bounds')
    let E
    return a === undefined && l === undefined
      ? E = new Uint8Array(p)
      : l === undefined
        ? E = new Uint8Array(p, a)
        : E = new Uint8Array(p, a, l), Object.setPrototypeOf(E, o.prototype), E
  }
  function S(p) {
    if (o.isBuffer(p)) {
      let a = b(p.length) | 0; let l = s(a)
      return l.length === 0 || p.copy(l, 0, 0, a), l
    }
    if (p.length !== undefined) {
      return typeof p.length != 'number' || on(p.length)
        ? s(0)
        : m(p)
    }
    if (p.type === 'Buffer' && Array.isArray(p.data))
      return m(p.data)
  }
  function b(p) {
    if (p >= n)
      throw new RangeError(`Attempt to allocate Buffer larger than maximum size: 0x${n.toString(16)} bytes`)
    return p | 0
  }
  function _(p) {
    return +p != p && (p = 0), o.alloc(+p)
  }
  o.isBuffer = function (a) {
    return a != null && a._isBuffer === true && a !== o.prototype
  }, o.compare = function (a, l) {
    if (Ye(a, Uint8Array) && (a = o.from(a, a.offset, a.byteLength)), Ye(l, Uint8Array) && (l = o.from(l, l.offset, l.byteLength)), !o.isBuffer(a) || !o.isBuffer(l))
      throw new TypeError('The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array')
    if (a === l)
      return 0
    let E = a.length; let C = l.length
    for (let N = 0, F = Math.min(E, C); N < F; ++N) {
      if (a[N] !== l[N]) {
        E = a[N], C = l[N]
        break
      }
    }
    return E < C
      ? -1
      : C < E
        ? 1
        : 0
  }, o.isEncoding = function (a) {
    switch (String(a).toLowerCase()) {
      case 'hex':
      case 'utf8':
      case 'utf-8':
      case 'ascii':
      case 'latin1':
      case 'binary':
      case 'base64':
      case 'ucs2':
      case 'ucs-2':
      case 'utf16le':
      case 'utf-16le':
        return true
      default:
        return false
    }
  }, o.concat = function (a, l) {
    if (!Array.isArray(a))
      throw new TypeError('"list" argument must be an Array of Buffers')
    if (a.length === 0)
      return o.alloc(0)
    let E
    if (l === undefined) {
      for (l = 0, E = 0; E < a.length; ++E)
        l += a[E].length
    }
    let C = o.allocUnsafe(l); let N = 0
    for (E = 0; E < a.length; ++E) {
      let F = a[E]
      if (Ye(F, Uint8Array)) {
        N + F.length > C.length
          ? (o.isBuffer(F) || (F = o.from(F)), F.copy(C, N))
          : Uint8Array.prototype.set.call(C, F, N)
      }
      else if (o.isBuffer(F)) {
        F.copy(C, N)
      }
      else {
        throw new TypeError('"list" argument must be an Array of Buffers')
      }
      N += F.length
    }
    return C
  }
  function w(p, a) {
    if (o.isBuffer(p))
      return p.length
    if (ArrayBuffer.isView(p) || Ye(p, ArrayBuffer))
      return p.byteLength
    if (typeof p != 'string')
      throw new TypeError(`The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ${typeof p}`)
    let l = p.length; let E = arguments.length > 2 && arguments[2] === true
    if (!E && l === 0)
      return 0
    let C = false
    for (;;) {
      switch (a) {
        case 'ascii':
        case 'latin1':
        case 'binary':
          return l
        case 'utf8':
        case 'utf-8':
          return _t(p).length
        case 'ucs2':
        case 'ucs-2':
        case 'utf16le':
        case 'utf-16le':
          return l * 2
        case 'hex':
          return l >>> 1
        case 'base64':
          return ni(p).length
        default:
          if (C) {
            return E
              ? -1
              : _t(p).length
          }
          a = (`${a}`).toLowerCase(), C = true
      }
    }
  }
  o.byteLength = w
  function R(p, a, l) {
    let E = false
    if ((a === undefined || a < 0) && (a = 0), a > this.length || ((l === undefined || l > this.length) && (l = this.length), l <= 0) || (l >>>= 0, a >>>= 0, l <= a))
      return ''
    for (p || (p = 'utf8'); ;) {
      switch (p) {
        case 'hex':
          return V(this, a, l)
        case 'utf8':
        case 'utf-8':
          return W(this, a, l)
        case 'ascii':
          return ee(this, a, l)
        case 'latin1':
        case 'binary':
          return z(this, a, l)
        case 'base64':
          return U(this, a, l)
        case 'ucs2':
        case 'ucs-2':
        case 'utf16le':
        case 'utf-16le':
          return te(this, a, l)
        default:
          if (E)
            throw new TypeError(`Unknown encoding: ${p}`)
          p = (`${p}`).toLowerCase(), E = true
      }
    }
  }
  o.prototype._isBuffer = true
  function A(p, a, l) {
    let E = p[a]
    p[a] = p[l], p[l] = E
  }
  o.prototype.swap16 = function () {
    let a = this.length
    if (a % 2 !== 0)
      throw new RangeError('Buffer size must be a multiple of 16-bits')
    for (let l = 0; l < a; l += 2)
      A(this, l, l + 1)
    return this
  }, o.prototype.swap32 = function () {
    let a = this.length
    if (a % 4 !== 0)
      throw new RangeError('Buffer size must be a multiple of 32-bits')
    for (let l = 0; l < a; l += 4)
      A(this, l, l + 3), A(this, l + 1, l + 2)
    return this
  }, o.prototype.swap64 = function () {
    let a = this.length
    if (a % 8 !== 0)
      throw new RangeError('Buffer size must be a multiple of 64-bits')
    for (let l = 0; l < a; l += 8)
      A(this, l, l + 7), A(this, l + 1, l + 6), A(this, l + 2, l + 5), A(this, l + 3, l + 4)
    return this
  }, o.prototype.toString = function () {
    let a = this.length
    return a === 0
      ? ''
      : arguments.length === 0
        ? W(this, 0, a)
        : R.apply(this, arguments)
  }, o.prototype.toLocaleString = o.prototype.toString, o.prototype.equals = function (a) {
    if (!o.isBuffer(a))
      throw new TypeError('Argument must be a Buffer')
    return this === a
      ? true
      : o.compare(this, a) === 0
  }, o.prototype.inspect = function () {
    let a = ''; let l = ar.INSPECT_MAX_BYTES
    return a = this.toString('hex', 0, l).replace(/(.{2})/g, '$1 ').trim(), this.length > l && (a += ' ... '), `<Buffer ${a}>`
  }, r && (o.prototype[r] = o.prototype.inspect), o.prototype.compare = function (a, l, E, C, N) {
    if (Ye(a, Uint8Array) && (a = o.from(a, a.offset, a.byteLength)), !o.isBuffer(a))
      throw new TypeError(`The "target" argument must be one of type Buffer or Uint8Array. Received type ${typeof a}`)
    if (l === undefined && (l = 0), E === undefined && (E = a ? a.length : 0), C === undefined && (C = 0), N === undefined && (N = this.length), l < 0 || E > a.length || C < 0 || N > this.length)
      throw new RangeError('out of range index')
    if (C >= N && l >= E)
      return 0
    if (C >= N)
      return -1
    if (l >= E)
      return 1
    if (l >>>= 0, E >>>= 0, C >>>= 0, N >>>= 0, this === a)
      return 0
    let F = N - C; let k = E - l; let M = Math.min(F, k); let re = this.slice(C, N); let ie = a.slice(l, E)
    for (let oe = 0; oe < M; ++oe) {
      if (re[oe] !== ie[oe]) {
        F = re[oe], k = ie[oe]
        break
      }
    }
    return F < k
      ? -1
      : k < F
        ? 1
        : 0
  }
  function y(p, a, l, E, C) {
    if (p.length === 0)
      return -1
    if (typeof l == 'string'
      ? (E = l, l = 0)
      : l > 2147483647
        ? l = 2147483647
        : l < -2147483648 && (l = -2147483648), l = +l, on(l) && (l = C
      ? 0
      : p.length - 1), l < 0 && (l = p.length + l), l >= p.length) {
      if (C)
        return -1
      l = p.length - 1
    }
    else if (l < 0) {
      if (C)
        l = 0
      else
        return -1
    }
    if (typeof a == 'string' && (a = o.from(a, E)), o.isBuffer(a)) {
      return a.length === 0
        ? -1
        : O(p, a, l, E, C)
    }
    if (typeof a == 'number') {
      return a = a & 255, typeof Uint8Array.prototype.indexOf == 'function'
        ? C
          ? Uint8Array.prototype.indexOf.call(p, a, l)
          : Uint8Array.prototype.lastIndexOf.call(p, a, l)
        : O(p, [a], l, E, C)
    }
    throw new TypeError('val must be string, number or Buffer')
  }
  function O(p, a, l, E, C) {
    let N = 1; let F = p.length; let k = a.length
    if (E !== undefined && (E = String(E).toLowerCase(), E === 'ucs2' || E === 'ucs-2' || E === 'utf16le' || E === 'utf-16le')) {
      if (p.length < 2 || a.length < 2)
        return -1
      N = 2, F /= 2, k /= 2, l /= 2
    }
    function M(ie, oe) {
      return N === 1
        ? ie[oe]
        : ie.readUInt16BE(oe * N)
    }
    let re
    if (C) {
      let ie = -1
      for (re = l; re < F; re++) {
        if (M(p, re) === M(a, ie === -1
          ? 0
          : re - ie)) {
          if (ie === -1 && (ie = re), re - ie + 1 === k)
            return ie * N
        }
        else {
          ie !== -1 && (re -= re - ie), ie = -1
        }
      }
    }
    else {
      for (l + k > F && (l = F - k), re = l; re >= 0; re--) {
        let ie = true
        for (let oe = 0; oe < k; oe++) {
          if (M(p, re + oe) !== M(a, oe)) {
            ie = false
            break
          }
        }
        if (ie)
          return re
      }
    }
    return -1
  }
  o.prototype.includes = function (a, l, E) {
    return this.includes(a, l, E)
  }, o.prototype.indexOf = function (a, l, E) {
    return y(this, a, l, E, true)
  }, o.prototype.lastIndexOf = function (a, l, E) {
    return y(this, a, l, E, false)
  }
  function v(p, a, l, E) {
    l = Number(l) || 0
    let C = p.length - l
    E
      ? (E = Number(E), E > C && (E = C))
      : E = C
    let N = a.length
    E > N / 2 && (E = N / 2)
    let F
    for (F = 0; F < E; ++F) {
      let k = Number.parseInt(a.substr(F * 2, 2), 16)
      if (on(k))
        return F
      p[l + F] = k
    }
    return F
  }
  function B(p, a, l, E) {
    return Ir(_t(a, p.length - l), p, l, E)
  }
  function D(p, a, l, E) {
    return Ir(wt(a), p, l, E)
  }
  function q(p, a, l, E) {
    return Ir(ni(a), p, l, E)
  }
  function K(p, a, l, E) {
    return Ir(nn(a, p.length - l), p, l, E)
  }
  o.prototype.write = function (a, l, E, C) {
    if (l === undefined) {
      C = 'utf8', E = this.length, l = 0
    }
    else if (E === undefined && typeof l == 'string') {
      C = l, E = this.length, l = 0
    }
    else if (isFinite(l)) {
      l = l >>> 0, isFinite(E)
        ? (E = E >>> 0, C === undefined && (C = 'utf8'))
        : (C = E, E = undefined)
    }
    else {
      throw new Error('Buffer.write(string, encoding, offset[, length]) is no longer supported')
    }
    let N = this.length - l
    if ((E === undefined || E > N) && (E = N), a.length > 0 && (E < 0 || l < 0) || l > this.length)
      throw new RangeError('Attempt to write outside buffer bounds')
    C || (C = 'utf8')
    let F = false
    for (;;) {
      switch (C) {
        case 'hex':
          return v(this, a, l, E)
        case 'utf8':
        case 'utf-8':
          return B(this, a, l, E)
        case 'ascii':
        case 'latin1':
        case 'binary':
          return D(this, a, l, E)
        case 'base64':
          return q(this, a, l, E)
        case 'ucs2':
        case 'ucs-2':
        case 'utf16le':
        case 'utf-16le':
          return K(this, a, l, E)
        default:
          if (F)
            throw new TypeError(`Unknown encoding: ${C}`)
          C = (`${C}`).toLowerCase(), F = true
      }
    }
  }, o.prototype.toJSON = function () {
    return {
      type: 'Buffer',
      data: Array.prototype.slice.call(this._arr || this, 0),
    }
  }
  function U(p, a, l) {
    return a === 0 && l === p.length
      ? t.fromByteArray(p)
      : t.fromByteArray(p.slice(a, l))
  }
  function W(p, a, l) {
    l = Math.min(p.length, l)
    let E = []; let C = a
    for (;C < l;) {
      let N = p[C]; let F = null; let k = N > 239
        ? 4
        : N > 223
          ? 3
          : N > 191
            ? 2
            : 1
      if (C + k <= l) {
        let M, re, ie, oe
        switch (k) {
          case 1:
            N < 128 && (F = N)
            break
          case 2:
            M = p[C + 1], (M & 192) === 128 && (oe = (N & 31) << 6 | M & 63, oe > 127 && (F = oe))
            break
          case 3:
            M = p[C + 1], re = p[C + 2], (M & 192) === 128 && (re & 192) === 128 && (oe = (N & 15) << 12 | (M & 63) << 6 | re & 63, oe > 2047 && (oe < 55296 || oe > 57343) && (F = oe))
            break
          case 4:
            M = p[C + 1], re = p[C + 2], ie = p[C + 3], (M & 192) === 128 && (re & 192) === 128 && (ie & 192) === 128 && (oe = (N & 15) << 18 | (M & 63) << 12 | (re & 63) << 6 | ie & 63, oe > 65535 && oe < 1114112 && (F = oe))
        }
      }
      F === null
        ? (F = 65533, k = 1)
        : F > 65535 && (F -= 65536, E.push(F >>> 10 & 1023 | 55296), F = 56320 | F & 1023), E.push(F), C += k
    }
    return J(E)
  }
  let G = 4096
  function J(p) {
    let a = p.length
    if (a <= G)
      return String.fromCharCode.apply(String, p)
    let l = ''; let E = 0
    for (;E < a;)
      l += String.fromCharCode.apply(String, p.slice(E, E += G))
    return l
  }
  function ee(p, a, l) {
    let E = ''
    l = Math.min(p.length, l)
    for (let C = a; C < l; ++C)
      E += String.fromCharCode(p[C] & 127)
    return E
  }
  function z(p, a, l) {
    let E = ''
    l = Math.min(p.length, l)
    for (let C = a; C < l; ++C)
      E += String.fromCharCode(p[C])
    return E
  }
  function V(p, a, l) {
    let E = p.length;
    (!a || a < 0) && (a = 0), (!l || l < 0 || l > E) && (l = E)
    let C = ''
    for (let N = a; N < l; ++N)
      C += yo[p[N]]
    return C
  }
  function te(p, a, l) {
    let E = p.slice(a, l); let C = ''
    for (let N = 0; N < E.length - 1; N += 2)
      C += String.fromCharCode(E[N] + E[N + 1] * 256)
    return C
  }
  o.prototype.slice = function (a, l) {
    let E = this.length
    a = ~~a, l = l === undefined
      ? E
      : ~~l, a < 0
      ? (a += E, a < 0 && (a = 0))
      : a > E && (a = E), l < 0
      ? (l += E, l < 0 && (l = 0))
      : l > E && (l = E), l < a && (l = a)
    let C = this.subarray(a, l)
    return Object.setPrototypeOf(C, o.prototype), C
  }
  function Y(p, a, l) {
    if (p % 1 !== 0 || p < 0)
      throw new RangeError('offset is not uint')
    if (p + a > l)
      throw new RangeError('Trying to access beyond buffer length')
  }
  o.prototype.readUintLE = o.prototype.readUIntLE = function (a, l, E) {
    a = a >>> 0, l = l >>> 0, E || Y(a, l, this.length)
    let C = this[a]; let N = 1; let F = 0
    for (;++F < l && (N *= 256);)
      C += this[a + F] * N
    return C
  }, o.prototype.readUintBE = o.prototype.readUIntBE = function (a, l, E) {
    a = a >>> 0, l = l >>> 0, E || Y(a, l, this.length)
    let C = this[a + --l]; let N = 1
    for (;l > 0 && (N *= 256);)
      C += this[a + --l] * N
    return C
  }, o.prototype.readUint8 = o.prototype.readUInt8 = function (a, l) {
    return a = a >>> 0, l || Y(a, 1, this.length), this[a]
  }, o.prototype.readUint16LE = o.prototype.readUInt16LE = function (a, l) {
    return a = a >>> 0, l || Y(a, 2, this.length), this[a] | this[a + 1] << 8
  }, o.prototype.readUint16BE = o.prototype.readUInt16BE = function (a, l) {
    return a = a >>> 0, l || Y(a, 2, this.length), this[a] << 8 | this[a + 1]
  }, o.prototype.readUint32LE = o.prototype.readUInt32LE = function (a, l) {
    return a = a >>> 0, l || Y(a, 4, this.length), (this[a] | this[a + 1] << 8 | this[a + 2] << 16) + this[a + 3] * 16777216
  }, o.prototype.readUint32BE = o.prototype.readUInt32BE = function (a, l) {
    return a = a >>> 0, l || Y(a, 4, this.length), this[a] * 16777216 + (this[a + 1] << 16 | this[a + 2] << 8 | this[a + 3])
  }, o.prototype.readBigUInt64LE = nt(function (a) {
    a = a >>> 0, xe(a, 'offset')
    let l = this[a]; let E = this[a + 7];
    (l === undefined || E === undefined) && rt(a, this.length - 8)
    let C = l + this[++a] * 2 ** 8 + this[++a] * 2 ** 16 + this[++a] * 2 ** 24; let N = this[++a] + this[++a] * 2 ** 8 + this[++a] * 2 ** 16 + E * 2 ** 24
    return BigInt(C) + (BigInt(N) << BigInt(32))
  }), o.prototype.readBigUInt64BE = nt(function (a) {
    a = a >>> 0, xe(a, 'offset')
    let l = this[a]; let E = this[a + 7];
    (l === undefined || E === undefined) && rt(a, this.length - 8)
    let C = l * 2 ** 24 + this[++a] * 2 ** 16 + this[++a] * 2 ** 8 + this[++a]; let N = this[++a] * 2 ** 24 + this[++a] * 2 ** 16 + this[++a] * 2 ** 8 + E
    return (BigInt(C) << BigInt(32)) + BigInt(N)
  }), o.prototype.readIntLE = function (a, l, E) {
    a = a >>> 0, l = l >>> 0, E || Y(a, l, this.length)
    let C = this[a]; let N = 1; let F = 0
    for (;++F < l && (N *= 256);)
      C += this[a + F] * N
    return N *= 128, C >= N && (C -= 2 ** (8 * l)), C
  }, o.prototype.readIntBE = function (a, l, E) {
    a = a >>> 0, l = l >>> 0, E || Y(a, l, this.length)
    let C = l; let N = 1; let F = this[a + --C]
    for (;C > 0 && (N *= 256);)
      F += this[a + --C] * N
    return N *= 128, F >= N && (F -= 2 ** (8 * l)), F
  }, o.prototype.readInt8 = function (a, l) {
    return a = a >>> 0, l || Y(a, 1, this.length), this[a] & 128
      ? (255 - this[a] + 1) * -1
      : this[a]
  }, o.prototype.readInt16LE = function (a, l) {
    a = a >>> 0, l || Y(a, 2, this.length)
    let E = this[a] | this[a + 1] << 8
    return E & 32768
      ? E | 4294901760
      : E
  }, o.prototype.readInt16BE = function (a, l) {
    a = a >>> 0, l || Y(a, 2, this.length)
    let E = this[a + 1] | this[a] << 8
    return E & 32768
      ? E | 4294901760
      : E
  }, o.prototype.readInt32LE = function (a, l) {
    return a = a >>> 0, l || Y(a, 4, this.length), this[a] | this[a + 1] << 8 | this[a + 2] << 16 | this[a + 3] << 24
  }, o.prototype.readInt32BE = function (a, l) {
    return a = a >>> 0, l || Y(a, 4, this.length), this[a] << 24 | this[a + 1] << 16 | this[a + 2] << 8 | this[a + 3]
  }, o.prototype.readBigInt64LE = nt(function (a) {
    a = a >>> 0, xe(a, 'offset')
    let l = this[a]; let E = this[a + 7];
    (l === undefined || E === undefined) && rt(a, this.length - 8)
    let C = this[a + 4] + this[a + 5] * 2 ** 8 + this[a + 6] * 2 ** 16 + (E << 24)
    return (BigInt(C) << BigInt(32)) + BigInt(l + this[++a] * 2 ** 8 + this[++a] * 2 ** 16 + this[++a] * 2 ** 24)
  }), o.prototype.readBigInt64BE = nt(function (a) {
    a = a >>> 0, xe(a, 'offset')
    let l = this[a]; let E = this[a + 7];
    (l === undefined || E === undefined) && rt(a, this.length - 8)
    let C = (l << 24) + this[++a] * 2 ** 16 + this[++a] * 2 ** 8 + this[++a]
    return (BigInt(C) << BigInt(32)) + BigInt(this[++a] * 2 ** 24 + this[++a] * 2 ** 16 + this[++a] * 2 ** 8 + E)
  }), o.prototype.readFloatLE = function (a, l) {
    return a = a >>> 0, l || Y(a, 4, this.length), e.read(this, a, true, 23, 4)
  }, o.prototype.readFloatBE = function (a, l) {
    return a = a >>> 0, l || Y(a, 4, this.length), e.read(this, a, false, 23, 4)
  }, o.prototype.readDoubleLE = function (a, l) {
    return a = a >>> 0, l || Y(a, 8, this.length), e.read(this, a, true, 52, 8)
  }, o.prototype.readDoubleBE = function (a, l) {
    return a = a >>> 0, l || Y(a, 8, this.length), e.read(this, a, false, 52, 8)
  }
  function X(p, a, l, E, C, N) {
    if (!o.isBuffer(p))
      throw new TypeError('"buffer" argument must be a Buffer instance')
    if (a > C || a < N)
      throw new RangeError('"value" argument is out of bounds')
    if (l + E > p.length)
      throw new RangeError('Index out of range')
  }
  o.prototype.writeUintLE = o.prototype.writeUIntLE = function (a, l, E, C) {
    if (a = +a, l = l >>> 0, E = E >>> 0, !C) {
      let k = 2 ** (8 * E) - 1
      X(this, a, l, E, k, 0)
    }
    let N = 1; let F = 0
    for (this[l] = a & 255; ++F < E && (N *= 256);)
      this[l + F] = a / N & 255
    return l + E
  }, o.prototype.writeUintBE = o.prototype.writeUIntBE = function (a, l, E, C) {
    if (a = +a, l = l >>> 0, E = E >>> 0, !C) {
      let k = 2 ** (8 * E) - 1
      X(this, a, l, E, k, 0)
    }
    let N = E - 1; let F = 1
    for (this[l + N] = a & 255; --N >= 0 && (F *= 256);)
      this[l + N] = a / F & 255
    return l + E
  }, o.prototype.writeUint8 = o.prototype.writeUInt8 = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 1, 255, 0), this[l] = a & 255, l + 1
  }, o.prototype.writeUint16LE = o.prototype.writeUInt16LE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 2, 65535, 0), this[l] = a & 255, this[l + 1] = a >>> 8, l + 2
  }, o.prototype.writeUint16BE = o.prototype.writeUInt16BE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 2, 65535, 0), this[l] = a >>> 8, this[l + 1] = a & 255, l + 2
  }, o.prototype.writeUint32LE = o.prototype.writeUInt32LE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 4, 4294967295, 0), this[l + 3] = a >>> 24, this[l + 2] = a >>> 16, this[l + 1] = a >>> 8, this[l] = a & 255, l + 4
  }, o.prototype.writeUint32BE = o.prototype.writeUInt32BE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 4, 4294967295, 0), this[l] = a >>> 24, this[l + 1] = a >>> 16, this[l + 2] = a >>> 8, this[l + 3] = a & 255, l + 4
  }
  function ce(p, a, l, E, C) {
    Te(a, E, C, p, l, 7)
    let N = Number(a & BigInt(4294967295))
    p[l++] = N, N = N >> 8, p[l++] = N, N = N >> 8, p[l++] = N, N = N >> 8, p[l++] = N
    let F = Number(a >> BigInt(32) & BigInt(4294967295))
    return p[l++] = F, F = F >> 8, p[l++] = F, F = F >> 8, p[l++] = F, F = F >> 8, p[l++] = F, l
  }
  function Z(p, a, l, E, C) {
    Te(a, E, C, p, l, 7)
    let N = Number(a & BigInt(4294967295))
    p[l + 7] = N, N = N >> 8, p[l + 6] = N, N = N >> 8, p[l + 5] = N, N = N >> 8, p[l + 4] = N
    let F = Number(a >> BigInt(32) & BigInt(4294967295))
    return p[l + 3] = F, F = F >> 8, p[l + 2] = F, F = F >> 8, p[l + 1] = F, F = F >> 8, p[l] = F, l + 8
  }
  o.prototype.writeBigUInt64LE = nt(function (a, l = 0) {
    return ce(this, a, l, BigInt(0), BigInt('0xffffffffffffffff'))
  }), o.prototype.writeBigUInt64BE = nt(function (a, l = 0) {
    return Z(this, a, l, BigInt(0), BigInt('0xffffffffffffffff'))
  }), o.prototype.writeIntLE = function (a, l, E, C) {
    if (a = +a, l = l >>> 0, !C) {
      let M = 2 ** (8 * E - 1)
      X(this, a, l, E, M - 1, -M)
    }
    let N = 0; let F = 1; let k = 0
    for (this[l] = a & 255; ++N < E && (F *= 256);)
      a < 0 && k === 0 && this[l + N - 1] !== 0 && (k = 1), this[l + N] = (a / F >> 0) - k & 255
    return l + E
  }, o.prototype.writeIntBE = function (a, l, E, C) {
    if (a = +a, l = l >>> 0, !C) {
      let M = 2 ** (8 * E - 1)
      X(this, a, l, E, M - 1, -M)
    }
    let N = E - 1; let F = 1; let k = 0
    for (this[l + N] = a & 255; --N >= 0 && (F *= 256);)
      a < 0 && k === 0 && this[l + N + 1] !== 0 && (k = 1), this[l + N] = (a / F >> 0) - k & 255
    return l + E
  }, o.prototype.writeInt8 = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 1, 127, -128), a < 0 && (a = 255 + a + 1), this[l] = a & 255, l + 1
  }, o.prototype.writeInt16LE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 2, 32767, -32768), this[l] = a & 255, this[l + 1] = a >>> 8, l + 2
  }, o.prototype.writeInt16BE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 2, 32767, -32768), this[l] = a >>> 8, this[l + 1] = a & 255, l + 2
  }, o.prototype.writeInt32LE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 4, 2147483647, -2147483648), this[l] = a & 255, this[l + 1] = a >>> 8, this[l + 2] = a >>> 16, this[l + 3] = a >>> 24, l + 4
  }, o.prototype.writeInt32BE = function (a, l, E) {
    return a = +a, l = l >>> 0, E || X(this, a, l, 4, 2147483647, -2147483648), a < 0 && (a = 4294967295 + a + 1), this[l] = a >>> 24, this[l + 1] = a >>> 16, this[l + 2] = a >>> 8, this[l + 3] = a & 255, l + 4
  }, o.prototype.writeBigInt64LE = nt(function (a, l = 0) {
    return ce(this, a, l, -BigInt('0x8000000000000000'), BigInt('0x7fffffffffffffff'))
  }), o.prototype.writeBigInt64BE = nt(function (a, l = 0) {
    return Z(this, a, l, -BigInt('0x8000000000000000'), BigInt('0x7fffffffffffffff'))
  })
  function ne(p, a, l, E, C, N) {
    if (l + E > p.length)
      throw new RangeError('Index out of range')
    if (l < 0)
      throw new RangeError('Index out of range')
  }
  function de(p, a, l, E, C) {
    return a = +a, l = l >>> 0, C || ne(p, a, l, 4), e.write(p, a, l, E, 23, 4), l + 4
  }
  o.prototype.writeFloatLE = function (a, l, E) {
    return de(this, a, l, true, E)
  }, o.prototype.writeFloatBE = function (a, l, E) {
    return de(this, a, l, false, E)
  }
  function me(p, a, l, E, C) {
    return a = +a, l = l >>> 0, C || ne(p, a, l, 8), e.write(p, a, l, E, 52, 8), l + 8
  }
  o.prototype.writeDoubleLE = function (a, l, E) {
    return me(this, a, l, true, E)
  }, o.prototype.writeDoubleBE = function (a, l, E) {
    return me(this, a, l, false, E)
  }, o.prototype.copy = function (a, l, E, C) {
    if (!o.isBuffer(a))
      throw new TypeError('argument should be a Buffer')
    if (E || (E = 0), !C && C !== 0 && (C = this.length), l >= a.length && (l = a.length), l || (l = 0), C > 0 && C < E && (C = E), C === E || a.length === 0 || this.length === 0)
      return 0
    if (l < 0)
      throw new RangeError('targetStart out of bounds')
    if (E < 0 || E >= this.length)
      throw new RangeError('Index out of range')
    if (C < 0)
      throw new RangeError('sourceEnd out of bounds')
    C > this.length && (C = this.length), a.length - l < C - E && (C = a.length - l + E)
    let N = C - E
    return this === a && typeof Uint8Array.prototype.copyWithin == 'function'
      ? this.copyWithin(l, E, C)
      : Uint8Array.prototype.set.call(a, this.subarray(E, C), l), N
  }, o.prototype.fill = function (a, l, E, C) {
    if (typeof a == 'string') {
      if (typeof l == 'string'
        ? (C = l, l = 0, E = this.length)
        : typeof E == 'string' && (C = E, E = this.length), C !== undefined && typeof C != 'string') {
        throw new TypeError('encoding must be a string')
      }
      if (typeof C == 'string' && !o.isEncoding(C))
        throw new TypeError(`Unknown encoding: ${C}`)
      if (a.length === 1) {
        let F = a.charCodeAt(0);
        (C === 'utf8' && F < 128 || C === 'latin1') && (a = F)
      }
    }
    else {
      typeof a == 'number'
        ? a = a & 255
        : typeof a == 'boolean' && (a = Number(a))
    }
    if (l < 0 || this.length < l || this.length < E)
      throw new RangeError('Out of range index')
    if (E <= l)
      return this
    l = l >>> 0, E = E === undefined
      ? this.length
      : E >>> 0, a || (a = 0)
    let N
    if (typeof a == 'number') {
      for (N = l; N < E; ++N)
        this[N] = a
    }
    else {
      let F = o.isBuffer(a)
        ? a
        : o.from(a, C); let k = F.length
      if (k === 0)
        throw new TypeError(`The value "${a}" is invalid for argument "value"`)
      for (N = 0; N < E - l; ++N)
        this[N + l] = F[N % k]
    }
    return this
  }
  let ye = {}
  function Ae(p, a, l) {
    ye[p] = class extends l {
      constructor() {
        super(), Object.defineProperty(this, 'message', {
          value: a.apply(this, arguments),
          writable: true,
          configurable: true,
        }), this.name = `${this.name} [${p}]`, this.stack, delete this.name
      }

      get code() {
        return p
      }

      set code(C) {
        Object.defineProperty(this, 'code', {
          configurable: true,
          enumerable: true,
          value: C,
          writable: true,
        })
      }

      toString() {
        return `${this.name} [${p}]: ${this.message}`
      }
    }
  }
  Ae('ERR_BUFFER_OUT_OF_BOUNDS', (p) => {
    return p
      ? `${p} is outside of buffer bounds`
      : 'Attempt to access memory outside buffer bounds'
  }, RangeError), Ae('ERR_INVALID_ARG_TYPE', (p, a) => {
    return `The "${p}" argument must be of type number. Received type ${typeof a}`
  }, TypeError), Ae('ERR_OUT_OF_RANGE', (p, a, l) => {
    let E = `The value of "${p}" is out of range.`; let C = l
    return Number.isInteger(l) && Math.abs(l) > 2 ** 32
      ? C = we(String(l))
      : typeof l == 'bigint' && (C = String(l), (l > BigInt(2) ** BigInt(32) || l < -(BigInt(2) ** BigInt(32))) && (C = we(C)), C += 'n'), E += ` It must be ${a}. Received ${C}`, E
  }, RangeError)
  function we(p) {
    let a = ''; let l = p.length; let E = p[0] === '-'
      ? 1
      : 0
    for (;l >= E + 4; l -= 3)
      a = `_${p.slice(l - 3, l)}${a}`
    return `${p.slice(0, l)}${a}`
  }
  function ve(p, a, l) {
    xe(a, 'offset'), (p[a] === undefined || p[a + l] === undefined) && rt(a, p.length - (l + 1))
  }
  function Te(p, a, l, E, C, N) {
    if (p > l || p < a) {
      let F = typeof a == 'bigint'
        ? 'n'
        : ''; let k
      throw a === 0 || a === BigInt(0)
        ? k = `>= 0${F} and < 2${F} ** ${(N + 1) * 8}${F}`
        : k = `>= -(2${F} ** ${(N + 1) * 8 - 1}${F}) and < 2 ** ${(N + 1) * 8 - 1}${F}`, new ye.ERR_OUT_OF_RANGE('value', k, p)
    }
    ve(E, C, N)
  }
  function xe(p, a) {
    if (typeof p != 'number')
      throw new ye.ERR_INVALID_ARG_TYPE(a, 'number', p)
  }
  function rt(p, a, l) {
    throw Math.floor(p) !== p
      ? (xe(p, l), new ye.ERR_OUT_OF_RANGE('offset', 'an integer', p))
      : a < 0
        ? new ye.ERR_BUFFER_OUT_OF_BOUNDS()
        : new ye.ERR_OUT_OF_RANGE('offset', `>= 0 and <= ${a}`, p)
  }
  let Oe = /[^+/\w-]/g
  function Me(p) {
    if (p = p.split('=')[0], p = p.trim().replace(Oe, ''), p.length < 2)
      return ''
    for (;p.length % 4 !== 0;)
      p = `${p}=`
    return p
  }
  function _t(p, a) {
    a = a || 1 / 0
    let l; let E = p.length; let C = null; let N = []
    for (let F = 0; F < E; ++F) {
      if (l = p.charCodeAt(F), l > 55295 && l < 57344) {
        if (!C) {
          if (l > 56319) {
            (a -= 3) > -1 && N.push(239, 191, 189)
            continue
          }
          else if (F + 1 === E) {
            (a -= 3) > -1 && N.push(239, 191, 189)
            continue
          }
          C = l
          continue
        }
        if (l < 56320) {
          (a -= 3) > -1 && N.push(239, 191, 189), C = l
          continue
        }
        l = (C - 55296 << 10 | l - 56320) + 65536
      }
      else {
        C && (a -= 3) > -1 && N.push(239, 191, 189)
      }
      if (C = null, l < 128) {
        if ((a -= 1) < 0)
          break
        N.push(l)
      }
      else if (l < 2048) {
        if ((a -= 2) < 0)
          break
        N.push(l >> 6 | 192, l & 63 | 128)
      }
      else if (l < 65536) {
        if ((a -= 3) < 0)
          break
        N.push(l >> 12 | 224, l >> 6 & 63 | 128, l & 63 | 128)
      }
      else if (l < 1114112) {
        if ((a -= 4) < 0)
          break
        N.push(l >> 18 | 240, l >> 12 & 63 | 128, l >> 6 & 63 | 128, l & 63 | 128)
      }
      else {
        throw new Error('Invalid code point')
      }
    }
    return N
  }
  function wt(p) {
    let a = []
    for (let l = 0; l < p.length; ++l)
      a.push(p.charCodeAt(l) & 255)
    return a
  }
  function nn(p, a) {
    let l; let E; let C; let N = []
    for (let F = 0; F < p.length && !((a -= 2) < 0); ++F)
      l = p.charCodeAt(F), E = l >> 8, C = l % 256, N.push(C), N.push(E)
    return N
  }
  function ni(p) {
    return t.toByteArray(Me(p))
  }
  function Ir(p, a, l, E) {
    let C
    for (C = 0; C < E && !(C + l >= a.length || C >= p.length); ++C)
      a[C + l] = p[C]
    return C
  }
  function Ye(p, a) {
    return p instanceof a || p != null && p.constructor != null && p.constructor.name != null && p.constructor.name === a.name
  }
  function on(p) {
    return p !== p
  }
  let yo = (function () {
    let p = '0123456789abcdef'; let a = new Array(256)
    for (let l = 0; l < 16; ++l) {
      let E = l * 16
      for (let C = 0; C < 16; ++C)
        a[E + C] = p[l] + p[C]
    }
    return a
  }())
  function nt(p) {
    return typeof BigInt > 'u'
      ? bo
      : p
  }
  function bo() {
    throw new Error('BigInt not supported')
  }
  return ar
}
var an
var bc
var li
var mc
var ar
var _c
let vc = je(() => {
  x()
  T()
  P()
  an = {}, bc = false
  li = {}, mc = false
  ar = {}, _c = false
})
let Be = {}
Tr(Be, {
  Buffer: () => $,
  INSPECT_MAX_BYTES: () => ky,
  default: () => $t,
  kMaxLength: () => Cy,
})
var $t
var $
var ky
var Cy
let Re = je(() => {
  x()
  T()
  P()
  vc()
  $t = wc()
  $t.Buffer
  $t.SlowBuffer
  $t.INSPECT_MAX_BYTES
  $t.kMaxLength
  $ = $t.Buffer, ky = $t.INSPECT_MAX_BYTES, Cy = $t.kMaxLength
})
var T = je(() => {
  Re()
})
let Ee = H((xx, Sc) => {
  x()
  T()
  P()
  let ko = class extends Error {
    constructor(e) {
      if (!Array.isArray(e))
        throw new TypeError(`Expected input to be an Array, got ${typeof e}`)
      let r = ''
      for (let n = 0; n < e.length; n++) {
        r += `    ${e[n].stack}
`
      }
      super(r), this.name = 'AggregateError', this.errors = e
    }
  }
  Sc.exports = {
    AggregateError: ko,
    ArrayIsArray(t) {
      return Array.isArray(t)
    },
    ArrayPrototypeIncludes(t, e) {
      return t.includes(e)
    },
    ArrayPrototypeIndexOf(t, e) {
      return t.indexOf(e)
    },
    ArrayPrototypeJoin(t, e) {
      return t.join(e)
    },
    ArrayPrototypeMap(t, e) {
      return t.map(e)
    },
    ArrayPrototypePop(t, e) {
      return t.pop(e)
    },
    ArrayPrototypePush(t, e) {
      return t.push(e)
    },
    ArrayPrototypeSlice(t, e, r) {
      return t.slice(e, r)
    },
    Error,
    FunctionPrototypeCall(t, e, ...r) {
      return t.call(e, ...r)
    },
    FunctionPrototypeSymbolHasInstance(t, e) {
      return Function.prototype[Symbol.hasInstance].call(t, e)
    },
    MathFloor: Math.floor,
    Number,
    NumberIsInteger: Number.isInteger,
    NumberIsNaN: Number.isNaN,
    NumberMAX_SAFE_INTEGER: Number.MAX_SAFE_INTEGER,
    NumberMIN_SAFE_INTEGER: Number.MIN_SAFE_INTEGER,
    NumberParseInt: Number.parseInt,
    ObjectDefineProperties(t, e) {
      return Object.defineProperties(t, e)
    },
    ObjectDefineProperty(t, e, r) {
      return Object.defineProperty(t, e, r)
    },
    ObjectGetOwnPropertyDescriptor(t, e) {
      return Object.getOwnPropertyDescriptor(t, e)
    },
    ObjectKeys(t) {
      return Object.keys(t)
    },
    ObjectSetPrototypeOf(t, e) {
      return Object.setPrototypeOf(t, e)
    },
    Promise,
    PromisePrototypeCatch(t, e) {
      return t.catch(e)
    },
    PromisePrototypeThen(t, e, r) {
      return t.then(e, r)
    },
    PromiseReject(t) {
      return Promise.reject(t)
    },
    PromiseResolve(t) {
      return Promise.resolve(t)
    },
    ReflectApply: Reflect.apply,
    RegExpPrototypeTest(t, e) {
      return t.test(e)
    },
    SafeSet: Set,
    String,
    StringPrototypeSlice(t, e, r) {
      return t.slice(e, r)
    },
    StringPrototypeToLowerCase(t) {
      return t.toLowerCase()
    },
    StringPrototypeToUpperCase(t) {
      return t.toUpperCase()
    },
    StringPrototypeTrim(t) {
      return t.trim()
    },
    Symbol,
    SymbolFor: Symbol.for,
    SymbolAsyncIterator: Symbol.asyncIterator,
    SymbolHasInstance: Symbol.hasInstance,
    SymbolIterator: Symbol.iterator,
    SymbolDispose: Symbol.dispose || Symbol('Symbol.dispose'),
    SymbolAsyncDispose: Symbol.asyncDispose || Symbol('Symbol.asyncDispose'),
    TypedArrayPrototypeSet(t, e, r) {
      return t.set(e, r)
    },
    Boolean,
    Uint8Array,
  }
})
let Co = H((Lx, Ec) => {
  x()
  T()
  P()
  Ec.exports = {
    format(t, ...e) {
      return t.replace(/%([sdifj])/g, (...[r, n]) => {
        let i = e.shift()
        return n === 'f'
          ? i.toFixed(6)
          : n === 'j'
            ? JSON.stringify(i)
            : n === 's' && typeof i == 'object'
              ? `${i.constructor !== Object
                  ? i.constructor.name
                  : ''} {}`.trim()
              : i.toString()
      })
    },
    inspect(t) {
      switch (typeof t) {
        case 'string':
          if (t.includes('\'')) {
            if (t.includes('"')) {
              if (!t.includes('`') && !t.includes('${'))
                return `\`${t}\``
            }
            else {
              return `"${t}"`
            }
          }
          return `'${t}'`
        case 'number':
          return isNaN(t)
            ? 'NaN'
            : Object.is(t, -0)
              ? String(t)
              : t
        case 'bigint':
          return `${String(t)}n`
        case 'boolean':
        case 'undefined':
          return String(t)
        case 'object':
          return '{}'
      }
    },
  }
})
let qe = H((zx, xc) => {
  x()
  T()
  P()
  let { format: My, inspect: ci } = Co(); let { AggregateError: By } = Ee(); let Ny = globalThis.AggregateError || By; let Ly = Symbol('kIsNodeError'); let qy = [
    'string',
    'function',
    'number',
    'object',
    'Function',
    'Object',
    'boolean',
    'bigint',
    'symbol',
  ]; let Dy = /^([A-Z][a-z0-9]*)+$/; let Uy = '__node_internal_'; let fi = {}
  function ur(t, e) {
    if (!t)
      throw new fi.ERR_INTERNAL_ASSERTION(e)
  }
  function Ac(t) {
    let e = ''; let r = t.length; let n = t[0] === '-'
      ? 1
      : 0
    for (;r >= n + 4; r -= 3)
      e = `_${t.slice(r - 3, r)}${e}`
    return `${t.slice(0, r)}${e}`
  }
  function Fy(t, e, r) {
    if (typeof e == 'function')
      return ur(e.length <= r.length, `Code: ${t}; The provided arguments length (${r.length}) does not match the required ones (${e.length}).`), e(...r)
    let n = (e.match(/%[dfijoOs]/g) || []).length
    return ur(n === r.length, `Code: ${t}; The provided arguments length (${r.length}) does not match the required ones (${n}).`), r.length === 0
      ? e
      : My(e, ...r)
  }
  function Ne(t, e, r) {
    r || (r = Error)

    class n extends r {
      constructor(...s) {
        super(Fy(t, e, s))
      }

      toString() {
        return `${this.name} [${t}]: ${this.message}`
      }
    }
    Object.defineProperties(n.prototype, {
      name: {
        value: r.name,
        writable: true,
        enumerable: false,
        configurable: true,
      },
      toString: {
        value() {
          return `${this.name} [${t}]: ${this.message}`
        },
        writable: true,
        enumerable: false,
        configurable: true,
      },
    }), n.prototype.code = t, n.prototype[Ly] = true, fi[t] = n
  }
  function Ic(t) {
    let e = Uy + t.name
    return Object.defineProperty(t, 'name', { value: e }), t
  }
  function jy(t, e) {
    if (t && e && t !== e) {
      if (Array.isArray(e.errors))
        return e.errors.push(t), e
      let r = new Ny([e, t], e.message)
      return r.code = e.code, r
    }
    return t || e
  }
  let Mo = class extends Error {
    constructor(e = 'The operation was aborted', r = undefined) {
      if (r !== undefined && typeof r != 'object')
        throw new fi.ERR_INVALID_ARG_TYPE('options', 'Object', r)
      super(e, r), this.code = 'ABORT_ERR', this.name = 'AbortError'
    }
  }
  Ne('ERR_ASSERTION', '%s', Error)
  Ne('ERR_INVALID_ARG_TYPE', (t, e, r) => {
    ur(typeof t == 'string', '\'name\' must be a string'), Array.isArray(e) || (e = [e])
    let n = 'The '
    t.endsWith(' argument')
      ? n += `${t} `
      : n += `"${t}" ${t.includes('.')
        ? 'property'
        : 'argument'} `, n += 'must be '
    let i = []; let s = []; let o = []
    for (let c of e) {
      ur(typeof c == 'string', 'All expected entries have to be of type string'), qy.includes(c)
        ? i.push(c.toLowerCase())
        : Dy.test(c)
          ? s.push(c)
          : (ur(c !== 'object', 'The value "object" should be written as "Object"'), o.push(c))
    }
    if (s.length > 0) {
      let c = i.indexOf('object')
      c !== -1 && (i.splice(i, c, 1), s.push('Object'))
    }
    if (i.length > 0) {
      switch (i.length) {
        case 1:
          n += `of type ${i[0]}`
          break
        case 2:
          n += `one of type ${i[0]} or ${i[1]}`
          break
        default: {
          let c = i.pop()
          n += `one of type ${i.join(', ')}, or ${c}`
        }
      }
      (s.length > 0 || o.length > 0) && (n += ' or ')
    }
    if (s.length > 0) {
      switch (s.length) {
        case 1:
          n += `an instance of ${s[0]}`
          break
        case 2:
          n += `an instance of ${s[0]} or ${s[1]}`
          break
        default: {
          let c = s.pop()
          n += `an instance of ${s.join(', ')}, or ${c}`
        }
      }
      o.length > 0 && (n += ' or ')
    }
    switch (o.length) {
      case 0:
        break
      case 1:
        o[0].toLowerCase() !== o[0] && (n += 'an '), n += `${o[0]}`
        break
      case 2:
        n += `one of ${o[0]} or ${o[1]}`
        break
      default: {
        let c = o.pop()
        n += `one of ${o.join(', ')}, or ${c}`
      }
    }
    if (r == null) {
      n += `. Received ${r}`
    }
    else if (typeof r == 'function' && r.name) {
      n += `. Received function ${r.name}`
    }
    else if (typeof r == 'object') {
      let u
      if ((u = r.constructor) !== null && u !== undefined && u.name) {
        n += `. Received an instance of ${r.constructor.name}`
      }
      else {
        let c = ci(r, { depth: -1 })
        n += `. Received ${c}`
      }
    }
    else {
      let c = ci(r, { colors: false })
      c.length > 25 && (c = `${c.slice(0, 25)}...`), n += `. Received type ${typeof r} (${c})`
    }
    return n
  }, TypeError)
  Ne('ERR_INVALID_ARG_VALUE', (t, e, r = 'is invalid') => {
    let n = ci(e)
    return n.length > 128 && (n = `${n.slice(0, 128)}...`), `The ${t.includes('.')
      ? 'property'
      : 'argument'} '${t}' ${r}. Received ${n}`
  }, TypeError)
  Ne('ERR_INVALID_RETURN_VALUE', (t, e, r) => {
    let n
    let i = r != null && (n = r.constructor) !== null && n !== undefined && n.name
      ? `instance of ${r.constructor.name}`
      : `type ${typeof r}`
    return `Expected ${t} to be returned from the "${e}" function but got ${i}.`
  }, TypeError)
  Ne('ERR_MISSING_ARGS', (...t) => {
    ur(t.length > 0, 'At least one arg needs to be specified')
    let e; let r = t.length
    switch (t = (Array.isArray(t)
      ? t
      : [t]).map(n => `"${n}"`).join(' or '), r) {
      case 1:
        e += `The ${t[0]} argument`
        break
      case 2:
        e += `The ${t[0]} and ${t[1]} arguments`
        break
      default:
        {
          let n = t.pop()
          e += `The ${t.join(', ')}, and ${n} arguments`
        }
        break
    }
    return `${e} must be specified`
  }, TypeError)
  Ne('ERR_OUT_OF_RANGE', (t, e, r) => {
    ur(e, 'Missing "range" argument')
    let n
    if (Number.isInteger(r) && Math.abs(r) > 2 ** 32) {
      n = Ac(String(r))
    }
    else if (typeof r == 'bigint') {
      n = String(r)
      let i = BigInt(2) ** BigInt(32);
      (r > i || r < -i) && (n = Ac(n)), n += 'n'
    }
    else {
      n = ci(r)
    }
    return `The value of "${t}" is out of range. It must be ${e}. Received ${n}`
  }, RangeError)
  Ne('ERR_MULTIPLE_CALLBACK', 'Callback called multiple times', Error)
  Ne('ERR_METHOD_NOT_IMPLEMENTED', 'The %s method is not implemented', Error)
  Ne('ERR_STREAM_ALREADY_FINISHED', 'Cannot call %s after a stream was finished', Error)
  Ne('ERR_STREAM_CANNOT_PIPE', 'Cannot pipe, not readable', Error)
  Ne('ERR_STREAM_DESTROYED', 'Cannot call %s after a stream was destroyed', Error)
  Ne('ERR_STREAM_NULL_VALUES', 'May not write null values to stream', TypeError)
  Ne('ERR_STREAM_PREMATURE_CLOSE', 'Premature close', Error)
  Ne('ERR_STREAM_PUSH_AFTER_EOF', 'stream.push() after EOF', Error)
  Ne('ERR_STREAM_UNSHIFT_AFTER_END_EVENT', 'stream.unshift() after end event', Error)
  Ne('ERR_STREAM_WRITE_AFTER_END', 'write after end', Error)
  Ne('ERR_UNKNOWN_ENCODING', 'Unknown encoding: %s', TypeError)
  xc.exports = {
    AbortError: Mo,
    aggregateTwoErrors: Ic(jy),
    hideStackFrames: Ic,
    codes: fi,
  }
})
let Rr = H((rP, di) => {
  x()
  T()
  P()
  let { AbortController: Pc, AbortSignal: $y } = typeof self < 'u'
    ? self
    : typeof window < 'u'
      ? window
      : undefined
  di.exports = Pc
  di.exports.AbortSignal = $y
  di.exports.default = Pc
})
let Wt = {}
Tr(Wt, {
  EventEmitter: () => Vy,
  default: () => un,
  defaultMaxListeners: () => Hy,
  init: () => zy,
  listenerCount: () => Gy,
  on: () => Qy,
  once: () => Ky,
})
function Wy() {
  if (Tc)
    return hi
  Tc = true
  let t = typeof Reflect == 'object'
    ? Reflect
    : null; let e = t && typeof t.apply == 'function'
    ? t.apply
    : function (y, O, v) {
      return Function.prototype.apply.call(y, O, v)
    }; let r
  t && typeof t.ownKeys == 'function'
    ? r = t.ownKeys
    : Object.getOwnPropertySymbols
      ? r = function (y) {
        return Object.getOwnPropertyNames(y).concat(Object.getOwnPropertySymbols(y))
      }
      : r = function (y) {
        return Object.getOwnPropertyNames(y)
      }
  function n(A) {
    console && console.warn && console.warn(A)
  }
  let i = Number.isNaN || function (y) {
    return y !== y
  }
  function s() {
    s.init.call(this)
  }
  hi = s, hi.once = _, s.EventEmitter = s, s.prototype._events = undefined, s.prototype._eventsCount = 0, s.prototype._maxListeners = undefined
  let o = 10
  function u(A) {
    if (typeof A != 'function')
      throw new TypeError(`The "listener" argument must be of type Function. Received type ${typeof A}`)
  }
  Object.defineProperty(s, 'defaultMaxListeners', {
    enumerable: true,
    get() {
      return o
    },
    set(A) {
      if (typeof A != 'number' || A < 0 || i(A))
        throw new RangeError(`The value of "defaultMaxListeners" is out of range. It must be a non-negative number. Received ${A}.`)
      o = A
    },
  }), s.init = function () {
    (this._events === undefined || this._events === Object.getPrototypeOf(this)._events) && (this._events = Object.create(null), this._eventsCount = 0), this._maxListeners = this._maxListeners || undefined
  }, s.prototype.setMaxListeners = function (y) {
    if (typeof y != 'number' || y < 0 || i(y))
      throw new RangeError(`The value of "n" is out of range. It must be a non-negative number. Received ${y}.`)
    return this._maxListeners = y, this
  }
  function c(A) {
    return A._maxListeners === undefined
      ? s.defaultMaxListeners
      : A._maxListeners
  }
  s.prototype.getMaxListeners = function () {
    return c(this)
  }, s.prototype.emit = function (y) {
    for (var O = [], v = 1; v < arguments.length; v++)
      O.push(arguments[v])
    let B = y === 'error'; let D = this._events
    if (D !== undefined)
      B = B && D.error === undefined
    else if (!B)
      return false
    if (B) {
      let q
      if (O.length > 0 && (q = O[0]), q instanceof Error)
        throw q
      let K = new Error(`Unhandled error.${q
        ? ` (${q.message})`
        : ''}`)
      throw K.context = q, K
    }
    let U = D[y]
    if (U === undefined)
      return false
    if (typeof U == 'function') {
      e(U, this, O)
    }
    else {
      for (var W = U.length, G = I(U, W), v = 0; v < W; ++v)
        e(G[v], this, O)
    }
    return true
  }
  function f(A, y, O, v) {
    let B, D, q
    if (u(O), D = A._events, D === undefined
      ? (D = A._events = Object.create(null), A._eventsCount = 0)
      : (D.newListener !== undefined && (A.emit('newListener', y, O.listener ? O.listener : O), D = A._events), q = D[y]), q === undefined) {
      q = D[y] = O, ++A._eventsCount
    }
    else if (typeof q == 'function'
      ? q = D[y] = v
        ? [O, q]
        : [q, O]
      : v
        ? q.unshift(O)
        : q.push(O), B = c(A), B > 0 && q.length > B && !q.warned) {
      q.warned = true
      let K = new Error(`Possible EventEmitter memory leak detected. ${q.length} ${String(y)} listeners added. Use emitter.setMaxListeners() to increase limit`)
      K.name = 'MaxListenersExceededWarning', K.emitter = A, K.type = y, K.count = q.length, n(K)
    }
    return A
  }
  s.prototype.addListener = function (y, O) {
    return f(this, y, O, false)
  }, s.prototype.on = s.prototype.addListener, s.prototype.prependListener = function (y, O) {
    return f(this, y, O, true)
  }
  function d() {
    if (!this.fired) {
      return this.target.removeListener(this.type, this.wrapFn), this.fired = true, arguments.length === 0
        ? this.listener.call(this.target)
        : this.listener.apply(this.target, arguments)
    }
  }
  function h(A, y, O) {
    let v = {
      fired: false,
      wrapFn: undefined,
      target: A,
      type: y,
      listener: O,
    }; let B = d.bind(v)
    return B.listener = O, v.wrapFn = B, B
  }
  s.prototype.once = function (y, O) {
    return u(O), this.on(y, h(this, y, O)), this
  }, s.prototype.prependOnceListener = function (y, O) {
    return u(O), this.prependListener(y, h(this, y, O)), this
  }, s.prototype.removeListener = function (y, O) {
    let v, B, D, q, K
    if (u(O), B = this._events, B === undefined)
      return this
    if (v = B[y], v === undefined)
      return this
    if (v === O || v.listener === O) {
      --this._eventsCount === 0
        ? this._events = Object.create(null)
        : (delete B[y], B.removeListener && this.emit('removeListener', y, v.listener || O))
    }
    else if (typeof v != 'function') {
      for (D = -1, q = v.length - 1; q >= 0; q--) {
        if (v[q] === O || v[q].listener === O) {
          K = v[q].listener, D = q
          break
        }
      }
      if (D < 0)
        return this
      D === 0
        ? v.shift()
        : S(v, D), v.length === 1 && (B[y] = v[0]), B.removeListener !== undefined && this.emit('removeListener', y, K || O)
    }
    return this
  }, s.prototype.off = s.prototype.removeListener, s.prototype.removeAllListeners = function (y) {
    let O, v, B
    if (v = this._events, v === undefined)
      return this
    if (v.removeListener === undefined) {
      return arguments.length === 0
        ? (this._events = Object.create(null), this._eventsCount = 0)
        : v[y] !== undefined && (--this._eventsCount === 0
          ? this._events = Object.create(null)
          : delete v[y]), this
    }
    if (arguments.length === 0) {
      let D = Object.keys(v); let q
      for (B = 0; B < D.length; ++B)
        q = D[B], q !== 'removeListener' && this.removeAllListeners(q)
      return this.removeAllListeners('removeListener'), this._events = Object.create(null), this._eventsCount = 0, this
    }
    if (O = v[y], typeof O == 'function') {
      this.removeListener(y, O)
    }
    else if (O !== undefined) {
      for (B = O.length - 1; B >= 0; B--)
        this.removeListener(y, O[B])
    }
    return this
  }
  function m(A, y, O) {
    let v = A._events
    if (v === undefined)
      return []
    let B = v[y]
    return B === undefined
      ? []
      : typeof B == 'function'
        ? O
          ? [B.listener || B]
          : [B]
        : O
          ? b(B)
          : I(B, B.length)
  }
  s.prototype.listeners = function (y) {
    return m(this, y, true)
  }, s.prototype.rawListeners = function (y) {
    return m(this, y, false)
  }, s.listenerCount = function (A, y) {
    return typeof A.listenerCount == 'function'
      ? A.listenerCount(y)
      : g.call(A, y)
  }, s.prototype.listenerCount = g
  function g(A) {
    let y = this._events
    if (y !== undefined) {
      let O = y[A]
      if (typeof O == 'function')
        return 1
      if (O !== undefined)
        return O.length
    }
    return 0
  }
  s.prototype.eventNames = function () {
    return this._eventsCount > 0
      ? r(this._events)
      : []
  }
  function I(A, y) {
    for (var O = new Array(y), v = 0; v < y; ++v)
      O[v] = A[v]
    return O
  }
  function S(A, y) {
    for (;y + 1 < A.length; y++)
      A[y] = A[y + 1]
    A.pop()
  }
  function b(A) {
    for (var y = new Array(A.length), O = 0; O < y.length; ++O)
      y[O] = A[O].listener || A[O]
    return y
  }
  function _(A, y) {
    return new Promise((O, v) => {
      function B(q) {
        A.removeListener(y, D), v(q)
      }
      function D() {
        typeof A.removeListener == 'function' && A.removeListener('error', B), O([].slice.call(arguments))
      }
      R(A, y, D, { once: true }), y !== 'error' && w(A, B, { once: true })
    })
  }
  function w(A, y, O) {
    typeof A.on == 'function' && R(A, 'error', y, O)
  }
  function R(A, y, O, v) {
    if (typeof A.on == 'function') {
      v.once
        ? A.once(y, O)
        : A.on(y, O)
    }
    else if (typeof A.addEventListener == 'function') {
      A.addEventListener(y, function B(D) {
        v.once && A.removeEventListener(y, B), O(D)
      })
    }
    else {
      throw new TypeError(`The "emitter" argument must be of type EventEmitter. Received type ${typeof A}`)
    }
  }
  return hi
}
var hi
var Tc
var un
var Vy
var Hy
var zy
var Gy
var Qy
var Ky
let Vt = je(() => {
  x()
  T()
  P()
  hi = {}, Tc = false
  un = Wy()
  un.once
  un.once = function (t, e) {
    return new Promise((r, n) => {
      function i(...o) {
        s !== undefined && t.removeListener('error', s), r(o)
      }
      let s
      e !== 'error' && (s = (o) => {
        t.removeListener(name, i), n(o)
      }, t.once('error', s)), t.once(e, i)
    })
  }
  un.on = function (t, e) {
    let r = []; let n = []; let i = null; let s = false; let o = {
      async next() {
        let f = r.shift()
        if (f)
          return createIterResult(f, false)
        if (i) {
          let d = Promise.reject(i)
          return i = null, d
        }
        return s
          ? createIterResult(undefined, true)
          : new Promise((d, h) => n.push({ resolve: d, reject: h }))
      },
      async return() {
        t.removeListener(e, u), t.removeListener('error', c), s = true
        for (let f of n)
          f.resolve(createIterResult(undefined, true))
        return createIterResult(undefined, true)
      },
      throw(f) {
        i = f, t.removeListener(e, u), t.removeListener('error', c)
      },
      [Symbol.asyncIterator]() {
        return this
      },
    }
    return t.on(e, u), t.on('error', c), o
    function u(...f) {
      let d = n.shift()
      d
        ? d.resolve(createIterResult(f, false))
        : r.push(f)
    }
    function c(f) {
      s = true
      let d = n.shift()
      d
        ? d.reject(f)
        : i = f, o.return()
    }
  };
  ({ EventEmitter: Vy, defaultMaxListeners: Hy, init: zy, listenerCount: Gy, on: Qy, once: Ky } = un)
})
let $e = H((vP, No) => {
  x()
  T()
  P()
  let Yy = (Re(), ge(Be)); let { format: Jy, inspect: Xy } = Co(); let { codes: { ERR_INVALID_ARG_TYPE: Bo } } = qe(); let { kResistStopPropagation: Zy, AggregateError: eb, SymbolDispose: tb } = Ee(); let rb = globalThis.AbortSignal || Rr().AbortSignal; let nb = globalThis.AbortController || Rr().AbortController; let ib = Object.getPrototypeOf(async () => {}).constructor; let Oc = globalThis.Blob || Yy.Blob; let ob = typeof Oc < 'u'
    ? function (e) {
      return e instanceof Oc
    }
    : function (e) {
      return false
    }; let Rc = (t, e) => {
    if (t !== undefined && (t === null || typeof t != 'object' || !('aborted' in t)))
      throw new Bo(e, 'AbortSignal', t)
  }; let sb = (t, e) => {
    if (typeof t != 'function')
      throw new Bo(e, 'Function', t)
  }
  No.exports = {
    AggregateError: eb,
    kEmptyObject: Object.freeze({}),
    once(t) {
      let e = false
      return function (...r) {
        e || (e = true, t.apply(this, r))
      }
    },
    createDeferredPromise() {
      let t, e
      return {
        promise: new Promise((n, i) => {
          t = n, e = i
        }),
        resolve: t,
        reject: e,
      }
    },
    promisify(t) {
      return new Promise((e, r) => {
        t((n, ...i) => n
          ? r(n)
          : e(...i))
      })
    },
    debuglog() {
      return function () {}
    },
    format: Jy,
    inspect: Xy,
    types: {
      isAsyncFunction(t) {
        return t instanceof ib
      },
      isArrayBufferView(t) {
        return ArrayBuffer.isView(t)
      },
    },
    isBlob: ob,
    deprecate(t, e) {
      return t
    },
    addAbortListener: (Vt(), ge(Wt)).addAbortListener || function (e, r) {
      if (e === undefined)
        throw new Bo('signal', 'AbortSignal', e)
      Rc(e, 'signal'), sb(r, 'listener')
      let n
      return e.aborted
        ? queueMicrotask(() => r())
        : (e.addEventListener('abort', r, { __proto__: null, once: true, [Zy]: true }), n = () => {
            e.removeEventListener('abort', r)
          }), {
        __proto__: null,
        [tb]() {
          let i;
          (i = n) === null || i === undefined || i()
        },
      }
    },
    AbortSignalAny: rb.any || function (e) {
      if (e.length === 1)
        return e[0]
      let r = new nb(); let n = () => r.abort()
      return e.forEach((i) => {
        Rc(i, 'signals'), i.addEventListener('abort', n, { once: true })
      }), r.signal.addEventListener('abort', () => {
        e.forEach(i => i.removeEventListener('abort', n))
      }, { once: true }), r.signal
    },
  }
  No.exports.promisify.custom = Symbol.for('nodejs.util.promisify.custom')
})
let Cr = H((kP, Fc) => {
  x()
  T()
  P()
  let { ArrayIsArray: qo, ArrayPrototypeIncludes: Bc, ArrayPrototypeJoin: Nc, ArrayPrototypeMap: ab, NumberIsInteger: Do, NumberIsNaN: ub, NumberMAX_SAFE_INTEGER: lb, NumberMIN_SAFE_INTEGER: cb, NumberParseInt: fb, ObjectPrototypeHasOwnProperty: db, RegExpPrototypeExec: Lc, String: hb, StringPrototypeToUpperCase: pb, StringPrototypeTrim: gb } = Ee(); let { hideStackFrames: Je, codes: { ERR_SOCKET_BAD_PORT: yb, ERR_INVALID_ARG_TYPE: De, ERR_INVALID_ARG_VALUE: kr, ERR_OUT_OF_RANGE: lr, ERR_UNKNOWN_SIGNAL: kc } } = qe(); let { normalizeEncoding: bb } = $e(); let { isAsyncFunction: mb, isArrayBufferView: _b } = $e().types; let Cc = {}
  function wb(t) {
    return t === (t | 0)
  }
  function vb(t) {
    return t === t >>> 0
  }
  let Sb = /^[0-7]+$/; let Eb = 'must be a 32-bit unsigned integer or an octal string'
  function Ab(t, e, r) {
    if (typeof t > 'u' && (t = r), typeof t == 'string') {
      if (Lc(Sb, t) === null)
        throw new kr(e, t, Eb)
      t = fb(t, 8)
    }
    return qc(t, e), t
  }
  let Ib = Je((t, e, r = cb, n = lb) => {
    if (typeof t != 'number')
      throw new De(e, 'number', t)
    if (!Do(t))
      throw new lr(e, 'an integer', t)
    if (t < r || t > n)
      throw new lr(e, `>= ${r} && <= ${n}`, t)
  }); let xb = Je((t, e, r = -2147483648, n = 2147483647) => {
    if (typeof t != 'number')
      throw new De(e, 'number', t)
    if (!Do(t))
      throw new lr(e, 'an integer', t)
    if (t < r || t > n)
      throw new lr(e, `>= ${r} && <= ${n}`, t)
  }); var qc = Je((t, e, r = false) => {
    if (typeof t != 'number')
      throw new De(e, 'number', t)
    if (!Do(t))
      throw new lr(e, 'an integer', t)
    let n = r ? 1 : 0; let i = 4294967295
    if (t < n || t > i)
      throw new lr(e, `>= ${n} && <= ${i}`, t)
  })
  function Uo(t, e) {
    if (typeof t != 'string')
      throw new De(e, 'string', t)
  }
  function Pb(t, e, r = undefined, n) {
    if (typeof t != 'number')
      throw new De(e, 'number', t)
    if (r != null && t < r || n != null && t > n || (r != null || n != null) && ub(t)) {
      throw new lr(e, `${r != null
        ? `>= ${r}`
        : ''}${r != null && n != null
        ? ' && '
        : ''}${n != null
        ? `<= ${n}`
        : ''}`, t)
    }
  }
  let Tb = Je((t, e, r) => {
    if (!Bc(r, t)) {
      let i = `must be one of: ${Nc(ab(r, s => typeof s == 'string'
        ? `'${s}'`
        : hb(s)), ', ')}`
      throw new kr(e, t, i)
    }
  })
  function Dc(t, e) {
    if (typeof t != 'boolean')
      throw new De(e, 'boolean', t)
  }
  function Lo(t, e, r) {
    return t == null || !db(t, e)
      ? r
      : t[e]
  }
  let Ob = Je((t, e, r = null) => {
    let n = Lo(r, 'allowArray', false); let i = Lo(r, 'allowFunction', false)
    if (!Lo(r, 'nullable', false) && t === null || !n && qo(t) || typeof t != 'object' && (!i || typeof t != 'function'))
      throw new De(e, 'Object', t)
  }); let Rb = Je((t, e) => {
    if (t != null && typeof t != 'object' && typeof t != 'function')
      throw new De(e, 'a dictionary', t)
  }); let pi = Je((t, e, r = 0) => {
    if (!qo(t))
      throw new De(e, 'Array', t)
    if (t.length < r) {
      let n = `must be longer than ${r}`
      throw new kr(e, t, n)
    }
  })
  function kb(t, e) {
    pi(t, e)
    for (let r = 0; r < t.length; r++)
      Uo(t[r], `${e}[${r}]`)
  }
  function Cb(t, e) {
    pi(t, e)
    for (let r = 0; r < t.length; r++)
      Dc(t[r], `${e}[${r}]`)
  }
  function Mb(t, e) {
    pi(t, e)
    for (let r = 0; r < t.length; r++) {
      let n = t[r]; let i = `${e}[${r}]`
      if (n == null)
        throw new De(i, 'AbortSignal', n)
      Uc(n, i)
    }
  }
  function Bb(t, e = 'signal') {
    if (Uo(t, e), Cc[t] === undefined) {
      throw Cc[pb(t)] !== undefined
        ? new kc(`${t} (signals must use all capital letters)`)
        : new kc(t)
    }
  }
  let Nb = Je((t, e = 'buffer') => {
    if (!_b(t))
      throw new De(e, ['Buffer', 'TypedArray', 'DataView'], t)
  })
  function Lb(t, e) {
    let r = bb(e); let n = t.length
    if (r === 'hex' && n % 2 !== 0)
      throw new kr('encoding', e, `is invalid for data of length ${n}`)
  }
  function qb(t, e = 'Port', r = true) {
    if (typeof t != 'number' && typeof t != 'string' || typeof t == 'string' && gb(t).length === 0 || +t !== +t >>> 0 || t > 65535 || t === 0 && !r)
      throw new yb(e, t, r)
    return t | 0
  }
  var Uc = Je((t, e) => {
    if (t !== undefined && (t === null || typeof t != 'object' || !('aborted' in t)))
      throw new De(e, 'AbortSignal', t)
  }); let Db = Je((t, e) => {
    if (typeof t != 'function')
      throw new De(e, 'Function', t)
  }); let Ub = Je((t, e) => {
    if (typeof t != 'function' || mb(t))
      throw new De(e, 'Function', t)
  }); let Fb = Je((t, e) => {
    if (t !== undefined)
      throw new De(e, 'undefined', t)
  })
  function jb(t, e, r) {
    if (!Bc(r, t))
      throw new De(e, `('${Nc(r, '|')}')`, t)
  }
  let $b = /^<[^>]*>(?:\s*;\s*[^;"\s]+(?:=(")?[^;"\s]*\1)?)*$/
  function Mc(t, e) {
    if (typeof t > 'u' || !Lc($b, t))
      throw new kr(e, t, 'must be an array or string of format "</styles.css>; rel=preload; as=style"')
  }
  function Wb(t) {
    if (typeof t == 'string')
      return Mc(t, 'hints'), t
    if (qo(t)) {
      let e = t.length; let r = ''
      if (e === 0)
        return r
      for (let n = 0; n < e; n++) {
        let i = t[n]
        Mc(i, 'hints'), r += i, n !== e - 1 && (r += ', ')
      }
      return r
    }
    throw new kr('hints', t, 'must be an array or string of format "</styles.css>; rel=preload; as=style"')
  }
  Fc.exports = {
    isInt32: wb,
    isUint32: vb,
    parseFileMode: Ab,
    validateArray: pi,
    validateStringArray: kb,
    validateBooleanArray: Cb,
    validateAbortSignalArray: Mb,
    validateBoolean: Dc,
    validateBuffer: Nb,
    validateDictionary: Rb,
    validateEncoding: Lb,
    validateFunction: Db,
    validateInt32: xb,
    validateInteger: Ib,
    validateNumber: Pb,
    validateObject: Ob,
    validateOneOf: Tb,
    validatePlainFunction: Ub,
    validatePort: qb,
    validateSignalName: Bb,
    validateString: Uo,
    validateUint32: qc,
    validateUndefined: Fb,
    validateUnion: jb,
    validateAbortSignal: Uc,
    validateLinkHeaderValue: Wb,
  }
})
let dt = H((jP, tf) => {
  x()
  T()
  P()
  let { SymbolAsyncIterator: jc, SymbolIterator: $c, SymbolFor: cr } = Ee(); let Wc = cr('nodejs.stream.destroyed'); let Vc = cr('nodejs.stream.errored'); let Fo = cr('nodejs.stream.readable'); let jo = cr('nodejs.stream.writable'); let Hc = cr('nodejs.stream.disturbed'); let Vb = cr('nodejs.webstream.isClosedPromise'); let Hb = cr('nodejs.webstream.controllerErrorFunction')
  function gi(t, e = false) {
    let r
    return !!(t && typeof t.pipe == 'function' && typeof t.on == 'function' && (!e || typeof t.pause == 'function' && typeof t.resume == 'function') && (!t._writableState || ((r = t._readableState) === null || r === undefined
      ? undefined
      : r.readable) !== false) && (!t._writableState || t._readableState))
  }
  function yi(t) {
    let e
    return !!(t && typeof t.write == 'function' && typeof t.on == 'function' && (!t._readableState || ((e = t._writableState) === null || e === undefined
      ? undefined
      : e.writable) !== false))
  }
  function zb(t) {
    return !!(t && typeof t.pipe == 'function' && t._readableState && typeof t.on == 'function' && typeof t.write == 'function')
  }
  function ft(t) {
    return t && (t._readableState || t._writableState || typeof t.write == 'function' && typeof t.on == 'function' || typeof t.pipe == 'function' && typeof t.on == 'function')
  }
  function zc(t) {
    return !!(t && !ft(t) && typeof t.pipeThrough == 'function' && typeof t.getReader == 'function' && typeof t.cancel == 'function')
  }
  function Gc(t) {
    return !!(t && !ft(t) && typeof t.getWriter == 'function' && typeof t.abort == 'function')
  }
  function Qc(t) {
    return !!(t && !ft(t) && typeof t.readable == 'object' && typeof t.writable == 'object')
  }
  function Gb(t) {
    return zc(t) || Gc(t) || Qc(t)
  }
  function Qb(t, e) {
    return t == null
      ? false
      : e === true
        ? typeof t[jc] == 'function'
        : e === false
          ? typeof t[$c] == 'function'
          : typeof t[jc] == 'function' || typeof t[$c] == 'function'
  }
  function bi(t) {
    if (!ft(t))
      return null
    let { _writableState: e, _readableState: r } = t; let n = e || r
    return !!(t.destroyed || t[Wc] || n != null && n.destroyed)
  }
  function Kc(t) {
    if (!yi(t))
      return null
    if (t.writableEnded === true)
      return true
    let e = t._writableState
    return e != null && e.errored
      ? false
      : typeof e?.ended != 'boolean'
        ? null
        : e.ended
  }
  function Kb(t, e) {
    if (!yi(t))
      return null
    if (t.writableFinished === true)
      return true
    let r = t._writableState
    return r != null && r.errored
      ? false
      : typeof r?.finished != 'boolean'
        ? null
        : !!(r.finished || e === false && r.ended === true && r.length === 0)
  }
  function Yb(t) {
    if (!gi(t))
      return null
    if (t.readableEnded === true)
      return true
    let e = t._readableState
    return !e || e.errored
      ? false
      : typeof e?.ended != 'boolean'
        ? null
        : e.ended
  }
  function Yc(t, e) {
    if (!gi(t))
      return null
    let r = t._readableState
    return r != null && r.errored
      ? false
      : typeof r?.endEmitted != 'boolean'
        ? null
        : !!(r.endEmitted || e === false && r.ended === true && r.length === 0)
  }
  function Jc(t) {
    return t && t[Fo] != null
      ? t[Fo]
      : typeof t?.readable != 'boolean'
        ? null
        : bi(t)
          ? false
          : gi(t) && t.readable && !Yc(t)
  }
  function Xc(t) {
    return t && t[jo] != null
      ? t[jo]
      : typeof t?.writable != 'boolean'
        ? null
        : bi(t)
          ? false
          : yi(t) && t.writable && !Kc(t)
  }
  function Jb(t, e) {
    return ft(t)
      ? bi(t)
        ? true
        : !(e?.readable !== false && Jc(t) || e?.writable !== false && Xc(t))
      : null
  }
  function Xb(t) {
    let e, r
    return ft(t)
      ? t.writableErrored
        ? t.writableErrored
        : (e = (r = t._writableState) === null || r === undefined
            ? undefined
            : r.errored) !== null && e !== undefined
            ? e
            : null
      : null
  }
  function Zb(t) {
    let e, r
    return ft(t)
      ? t.readableErrored
        ? t.readableErrored
        : (e = (r = t._readableState) === null || r === undefined
            ? undefined
            : r.errored) !== null && e !== undefined
            ? e
            : null
      : null
  }
  function em(t) {
    if (!ft(t))
      return null
    if (typeof t.closed == 'boolean')
      return t.closed
    let { _writableState: e, _readableState: r } = t
    return typeof e?.closed == 'boolean' || typeof r?.closed == 'boolean'
      ? e?.closed || r?.closed
      : typeof t._closed == 'boolean' && Zc(t)
        ? t._closed
        : null
  }
  function Zc(t) {
    return typeof t._closed == 'boolean' && typeof t._defaultKeepAlive == 'boolean' && typeof t._removedConnection == 'boolean' && typeof t._removedContLen == 'boolean'
  }
  function ef(t) {
    return typeof t._sent100 == 'boolean' && Zc(t)
  }
  function tm(t) {
    let e
    return typeof t._consuming == 'boolean' && typeof t._dumped == 'boolean' && ((e = t.req) === null || e === undefined
      ? undefined
      : e.upgradeOrConnect) === undefined
  }
  function rm(t) {
    if (!ft(t))
      return null
    let { _writableState: e, _readableState: r } = t; let n = e || r
    return !n && ef(t) || !!(n && n.autoDestroy && n.emitClose && n.closed === false)
  }
  function nm(t) {
    let e
    return !!(t && ((e = t[Hc]) !== null && e !== undefined
      ? e
      : t.readableDidRead || t.readableAborted))
  }
  function im(t) {
    let e, r, n, i, s, o, u, c, f, d
    return !!(t && ((e = (r = (n = (i = (s = (o = t[Vc]) !== null && o !== undefined
      ? o
      : t.readableErrored) !== null && s !== undefined
      ? s
      : t.writableErrored) !== null && i !== undefined
      ? i
      : (u = t._readableState) === null || u === undefined
          ? undefined
          : u.errorEmitted) !== null && n !== undefined
      ? n
      : (c = t._writableState) === null || c === undefined
          ? undefined
          : c.errorEmitted) !== null && r !== undefined
      ? r
      : (f = t._readableState) === null || f === undefined
          ? undefined
          : f.errored) !== null && e !== undefined
      ? e
      : !((d = t._writableState) === null || d === undefined) && d.errored))
  }
  tf.exports = {
    isDestroyed: bi,
    kIsDestroyed: Wc,
    isDisturbed: nm,
    kIsDisturbed: Hc,
    isErrored: im,
    kIsErrored: Vc,
    isReadable: Jc,
    kIsReadable: Fo,
    kIsClosedPromise: Vb,
    kControllerErrorFunction: Hb,
    kIsWritable: jo,
    isClosed: em,
    isDuplexNodeStream: zb,
    isFinished: Jb,
    isIterable: Qb,
    isReadableNodeStream: gi,
    isReadableStream: zc,
    isReadableEnded: Yb,
    isReadableFinished: Yc,
    isReadableErrored: Zb,
    isNodeStream: ft,
    isWebStream: Gb,
    isWritable: Xc,
    isWritableNodeStream: yi,
    isWritableStream: Gc,
    isWritableEnded: Kc,
    isWritableFinished: Kb,
    isWritableErrored: Xb,
    isServerRequest: tm,
    isServerResponse: ef,
    willEmitClose: rm,
    isTransformStream: Qc,
  }
})
let At = H((JP, zo) => {
  x()
  T()
  P()
  let Ht = (Et(), ge(L)); let { AbortError: ff, codes: om } = qe(); let { ERR_INVALID_ARG_TYPE: sm, ERR_STREAM_PREMATURE_CLOSE: rf } = om; let { kEmptyObject: Wo, once: Vo } = $e(); let { validateAbortSignal: am, validateFunction: um, validateObject: lm, validateBoolean: cm } = Cr(); let { Promise: fm, PromisePrototypeThen: dm, SymbolDispose: df } = Ee(); let { isClosed: hm, isReadable: nf, isReadableNodeStream: $o, isReadableStream: pm, isReadableFinished: of, isReadableErrored: sf, isWritable: af, isWritableNodeStream: uf, isWritableStream: gm, isWritableFinished: lf, isWritableErrored: cf, isNodeStream: ym, willEmitClose: bm, kIsClosedPromise: mm } = dt(); let Mr
  function _m(t) {
    return t.setHeader && typeof t.abort == 'function'
  }
  let Ho = () => {}
  function hf(t, e, r) {
    let n, i
    if (arguments.length === 2
      ? (r = e, e = Wo)
      : e == null
        ? e = Wo
        : lm(e, 'options'), um(r, 'callback'), am(e.signal, 'options.signal'), r = Vo(r), pm(t) || gm(t)) {
      return wm(t, e, r)
    }
    if (!ym(t))
      throw new sm('stream', ['ReadableStream', 'WritableStream', 'Stream'], t)
    let s = (n = e.readable) !== null && n !== undefined
      ? n
      : $o(t); let o = (i = e.writable) !== null && i !== undefined
      ? i
      : uf(t); let u = t._writableState; let c = t._readableState; let f = () => {
      t.writable || m()
    }; let d = bm(t) && $o(t) === s && uf(t) === o; let h = lf(t, false); let m = () => {
      h = true, t.destroyed && (d = false), !(d && (!t.readable || s)) && (!s || g) && r.call(t)
    }; let g = of(t, false); let I = () => {
      g = true, t.destroyed && (d = false), !(d && (!t.writable || o)) && (!o || h) && r.call(t)
    }; let S = (y) => {
      r.call(t, y)
    }; let b = hm(t); let _ = () => {
      b = true
      let y = cf(t) || sf(t)
      if (y && typeof y != 'boolean')
        return r.call(t, y)
      if (s && !g && $o(t, true) && !of(t, false))
        return r.call(t, new rf())
      if (o && !h && !lf(t, false))
        return r.call(t, new rf())
      r.call(t)
    }; let w = () => {
      b = true
      let y = cf(t) || sf(t)
      if (y && typeof y != 'boolean')
        return r.call(t, y)
      r.call(t)
    }; let R = () => {
      t.req.on('finish', m)
    }
    _m(t)
      ? (t.on('complete', m), d || t.on('abort', _), t.req
          ? R()
          : t.on('request', R))
      : o && !u && (t.on('end', f), t.on('close', f)), !d && typeof t.aborted == 'boolean' && t.on('aborted', _), t.on('end', I), t.on('finish', m), e.error !== false && t.on('error', S), t.on('close', _), b
      ? Ht.nextTick(_)
      : u != null && u.errorEmitted || c != null && c.errorEmitted
        ? d || Ht.nextTick(w)
        : (!s && (!d || nf(t)) && (h || af(t) === false) || !o && (!d || af(t)) && (g || nf(t) === false) || c && t.req && t.aborted) && Ht.nextTick(w)
    let A = () => {
      r = Ho, t.removeListener('aborted', _), t.removeListener('complete', m), t.removeListener('abort', _), t.removeListener('request', R), t.req && t.req.removeListener('finish', m), t.removeListener('end', f), t.removeListener('close', f), t.removeListener('finish', m), t.removeListener('end', I), t.removeListener('error', S), t.removeListener('close', _)
    }
    if (e.signal && !b) {
      let y = () => {
        let O = r
        A(), O.call(t, new ff(undefined, { cause: e.signal.reason }))
      }
      if (e.signal.aborted) {
        Ht.nextTick(y)
      }
      else {
        Mr = Mr || $e().addAbortListener
        let O = Mr(e.signal, y); let v = r
        r = Vo((...B) => {
          O[df](), v.apply(t, B)
        })
      }
    }
    return A
  }
  function wm(t, e, r) {
    let n = false; let i = Ho
    if (e.signal) {
      if (i = () => {
        n = true, r.call(t, new ff(undefined, { cause: e.signal.reason }))
      }, e.signal.aborted) {
        Ht.nextTick(i)
      }
      else {
        Mr = Mr || $e().addAbortListener
        let o = Mr(e.signal, i); let u = r
        r = Vo((...c) => {
          o[df](), u.apply(t, c)
        })
      }
    }
    let s = (...o) => {
      n || Ht.nextTick(() => r.apply(t, o))
    }
    return dm(t[mm].promise, s, s), Ho
  }
  function vm(t, e) {
    let r
    let n = false
    return e === null && (e = Wo), (r = e) !== null && r !== undefined && r.cleanup && (cm(e.cleanup, 'cleanup'), n = e.cleanup), new fm((i, s) => {
      let o = hf(t, e, (u) => {
        n && o(), u
          ? s(u)
          : i()
      })
    })
  }
  zo.exports = hf
  zo.exports.finished = vm
})
let fr = H((aT, vf) => {
  x()
  T()
  P()
  let ht = (Et(), ge(L)); let { aggregateTwoErrors: Sm, codes: { ERR_MULTIPLE_CALLBACK: Em }, AbortError: Am } = qe(); let { Symbol: yf } = Ee(); let { kIsDestroyed: Im, isDestroyed: xm, isFinished: Pm, isServerRequest: Tm } = dt(); let bf = yf('kDestroy'); let Go = yf('kConstruct')
  function mf(t, e, r) {
    t && (t.stack, e && !e.errored && (e.errored = t), r && !r.errored && (r.errored = t))
  }
  function Om(t, e) {
    let r = this._readableState; let n = this._writableState; let i = n || r
    return n != null && n.destroyed || r != null && r.destroyed
      ? (typeof e == 'function' && e(), this)
      : (mf(t, n, r), n && (n.destroyed = true), r && (r.destroyed = true), i.constructed
          ? pf(this, t, e)
          : this.once(bf, function (s) {
              pf(this, Sm(s, t), e)
            }), this)
  }
  function pf(t, e, r) {
    let n = false
    function i(s) {
      if (n)
        return
      n = true
      let { _readableState: o, _writableState: u } = t
      mf(s, u, o), u && (u.closed = true), o && (o.closed = true), typeof r == 'function' && r(s), s
        ? ht.nextTick(Rm, t, s)
        : ht.nextTick(_f, t)
    }
    try {
      t._destroy(e || null, i)
    }
    catch (s) {
      i(s)
    }
  }
  function Rm(t, e) {
    Qo(t, e), _f(t)
  }
  function _f(t) {
    let { _readableState: e, _writableState: r } = t
    r && (r.closeEmitted = true), e && (e.closeEmitted = true), (r != null && r.emitClose || e != null && e.emitClose) && t.emit('close')
  }
  function Qo(t, e) {
    let { _readableState: r, _writableState: n } = t
    n != null && n.errorEmitted || r != null && r.errorEmitted || (n && (n.errorEmitted = true), r && (r.errorEmitted = true), t.emit('error', e))
  }
  function km() {
    let t = this._readableState; let e = this._writableState
    t && (t.constructed = true, t.closed = false, t.closeEmitted = false, t.destroyed = false, t.errored = null, t.errorEmitted = false, t.reading = false, t.ended = t.readable === false, t.endEmitted = t.readable === false), e && (e.constructed = true, e.destroyed = false, e.closed = false, e.closeEmitted = false, e.errored = null, e.errorEmitted = false, e.finalCalled = false, e.prefinished = false, e.ended = e.writable === false, e.ending = e.writable === false, e.finished = e.writable === false)
  }
  function Ko(t, e, r) {
    let { _readableState: n, _writableState: i } = t
    if (i != null && i.destroyed || n != null && n.destroyed)
      return this
    n != null && n.autoDestroy || i != null && i.autoDestroy
      ? t.destroy(e)
      : e && (e.stack, i && !i.errored && (i.errored = e), n && !n.errored && (n.errored = e), r
        ? ht.nextTick(Qo, t, e)
        : Qo(t, e))
  }
  function Cm(t, e) {
    if (typeof t._construct != 'function')
      return
    let { _readableState: r, _writableState: n } = t
    r && (r.constructed = false), n && (n.constructed = false), t.once(Go, e), !(t.listenerCount(Go) > 1) && ht.nextTick(Mm, t)
  }
  function Mm(t) {
    let e = false
    function r(n) {
      if (e) {
        Ko(t, n ?? new Em())
        return
      }
      e = true
      let { _readableState: i, _writableState: s } = t; let o = s || i
      i && (i.constructed = true), s && (s.constructed = true), o.destroyed
        ? t.emit(bf, n)
        : n
          ? Ko(t, n, true)
          : ht.nextTick(Bm, t)
    }
    try {
      t._construct((n) => {
        ht.nextTick(r, n)
      })
    }
    catch (n) {
      ht.nextTick(r, n)
    }
  }
  function Bm(t) {
    t.emit(Go)
  }
  function gf(t) {
    return t?.setHeader && typeof t.abort == 'function'
  }
  function wf(t) {
    t.emit('close')
  }
  function Nm(t, e) {
    t.emit('error', e), ht.nextTick(wf, t)
  }
  function Lm(t, e) {
    !t || xm(t) || (!e && !Pm(t) && (e = new Am()), Tm(t)
      ? (t.socket = null, t.destroy(e))
      : gf(t)
        ? t.abort()
        : gf(t.req)
          ? t.req.abort()
          : typeof t.destroy == 'function'
            ? t.destroy(e)
            : typeof t.close == 'function'
              ? t.close()
              : e
                ? ht.nextTick(Nm, t, e)
                : ht.nextTick(wf, t), t.destroyed || (t[Im] = true))
  }
  vf.exports = {
    construct: Cm,
    destroyer: Lm,
    destroy: Om,
    undestroy: km,
    errorOrDestroy: Ko,
  }
})
let wi = H((bT, Ef) => {
  x()
  T()
  P()
  let { ArrayIsArray: qm, ObjectSetPrototypeOf: Sf } = Ee(); let { EventEmitter: mi } = (Vt(), ge(Wt))
  function _i(t) {
    mi.call(this, t)
  }
  Sf(_i.prototype, mi.prototype)
  Sf(_i, mi)
  _i.prototype.pipe = function (t, e) {
    let r = this
    function n(d) {
      t.writable && t.write(d) === false && r.pause && r.pause()
    }
    r.on('data', n)
    function i() {
      r.readable && r.resume && r.resume()
    }
    t.on('drain', i), !t._isStdio && (!e || e.end !== false) && (r.on('end', o), r.on('close', u))
    let s = false
    function o() {
      s || (s = true, t.end())
    }
    function u() {
      s || (s = true, typeof t.destroy == 'function' && t.destroy())
    }
    function c(d) {
      f(), mi.listenerCount(this, 'error') === 0 && this.emit('error', d)
    }
    Yo(r, 'error', c), Yo(t, 'error', c)
    function f() {
      r.removeListener('data', n), t.removeListener('drain', i), r.removeListener('end', o), r.removeListener('close', u), r.removeListener('error', c), t.removeListener('error', c), r.removeListener('end', f), r.removeListener('close', f), t.removeListener('close', f)
    }
    return r.on('end', f), r.on('close', f), t.on('close', f), t.emit('pipe', r), t
  }
  function Yo(t, e, r) {
    if (typeof t.prependListener == 'function')
      return t.prependListener(e, r)
    !t._events || !t._events[e]
      ? t.on(e, r)
      : qm(t._events[e])
        ? t._events[e].unshift(r)
        : t._events[e] = [r, t._events[e]]
  }
  Ef.exports = { Stream: _i, prependListener: Yo }
})
let ln = H((PT, vi) => {
  x()
  T()
  P()
  let { SymbolDispose: Dm } = Ee(); let { AbortError: Af, codes: Um } = qe(); let { isNodeStream: If, isWebStream: Fm, kControllerErrorFunction: jm } = dt(); let $m = At(); let { ERR_INVALID_ARG_TYPE: xf } = Um; let Jo; let Wm = (t, e) => {
    if (typeof t != 'object' || !('aborted' in t))
      throw new xf(e, 'AbortSignal', t)
  }
  vi.exports.addAbortSignal = function (e, r) {
    if (Wm(e, 'signal'), !If(r) && !Fm(r))
      throw new xf('stream', ['ReadableStream', 'WritableStream', 'Stream'], r)
    return vi.exports.addAbortSignalNoValidate(e, r)
  }
  vi.exports.addAbortSignalNoValidate = function (t, e) {
    if (typeof t != 'object' || !('aborted' in t))
      return e
    let r = If(e)
      ? () => {
          e.destroy(new Af(undefined, { cause: t.reason }))
        }
      : () => {
          e[jm](new Af(undefined, { cause: t.reason }))
        }
    if (t.aborted) {
      r()
    }
    else {
      Jo = Jo || $e().addAbortListener
      let n = Jo(t, r)
      $m(e, n[Dm])
    }
    return e
  }
})
let Of = H((DT, Tf) => {
  x()
  T()
  P()
  let { StringPrototypeSlice: Pf, SymbolIterator: Vm, TypedArrayPrototypeSet: Si, Uint8Array: Hm } = Ee(); let { Buffer: Xo } = (Re(), ge(Be)); let { inspect: zm } = $e()
  Tf.exports = class {
    constructor() {
      this.head = null, this.tail = null, this.length = 0
    }

    push(e) {
      let r = { data: e, next: null }
      this.length > 0
        ? this.tail.next = r
        : this.head = r, this.tail = r, ++this.length
    }

    unshift(e) {
      let r = { data: e, next: this.head }
      this.length === 0 && (this.tail = r), this.head = r, ++this.length
    }

    shift() {
      if (this.length === 0)
        return
      let e = this.head.data
      return this.length === 1
        ? this.head = this.tail = null
        : this.head = this.head.next, --this.length, e
    }

    clear() {
      this.head = this.tail = null, this.length = 0
    }

    join(e) {
      if (this.length === 0)
        return ''
      let r = this.head; let n = `${r.data}`
      for (;(r = r.next) !== null;)
        n += e + r.data
      return n
    }

    concat(e) {
      if (this.length === 0)
        return Xo.alloc(0)
      let r = Xo.allocUnsafe(e >>> 0); let n = this.head; let i = 0
      for (;n;)
        Si(r, n.data, i), i += n.data.length, n = n.next
      return r
    }

    consume(e, r) {
      let n = this.head.data
      if (e < n.length) {
        let i = n.slice(0, e)
        return this.head.data = n.slice(e), i
      }
      return e === n.length
        ? this.shift()
        : r
          ? this._getString(e)
          : this._getBuffer(e)
    }

    first() {
      return this.head.data
    }

    * [Vm]() {
      for (let e = this.head; e; e = e.next)
        yield e.data
    }

    _getString(e) {
      let r = ''; let n = this.head; let i = 0
      do {
        let s = n.data
        if (e > s.length) {
          r += s, e -= s.length
        }
        else {
          e === s.length
            ? (r += s, ++i, n.next
                ? this.head = n.next
                : this.head = this.tail = null)
            : (r += Pf(s, 0, e), this.head = n, n.data = Pf(s, e))
          break
        }
        ++i
      } while ((n = n.next) !== null)
      return this.length -= i, r
    }

    _getBuffer(e) {
      let r = Xo.allocUnsafe(e); let n = e; let i = this.head; let s = 0
      do {
        let o = i.data
        if (e > o.length) {
          Si(r, o, n - e), e -= o.length
        }
        else {
          e === o.length
            ? (Si(r, o, n - e), ++s, i.next
                ? this.head = i.next
                : this.head = this.tail = null)
            : (Si(r, new Hm(o.buffer, o.byteOffset, e), n - e), this.head = i, i.data = o.slice(e))
          break
        }
        ++s
      } while ((i = i.next) !== null)
      return this.length -= s, r
    }

    [Symbol.for('nodejs.util.inspect.custom')](e, r) {
      return zm(this, { ...r, depth: 0, customInspect: false })
    }
  }
})
let cn = H((QT, Mf) => {
  x()
  T()
  P()
  let { MathFloor: Gm, NumberIsInteger: Qm } = Ee(); let { validateInteger: Km } = Cr(); let { ERR_INVALID_ARG_VALUE: Ym } = qe().codes; let Rf = 16 * 1024; let kf = 16
  function Jm(t, e, r) {
    return t.highWaterMark ?? e
      ? t[r]
      : null
  }
  function Cf(t) {
    return t ? kf : Rf
  }
  function Xm(t, e) {
    Km(e, 'value', 0), t
      ? kf = e
      : Rf = e
  }
  function Zm(t, e, r, n) {
    let i = Jm(e, n, r)
    if (i != null) {
      if (!Qm(i) || i < 0) {
        let s = n
          ? `options.${r}`
          : 'options.highWaterMark'
        throw new Ym(s, i)
      }
      return Gm(i)
    }
    return Cf(t.objectMode)
  }
  Mf.exports = { getHighWaterMark: Zm, getDefaultHighWaterMark: Cf, setDefaultHighWaterMark: Xm }
})
let Lf = H((Zo, Nf) => {
  x()
  T()
  P()
  let Ei = (Re(), ge(Be)); let pt = Ei.Buffer
  function Bf(t, e) {
    for (let r in t)
      e[r] = t[r]
  }
  pt.from && pt.alloc && pt.allocUnsafe && pt.allocUnsafeSlow
    ? Nf.exports = Ei
    : (Bf(Ei, Zo), Zo.Buffer = dr)
  function dr(t, e, r) {
    return pt(t, e, r)
  }
  dr.prototype = Object.create(pt.prototype)
  Bf(pt, dr)
  dr.from = function (t, e, r) {
    if (typeof t == 'number')
      throw new TypeError('Argument must not be a number')
    return pt(t, e, r)
  }
  dr.alloc = function (t, e, r) {
    if (typeof t != 'number')
      throw new TypeError('Argument must be a number')
    let n = pt(t)
    return e !== undefined
      ? typeof r == 'string'
        ? n.fill(e, r)
        : n.fill(e)
      : n.fill(0), n
  }
  dr.allocUnsafe = function (t) {
    if (typeof t != 'number')
      throw new TypeError('Argument must be a number')
    return pt(t)
  }
  dr.allocUnsafeSlow = function (t) {
    if (typeof t != 'number')
      throw new TypeError('Argument must be a number')
    return Ei.SlowBuffer(t)
  }
})
let Uf = H((Df) => {
  x()
  T()
  P()
  let ts = Lf().Buffer; let qf = ts.isEncoding || function (t) {
    switch (t = `${t}`, t && t.toLowerCase()) {
      case 'hex':
      case 'utf8':
      case 'utf-8':
      case 'ascii':
      case 'binary':
      case 'base64':
      case 'ucs2':
      case 'ucs-2':
      case 'utf16le':
      case 'utf-16le':
      case 'raw':
        return true
      default:
        return false
    }
  }
  function e_(t) {
    if (!t)
      return 'utf8'
    for (var e; ;) {
      switch (t) {
        case 'utf8':
        case 'utf-8':
          return 'utf8'
        case 'ucs2':
        case 'ucs-2':
        case 'utf16le':
        case 'utf-16le':
          return 'utf16le'
        case 'latin1':
        case 'binary':
          return 'latin1'
        case 'base64':
        case 'ascii':
        case 'hex':
          return t
        default:
          if (e)
            return
          t = (`${t}`).toLowerCase(), e = true
      }
    }
  }
  function t_(t) {
    let e = e_(t)
    if (typeof e != 'string' && (ts.isEncoding === qf || !qf(t)))
      throw new Error(`Unknown encoding: ${t}`)
    return e || t
  }
  Df.StringDecoder = fn
  function fn(t) {
    this.encoding = t_(t)
    let e
    switch (this.encoding) {
      case 'utf16le':
        this.text = a_, this.end = u_, e = 4
        break
      case 'utf8':
        this.fillLast = i_, e = 4
        break
      case 'base64':
        this.text = l_, this.end = c_, e = 3
        break
      default:
        this.write = f_, this.end = d_
        return
    }
    this.lastNeed = 0, this.lastTotal = 0, this.lastChar = ts.allocUnsafe(e)
  }
  fn.prototype.write = function (t) {
    if (t.length === 0)
      return ''
    let e, r
    if (this.lastNeed) {
      if (e = this.fillLast(t), e === undefined)
        return ''
      r = this.lastNeed, this.lastNeed = 0
    }
    else {
      r = 0
    }
    return r < t.length
      ? e
        ? e + this.text(t, r)
        : this.text(t, r)
      : e || ''
  }
  fn.prototype.end = s_
  fn.prototype.text = o_
  fn.prototype.fillLast = function (t) {
    if (this.lastNeed <= t.length)
      return t.copy(this.lastChar, this.lastTotal - this.lastNeed, 0, this.lastNeed), this.lastChar.toString(this.encoding, 0, this.lastTotal)
    t.copy(this.lastChar, this.lastTotal - this.lastNeed, 0, t.length), this.lastNeed -= t.length
  }
  function es(t) {
    return t <= 127
      ? 0
      : t >> 5 === 6
        ? 2
        : t >> 4 === 14
          ? 3
          : t >> 3 === 30
            ? 4
            : t >> 6 === 2
              ? -1
              : -2
  }
  function r_(t, e, r) {
    let n = e.length - 1
    if (n < r)
      return 0
    let i = es(e[n])
    return i >= 0
      ? (i > 0 && (t.lastNeed = i - 1), i)
      : --n < r || i === -2
          ? 0
          : (i = es(e[n]), i >= 0
              ? (i > 0 && (t.lastNeed = i - 2), i)
              : --n < r || i === -2
                  ? 0
                  : (i = es(e[n]), i >= 0
                      ? (i > 0 && (i === 2
                          ? i = 0
                          : t.lastNeed = i - 3), i)
                      : 0))
  }
  function n_(t, e, r) {
    if ((e[0] & 192) !== 128)
      return t.lastNeed = 0, '�'
    if (t.lastNeed > 1 && e.length > 1) {
      if ((e[1] & 192) !== 128)
        return t.lastNeed = 1, '�'
      if (t.lastNeed > 2 && e.length > 2 && (e[2] & 192) !== 128)
        return t.lastNeed = 2, '�'
    }
  }
  function i_(t) {
    let e = this.lastTotal - this.lastNeed; let r = n_(this, t, e)
    if (r !== undefined)
      return r
    if (this.lastNeed <= t.length)
      return t.copy(this.lastChar, e, 0, this.lastNeed), this.lastChar.toString(this.encoding, 0, this.lastTotal)
    t.copy(this.lastChar, e, 0, t.length), this.lastNeed -= t.length
  }
  function o_(t, e) {
    let r = r_(this, t, e)
    if (!this.lastNeed)
      return t.toString('utf8', e)
    this.lastTotal = r
    let n = t.length - (r - this.lastNeed)
    return t.copy(this.lastChar, 0, n), t.toString('utf8', e, n)
  }
  function s_(t) {
    let e = t && t.length
      ? this.write(t)
      : ''
    return this.lastNeed
      ? `${e}�`
      : e
  }
  function a_(t, e) {
    if ((t.length - e) % 2 === 0) {
      let r = t.toString('utf16le', e)
      if (r) {
        let n = r.charCodeAt(r.length - 1)
        if (n >= 55296 && n <= 56319)
          return this.lastNeed = 2, this.lastTotal = 4, this.lastChar[0] = t[t.length - 2], this.lastChar[1] = t[t.length - 1], r.slice(0, -1)
      }
      return r
    }
    return this.lastNeed = 1, this.lastTotal = 2, this.lastChar[0] = t[t.length - 1], t.toString('utf16le', e, t.length - 1)
  }
  function u_(t) {
    let e = t && t.length
      ? this.write(t)
      : ''
    if (this.lastNeed) {
      let r = this.lastTotal - this.lastNeed
      return e + this.lastChar.toString('utf16le', 0, r)
    }
    return e
  }
  function l_(t, e) {
    let r = (t.length - e) % 3
    return r === 0
      ? t.toString('base64', e)
      : (this.lastNeed = 3 - r, this.lastTotal = 3, r === 1
          ? this.lastChar[0] = t[t.length - 1]
          : (this.lastChar[0] = t[t.length - 2], this.lastChar[1] = t[t.length - 1]), t.toString('base64', e, t.length - r))
  }
  function c_(t) {
    let e = t && t.length
      ? this.write(t)
      : ''
    return this.lastNeed
      ? e + this.lastChar.toString('base64', 0, 3 - this.lastNeed)
      : e
  }
  function f_(t) {
    return t.toString(this.encoding)
  }
  function d_(t) {
    return t && t.length
      ? this.write(t)
      : ''
  }
})
let rs = H((EO, Wf) => {
  x()
  T()
  P()
  let Ff = (Et(), ge(L)); let { PromisePrototypeThen: h_, SymbolAsyncIterator: jf, SymbolIterator: $f } = Ee(); let { Buffer: p_ } = (Re(), ge(Be)); let { ERR_INVALID_ARG_TYPE: g_, ERR_STREAM_NULL_VALUES: y_ } = qe().codes
  function b_(t, e, r) {
    let n
    if (typeof e == 'string' || e instanceof p_) {
      return new t({
        objectMode: true,
        ...r,
        read() {
          this.push(e), this.push(null)
        },
      })
    }
    let i
    if (e && e[jf])
      i = true, n = e[jf]()
    else if (e && e[$f])
      i = false, n = e[$f]()
    else
      throw new g_('iterable', ['Iterable'], e)
    let s = new t({ objectMode: true, highWaterMark: 1, ...r }); let o = false
    s._read = function () {
      o || (o = true, c())
    }, s._destroy = function (f, d) {
      h_(u(f), () => Ff.nextTick(d, f), h => Ff.nextTick(d, h || f))
    }
    async function u(f) {
      let d = f != null; let h = typeof n.throw == 'function'
      if (d && h) {
        let { value: m, done: g } = await n.throw(f)
        if (await m, g)
          return
      }
      if (typeof n.return == 'function') {
        let { value: m } = await n.return()
        await m
      }
    }
    async function c() {
      for (;;) {
        try {
          let { value: f, done: d } = i
            ? await n.next()
            : n.next()
          if (d) {
            s.push(null)
          }
          else {
            let h = f && typeof f.then == 'function'
              ? await f
              : f
            if (h === null)
              throw o = false, new y_()
            if (s.push(h))
              continue
            o = false
          }
        }
        catch (f) {
          s.destroy(f)
        }
        break
      }
    }
    return s
  }
  Wf.exports = b_
})
let hn = H((MO, ad) => {
  x()
  T()
  P()
  let ot = (Et(), ge(L)); let { ArrayPrototypeIndexOf: m_, NumberIsInteger: __, NumberIsNaN: w_, NumberParseInt: v_, ObjectDefineProperties: cs, ObjectKeys: S_, ObjectSetPrototypeOf: zf, Promise: Gf, SafeSet: E_, SymbolAsyncDispose: A_, SymbolAsyncIterator: I_, Symbol: x_ } = Ee()
  ad.exports = le
  le.ReadableState = Pi
  let { EventEmitter: P_ } = (Vt(), ge(Wt)); let { Stream: zt, prependListener: T_ } = wi(); let { Buffer: ns } = (Re(), ge(Be)); let { addAbortSignal: O_ } = ln(); let Qf = At(); var he = $e().debuglog('stream', (t) => {
    he = t
  }); let R_ = Of(); let Lr = fr(); let { getHighWaterMark: k_, getDefaultHighWaterMark: C_ } = cn(); let { aggregateTwoErrors: Vf, codes: { ERR_INVALID_ARG_TYPE: M_, ERR_METHOD_NOT_IMPLEMENTED: B_, ERR_OUT_OF_RANGE: N_, ERR_STREAM_PUSH_AFTER_EOF: L_, ERR_STREAM_UNSHIFT_AFTER_END_EVENT: q_ }, AbortError: D_ } = qe(); let { validateObject: U_ } = Cr(); let hr = x_('kPaused'); let { StringDecoder: Kf } = Uf(); let F_ = rs()
  zf(le.prototype, zt.prototype)
  zf(le, zt)
  let is = () => {}; let { errorOrDestroy: Br } = Lr; let Nr = 1; let j_ = 2; let Yf = 4; let dn = 8; let Jf = 16; let Ai = 32; let Ii = 64; let Xf = 128; let $_ = 256; let W_ = 512; let V_ = 1024; let us = 2048; let ls = 4096; let H_ = 8192; let z_ = 16384; let G_ = 32768; let Zf = 65536; let Q_ = 1 << 17; let K_ = 1 << 18
  function ke(t) {
    return {
      enumerable: false,
      get() {
        return (this.state & t) !== 0
      },
      set(e) {
        e
          ? this.state |= t
          : this.state &= ~t
      },
    }
  }
  cs(Pi.prototype, {
    objectMode: ke(Nr),
    ended: ke(j_),
    endEmitted: ke(Yf),
    reading: ke(dn),
    constructed: ke(Jf),
    sync: ke(Ai),
    needReadable: ke(Ii),
    emittedReadable: ke(Xf),
    readableListening: ke($_),
    resumeScheduled: ke(W_),
    errorEmitted: ke(V_),
    emitClose: ke(us),
    autoDestroy: ke(ls),
    destroyed: ke(H_),
    closed: ke(z_),
    closeEmitted: ke(G_),
    multiAwaitDrain: ke(Zf),
    readingMore: ke(Q_),
    dataEmitted: ke(K_),
  })
  function Pi(t, e, r) {
    typeof r != 'boolean' && (r = e instanceof gt()), this.state = us | ls | Jf | Ai, t && t.objectMode && (this.state |= Nr), r && t && t.readableObjectMode && (this.state |= Nr), this.highWaterMark = t
      ? k_(this, t, 'readableHighWaterMark', r)
      : C_(false), this.buffer = new R_(), this.length = 0, this.pipes = [], this.flowing = null, this[hr] = null, t && t.emitClose === false && (this.state &= ~us), t && t.autoDestroy === false && (this.state &= ~ls), this.errored = null, this.defaultEncoding = t && t.defaultEncoding || 'utf8', this.awaitDrainWriters = null, this.decoder = null, this.encoding = null, t && t.encoding && (this.decoder = new Kf(t.encoding), this.encoding = t.encoding)
  }
  function le(t) {
    if (!(this instanceof le))
      return new le(t)
    let e = this instanceof gt()
    this._readableState = new Pi(t, this, e), t && (typeof t.read == 'function' && (this._read = t.read), typeof t.destroy == 'function' && (this._destroy = t.destroy), typeof t.construct == 'function' && (this._construct = t.construct), t.signal && !e && O_(t.signal, this)), zt.call(this, t), Lr.construct(this, () => {
      this._readableState.needReadable && xi(this, this._readableState)
    })
  }
  le.prototype.destroy = Lr.destroy
  le.prototype._undestroy = Lr.undestroy
  le.prototype._destroy = function (t, e) {
    e(t)
  }
  le.prototype[P_.captureRejectionSymbol] = function (t) {
    this.destroy(t)
  }
  le.prototype[A_] = function () {
    let t
    return this.destroyed || (t = this.readableEnded
      ? null
      : new D_(), this.destroy(t)), new Gf((e, r) => Qf(this, n => n && n !== t
      ? r(n)
      : e(null)))
  }
  le.prototype.push = function (t, e) {
    return ed(this, t, e, false)
  }
  le.prototype.unshift = function (t, e) {
    return ed(this, t, e, true)
  }
  function ed(t, e, r, n) {
    he('readableAddChunk', e)
    let i = t._readableState; let s
    if ((i.state & Nr) === 0 && (typeof e == 'string'
      ? (r = r || i.defaultEncoding, i.encoding !== r && (n && i.encoding
          ? e = ns.from(e, r).toString(i.encoding)
          : (e = ns.from(e, r), r = '')))
      : e instanceof ns
        ? r = ''
        : zt._isUint8Array(e)
          ? (e = zt._uint8ArrayToBuffer(e), r = '')
          : e != null && (s = new M_('chunk', ['string', 'Buffer', 'Uint8Array'], e))), s) {
      Br(t, s)
    }
    else if (e === null) {
      i.state &= ~dn, X_(t, i)
    }
    else if ((i.state & Nr) !== 0 || e && e.length > 0) {
      if (n) {
        if ((i.state & Yf) !== 0) {
          Br(t, new q_())
        }
        else {
          if (i.destroyed || i.errored)
            return false
          os(t, i, e, true)
        }
      }
      else if (i.ended) {
        Br(t, new L_())
      }
      else {
        if (i.destroyed || i.errored)
          return false
        i.state &= ~dn, i.decoder && !r
          ? (e = i.decoder.write(e), i.objectMode || e.length !== 0
              ? os(t, i, e, false)
              : xi(t, i))
          : os(t, i, e, false)
      }
    }
    else {
      n || (i.state &= ~dn, xi(t, i))
    }
    return !i.ended && (i.length < i.highWaterMark || i.length === 0)
  }
  function os(t, e, r, n) {
    e.flowing && e.length === 0 && !e.sync && t.listenerCount('data') > 0
      ? ((e.state & Zf) !== 0
          ? e.awaitDrainWriters.clear()
          : e.awaitDrainWriters = null, e.dataEmitted = true, t.emit('data', r))
      : (e.length += e.objectMode ? 1 : r.length, n
          ? e.buffer.unshift(r)
          : e.buffer.push(r), (e.state & Ii) !== 0 && Ti(t)), xi(t, e)
  }
  le.prototype.isPaused = function () {
    let t = this._readableState
    return t[hr] === true || t.flowing === false
  }
  le.prototype.setEncoding = function (t) {
    let e = new Kf(t)
    this._readableState.decoder = e, this._readableState.encoding = this._readableState.decoder.encoding
    let r = this._readableState.buffer; let n = ''
    for (let i of r)
      n += e.write(i)
    return r.clear(), n !== '' && r.push(n), this._readableState.length = n.length, this
  }
  let Y_ = 1073741824
  function J_(t) {
    if (t > Y_)
      throw new N_('size', '<= 1GiB', t)
    return t--, t |= t >>> 1, t |= t >>> 2, t |= t >>> 4, t |= t >>> 8, t |= t >>> 16, t++, t
  }
  function Hf(t, e) {
    return t <= 0 || e.length === 0 && e.ended
      ? 0
      : (e.state & Nr) !== 0
          ? 1
          : w_(t)
            ? e.flowing && e.length
              ? e.buffer.first().length
              : e.length
            : t <= e.length
              ? t
              : e.ended ? e.length : 0
  }
  le.prototype.read = function (t) {
    he('read', t), t === undefined
      ? t = NaN
      : __(t) || (t = v_(t, 10))
    let e = this._readableState; let r = t
    if (t > e.highWaterMark && (e.highWaterMark = J_(t)), t !== 0 && (e.state &= ~Xf), t === 0 && e.needReadable && ((e.highWaterMark !== 0
      ? e.length >= e.highWaterMark
      : e.length > 0) || e.ended)) {
      return he('read: emitReadable', e.length, e.ended), e.length === 0 && e.ended
        ? ss(this)
        : Ti(this), null
    }
    if (t = Hf(t, e), t === 0 && e.ended)
      return e.length === 0 && ss(this), null
    let n = (e.state & Ii) !== 0
    if (he('need readable', n), (e.length === 0 || e.length - t < e.highWaterMark) && (n = true, he('length less than watermark', n)), e.ended || e.reading || e.destroyed || e.errored || !e.constructed) {
      n = false, he('reading, ended or constructing', n)
    }
    else if (n) {
      he('do read'), e.state |= dn | Ai, e.length === 0 && (e.state |= Ii)
      try {
        this._read(e.highWaterMark)
      }
      catch (s) {
        Br(this, s)
      }
      e.state &= ~Ai, e.reading || (t = Hf(r, e))
    }
    let i
    return t > 0
      ? i = od(t, e)
      : i = null, i === null
      ? (e.needReadable = e.length <= e.highWaterMark, t = 0)
      : (e.length -= t, e.multiAwaitDrain
          ? e.awaitDrainWriters.clear()
          : e.awaitDrainWriters = null), e.length === 0 && (e.ended || (e.needReadable = true), r !== t && e.ended && ss(this)), i !== null && !e.errorEmitted && !e.closeEmitted && (e.dataEmitted = true, this.emit('data', i)), i
  }
  function X_(t, e) {
    if (he('onEofChunk'), !e.ended) {
      if (e.decoder) {
        let r = e.decoder.end()
        r && r.length && (e.buffer.push(r), e.length += e.objectMode ? 1 : r.length)
      }
      e.ended = true, e.sync
        ? Ti(t)
        : (e.needReadable = false, e.emittedReadable = true, td(t))
    }
  }
  function Ti(t) {
    let e = t._readableState
    he('emitReadable', e.needReadable, e.emittedReadable), e.needReadable = false, e.emittedReadable || (he('emitReadable', e.flowing), e.emittedReadable = true, ot.nextTick(td, t))
  }
  function td(t) {
    let e = t._readableState
    he('emitReadable_', e.destroyed, e.length, e.ended), !e.destroyed && !e.errored && (e.length || e.ended) && (t.emit('readable'), e.emittedReadable = false), e.needReadable = !e.flowing && !e.ended && e.length <= e.highWaterMark, nd(t)
  }
  function xi(t, e) {
    !e.readingMore && e.constructed && (e.readingMore = true, ot.nextTick(Z_, t, e))
  }
  function Z_(t, e) {
    for (;!e.reading && !e.ended && (e.length < e.highWaterMark || e.flowing && e.length === 0);) {
      let r = e.length
      if (he('maybeReadMore read 0'), t.read(0), r === e.length)
        break
    }
    e.readingMore = false
  }
  le.prototype._read = function (t) {
    throw new B_('_read()')
  }
  le.prototype.pipe = function (t, e) {
    let r = this; let n = this._readableState
    n.pipes.length === 1 && (n.multiAwaitDrain || (n.multiAwaitDrain = true, n.awaitDrainWriters = new E_(n.awaitDrainWriters
      ? [n.awaitDrainWriters]
      : []))), n.pipes.push(t), he('pipe count=%d opts=%j', n.pipes.length, e)
    let s = (!e || e.end !== false) && t !== ot.stdout && t !== ot.stderr
      ? u
      : b
    n.endEmitted
      ? ot.nextTick(s)
      : r.once('end', s), t.on('unpipe', o)
    function o(_, w) {
      he('onunpipe'), _ === r && w && w.hasUnpiped === false && (w.hasUnpiped = true, d())
    }
    function u() {
      he('onend'), t.end()
    }
    let c; let f = false
    function d() {
      he('cleanup'), t.removeListener('close', I), t.removeListener('finish', S), c && t.removeListener('drain', c), t.removeListener('error', g), t.removeListener('unpipe', o), r.removeListener('end', u), r.removeListener('end', b), r.removeListener('data', m), f = true, c && n.awaitDrainWriters && (!t._writableState || t._writableState.needDrain) && c()
    }
    function h() {
      f || (n.pipes.length === 1 && n.pipes[0] === t
        ? (he('false write response, pause', 0), n.awaitDrainWriters = t, n.multiAwaitDrain = false)
        : n.pipes.length > 1 && n.pipes.includes(t) && (he('false write response, pause', n.awaitDrainWriters.size), n.awaitDrainWriters.add(t)), r.pause()), c || (c = ew(r, t), t.on('drain', c))
    }
    r.on('data', m)
    function m(_) {
      he('ondata')
      let w = t.write(_)
      he('dest.write', w), w === false && h()
    }
    function g(_) {
      if (he('onerror', _), b(), t.removeListener('error', g), t.listenerCount('error') === 0) {
        let w = t._writableState || t._readableState
        w && !w.errorEmitted
          ? Br(t, _)
          : t.emit('error', _)
      }
    }
    T_(t, 'error', g)
    function I() {
      t.removeListener('finish', S), b()
    }
    t.once('close', I)
    function S() {
      he('onfinish'), t.removeListener('close', I), b()
    }
    t.once('finish', S)
    function b() {
      he('unpipe'), r.unpipe(t)
    }
    return t.emit('pipe', r), t.writableNeedDrain === true
      ? h()
      : n.flowing || (he('pipe resume'), r.resume()), t
  }
  function ew(t, e) {
    return function () {
      let n = t._readableState
      n.awaitDrainWriters === e
        ? (he('pipeOnDrain', 1), n.awaitDrainWriters = null)
        : n.multiAwaitDrain && (he('pipeOnDrain', n.awaitDrainWriters.size), n.awaitDrainWriters.delete(e)), (!n.awaitDrainWriters || n.awaitDrainWriters.size === 0) && t.listenerCount('data') && t.resume()
    }
  }
  le.prototype.unpipe = function (t) {
    let e = this._readableState; let r = { hasUnpiped: false }
    if (e.pipes.length === 0)
      return this
    if (!t) {
      let i = e.pipes
      e.pipes = [], this.pause()
      for (let s = 0; s < i.length; s++)
        i[s].emit('unpipe', this, { hasUnpiped: false })
      return this
    }
    let n = m_(e.pipes, t)
    return n === -1
      ? this
      : (e.pipes.splice(n, 1), e.pipes.length === 0 && this.pause(), t.emit('unpipe', this, r), this)
  }
  le.prototype.on = function (t, e) {
    let r = zt.prototype.on.call(this, t, e); let n = this._readableState
    return t === 'data'
      ? (n.readableListening = this.listenerCount('readable') > 0, n.flowing !== false && this.resume())
      : t === 'readable' && !n.endEmitted && !n.readableListening && (n.readableListening = n.needReadable = true, n.flowing = false, n.emittedReadable = false, he('on readable', n.length, n.reading), n.length
        ? Ti(this)
        : n.reading || ot.nextTick(tw, this)), r
  }
  le.prototype.addListener = le.prototype.on
  le.prototype.removeListener = function (t, e) {
    let r = zt.prototype.removeListener.call(this, t, e)
    return t === 'readable' && ot.nextTick(rd, this), r
  }
  le.prototype.off = le.prototype.removeListener
  le.prototype.removeAllListeners = function (t) {
    let e = zt.prototype.removeAllListeners.apply(this, arguments)
    return (t === 'readable' || t === undefined) && ot.nextTick(rd, this), e
  }
  function rd(t) {
    let e = t._readableState
    e.readableListening = t.listenerCount('readable') > 0, e.resumeScheduled && e[hr] === false
      ? e.flowing = true
      : t.listenerCount('data') > 0
        ? t.resume()
        : e.readableListening || (e.flowing = null)
  }
  function tw(t) {
    he('readable nexttick read 0'), t.read(0)
  }
  le.prototype.resume = function () {
    let t = this._readableState
    return t.flowing || (he('resume'), t.flowing = !t.readableListening, rw(this, t)), t[hr] = false, this
  }
  function rw(t, e) {
    e.resumeScheduled || (e.resumeScheduled = true, ot.nextTick(nw, t, e))
  }
  function nw(t, e) {
    he('resume', e.reading), e.reading || t.read(0), e.resumeScheduled = false, t.emit('resume'), nd(t), e.flowing && !e.reading && t.read(0)
  }
  le.prototype.pause = function () {
    return he('call pause flowing=%j', this._readableState.flowing), this._readableState.flowing !== false && (he('pause'), this._readableState.flowing = false, this.emit('pause')), this._readableState[hr] = true, this
  }
  function nd(t) {
    let e = t._readableState
    for (he('flow', e.flowing); e.flowing && t.read() !== null;)
      ;
  }
  le.prototype.wrap = function (t) {
    let e = false
    t.on('data', (n) => {
      !this.push(n) && t.pause && (e = true, t.pause())
    }), t.on('end', () => {
      this.push(null)
    }), t.on('error', (n) => {
      Br(this, n)
    }), t.on('close', () => {
      this.destroy()
    }), t.on('destroy', () => {
      this.destroy()
    }), this._read = () => {
      e && t.resume && (e = false, t.resume())
    }
    let r = S_(t)
    for (let n = 1; n < r.length; n++) {
      let i = r[n]
      this[i] === undefined && typeof t[i] == 'function' && (this[i] = t[i].bind(t))
    }
    return this
  }
  le.prototype[I_] = function () {
    return id(this)
  }
  le.prototype.iterator = function (t) {
    return t !== undefined && U_(t, 'options'), id(this, t)
  }
  function id(t, e) {
    typeof t.read != 'function' && (t = le.wrap(t, { objectMode: true }))
    let r = iw(t, e)
    return r.stream = t, r
  }
  async function* iw(t, e) {
    let r = is
    function n(o) {
      this === t
        ? (r(), r = is)
        : r = o
    }
    t.on('readable', n)
    let i; let s = Qf(t, { writable: false }, (o) => {
      i = o
        ? Vf(i, o)
        : null, r(), r = is
    })
    try {
      for (;;) {
        let o = t.destroyed
          ? null
          : t.read()
        if (o !== null) {
          yield o
        }
        else {
          if (i)
            throw i
          if (i === null)
            return
          await new Gf(n)
        }
      }
    }
    catch (o) {
      throw i = Vf(i, o), i
    }
    finally {
      (i || e?.destroyOnReturn !== false) && (i === undefined || t._readableState.autoDestroy)
        ? Lr.destroyer(t, null)
        : (t.off('readable', n), s())
    }
  }
  cs(le.prototype, {
    readable: {
      __proto__: null,
      get() {
        let t = this._readableState
        return !!t && t.readable !== false && !t.destroyed && !t.errorEmitted && !t.endEmitted
      },
      set(t) {
        this._readableState && (this._readableState.readable = !!t)
      },
    },
    readableDidRead: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState.dataEmitted
      },
    },
    readableAborted: {
      __proto__: null,
      enumerable: false,
      get() {
        return !!(this._readableState.readable !== false && (this._readableState.destroyed || this._readableState.errored) && !this._readableState.endEmitted)
      },
    },
    readableHighWaterMark: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState.highWaterMark
      },
    },
    readableBuffer: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState && this._readableState.buffer
      },
    },
    readableFlowing: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState.flowing
      },
      set(t) {
        this._readableState && (this._readableState.flowing = t)
      },
    },
    readableLength: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState.length
      },
    },
    readableObjectMode: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState ? this._readableState.objectMode : false
      },
    },
    readableEncoding: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState ? this._readableState.encoding : null
      },
    },
    errored: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState ? this._readableState.errored : null
      },
    },
    closed: {
      __proto__: null,
      get() {
        return this._readableState ? this._readableState.closed : false
      },
    },
    destroyed: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState ? this._readableState.destroyed : false
      },
      set(t) {
        this._readableState && (this._readableState.destroyed = t)
      },
    },
    readableEnded: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._readableState ? this._readableState.endEmitted : false
      },
    },
  })
  cs(Pi.prototype, {
    pipesCount: {
      __proto__: null,
      get() {
        return this.pipes.length
      },
    },
    paused: {
      __proto__: null,
      get() {
        return this[hr] !== false
      },
      set(t) {
        this[hr] = !!t
      },
    },
  })
  le._fromList = od
  function od(t, e) {
    if (e.length === 0)
      return null
    let r
    return e.objectMode
      ? r = e.buffer.shift()
      : !t || t >= e.length
          ? (e.decoder
              ? r = e.buffer.join('')
              : e.buffer.length === 1
                ? r = e.buffer.first()
                : r = e.buffer.concat(e.length), e.buffer.clear())
          : r = e.buffer.consume(t, e.decoder), r
  }
  function ss(t) {
    let e = t._readableState
    he('endReadable', e.endEmitted), e.endEmitted || (e.ended = true, ot.nextTick(ow, e, t))
  }
  function ow(t, e) {
    if (he('endReadableNT', t.endEmitted, t.length), !t.errored && !t.closeEmitted && !t.endEmitted && t.length === 0) {
      if (t.endEmitted = true, e.emit('end'), e.writable && e.allowHalfOpen === false) {
        ot.nextTick(sw, e)
      }
      else if (t.autoDestroy) {
        let r = e._writableState;
        (!r || r.autoDestroy && (r.finished || r.writable === false)) && e.destroy()
      }
    }
  }
  function sw(t) {
    t.writable && !t.writableEnded && !t.destroyed && t.end()
  }
  le.from = function (t, e) {
    return F_(le, t, e)
  }
  let as
  function sd() {
    return as === undefined && (as = {}), as
  }
  le.fromWeb = function (t, e) {
    return sd().newStreamReadableFromReadableStream(t, e)
  }
  le.toWeb = function (t, e) {
    return sd().newReadableStreamFromStreamReadable(t, e)
  }
  le.wrap = function (t, e) {
    let r, n
    return new le({
      objectMode: (r = (n = t.readableObjectMode) !== null && n !== undefined
        ? n
        : t.objectMode) !== null && r !== undefined
        ? r
        : true,
      ...e,
      destroy(i, s) {
        Lr.destroyer(t, i), s(i)
      },
    }).wrap(t)
  }
})
let Mi = H((WO, _d) => {
  x()
  T()
  P()
  let pr = (Et(), ge(L)); let { ArrayPrototypeSlice: cd, Error: aw, FunctionPrototypeSymbolHasInstance: fd, ObjectDefineProperty: dd, ObjectDefineProperties: uw, ObjectSetPrototypeOf: hd, StringPrototypeToLowerCase: lw, Symbol: cw, SymbolHasInstance: fw } = Ee()
  _d.exports = Ie
  Ie.WritableState = yn
  let { EventEmitter: dw } = (Vt(), ge(Wt)); let pn = wi().Stream; let { Buffer: Oi } = (Re(), ge(Be)); let Ci = fr(); let { addAbortSignal: hw } = ln(); let { getHighWaterMark: pw, getDefaultHighWaterMark: gw } = cn(); let { ERR_INVALID_ARG_TYPE: yw, ERR_METHOD_NOT_IMPLEMENTED: bw, ERR_MULTIPLE_CALLBACK: pd, ERR_STREAM_CANNOT_PIPE: mw, ERR_STREAM_DESTROYED: gn, ERR_STREAM_ALREADY_FINISHED: _w, ERR_STREAM_NULL_VALUES: ww, ERR_STREAM_WRITE_AFTER_END: vw, ERR_UNKNOWN_ENCODING: gd } = qe().codes; let { errorOrDestroy: qr } = Ci
  hd(Ie.prototype, pn.prototype)
  hd(Ie, pn)
  function hs() {}
  let Dr = cw('kOnFinished')
  function yn(t, e, r) {
    typeof r != 'boolean' && (r = e instanceof gt()), this.objectMode = !!(t && t.objectMode), r && (this.objectMode = this.objectMode || !!(t && t.writableObjectMode)), this.highWaterMark = t
      ? pw(this, t, 'writableHighWaterMark', r)
      : gw(false), this.finalCalled = false, this.needDrain = false, this.ending = false, this.ended = false, this.finished = false, this.destroyed = false
    let n = !!(t && t.decodeStrings === false)
    this.decodeStrings = !n, this.defaultEncoding = t && t.defaultEncoding || 'utf8', this.length = 0, this.writing = false, this.corked = 0, this.sync = true, this.bufferProcessing = false, this.onwrite = Ew.bind(undefined, e), this.writecb = null, this.writelen = 0, this.afterWriteTickInfo = null, ki(this), this.pendingcb = 0, this.constructed = true, this.prefinished = false, this.errorEmitted = false, this.emitClose = !t || t.emitClose !== false, this.autoDestroy = !t || t.autoDestroy !== false, this.errored = null, this.closed = false, this.closeEmitted = false, this[Dr] = []
  }
  function ki(t) {
    t.buffered = [], t.bufferedIndex = 0, t.allBuffers = true, t.allNoop = true
  }
  yn.prototype.getBuffer = function () {
    return cd(this.buffered, this.bufferedIndex)
  }
  dd(yn.prototype, 'bufferedRequestCount', {
    __proto__: null,
    get() {
      return this.buffered.length - this.bufferedIndex
    },
  })
  function Ie(t) {
    let e = this instanceof gt()
    if (!e && !fd(Ie, this))
      return new Ie(t)
    this._writableState = new yn(t, this, e), t && (typeof t.write == 'function' && (this._write = t.write), typeof t.writev == 'function' && (this._writev = t.writev), typeof t.destroy == 'function' && (this._destroy = t.destroy), typeof t.final == 'function' && (this._final = t.final), typeof t.construct == 'function' && (this._construct = t.construct), t.signal && hw(t.signal, this)), pn.call(this, t), Ci.construct(this, () => {
      let r = this._writableState
      r.writing || gs(this, r), ys(this, r)
    })
  }
  dd(Ie, fw, {
    __proto__: null,
    value(t) {
      return fd(this, t)
        ? true
        : this !== Ie
          ? false
          : t && t._writableState instanceof yn
    },
  })
  Ie.prototype.pipe = function () {
    qr(this, new mw())
  }
  function yd(t, e, r, n) {
    let i = t._writableState
    if (typeof r == 'function') {
      n = r, r = i.defaultEncoding
    }
    else {
      if (!r)
        r = i.defaultEncoding
      else if (r !== 'buffer' && !Oi.isEncoding(r))
        throw new gd(r)
      typeof n != 'function' && (n = hs)
    }
    if (e === null)
      throw new ww()
    if (!i.objectMode) {
      if (typeof e == 'string')
        i.decodeStrings !== false && (e = Oi.from(e, r), r = 'buffer')
      else if (e instanceof Oi)
        r = 'buffer'
      else if (pn._isUint8Array(e))
        e = pn._uint8ArrayToBuffer(e), r = 'buffer'
      else
        throw new yw('chunk', ['string', 'Buffer', 'Uint8Array'], e)
    }
    let s
    return i.ending
      ? s = new vw()
      : i.destroyed && (s = new gn('write')), s
      ? (pr.nextTick(n, s), qr(t, s, true), s)
      : (i.pendingcb++, Sw(t, i, e, r, n))
  }
  Ie.prototype.write = function (t, e, r) {
    return yd(this, t, e, r) === true
  }
  Ie.prototype.cork = function () {
    this._writableState.corked++
  }
  Ie.prototype.uncork = function () {
    let t = this._writableState
    t.corked && (t.corked--, t.writing || gs(this, t))
  }
  Ie.prototype.setDefaultEncoding = function (e) {
    if (typeof e == 'string' && (e = lw(e)), !Oi.isEncoding(e))
      throw new gd(e)
    return this._writableState.defaultEncoding = e, this
  }
  function Sw(t, e, r, n, i) {
    let s = e.objectMode ? 1 : r.length
    e.length += s
    let o = e.length < e.highWaterMark
    return o || (e.needDrain = true), e.writing || e.corked || e.errored || !e.constructed
      ? (e.buffered.push({ chunk: r, encoding: n, callback: i }), e.allBuffers && n !== 'buffer' && (e.allBuffers = false), e.allNoop && i !== hs && (e.allNoop = false))
      : (e.writelen = s, e.writecb = i, e.writing = true, e.sync = true, t._write(r, n, e.onwrite), e.sync = false), o && !e.errored && !e.destroyed
  }
  function ud(t, e, r, n, i, s, o) {
    e.writelen = n, e.writecb = o, e.writing = true, e.sync = true, e.destroyed
      ? e.onwrite(new gn('write'))
      : r
        ? t._writev(i, e.onwrite)
        : t._write(i, s, e.onwrite), e.sync = false
  }
  function ld(t, e, r, n) {
    --e.pendingcb, n(r), ps(e), qr(t, r)
  }
  function Ew(t, e) {
    let r = t._writableState; let n = r.sync; let i = r.writecb
    if (typeof i != 'function') {
      qr(t, new pd())
      return
    }
    r.writing = false, r.writecb = null, r.length -= r.writelen, r.writelen = 0, e
      ? (e.stack, r.errored || (r.errored = e), t._readableState && !t._readableState.errored && (t._readableState.errored = e), n
          ? pr.nextTick(ld, t, r, e, i)
          : ld(t, r, e, i))
      : (r.buffered.length > r.bufferedIndex && gs(t, r), n
          ? r.afterWriteTickInfo !== null && r.afterWriteTickInfo.cb === i
            ? r.afterWriteTickInfo.count++
            : (r.afterWriteTickInfo = { count: 1, cb: i, stream: t, state: r }, pr.nextTick(Aw, r.afterWriteTickInfo))
          : bd(t, r, 1, i))
  }
  function Aw({ stream: t, state: e, count: r, cb: n }) {
    return e.afterWriteTickInfo = null, bd(t, e, r, n)
  }
  function bd(t, e, r, n) {
    for (!e.ending && !t.destroyed && e.length === 0 && e.needDrain && (e.needDrain = false, t.emit('drain')); r-- > 0;)
      e.pendingcb--, n()
    e.destroyed && ps(e), ys(t, e)
  }
  function ps(t) {
    if (t.writing)
      return
    for (let i = t.bufferedIndex; i < t.buffered.length; ++i) {
      var e
      let { chunk: s, callback: o } = t.buffered[i]; let u = t.objectMode ? 1 : s.length
      t.length -= u, o((e = t.errored) !== null && e !== undefined
        ? e
        : new gn('write'))
    }
    let r = t[Dr].splice(0)
    for (let i = 0; i < r.length; i++) {
      var n
      r[i]((n = t.errored) !== null && n !== undefined
        ? n
        : new gn('end'))
    }
    ki(t)
  }
  function gs(t, e) {
    if (e.corked || e.bufferProcessing || e.destroyed || !e.constructed)
      return
    let { buffered: r, bufferedIndex: n, objectMode: i } = e; let s = r.length - n
    if (!s)
      return
    let o = n
    if (e.bufferProcessing = true, s > 1 && t._writev) {
      e.pendingcb -= s - 1
      let u = e.allNoop
        ? hs
        : (f) => {
            for (let d = o; d < r.length; ++d)
              r[d].callback(f)
          }; let c = e.allNoop && o === 0
        ? r
        : cd(r, o)
      c.allBuffers = e.allBuffers, ud(t, e, true, e.length, c, '', u), ki(e)
    }
    else {
      do {
        let { chunk: u, encoding: c, callback: f } = r[o]
        r[o++] = null
        let d = i ? 1 : u.length
        ud(t, e, false, d, u, c, f)
      } while (o < r.length && !e.writing)
      o === r.length
        ? ki(e)
        : o > 256
          ? (r.splice(0, o), e.bufferedIndex = 0)
          : e.bufferedIndex = o
    }
    e.bufferProcessing = false
  }
  Ie.prototype._write = function (t, e, r) {
    if (this._writev) {
      this._writev([
        { chunk: t, encoding: e },
      ], r)
    }
    else {
      throw new bw('_write()')
    }
  }
  Ie.prototype._writev = null
  Ie.prototype.end = function (t, e, r) {
    let n = this._writableState
    typeof t == 'function'
      ? (r = t, t = null, e = null)
      : typeof e == 'function' && (r = e, e = null)
    let i
    if (t != null) {
      let s = yd(this, t, e)
      s instanceof aw && (i = s)
    }
    return n.corked && (n.corked = 1, this.uncork()), i || (!n.errored && !n.ending
      ? (n.ending = true, ys(this, n, true), n.ended = true)
      : n.finished
        ? i = new _w('end')
        : n.destroyed && (i = new gn('end'))), typeof r == 'function' && (i || n.finished
      ? pr.nextTick(r, i)
      : n[Dr].push(r)), this
  }
  function Ri(t) {
    return t.ending && !t.destroyed && t.constructed && t.length === 0 && !t.errored && t.buffered.length === 0 && !t.finished && !t.writing && !t.errorEmitted && !t.closeEmitted
  }
  function Iw(t, e) {
    let r = false
    function n(i) {
      if (r) {
        qr(t, i ?? pd())
        return
      }
      if (r = true, e.pendingcb--, i) {
        let s = e[Dr].splice(0)
        for (let o = 0; o < s.length; o++)
          s[o](i)
        qr(t, i, e.sync)
      }
      else {
        Ri(e) && (e.prefinished = true, t.emit('prefinish'), e.pendingcb++, pr.nextTick(ds, t, e))
      }
    }
    e.sync = true, e.pendingcb++
    try {
      t._final(n)
    }
    catch (i) {
      n(i)
    }
    e.sync = false
  }
  function xw(t, e) {
    !e.prefinished && !e.finalCalled && (typeof t._final == 'function' && !e.destroyed
      ? (e.finalCalled = true, Iw(t, e))
      : (e.prefinished = true, t.emit('prefinish')))
  }
  function ys(t, e, r) {
    Ri(e) && (xw(t, e), e.pendingcb === 0 && (r
      ? (e.pendingcb++, pr.nextTick((n, i) => {
          Ri(i)
            ? ds(n, i)
            : i.pendingcb--
        }, t, e))
      : Ri(e) && (e.pendingcb++, ds(t, e))))
  }
  function ds(t, e) {
    e.pendingcb--, e.finished = true
    let r = e[Dr].splice(0)
    for (let n = 0; n < r.length; n++)
      r[n]()
    if (t.emit('finish'), e.autoDestroy) {
      let n = t._readableState;
      (!n || n.autoDestroy && (n.endEmitted || n.readable === false)) && t.destroy()
    }
  }
  uw(Ie.prototype, {
    closed: {
      __proto__: null,
      get() {
        return this._writableState ? this._writableState.closed : false
      },
    },
    destroyed: {
      __proto__: null,
      get() {
        return this._writableState ? this._writableState.destroyed : false
      },
      set(t) {
        this._writableState && (this._writableState.destroyed = t)
      },
    },
    writable: {
      __proto__: null,
      get() {
        let t = this._writableState
        return !!t && t.writable !== false && !t.destroyed && !t.errored && !t.ending && !t.ended
      },
      set(t) {
        this._writableState && (this._writableState.writable = !!t)
      },
    },
    writableFinished: {
      __proto__: null,
      get() {
        return this._writableState ? this._writableState.finished : false
      },
    },
    writableObjectMode: {
      __proto__: null,
      get() {
        return this._writableState ? this._writableState.objectMode : false
      },
    },
    writableBuffer: {
      __proto__: null,
      get() {
        return this._writableState && this._writableState.getBuffer()
      },
    },
    writableEnded: {
      __proto__: null,
      get() {
        return this._writableState ? this._writableState.ending : false
      },
    },
    writableNeedDrain: {
      __proto__: null,
      get() {
        let t = this._writableState
        return t
          ? !t.destroyed && !t.ending && t.needDrain
          : false
      },
    },
    writableHighWaterMark: {
      __proto__: null,
      get() {
        return this._writableState && this._writableState.highWaterMark
      },
    },
    writableCorked: {
      __proto__: null,
      get() {
        return this._writableState ? this._writableState.corked : 0
      },
    },
    writableLength: {
      __proto__: null,
      get() {
        return this._writableState && this._writableState.length
      },
    },
    errored: {
      __proto__: null,
      enumerable: false,
      get() {
        return this._writableState ? this._writableState.errored : null
      },
    },
    writableAborted: {
      __proto__: null,
      enumerable: false,
      get() {
        return !!(this._writableState.writable !== false && (this._writableState.destroyed || this._writableState.errored) && !this._writableState.finished)
      },
    },
  })
  let Pw = Ci.destroy
  Ie.prototype.destroy = function (t, e) {
    let r = this._writableState
    return !r.destroyed && (r.bufferedIndex < r.buffered.length || r[Dr].length) && pr.nextTick(ps, r), Pw.call(this, t, e), this
  }
  Ie.prototype._undestroy = Ci.undestroy
  Ie.prototype._destroy = function (t, e) {
    e(t)
  }
  Ie.prototype[dw.captureRejectionSymbol] = function (t) {
    this.destroy(t)
  }
  let fs
  function md() {
    return fs === undefined && (fs = {}), fs
  }
  Ie.fromWeb = function (t, e) {
    return md().newStreamWritableFromWritableStream(t, e)
  }
  Ie.toWeb = function (t) {
    return md().newWritableStreamFromStreamWritable(t)
  }
})
let Bd = H((ZO, Md) => {
  x()
  T()
  P()
  let bs = (Et(), ge(L)); let Tw = (Re(), ge(Be)); let { isReadable: Ow, isWritable: Rw, isIterable: wd, isNodeStream: kw, isReadableNodeStream: vd, isWritableNodeStream: Sd, isDuplexNodeStream: Cw, isReadableStream: Ed, isWritableStream: Ad } = dt(); let Id = At(); let { AbortError: kd, codes: { ERR_INVALID_ARG_TYPE: Mw, ERR_INVALID_RETURN_VALUE: xd } } = qe(); let { destroyer: Fr } = fr(); let Bw = gt(); let Cd = hn(); let Nw = Mi(); let { createDeferredPromise: Pd } = $e(); let Td = rs(); let Od = globalThis.Blob || Tw.Blob; let Lw = typeof Od < 'u'
    ? function (e) {
      return e instanceof Od
    }
    : function (e) {
      return false
    }; let qw = globalThis.AbortController || Rr().AbortController; let { FunctionPrototypeCall: Rd } = Ee(); let Gt = class extends Bw {
    constructor(e) {
      super(e), e?.readable === false && (this._readableState.readable = false, this._readableState.ended = true, this._readableState.endEmitted = true), e?.writable === false && (this._writableState.writable = false, this._writableState.ending = true, this._writableState.ended = true, this._writableState.finished = true)
    }
  }
  Md.exports = function t(e, r) {
    if (Cw(e))
      return e
    if (vd(e))
      return Ur({ readable: e })
    if (Sd(e))
      return Ur({ writable: e })
    if (kw(e))
      return Ur({ writable: false, readable: false })
    if (Ed(e)) {
      return Ur({
        readable: Cd.fromWeb(e),
      })
    }
    if (Ad(e)) {
      return Ur({
        writable: Nw.fromWeb(e),
      })
    }
    if (typeof e == 'function') {
      let { value: i, write: s, final: o, destroy: u } = Dw(e)
      if (wd(i)) {
        return Td(Gt, i, {
          objectMode: true,
          write: s,
          final: o,
          destroy: u,
        })
      }
      let c = i?.then
      if (typeof c == 'function') {
        let f; let d = Rd(c, i, (h) => {
          if (h != null)
            throw new xd('nully', 'body', h)
        }, (h) => {
          Fr(f, h)
        })
        return f = new Gt({
          objectMode: true,
          readable: false,
          write: s,
          final(h) {
            o(async () => {
              try {
                await d, bs.nextTick(h, null)
              }
              catch (m) {
                bs.nextTick(h, m)
              }
            })
          },
          destroy: u,
        })
      }
      throw new xd('Iterable, AsyncIterable or AsyncFunction', r, i)
    }
    if (Lw(e))
      return t(e.arrayBuffer())
    if (wd(e))
      return Td(Gt, e, { objectMode: true, writable: false })
    if (Ed(e?.readable) && Ad(e?.writable))
      return Gt.fromWeb(e)
    if (typeof e?.writable == 'object' || typeof e?.readable == 'object') {
      let i = e != null && e.readable
        ? vd(e?.readable)
          ? e?.readable
          : t(e.readable)
        : undefined; let s = e != null && e.writable
        ? Sd(e?.writable)
          ? e?.writable
          : t(e.writable)
        : undefined
      return Ur({ readable: i, writable: s })
    }
    let n = e?.then
    if (typeof n == 'function') {
      let i
      return Rd(n, e, (s) => {
        s != null && i.push(s), i.push(null)
      }, (s) => {
        Fr(i, s)
      }), i = new Gt({
        objectMode: true,
        writable: false,
        read() {},
      })
    }
    throw new Mw(r, [
      'Blob',
      'ReadableStream',
      'WritableStream',
      'Stream',
      'Iterable',
      'AsyncIterable',
      'Function',
      '{ readable, writable } pair',
      'Promise',
    ], e)
  }
  function Dw(t) {
    let { promise: e, resolve: r } = Pd(); let n = new qw(); let i = n.signal
    return {
      value: t((async function* () {
        for (;;) {
          let o = e
          e = null
          let { chunk: u, done: c, cb: f } = await o
          if (bs.nextTick(f), c)
            return
          if (i.aborted)
            throw new kd(undefined, { cause: i.reason });
          ({ promise: e, resolve: r } = Pd()), yield u
        }
      }()), { signal: i }),
      write(o, u, c) {
        let f = r
        r = null, f({ chunk: o, done: false, cb: c })
      },
      final(o) {
        let u = r
        r = null, u({ done: true, cb: o })
      },
      destroy(o, u) {
        n.abort(), u(o)
      },
    }
  }
  function Ur(t) {
    let e = t.readable && typeof t.readable.read != 'function'
      ? Cd.wrap(t.readable)
      : t.readable; let r = t.writable; let n = !!Ow(e); let i = !!Rw(r); let s; let o; let u; let c; let f
    function d(h) {
      let m = c
      c = null, m
        ? m(h)
        : h && f.destroy(h)
    }
    return f = new Gt({
      readableObjectMode: !!(e != null && e.readableObjectMode),
      writableObjectMode: !!(r != null && r.writableObjectMode),
      readable: n,
      writable: i,
    }), i && (Id(r, (h) => {
      i = false, h && Fr(e, h), d(h)
    }), f._write = function (h, m, g) {
      r.write(h, m)
        ? g()
        : s = g
    }, f._final = function (h) {
      r.end(), o = h
    }, r.on('drain', () => {
      if (s) {
        let h = s
        s = null, h()
      }
    }), r.on('finish', () => {
      if (o) {
        let h = o
        o = null, h()
      }
    })), n && (Id(e, (h) => {
      n = false, h && Fr(e, h), d(h)
    }), e.on('readable', () => {
      if (u) {
        let h = u
        u = null, h()
      }
    }), e.on('end', () => {
      f.push(null)
    }), f._read = function () {
      for (;;) {
        let h = e.read()
        if (h === null) {
          u = f._read
          return
        }
        if (!f.push(h))
          return
      }
    }), f._destroy = function (h, m) {
      !h && c !== null && (h = new kd()), u = null, s = null, o = null, c === null
        ? m(h)
        : (c = m, Fr(r, h), Fr(e, h))
    }, f
  }
})
var gt = H((lR, qd) => {
  x()
  T()
  P()
  let { ObjectDefineProperties: Uw, ObjectGetOwnPropertyDescriptor: It, ObjectKeys: Fw, ObjectSetPrototypeOf: Nd } = Ee()
  qd.exports = st
  let ws = hn(); let Xe = Mi()
  Nd(st.prototype, ws.prototype)
  Nd(st, ws)
  {
    let t = Fw(Xe.prototype)
    for (let e = 0; e < t.length; e++) {
      let r = t[e]
      st.prototype[r] || (st.prototype[r] = Xe.prototype[r])
    }
  }
  function st(t) {
    if (!(this instanceof st))
      return new st(t)
    ws.call(this, t), Xe.call(this, t), t
      ? (this.allowHalfOpen = t.allowHalfOpen !== false, t.readable === false && (this._readableState.readable = false, this._readableState.ended = true, this._readableState.endEmitted = true), t.writable === false && (this._writableState.writable = false, this._writableState.ending = true, this._writableState.ended = true, this._writableState.finished = true))
      : this.allowHalfOpen = true
  }
  Uw(st.prototype, {
    writable: {
      __proto__: null,
      ...It(Xe.prototype, 'writable'),
    },
    writableHighWaterMark: {
      __proto__: null,
      ...It(Xe.prototype, 'writableHighWaterMark'),
    },
    writableObjectMode: {
      __proto__: null,
      ...It(Xe.prototype, 'writableObjectMode'),
    },
    writableBuffer: {
      __proto__: null,
      ...It(Xe.prototype, 'writableBuffer'),
    },
    writableLength: {
      __proto__: null,
      ...It(Xe.prototype, 'writableLength'),
    },
    writableFinished: {
      __proto__: null,
      ...It(Xe.prototype, 'writableFinished'),
    },
    writableCorked: {
      __proto__: null,
      ...It(Xe.prototype, 'writableCorked'),
    },
    writableEnded: {
      __proto__: null,
      ...It(Xe.prototype, 'writableEnded'),
    },
    writableNeedDrain: {
      __proto__: null,
      ...It(Xe.prototype, 'writableNeedDrain'),
    },
    destroyed: {
      __proto__: null,
      get() {
        return this._readableState === undefined || this._writableState === undefined
          ? false
          : this._readableState.destroyed && this._writableState.destroyed
      },
      set(t) {
        this._readableState && this._writableState && (this._readableState.destroyed = t, this._writableState.destroyed = t)
      },
    },
  })
  let ms
  function Ld() {
    return ms === undefined && (ms = {}), ms
  }
  st.fromWeb = function (t, e) {
    return Ld().newStreamDuplexFromReadableWritablePair(t, e)
  }
  st.toWeb = function (t) {
    return Ld().newReadableWritablePairFromDuplex(t)
  }
  let _s
  st.from = function (t) {
    return _s || (_s = Bd()), _s(t, 'body')
  }
})
let Es = H((_R, Ud) => {
  x()
  T()
  P()
  let { ObjectSetPrototypeOf: Dd, Symbol: jw } = Ee()
  Ud.exports = xt
  let { ERR_METHOD_NOT_IMPLEMENTED: $w } = qe().codes; let Ss = gt(); let { getHighWaterMark: Ww } = cn()
  Dd(xt.prototype, Ss.prototype)
  Dd(xt, Ss)
  let bn = jw('kCallback')
  function xt(t) {
    if (!(this instanceof xt))
      return new xt(t)
    let e = t
      ? Ww(this, t, 'readableHighWaterMark', true)
      : null
    e === 0 && (t = {
      ...t,
      highWaterMark: null,
      readableHighWaterMark: e,
      writableHighWaterMark: t.writableHighWaterMark || 0,
    }), Ss.call(this, t), this._readableState.sync = false, this[bn] = null, t && (typeof t.transform == 'function' && (this._transform = t.transform), typeof t.flush == 'function' && (this._flush = t.flush)), this.on('prefinish', Vw)
  }
  function vs(t) {
    typeof this._flush == 'function' && !this.destroyed
      ? this._flush((e, r) => {
          if (e) {
            t
              ? t(e)
              : this.destroy(e)
            return
          }
          r != null && this.push(r), this.push(null), t && t()
        })
      : (this.push(null), t && t())
  }
  function Vw() {
    this._final !== vs && vs.call(this)
  }
  xt.prototype._final = vs
  xt.prototype._transform = function (t, e, r) {
    throw new $w('_transform()')
  }
  xt.prototype._write = function (t, e, r) {
    let n = this._readableState; let i = this._writableState; let s = n.length
    this._transform(t, e, (o, u) => {
      if (o) {
        r(o)
        return
      }
      u != null && this.push(u), i.ended || s === n.length || n.length < n.highWaterMark
        ? r()
        : this[bn] = r
    })
  }
  xt.prototype._read = function () {
    if (this[bn]) {
      let t = this[bn]
      this[bn] = null, t()
    }
  }
})
let Is = H((OR, jd) => {
  x()
  T()
  P()
  let { ObjectSetPrototypeOf: Fd } = Ee()
  jd.exports = jr
  let As = Es()
  Fd(jr.prototype, As.prototype)
  Fd(jr, As)
  function jr(t) {
    if (!(this instanceof jr))
      return new jr(t)
    As.call(this, t)
  }
  jr.prototype._transform = function (t, e, r) {
    r(null, t)
  }
})
let qi = H((UR, zd) => {
  x()
  T()
  P()
  let mn = (Et(), ge(L)); let { ArrayIsArray: Hw, Promise: zw, SymbolAsyncIterator: Gw, SymbolDispose: Qw } = Ee(); let Li = At(); let { once: Kw } = $e(); let Yw = fr(); let $d = gt(); let { aggregateTwoErrors: Jw, codes: { ERR_INVALID_ARG_TYPE: Bs, ERR_INVALID_RETURN_VALUE: xs, ERR_MISSING_ARGS: Xw, ERR_STREAM_DESTROYED: Zw, ERR_STREAM_PREMATURE_CLOSE: ev }, AbortError: tv } = qe(); let { validateFunction: rv, validateAbortSignal: nv } = Cr(); let { isIterable: gr, isReadable: Ps, isReadableNodeStream: Ni, isNodeStream: Wd, isTransformStream: $r, isWebStream: iv, isReadableStream: Ts, isReadableFinished: ov } = dt(); let sv = globalThis.AbortController || Rr().AbortController; let Os; let Rs; let ks
  function Vd(t, e, r) {
    let n = false
    t.on('close', () => {
      n = true
    })
    let i = Li(t, { readable: e, writable: r }, (s) => {
      n = !s
    })
    return {
      destroy: (s) => {
        n || (n = true, Yw.destroyer(t, s || new Zw('pipe')))
      },
      cleanup: i,
    }
  }
  function av(t) {
    return rv(t[t.length - 1], 'streams[stream.length - 1]'), t.pop()
  }
  function Cs(t) {
    if (gr(t))
      return t
    if (Ni(t))
      return uv(t)
    throw new Bs('val', ['Readable', 'Iterable', 'AsyncIterable'], t)
  }
  async function* uv(t) {
    Rs || (Rs = hn()), yield* Rs.prototype[Gw].call(t)
  }
  async function Bi(t, e, r, { end: n }) {
    let i; let s = null; let o = (f) => {
      if (f && (i = f), s) {
        let d = s
        s = null, d()
      }
    }; let u = () => new zw((f, d) => {
      i
        ? d(i)
        : s = () => {
          i
            ? d(i)
            : f()
        }
    })
    e.on('drain', o)
    let c = Li(e, { readable: false }, o)
    try {
      e.writableNeedDrain && await u()
      for await (let f of t)
        e.write(f) || await u()
      n && (e.end(), await u()), r()
    }
    catch (f) {
      r(i !== f
        ? Jw(i, f)
        : f)
    }
    finally {
      c(), e.off('drain', o)
    }
  }
  async function Ms(t, e, r, { end: n }) {
    $r(e) && (e = e.writable)
    let i = e.getWriter()
    try {
      for await (let s of t)
        await i.ready, i.write(s).catch(() => {})
      await i.ready, n && await i.close(), r()
    }
    catch (s) {
      try {
        await i.abort(s), r(s)
      }
      catch (o) {
        r(o)
      }
    }
  }
  function lv(...t) {
    return Hd(t, Kw(av(t)))
  }
  function Hd(t, e, r) {
    if (t.length === 1 && Hw(t[0]) && (t = t[0]), t.length < 2)
      throw new Xw('streams')
    let n = new sv(); let i = n.signal; let s = r?.signal; let o = []
    nv(s, 'options.signal')
    function u() {
      I(new tv())
    }
    ks = ks || $e().addAbortListener
    let c
    s && (c = ks(s, u))
    let f; let d; let h = []; let m = 0
    function g(R) {
      I(R, --m === 0)
    }
    function I(R, A) {
      let y
      if (R && (!f || f.code === 'ERR_STREAM_PREMATURE_CLOSE') && (f = R), !(!f && !A)) {
        for (;h.length;)
          h.shift()(f);
        (y = c) === null || y === undefined || y[Qw](), n.abort(), A && (f || o.forEach(O => O()), mn.nextTick(e, f, d))
      }
    }
    let S
    for (let R = 0; R < t.length; R++) {
      let A = t[R]; let y = R < t.length - 1; let O = R > 0; let v = y || r?.end !== false; let B = R === t.length - 1
      if (Wd(A)) {
        let D = function (q) {
          q && q.name !== 'AbortError' && q.code !== 'ERR_STREAM_PREMATURE_CLOSE' && g(q)
        }
        let w = D
        if (v) {
          let { destroy: q, cleanup: K } = Vd(A, y, O)
          h.push(q), Ps(A) && B && o.push(K)
        }
        A.on('error', D), Ps(A) && B && o.push(() => {
          A.removeListener('error', D)
        })
      }
      if (R === 0) {
        if (typeof A == 'function') {
          if (S = A({ signal: i }), !gr(S))
            throw new xs('Iterable, AsyncIterable or Stream', 'source', S)
        }
        else {
          gr(A) || Ni(A) || $r(A)
            ? S = A
            : S = $d.from(A)
        }
      }
      else if (typeof A == 'function') {
        if ($r(S)) {
          var b
          S = Cs((b = S) === null || b === undefined
            ? undefined
            : b.readable)
        }
        else {
          S = Cs(S)
        }
        if (S = A(S, { signal: i }), y) {
          if (!gr(S, true))
            throw new xs('AsyncIterable', `transform[${R - 1}]`, S)
        }
        else {
          var _
          Os || (Os = Is())
          let D = new Os({ objectMode: true }); let q = (_ = S) === null || _ === undefined
            ? undefined
            : _.then
          if (typeof q == 'function') {
            m++, q.call(S, (W) => {
              d = W, W != null && D.write(W), v && D.end(), mn.nextTick(g)
            }, (W) => {
              D.destroy(W), mn.nextTick(g, W)
            })
          }
          else if (gr(S, true)) {
            m++, Bi(S, D, g, { end: v })
          }
          else if (Ts(S) || $r(S)) {
            let W = S.readable || S
            m++, Bi(W, D, g, { end: v })
          }
          else {
            throw new xs('AsyncIterable or Promise', 'destination', S)
          }
          S = D
          let { destroy: K, cleanup: U } = Vd(S, false, true)
          h.push(K), B && o.push(U)
        }
      }
      else if (Wd(A)) {
        if (Ni(S)) {
          m += 2
          let D = cv(S, A, g, { end: v })
          Ps(A) && B && o.push(D)
        }
        else if ($r(S) || Ts(S)) {
          let D = S.readable || S
          m++, Bi(D, A, g, { end: v })
        }
        else if (gr(S)) {
          m++, Bi(S, A, g, { end: v })
        }
        else {
          throw new Bs('val', [
            'Readable',
            'Iterable',
            'AsyncIterable',
            'ReadableStream',
            'TransformStream',
          ], S)
        }
        S = A
      }
      else if (iv(A)) {
        if (Ni(S)) {
          m++, Ms(Cs(S), A, g, { end: v })
        }
        else if (Ts(S) || gr(S)) {
          m++, Ms(S, A, g, { end: v })
        }
        else if ($r(S)) {
          m++, Ms(S.readable, A, g, { end: v })
        }
        else {
          throw new Bs('val', [
            'Readable',
            'Iterable',
            'AsyncIterable',
            'ReadableStream',
            'TransformStream',
          ], S)
        }
        S = A
      }
      else {
        S = $d.from(A)
      }
    }
    return (i != null && i.aborted || s != null && s.aborted) && mn.nextTick(u), S
  }
  function cv(t, e, r, { end: n }) {
    let i = false
    if (e.on('close', () => {
      i || r(new ev())
    }), t.pipe(e, { end: false }), n) {
      let o = function () {
        i = true, e.end()
      }
      let s = o
      ov(t)
        ? mn.nextTick(o)
        : t.once('end', o)
    }
    else {
      r()
    }
    return Li(t, { readable: true, writable: false }, (o) => {
      let u = t._readableState
      o && o.code === 'ERR_STREAM_PREMATURE_CLOSE' && u && u.ended && !u.errored && !u.errorEmitted
        ? t.once('end', r).once('error', r)
        : r(o)
    }), Li(e, { readable: false, writable: true }, r)
  }
  zd.exports = { pipelineImpl: Hd, pipeline: lv }
})
let Ls = H((KR, Xd) => {
  x()
  T()
  P()
  let { pipeline: fv } = qi(); let Di = gt(); let { destroyer: dv } = fr(); let { isNodeStream: Ui, isReadable: Gd, isWritable: Qd, isWebStream: Ns, isTransformStream: yr, isWritableStream: Kd, isReadableStream: Yd } = dt(); let { AbortError: hv, codes: { ERR_INVALID_ARG_VALUE: Jd, ERR_MISSING_ARGS: pv } } = qe(); let gv = At()
  Xd.exports = function (...e) {
    if (e.length === 0)
      throw new pv('streams')
    if (e.length === 1)
      return Di.from(e[0])
    let r = [...e]
    if (typeof e[0] == 'function' && (e[0] = Di.from(e[0])), typeof e[e.length - 1] == 'function') {
      let g = e.length - 1
      e[g] = Di.from(e[g])
    }
    for (let g = 0; g < e.length; ++g) {
      if (!(!Ui(e[g]) && !Ns(e[g]))) {
        if (g < e.length - 1 && !(Gd(e[g]) || Yd(e[g]) || yr(e[g])))
          throw new Jd(`streams[${g}]`, r[g], 'must be readable')
        if (g > 0 && !(Qd(e[g]) || Kd(e[g]) || yr(e[g])))
          throw new Jd(`streams[${g}]`, r[g], 'must be writable')
      }
    }
    let n, i, s, o, u
    function c(g) {
      let I = o
      o = null, I
        ? I(g)
        : g
          ? u.destroy(g)
          : !m && !h && u.destroy()
    }
    let f = e[0]; let d = fv(e, c); let h = !!(Qd(f) || Kd(f) || yr(f)); let m = !!(Gd(d) || Yd(d) || yr(d))
    if (u = new Di({
      writableObjectMode: !!(f != null && f.writableObjectMode),
      readableObjectMode: !!(d != null && d.readableObjectMode),
      writable: h,
      readable: m,
    }), h) {
      if (Ui(f)) {
        u._write = function (I, S, b) {
          f.write(I, S)
            ? b()
            : n = b
        }, u._final = function (I) {
          f.end(), i = I
        }, f.on('drain', () => {
          if (n) {
            let I = n
            n = null, I()
          }
        })
      }
      else if (Ns(f)) {
        let S = (yr(f)
          ? f.writable
          : f).getWriter()
        u._write = async function (b, _, w) {
          try {
            await S.ready, S.write(b).catch(() => {}), w()
          }
          catch (R) {
            w(R)
          }
        }, u._final = async function (b) {
          try {
            await S.ready, S.close().catch(() => {}), i = b
          }
          catch (_) {
            b(_)
          }
        }
      }
      let g = yr(d)
        ? d.readable
        : d
      gv(g, () => {
        if (i) {
          let I = i
          i = null, I()
        }
      })
    }
    if (m) {
      if (Ui(d)) {
        d.on('readable', () => {
          if (s) {
            let g = s
            s = null, g()
          }
        }), d.on('end', () => {
          u.push(null)
        }), u._read = function () {
          for (;;) {
            let g = d.read()
            if (g === null) {
              s = u._read
              return
            }
            if (!u.push(g))
              return
          }
        }
      }
      else if (Ns(d)) {
        let I = (yr(d)
          ? d.readable
          : d).getReader()
        u._read = async function () {
          for (;;) {
            try {
              let { value: S, done: b } = await I.read()
              if (!u.push(S))
                return
              if (b) {
                u.push(null)
                return
              }
            }
            catch {
              return
            }
          }
        }
      }
    }
    return u._destroy = function (g, I) {
      !g && o !== null && (g = new hv()), s = null, n = null, i = null, o === null
        ? I(g)
        : (o = I, Ui(d) && dv(d, g))
    }, u
  }
})
let uh = H((ok, Us) => {
  x()
  T()
  P()
  let yv = globalThis.AbortController || Rr().AbortController; let { codes: { ERR_INVALID_ARG_VALUE: bv, ERR_INVALID_ARG_TYPE: _n, ERR_MISSING_ARGS: mv, ERR_OUT_OF_RANGE: _v }, AbortError: yt } = qe(); let { validateAbortSignal: br, validateInteger: Zd, validateObject: mr } = Cr(); let wv = Ee().Symbol('kWeak'); let vv = Ee().Symbol('kResistStopPropagation'); let { finished: Sv } = At(); let Ev = Ls(); let { addAbortSignalNoValidate: Av } = ln(); let { isWritable: Iv, isNodeStream: xv } = dt(); let { deprecate: Pv } = $e(); let { ArrayPrototypePush: Tv, Boolean: Ov, MathFloor: eh, Number: Rv, NumberIsNaN: kv, Promise: th, PromiseReject: rh, PromiseResolve: Cv, PromisePrototypeThen: nh, Symbol: oh } = Ee(); let Fi = oh('kEmpty'); let ih = oh('kEof')
  function Mv(t, e) {
    if (e != null && mr(e, 'options'), e?.signal != null && br(e.signal, 'options.signal'), xv(t) && !Iv(t))
      throw new bv('stream', t, 'must be writable')
    let r = Ev(this, t)
    return e != null && e.signal && Av(e.signal, r), r
  }
  function ji(t, e) {
    if (typeof t != 'function')
      throw new _n('fn', ['Function', 'AsyncFunction'], t)
    e != null && mr(e, 'options'), e?.signal != null && br(e.signal, 'options.signal')
    let r = 1
    e?.concurrency != null && (r = eh(e.concurrency))
    let n = r - 1
    return e?.highWaterMark != null && (n = eh(e.highWaterMark)), Zd(r, 'options.concurrency', 1), Zd(n, 'options.highWaterMark', 0), n += r, (async function* () {
      let s = $e().AbortSignalAny([e?.signal].filter(Ov)); let o = this; let u = []; let c = { signal: s }; let f; let d; let h = false; let m = 0
      function g() {
        h = true, I()
      }
      function I() {
        m -= 1, S()
      }
      function S() {
        d && !h && m < r && u.length < n && (d(), d = null)
      }
      async function b() {
        try {
          for await (let _ of o) {
            if (h)
              return
            if (s.aborted)
              throw new yt()
            try {
              if (_ = t(_, c), _ === Fi)
                continue
              _ = Cv(_)
            }
            catch (w) {
              _ = rh(w)
            }
            m += 1, nh(_, I, g), u.push(_), f && (f(), f = null), !h && (u.length >= n || m >= r) && await new th((w) => {
              d = w
            })
          }
          u.push(ih)
        }
        catch (_) {
          let w = rh(_)
          nh(w, I, g), u.push(w)
        }
        finally {
          h = true, f && (f(), f = null)
        }
      }
      b()
      try {
        for (;;) {
          for (;u.length > 0;) {
            let _ = await u[0]
            if (_ === ih)
              return
            if (s.aborted)
              throw new yt()
            _ !== Fi && (yield _), u.shift(), S()
          }
          await new th((_) => {
            f = _
          })
        }
      }
      finally {
        h = true, d && (d(), d = null)
      }
    }.call(this))
  }
  function Bv(t = undefined) {
    return t != null && mr(t, 'options'), t?.signal != null && br(t.signal, 'options.signal'), (async function* () {
      let r = 0
      for await (let i of this) {
        var n
        if (t != null && (n = t.signal) !== null && n !== undefined && n.aborted)
          throw new yt({ cause: t.signal.reason })
        yield [r++, i]
      }
    }.call(this))
  }
  async function sh(t, e = undefined) {
    for await (let r of Ds.call(this, t, e))
      return true
    return false
  }
  async function Nv(t, e = undefined) {
    if (typeof t != 'function')
      throw new _n('fn', ['Function', 'AsyncFunction'], t)
    return !await sh.call(this, async (...r) => !await t(...r), e)
  }
  async function Lv(t, e) {
    for await (let r of Ds.call(this, t, e))
      return r
  }
  async function qv(t, e) {
    if (typeof t != 'function')
      throw new _n('fn', ['Function', 'AsyncFunction'], t)
    async function r(n, i) {
      return await t(n, i), Fi
    }
    for await (let n of ji.call(this, r, e))
      ;
  }
  function Ds(t, e) {
    if (typeof t != 'function')
      throw new _n('fn', ['Function', 'AsyncFunction'], t)
    async function r(n, i) {
      return await t(n, i)
        ? n
        : Fi
    }
    return ji.call(this, r, e)
  }
  let qs = class extends mv {
    constructor() {
      super('reduce'), this.message = 'Reduce of an empty stream requires an initial value'
    }
  }
  async function Dv(t, e, r) {
    let n
    if (typeof t != 'function')
      throw new _n('reducer', ['Function', 'AsyncFunction'], t)
    r != null && mr(r, 'options'), r?.signal != null && br(r.signal, 'options.signal')
    let i = arguments.length > 1
    if (r != null && (n = r.signal) !== null && n !== undefined && n.aborted) {
      let f = new yt(undefined, { cause: r.signal.reason })
      throw this.once('error', () => {}), await Sv(this.destroy(f)), f
    }
    let s = new yv(); let o = s.signal
    if (r != null && r.signal) {
      let f = { once: true, [wv]: this, [vv]: true }
      r.signal.addEventListener('abort', () => s.abort(), f)
    }
    let u = false
    try {
      for await (let f of this) {
        var c
        if (u = true, r != null && (c = r.signal) !== null && c !== undefined && c.aborted)
          throw new yt()
        i
          ? e = await t(e, f, { signal: o })
          : (e = f, i = true)
      }
      if (!u && !i)
        throw new qs()
    }
    finally {
      s.abort()
    }
    return e
  }
  async function Uv(t) {
    t != null && mr(t, 'options'), t?.signal != null && br(t.signal, 'options.signal')
    let e = []
    for await (let n of this) {
      var r
      if (t != null && (r = t.signal) !== null && r !== undefined && r.aborted)
        throw new yt(undefined, { cause: t.signal.reason })
      Tv(e, n)
    }
    return e
  }
  function Fv(t, e) {
    let r = ji.call(this, t, e)
    return (async function* () {
      for await (let i of r)
        yield* i
    }.call(this))
  }
  function ah(t) {
    if (t = Rv(t), kv(t))
      return 0
    if (t < 0)
      throw new _v('number', '>= 0', t)
    return t
  }
  function jv(t, e = undefined) {
    return e != null && mr(e, 'options'), e?.signal != null && br(e.signal, 'options.signal'), t = ah(t), (async function* () {
      let n
      if (e != null && (n = e.signal) !== null && n !== undefined && n.aborted)
        throw new yt()
      for await (let s of this) {
        var i
        if (e != null && (i = e.signal) !== null && i !== undefined && i.aborted)
          throw new yt()
        t-- <= 0 && (yield s)
      }
    }.call(this))
  }
  function $v(t, e = undefined) {
    return e != null && mr(e, 'options'), e?.signal != null && br(e.signal, 'options.signal'), t = ah(t), (async function* () {
      let n
      if (e != null && (n = e.signal) !== null && n !== undefined && n.aborted)
        throw new yt()
      for await (let s of this) {
        var i
        if (e != null && (i = e.signal) !== null && i !== undefined && i.aborted)
          throw new yt()
        if (t-- > 0 && (yield s), t <= 0)
          return
      }
    }.call(this))
  }
  Us.exports.streamReturningOperators = {
    asIndexedPairs: Pv(Bv, 'readable.asIndexedPairs will be removed in a future version.'),
    drop: jv,
    filter: Ds,
    flatMap: Fv,
    map: ji,
    take: $v,
    compose: Mv,
  }
  Us.exports.promiseReturningOperators = {
    every: Nv,
    forEach: qv,
    reduce: Dv,
    toArray: Uv,
    some: sh,
    find: Lv,
  }
})
let Fs = H((gk, lh) => {
  x()
  T()
  P()
  let { ArrayPrototypePop: Wv, Promise: Vv } = Ee(); let { isIterable: Hv, isNodeStream: zv, isWebStream: Gv } = dt(); let { pipelineImpl: Qv } = qi(); let { finished: Kv } = At()
  js()
  function Yv(...t) {
    return new Vv((e, r) => {
      let n; let i; let s = t[t.length - 1]
      if (s && typeof s == 'object' && !zv(s) && !Hv(s) && !Gv(s)) {
        let o = Wv(t)
        n = o.signal, i = o.end
      }
      Qv(t, (o, u) => {
        o
          ? r(o)
          : e(u)
      }, { signal: n, end: i })
    })
  }
  lh.exports = { finished: Kv, pipeline: Yv }
})
var js = H((Ik, mh) => {
  x()
  T()
  P()
  let { Buffer: Jv } = (Re(), ge(Be)); let { ObjectDefineProperty: Pt, ObjectKeys: dh, ReflectApply: hh } = Ee(); let { promisify: { custom: ph } } = $e(); let { streamReturningOperators: ch, promiseReturningOperators: fh } = uh(); let { codes: { ERR_ILLEGAL_CONSTRUCTOR: gh } } = qe(); let Xv = Ls(); let { setDefaultHighWaterMark: Zv, getDefaultHighWaterMark: e0 } = cn(); let { pipeline: yh } = qi(); let { destroyer: t0 } = fr(); let bh = At(); let $s = Fs(); let wn = dt(); let Se = mh.exports = wi().Stream
  Se.isDestroyed = wn.isDestroyed
  Se.isDisturbed = wn.isDisturbed
  Se.isErrored = wn.isErrored
  Se.isReadable = wn.isReadable
  Se.isWritable = wn.isWritable
  Se.Readable = hn()
  for (let t of dh(ch)) {
    let r = function (...n) {
      if (new.target)
        throw gh()
      return Se.Readable.from(hh(e, this, n))
    }; let e = ch[t]
    Pt(r, 'name', { __proto__: null, value: e.name }), Pt(r, 'length', { __proto__: null, value: e.length }), Pt(Se.Readable.prototype, t, {
      __proto__: null,
      value: r,
      enumerable: false,
      configurable: true,
      writable: true,
    })
  }
  for (let t of dh(fh)) {
    let r = function (...n) {
      if (new.target)
        throw gh()
      return hh(e, this, n)
    }; let e = fh[t]
    Pt(r, 'name', { __proto__: null, value: e.name }), Pt(r, 'length', { __proto__: null, value: e.length }), Pt(Se.Readable.prototype, t, {
      __proto__: null,
      value: r,
      enumerable: false,
      configurable: true,
      writable: true,
    })
  }
  Se.Writable = Mi()
  Se.Duplex = gt()
  Se.Transform = Es()
  Se.PassThrough = Is()
  Se.pipeline = yh
  let { addAbortSignal: r0 } = ln()
  Se.addAbortSignal = r0
  Se.finished = bh
  Se.destroy = t0
  Se.compose = Xv
  Se.setDefaultHighWaterMark = Zv
  Se.getDefaultHighWaterMark = e0
  Pt(Se, 'promises', {
    __proto__: null,
    configurable: true,
    enumerable: true,
    get() {
      return $s
    },
  })
  Pt(yh, ph, {
    __proto__: null,
    enumerable: true,
    get() {
      return $s.pipeline
    },
  })
  Pt(bh, ph, {
    __proto__: null,
    enumerable: true,
    get() {
      return $s.finished
    },
  })
  Se.Stream = Se
  Se._isUint8Array = function (e) {
    return e instanceof Uint8Array
  }
  Se._uint8ArrayToBuffer = function (e) {
    return Jv.from(e.buffer, e.byteOffset, e.byteLength)
  }
})
let Qt = H((Nk, Pe) => {
  x()
  T()
  P()
  let Ce = js(); let n0 = Fs(); let i0 = Ce.Readable.destroy
  Pe.exports = Ce.Readable
  Pe.exports._uint8ArrayToBuffer = Ce._uint8ArrayToBuffer
  Pe.exports._isUint8Array = Ce._isUint8Array
  Pe.exports.isDisturbed = Ce.isDisturbed
  Pe.exports.isErrored = Ce.isErrored
  Pe.exports.isReadable = Ce.isReadable
  Pe.exports.Readable = Ce.Readable
  Pe.exports.Writable = Ce.Writable
  Pe.exports.Duplex = Ce.Duplex
  Pe.exports.Transform = Ce.Transform
  Pe.exports.PassThrough = Ce.PassThrough
  Pe.exports.addAbortSignal = Ce.addAbortSignal
  Pe.exports.finished = Ce.finished
  Pe.exports.destroy = Ce.destroy
  Pe.exports.destroy = i0
  Pe.exports.pipeline = Ce.pipeline
  Pe.exports.compose = Ce.compose
  Object.defineProperty(Ce, 'promises', {
    configurable: true,
    enumerable: true,
    get() {
      return n0
    },
  })
  Pe.exports.Stream = Ce.Stream
  Pe.exports.default = Pe.exports
})
let _h = H((Hk, Ws) => {
  x()
  T()
  P()
  typeof Object.create == 'function'
    ? Ws.exports = function (e, r) {
      r && (e.super_ = r, e.prototype = Object.create(r.prototype, {
        constructor: {
          value: e,
          enumerable: false,
          writable: true,
          configurable: true,
        },
      }))
    }
    : Ws.exports = function (e, r) {
      if (r) {
        e.super_ = r
        let n = function () {}
        n.prototype = r.prototype, e.prototype = new n(), e.prototype.constructor = e
      }
    }
})
let Sh = H((tC, vh) => {
  x()
  T()
  P()
  let { Buffer: at } = (Re(), ge(Be)); let wh = Symbol.for('BufferList')
  function _e(t) {
    if (!(this instanceof _e))
      return new _e(t)
    _e._init.call(this, t)
  }
  _e._init = function (e) {
    Object.defineProperty(this, wh, { value: true }), this._bufs = [], this.length = 0, e && this.append(e)
  }
  _e.prototype._new = function (e) {
    return new _e(e)
  }
  _e.prototype._offset = function (e) {
    if (e === 0)
      return [0, 0]
    let r = 0
    for (let n = 0; n < this._bufs.length; n++) {
      let i = r + this._bufs[n].length
      if (e < i || n === this._bufs.length - 1)
        return [n, e - r]
      r = i
    }
  }
  _e.prototype._reverseOffset = function (t) {
    let e = t[0]; let r = t[1]
    for (let n = 0; n < e; n++)
      r += this._bufs[n].length
    return r
  }
  _e.prototype.getBuffers = function () {
    return this._bufs
  }
  _e.prototype.get = function (e) {
    if (e > this.length || e < 0)
      return
    let r = this._offset(e)
    return this._bufs[r[0]][r[1]]
  }
  _e.prototype.slice = function (e, r) {
    return typeof e == 'number' && e < 0 && (e += this.length), typeof r == 'number' && r < 0 && (r += this.length), this.copy(null, 0, e, r)
  }
  _e.prototype.copy = function (e, r, n, i) {
    if ((typeof n != 'number' || n < 0) && (n = 0), (typeof i != 'number' || i > this.length) && (i = this.length), n >= this.length || i <= 0)
      return e || at.alloc(0)
    let s = !!e; let o = this._offset(n); let u = i - n; let c = u; let f = s && r || 0; let d = o[1]
    if (n === 0 && i === this.length) {
      if (!s) {
        return this._bufs.length === 1
          ? this._bufs[0]
          : at.concat(this._bufs, this.length)
      }
      for (let h = 0; h < this._bufs.length; h++)
        this._bufs[h].copy(e, f), f += this._bufs[h].length
      return e
    }
    if (c <= this._bufs[o[0]].length - d) {
      return s
        ? this._bufs[o[0]].copy(e, r, d, d + c)
        : this._bufs[o[0]].slice(d, d + c)
    }
    s || (e = at.allocUnsafe(u))
    for (let h = o[0]; h < this._bufs.length; h++) {
      let m = this._bufs[h].length - d
      if (c > m) {
        this._bufs[h].copy(e, f, d), f += m
      }
      else {
        this._bufs[h].copy(e, f, d, d + c), f += m
        break
      }
      c -= m, d && (d = 0)
    }
    return e.length > f
      ? e.slice(0, f)
      : e
  }
  _e.prototype.shallowSlice = function (e, r) {
    if (e = e || 0, r = typeof r != 'number'
      ? this.length
      : r, e < 0 && (e += this.length), r < 0 && (r += this.length), e === r) {
      return this._new()
    }
    let n = this._offset(e); let i = this._offset(r); let s = this._bufs.slice(n[0], i[0] + 1)
    return i[1] === 0
      ? s.pop()
      : s[s.length - 1] = s[s.length - 1].slice(0, i[1]), n[1] !== 0 && (s[0] = s[0].slice(n[1])), this._new(s)
  }
  _e.prototype.toString = function (e, r, n) {
    return this.slice(r, n).toString(e)
  }
  _e.prototype.consume = function (e) {
    if (e = Math.trunc(e), Number.isNaN(e) || e <= 0)
      return this
    for (;this._bufs.length;) {
      if (e >= this._bufs[0].length) {
        e -= this._bufs[0].length, this.length -= this._bufs[0].length, this._bufs.shift()
      }
      else {
        this._bufs[0] = this._bufs[0].slice(e), this.length -= e
        break
      }
    }
    return this
  }
  _e.prototype.duplicate = function () {
    let e = this._new()
    for (let r = 0; r < this._bufs.length; r++)
      e.append(this._bufs[r])
    return e
  }
  _e.prototype.append = function (e) {
    return this._attach(e, _e.prototype._appendBuffer)
  }
  _e.prototype.prepend = function (e) {
    return this._attach(e, _e.prototype._prependBuffer, true)
  }
  _e.prototype._attach = function (e, r, n) {
    if (e == null)
      return this
    if (e.buffer) {
      r.call(this, at.from(e.buffer, e.byteOffset, e.byteLength))
    }
    else if (Array.isArray(e)) {
      let [i, s] = n
        ? [e.length - 1, -1]
        : [0, 1]
      for (let o = i; o >= 0 && o < e.length; o += s)
        this._attach(e[o], r, n)
    }
    else if (this._isBufferList(e)) {
      let [i, s] = n
        ? [e._bufs.length - 1, -1]
        : [0, 1]
      for (let o = i; o >= 0 && o < e._bufs.length; o += s)
        this._attach(e._bufs[o], r, n)
    }
    else {
      typeof e == 'number' && (e = e.toString()), r.call(this, at.from(e))
    }
    return this
  }
  _e.prototype._appendBuffer = function (e) {
    this._bufs.push(e), this.length += e.length
  }
  _e.prototype._prependBuffer = function (e) {
    this._bufs.unshift(e), this.length += e.length
  }
  _e.prototype.indexOf = function (t, e, r) {
    if (r === undefined && typeof e == 'string' && (r = e, e = undefined), typeof t == 'function' || Array.isArray(t))
      throw new TypeError('The "value" argument must be one of type string, Buffer, BufferList, or Uint8Array.')
    if (typeof t == 'number'
      ? t = at.from([t])
      : typeof t == 'string'
        ? t = at.from(t, r)
        : this._isBufferList(t)
          ? t = t.slice()
          : Array.isArray(t.buffer)
            ? t = at.from(t.buffer, t.byteOffset, t.byteLength)
            : at.isBuffer(t) || (t = at.from(t)), e = Number(e || 0), isNaN(e) && (e = 0), e < 0 && (e = this.length + e), e < 0 && (e = 0), t.length === 0) {
      return e > this.length
        ? this.length
        : e
    }
    let n = this._offset(e); let i = n[0]; let s = n[1]
    for (;i < this._bufs.length; i++) {
      let o = this._bufs[i]
      for (;s < o.length;) {
        if (o.length - s >= t.length) {
          let c = o.indexOf(t, s)
          if (c !== -1)
            return this._reverseOffset([i, c])
          s = o.length - t.length + 1
        }
        else {
          let c = this._reverseOffset([i, s])
          if (this._match(c, t))
            return c
          s++
        }
      }
      s = 0
    }
    return -1
  }
  _e.prototype._match = function (t, e) {
    if (this.length - t < e.length)
      return false
    for (let r = 0; r < e.length; r++) {
      if (this.get(t + r) !== e[r])
        return false
    }
    return true
  };
  (function () {
    let t = {
      readDoubleBE: 8,
      readDoubleLE: 8,
      readFloatBE: 4,
      readFloatLE: 4,
      readBigInt64BE: 8,
      readBigInt64LE: 8,
      readBigUInt64BE: 8,
      readBigUInt64LE: 8,
      readInt32BE: 4,
      readInt32LE: 4,
      readUInt32BE: 4,
      readUInt32LE: 4,
      readInt16BE: 2,
      readInt16LE: 2,
      readUInt16BE: 2,
      readUInt16LE: 2,
      readInt8: 1,
      readUInt8: 1,
      readIntBE: null,
      readIntLE: null,
      readUIntBE: null,
      readUIntLE: null,
    }
    for (let e in t) {
      (function (r) {
        t[r] === null
          ? _e.prototype[r] = function (n, i) {
            return this.slice(n, n + i)[r](0, i)
          }
          : _e.prototype[r] = function (n = 0) {
            return this.slice(n, n + t[r])[r](0)
          }
      })(e)
    }
  })()
  _e.prototype._isBufferList = function (e) {
    return e instanceof _e || _e.isBufferList(e)
  }
  _e.isBufferList = function (e) {
    return e != null && e[wh]
  }
  vh.exports = _e
})
let Eh = H((fC, $i) => {
  x()
  T()
  P()
  let Vs = Qt().Duplex; let o0 = _h(); let vn = Sh()
  function Ue(t) {
    if (!(this instanceof Ue))
      return new Ue(t)
    if (typeof t == 'function') {
      this._callback = t
      let e = function (n) {
        this._callback && (this._callback(n), this._callback = null)
      }.bind(this)
      this.on('pipe', (n) => {
        n.on('error', e)
      }), this.on('unpipe', (n) => {
        n.removeListener('error', e)
      }), t = null
    }
    vn._init.call(this, t), Vs.call(this)
  }
  o0(Ue, Vs)
  Object.assign(Ue.prototype, vn.prototype)
  Ue.prototype._new = function (e) {
    return new Ue(e)
  }
  Ue.prototype._write = function (e, r, n) {
    this._appendBuffer(e), typeof n == 'function' && n()
  }
  Ue.prototype._read = function (e) {
    if (!this.length)
      return this.push(null)
    e = Math.min(e, this.length), this.push(this.slice(0, e)), this.consume(e)
  }
  Ue.prototype.end = function (e) {
    Vs.prototype.end.call(this, e), this._callback && (this._callback(null, this.slice()), this._callback = null)
  }
  Ue.prototype._destroy = function (e, r) {
    this._bufs.length = 0, this.length = 0, r(e)
  }
  Ue.prototype._isBufferList = function (e) {
    return e instanceof Ue || e instanceof vn || Ue.isBufferList(e)
  }
  Ue.isBufferList = vn.isBufferList
  $i.exports = Ue
  $i.exports.BufferListStream = Ue
  $i.exports.BufferList = vn
})
let Ih = H((vC, Ah) => {
  x()
  T()
  P()
  let Hs = class {
    constructor() {
      this.cmd = null, this.retain = false, this.qos = 0, this.dup = false, this.length = -1, this.topic = null, this.payload = null
    }
  }
  Ah.exports = Hs
})
let zs = H((kC, xh) => {
  x()
  T()
  P()
  let Q = xh.exports; let { Buffer: He } = (Re(), ge(Be))
  Q.types = {
    0: 'reserved',
    1: 'connect',
    2: 'connack',
    3: 'publish',
    4: 'puback',
    5: 'pubrec',
    6: 'pubrel',
    7: 'pubcomp',
    8: 'subscribe',
    9: 'suback',
    10: 'unsubscribe',
    11: 'unsuback',
    12: 'pingreq',
    13: 'pingresp',
    14: 'disconnect',
    15: 'auth',
  }
  Q.requiredHeaderFlags = {
    1: 0,
    2: 0,
    4: 0,
    5: 0,
    6: 2,
    7: 0,
    8: 2,
    9: 0,
    10: 2,
    11: 0,
    12: 0,
    13: 0,
    14: 0,
    15: 0,
  }
  Q.requiredHeaderFlagsErrors = {}
  for (let t in Q.requiredHeaderFlags) {
    let e = Q.requiredHeaderFlags[t]
    Q.requiredHeaderFlagsErrors[t] = `Invalid header flag bits, must be 0x${e.toString(16)} for ${Q.types[t]} packet`
  }
  Q.codes = {}
  for (let t in Q.types) {
    let e = Q.types[t]
    Q.codes[e] = t
  }
  Q.CMD_SHIFT = 4
  Q.CMD_MASK = 240
  Q.DUP_MASK = 8
  Q.QOS_MASK = 3
  Q.QOS_SHIFT = 1
  Q.RETAIN_MASK = 1
  Q.VARBYTEINT_MASK = 127
  Q.VARBYTEINT_FIN_MASK = 128
  Q.VARBYTEINT_MAX = 268435455
  Q.SESSIONPRESENT_MASK = 1
  Q.SESSIONPRESENT_HEADER = He.from([Q.SESSIONPRESENT_MASK])
  Q.CONNACK_HEADER = He.from([Q.codes.connack << Q.CMD_SHIFT])
  Q.USERNAME_MASK = 128
  Q.PASSWORD_MASK = 64
  Q.WILL_RETAIN_MASK = 32
  Q.WILL_QOS_MASK = 24
  Q.WILL_QOS_SHIFT = 3
  Q.WILL_FLAG_MASK = 4
  Q.CLEAN_SESSION_MASK = 2
  Q.CONNECT_HEADER = He.from([Q.codes.connect << Q.CMD_SHIFT])
  Q.properties = {
    sessionExpiryInterval: 17,
    willDelayInterval: 24,
    receiveMaximum: 33,
    maximumPacketSize: 39,
    topicAliasMaximum: 34,
    requestResponseInformation: 25,
    requestProblemInformation: 23,
    userProperties: 38,
    authenticationMethod: 21,
    authenticationData: 22,
    payloadFormatIndicator: 1,
    messageExpiryInterval: 2,
    contentType: 3,
    responseTopic: 8,
    correlationData: 9,
    maximumQoS: 36,
    retainAvailable: 37,
    assignedClientIdentifier: 18,
    reasonString: 31,
    wildcardSubscriptionAvailable: 40,
    subscriptionIdentifiersAvailable: 41,
    sharedSubscriptionAvailable: 42,
    serverKeepAlive: 19,
    responseInformation: 26,
    serverReference: 28,
    topicAlias: 35,
    subscriptionIdentifier: 11,
  }
  Q.propertiesCodes = {}
  for (let t in Q.properties) {
    let e = Q.properties[t]
    Q.propertiesCodes[e] = t
  }
  Q.propertiesTypes = {
    sessionExpiryInterval: 'int32',
    willDelayInterval: 'int32',
    receiveMaximum: 'int16',
    maximumPacketSize: 'int32',
    topicAliasMaximum: 'int16',
    requestResponseInformation: 'byte',
    requestProblemInformation: 'byte',
    userProperties: 'pair',
    authenticationMethod: 'string',
    authenticationData: 'binary',
    payloadFormatIndicator: 'byte',
    messageExpiryInterval: 'int32',
    contentType: 'string',
    responseTopic: 'string',
    correlationData: 'binary',
    maximumQoS: 'int8',
    retainAvailable: 'byte',
    assignedClientIdentifier: 'string',
    reasonString: 'string',
    wildcardSubscriptionAvailable: 'byte',
    subscriptionIdentifiersAvailable: 'byte',
    sharedSubscriptionAvailable: 'byte',
    serverKeepAlive: 'int16',
    responseInformation: 'string',
    serverReference: 'string',
    topicAlias: 'int16',
    subscriptionIdentifier: 'var',
  }
  function Kt(t) {
    return [0, 1, 2].map(e => [0, 1].map(r => [0, 1].map((n) => {
      let i = He.alloc(1)
      return i.writeUInt8(Q.codes[t] << Q.CMD_SHIFT | (r ? Q.DUP_MASK : 0) | e << Q.QOS_SHIFT | n, 0, true), i
    })))
  }
  Q.PUBLISH_HEADER = Kt('publish')
  Q.SUBSCRIBE_HEADER = Kt('subscribe')
  Q.SUBSCRIBE_OPTIONS_QOS_MASK = 3
  Q.SUBSCRIBE_OPTIONS_NL_MASK = 1
  Q.SUBSCRIBE_OPTIONS_NL_SHIFT = 2
  Q.SUBSCRIBE_OPTIONS_RAP_MASK = 1
  Q.SUBSCRIBE_OPTIONS_RAP_SHIFT = 3
  Q.SUBSCRIBE_OPTIONS_RH_MASK = 3
  Q.SUBSCRIBE_OPTIONS_RH_SHIFT = 4
  Q.SUBSCRIBE_OPTIONS_RH = [0, 16, 32]
  Q.SUBSCRIBE_OPTIONS_NL = 4
  Q.SUBSCRIBE_OPTIONS_RAP = 8
  Q.SUBSCRIBE_OPTIONS_QOS = [0, 1, 2]
  Q.UNSUBSCRIBE_HEADER = Kt('unsubscribe')
  Q.ACKS = {
    unsuback: Kt('unsuback'),
    puback: Kt('puback'),
    pubcomp: Kt('pubcomp'),
    pubrel: Kt('pubrel'),
    pubrec: Kt('pubrec'),
  }
  Q.SUBACK_HEADER = He.from([Q.codes.suback << Q.CMD_SHIFT])
  Q.VERSION3 = He.from([3])
  Q.VERSION4 = He.from([4])
  Q.VERSION5 = He.from([5])
  Q.VERSION131 = He.from([131])
  Q.VERSION132 = He.from([132])
  Q.QOS = [0, 1, 2].map(t => He.from([t]))
  Q.EMPTY = {
    pingreq: He.from([Q.codes.pingreq << 4, 0]),
    pingresp: He.from([Q.codes.pingresp << 4, 0]),
    disconnect: He.from([Q.codes.disconnect << 4, 0]),
  }
  Q.MQTT5_PUBACK_PUBREC_CODES = {
    0: 'Success',
    16: 'No matching subscribers',
    128: 'Unspecified error',
    131: 'Implementation specific error',
    135: 'Not authorized',
    144: 'Topic Name invalid',
    145: 'Packet identifier in use',
    151: 'Quota exceeded',
    153: 'Payload format invalid',
  }
  Q.MQTT5_PUBREL_PUBCOMP_CODES = { 0: 'Success', 146: 'Packet Identifier not found' }
  Q.MQTT5_SUBACK_CODES = {
    0: 'Granted QoS 0',
    1: 'Granted QoS 1',
    2: 'Granted QoS 2',
    128: 'Unspecified error',
    131: 'Implementation specific error',
    135: 'Not authorized',
    143: 'Topic Filter invalid',
    145: 'Packet Identifier in use',
    151: 'Quota exceeded',
    158: 'Shared Subscriptions not supported',
    161: 'Subscription Identifiers not supported',
    162: 'Wildcard Subscriptions not supported',
  }
  Q.MQTT5_UNSUBACK_CODES = {
    0: 'Success',
    17: 'No subscription existed',
    128: 'Unspecified error',
    131: 'Implementation specific error',
    135: 'Not authorized',
    143: 'Topic Filter invalid',
    145: 'Packet Identifier in use',
  }
  Q.MQTT5_DISCONNECT_CODES = {
    0: 'Normal disconnection',
    4: 'Disconnect with Will Message',
    128: 'Unspecified error',
    129: 'Malformed Packet',
    130: 'Protocol Error',
    131: 'Implementation specific error',
    135: 'Not authorized',
    137: 'Server busy',
    139: 'Server shutting down',
    141: 'Keep Alive timeout',
    142: 'Session taken over',
    143: 'Topic Filter invalid',
    144: 'Topic Name invalid',
    147: 'Receive Maximum exceeded',
    148: 'Topic Alias invalid',
    149: 'Packet too large',
    150: 'Message rate too high',
    151: 'Quota exceeded',
    152: 'Administrative action',
    153: 'Payload format invalid',
    154: 'Retain not supported',
    155: 'QoS not supported',
    156: 'Use another server',
    157: 'Server moved',
    158: 'Shared Subscriptions not supported',
    159: 'Connection rate exceeded',
    160: 'Maximum connect time',
    161: 'Subscription Identifiers not supported',
    162: 'Wildcard Subscriptions not supported',
  }
  Q.MQTT5_AUTH_CODES = { 0: 'Success', 24: 'Continue authentication', 25: 'Re-authenticate' }
})
let Th = H((jC, Ph) => {
  x()
  T()
  P()
  let Wr = 1000; let Vr = Wr * 60; let Hr = Vr * 60; let _r = Hr * 24; let s0 = _r * 7; let a0 = _r * 365.25
  Ph.exports = function (t, e) {
    e = e || {}
    let r = typeof t
    if (r === 'string' && t.length > 0)
      return u0(t)
    if (r === 'number' && isFinite(t)) {
      return e.long
        ? c0(t)
        : l0(t)
    }
    throw new Error(`val is not a non-empty string or a valid number. val=${JSON.stringify(t)}`)
  }
  function u0(t) {
    if (t = String(t), !(t.length > 100)) {
      let e = /^(-?(?:\d+(?:\.\d+)?|\.\d+)) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(t)
      if (e) {
        let r = Number.parseFloat(e[1]); let n = (e[2] || 'ms').toLowerCase()
        switch (n) {
          case 'years':
          case 'year':
          case 'yrs':
          case 'yr':
          case 'y':
            return r * a0
          case 'weeks':
          case 'week':
          case 'w':
            return r * s0
          case 'days':
          case 'day':
          case 'd':
            return r * _r
          case 'hours':
          case 'hour':
          case 'hrs':
          case 'hr':
          case 'h':
            return r * Hr
          case 'minutes':
          case 'minute':
          case 'mins':
          case 'min':
          case 'm':
            return r * Vr
          case 'seconds':
          case 'second':
          case 'secs':
          case 'sec':
          case 's':
            return r * Wr
          case 'milliseconds':
          case 'millisecond':
          case 'msecs':
          case 'msec':
          case 'ms':
            return r
          default:
        }
      }
    }
  }
  function l0(t) {
    let e = Math.abs(t)
    return e >= _r
      ? `${Math.round(t / _r)}d`
      : e >= Hr
        ? `${Math.round(t / Hr)}h`
        : e >= Vr
          ? `${Math.round(t / Vr)}m`
          : e >= Wr
            ? `${Math.round(t / Wr)}s`
            : `${t}ms`
  }
  function c0(t) {
    let e = Math.abs(t)
    return e >= _r
      ? Wi(t, e, _r, 'day')
      : e >= Hr
        ? Wi(t, e, Hr, 'hour')
        : e >= Vr
          ? Wi(t, e, Vr, 'minute')
          : e >= Wr
            ? Wi(t, e, Wr, 'second')
            : `${t} ms`
  }
  function Wi(t, e, r, n) {
    let i = e >= r * 1.5
    return `${Math.round(t / r)} ${n}${i ? 's' : ''}`
  }
})
let Rh = H((JC, Oh) => {
  x()
  T()
  P()
  function f0(t) {
    r.debug = r, r.default = r, r.coerce = c, r.disable = o, r.enable = i, r.enabled = u, r.humanize = Th(), r.destroy = f, Object.keys(t).forEach((d) => {
      r[d] = t[d]
    }), r.names = [], r.skips = [], r.formatters = {}
    function e(d) {
      let h = 0
      for (let m = 0; m < d.length; m++)
        h = (h << 5) - h + d.charCodeAt(m), h |= 0
      return r.colors[Math.abs(h) % r.colors.length]
    }
    r.selectColor = e
    function r(d) {
      let h; let m = null; let g; let I
      function S(...b) {
        if (!S.enabled)
          return
        let _ = S; let w = Number(new Date()); let R = w - (h || w)
        _.diff = R, _.prev = h, _.curr = w, h = w, b[0] = r.coerce(b[0]), typeof b[0] != 'string' && b.unshift('%O')
        let A = 0
        b[0] = b[0].replace(/%([a-z%])/gi, (O, v) => {
          if (O === '%%')
            return '%'
          A++
          let B = r.formatters[v]
          if (typeof B == 'function') {
            let D = b[A]
            O = B.call(_, D), b.splice(A, 1), A--
          }
          return O
        }), r.formatArgs.call(_, b), (_.log || r.log).apply(_, b)
      }
      return S.namespace = d, S.useColors = r.useColors(), S.color = r.selectColor(d), S.extend = n, S.destroy = r.destroy, Object.defineProperty(S, 'enabled', {
        enumerable: true,
        configurable: false,
        get: () => m !== null
          ? m
          : (g !== r.namespaces && (g = r.namespaces, I = r.enabled(d)), I),
        set: (b) => {
          m = b
        },
      }), typeof r.init == 'function' && r.init(S), S
    }
    function n(d, h) {
      let m = r(this.namespace + (typeof h > 'u'
        ? ':'
        : h) + d)
      return m.log = this.log, m
    }
    function i(d) {
      r.save(d), r.namespaces = d, r.names = [], r.skips = []
      let h = (typeof d == 'string'
        ? d
        : '').trim().replace(/\s+/g, ',').split(',').filter(Boolean)
      for (let m of h) {
        m[0] === '-'
          ? r.skips.push(m.slice(1))
          : r.names.push(m)
      }
    }
    function s(d, h) {
      let m = 0; let g = 0; let I = -1; let S = 0
      for (;m < d.length;) {
        if (g < h.length && (h[g] === d[m] || h[g] === '*')) {
          h[g] === '*'
            ? (I = g, S = m, g++)
            : (m++, g++)
        }
        else if (I !== -1) {
          g = I + 1, S++, m = S
        }
        else {
          return false
        }
      }
      for (;g < h.length && h[g] === '*';)
        g++
      return g === h.length
    }
    function o() {
      let d = [
        ...r.names,
        ...r.skips.map(h => `-${h}`),
      ].join(',')
      return r.enable(''), d
    }
    function u(d) {
      for (let h of r.skips) {
        if (s(d, h))
          return false
      }
      for (let h of r.names) {
        if (s(d, h))
          return true
      }
      return false
    }
    function c(d) {
      return d instanceof Error
        ? d.stack || d.message
        : d
    }
    function f() {
      console.warn('Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.')
    }
    return r.enable(r.load()), r
  }
  Oh.exports = f0
})
let Yt = H((ze, Vi) => {
  x()
  T()
  P()
  ze.formatArgs = h0
  ze.save = p0
  ze.load = g0
  ze.useColors = d0
  ze.storage = y0()
  ze.destroy = (() => {
    let t = false
    return () => {
      t || (t = true, console.warn('Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.'))
    }
  })()
  ze.colors = [
    '#0000CC',
    '#0000FF',
    '#0033CC',
    '#0033FF',
    '#0066CC',
    '#0066FF',
    '#0099CC',
    '#0099FF',
    '#00CC00',
    '#00CC33',
    '#00CC66',
    '#00CC99',
    '#00CCCC',
    '#00CCFF',
    '#3300CC',
    '#3300FF',
    '#3333CC',
    '#3333FF',
    '#3366CC',
    '#3366FF',
    '#3399CC',
    '#3399FF',
    '#33CC00',
    '#33CC33',
    '#33CC66',
    '#33CC99',
    '#33CCCC',
    '#33CCFF',
    '#6600CC',
    '#6600FF',
    '#6633CC',
    '#6633FF',
    '#66CC00',
    '#66CC33',
    '#9900CC',
    '#9900FF',
    '#9933CC',
    '#9933FF',
    '#99CC00',
    '#99CC33',
    '#CC0000',
    '#CC0033',
    '#CC0066',
    '#CC0099',
    '#CC00CC',
    '#CC00FF',
    '#CC3300',
    '#CC3333',
    '#CC3366',
    '#CC3399',
    '#CC33CC',
    '#CC33FF',
    '#CC6600',
    '#CC6633',
    '#CC9900',
    '#CC9933',
    '#CCCC00',
    '#CCCC33',
    '#FF0000',
    '#FF0033',
    '#FF0066',
    '#FF0099',
    '#FF00CC',
    '#FF00FF',
    '#FF3300',
    '#FF3333',
    '#FF3366',
    '#FF3399',
    '#FF33CC',
    '#FF33FF',
    '#FF6600',
    '#FF6633',
    '#FF9900',
    '#FF9933',
    '#FFCC00',
    '#FFCC33',
  ]
  function d0() {
    if (typeof window < 'u' && window.process && (window.process.type === 'renderer' || window.process.__nwjs))
      return true
    if (typeof navigator < 'u' && navigator.userAgent && /(edge|trident)\/(\d+)/.test(navigator.userAgent.toLowerCase()))
      return false
    let t
    return typeof document < 'u' && document.documentElement && document.documentElement.style && document.documentElement.style.WebkitAppearance || typeof window < 'u' && window.console && (window.console.firebug || window.console.exception && window.console.table) || typeof navigator < 'u' && navigator.userAgent && (t = navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/)) && parseInt(t[1], 10) >= 31 || typeof navigator < 'u' && navigator.userAgent && navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/)
  }
  function h0(t) {
    if (t[0] = `${(this.useColors ? '%c' : '') + this.namespace + (this.useColors ? ' %c' : ' ') + t[0] + (this.useColors ? '%c ' : ' ')}+${Vi.exports.humanize(this.diff)}`, !this.useColors)
      return
    let e = `color: ${this.color}`
    t.splice(1, 0, e, 'color: inherit')
    let r = 0; let n = 0
    t[0].replace(/%[a-z%]/gi, (i) => {
      i !== '%%' && (r++, i === '%c' && (n = r))
    }), t.splice(n, 0, e)
  }
  ze.log = console.debug || console.log || (() => {})
  function p0(t) {
    try {
      t
        ? ze.storage.setItem('debug', t)
        : ze.storage.removeItem('debug')
    }
    catch {}
  }
  function g0() {
    let t
    try {
      t = ze.storage.getItem('debug') || ze.storage.getItem('DEBUG')
    }
    catch {}
    return !t && typeof L < 'u' && 'env' in L && (t = L.env.DEBUG), t
  }
  function y0() {
    try {
      return localStorage
    }
    catch {}
  }
  Vi.exports = Rh()(ze)
  let { formatters: b0 } = Vi.exports
  b0.j = function (t) {
    try {
      return JSON.stringify(t)
    }
    catch (e) {
      return `[UnexpectedJSONParseError]: ${e.message}`
    }
  }
})
let Mh = H((yM, Ch) => {
  x()
  T()
  P()
  let m0 = Eh(); let { EventEmitter: _0 } = (Vt(), ge(Wt)); let kh = Ih(); let pe = zs(); let ae = Yt()('mqtt-packet:parser'); let Gs = class t extends _0 {
    constructor() {
      super(), this.parser = this.constructor.parser
    }

    static parser(e) {
      return this instanceof t
        ? (this.settings = e || {}, this._states = [
            '_parseHeader',
            '_parseLength',
            '_parsePayload',
            '_newPacket',
          ], this._resetState(), this)
        : new t().parser(e)
    }

    _resetState() {
      ae('_resetState: resetting packet, error, _list, and _stateCounter'), this.packet = new kh(), this.error = null, this._list = m0(), this._stateCounter = 0
    }

    parse(e) {
      for (this.error && this._resetState(), this._list.append(e), ae('parse: current state: %s', this._states[this._stateCounter]); (this.packet.length !== -1 || this._list.length > 0) && this[this._states[this._stateCounter]]() && !this.error;)
        this._stateCounter++, ae('parse: state complete. _stateCounter is now: %d', this._stateCounter), ae('parse: packet.length: %d, buffer list length: %d', this.packet.length, this._list.length), this._stateCounter >= this._states.length && (this._stateCounter = 0)
      return ae('parse: exited while loop. packet: %d, buffer list length: %d', this.packet.length, this._list.length), this._list.length
    }

    _parseHeader() {
      let e = this._list.readUInt8(0); let r = e >> pe.CMD_SHIFT
      this.packet.cmd = pe.types[r]
      let n = e & 15; let i = pe.requiredHeaderFlags[r]
      return i != null && n !== i
        ? this._emitError(new Error(pe.requiredHeaderFlagsErrors[r]))
        : (this.packet.retain = (e & pe.RETAIN_MASK) !== 0, this.packet.qos = e >> pe.QOS_SHIFT & pe.QOS_MASK, this.packet.qos > 2
            ? this._emitError(new Error('Packet must not have both QoS bits set to 1'))
            : (this.packet.dup = (e & pe.DUP_MASK) !== 0, ae('_parseHeader: packet: %o', this.packet), this._list.consume(1), true))
    }

    _parseLength() {
      let e = this._parseVarByteNum(true)
      return e && (this.packet.length = e.value, this._list.consume(e.bytes)), ae('_parseLength %d', e.value), !!e
    }

    _parsePayload() {
      ae('_parsePayload: payload %O', this._list)
      let e = false
      if (this.packet.length === 0 || this._list.length >= this.packet.length) {
        switch (this._pos = 0, this.packet.cmd) {
          case 'connect':
            this._parseConnect()
            break
          case 'connack':
            this._parseConnack()
            break
          case 'publish':
            this._parsePublish()
            break
          case 'puback':
          case 'pubrec':
          case 'pubrel':
          case 'pubcomp':
            this._parseConfirmation()
            break
          case 'subscribe':
            this._parseSubscribe()
            break
          case 'suback':
            this._parseSuback()
            break
          case 'unsubscribe':
            this._parseUnsubscribe()
            break
          case 'unsuback':
            this._parseUnsuback()
            break
          case 'pingreq':
          case 'pingresp':
            break
          case 'disconnect':
            this._parseDisconnect()
            break
          case 'auth':
            this._parseAuth()
            break
          default:
            this._emitError(new Error('Not supported'))
        }
        e = true
      }
      return ae('_parsePayload complete result: %s', e), e
    }

    _parseConnect() {
      ae('_parseConnect')
      let e; let r; let n; let i; let s = {}; let o = this.packet; let u = this._parseString()
      if (u === null)
        return this._emitError(new Error('Cannot parse protocolId'))
      if (u !== 'MQTT' && u !== 'MQIsdp')
        return this._emitError(new Error('Invalid protocolId'))
      if (o.protocolId = u, this._pos >= this._list.length)
        return this._emitError(new Error('Packet too short'))
      if (o.protocolVersion = this._list.readUInt8(this._pos), o.protocolVersion >= 128 && (o.bridgeMode = true, o.protocolVersion = o.protocolVersion - 128), o.protocolVersion !== 3 && o.protocolVersion !== 4 && o.protocolVersion !== 5)
        return this._emitError(new Error('Invalid protocol version'))
      if (this._pos++, this._pos >= this._list.length)
        return this._emitError(new Error('Packet too short'))
      if (this._list.readUInt8(this._pos) & 1)
        return this._emitError(new Error('Connect flag bit 0 must be 0, but got 1'))
      s.username = this._list.readUInt8(this._pos) & pe.USERNAME_MASK, s.password = this._list.readUInt8(this._pos) & pe.PASSWORD_MASK, s.will = this._list.readUInt8(this._pos) & pe.WILL_FLAG_MASK
      let c = !!(this._list.readUInt8(this._pos) & pe.WILL_RETAIN_MASK); let f = (this._list.readUInt8(this._pos) & pe.WILL_QOS_MASK) >> pe.WILL_QOS_SHIFT
      if (s.will) {
        o.will = {}, o.will.retain = c, o.will.qos = f
      }
      else {
        if (c)
          return this._emitError(new Error('Will Retain Flag must be set to zero when Will Flag is set to 0'))
        if (f)
          return this._emitError(new Error('Will QoS must be set to zero when Will Flag is set to 0'))
      }
      if (o.clean = (this._list.readUInt8(this._pos) & pe.CLEAN_SESSION_MASK) !== 0, this._pos++, o.keepalive = this._parseNum(), o.keepalive === -1)
        return this._emitError(new Error('Packet too short'))
      if (o.protocolVersion === 5) {
        let h = this._parseProperties()
        Object.getOwnPropertyNames(h).length && (o.properties = h)
      }
      let d = this._parseString()
      if (d === null)
        return this._emitError(new Error('Packet too short'))
      if (o.clientId = d, ae('_parseConnect: packet.clientId: %s', o.clientId), s.will) {
        if (o.protocolVersion === 5) {
          let h = this._parseProperties()
          Object.getOwnPropertyNames(h).length && (o.will.properties = h)
        }
        if (e = this._parseString(), e === null)
          return this._emitError(new Error('Cannot parse will topic'))
        if (o.will.topic = e, ae('_parseConnect: packet.will.topic: %s', o.will.topic), r = this._parseBuffer(), r === null)
          return this._emitError(new Error('Cannot parse will payload'))
        o.will.payload = r, ae('_parseConnect: packet.will.paylaod: %s', o.will.payload)
      }
      if (s.username) {
        if (i = this._parseString(), i === null)
          return this._emitError(new Error('Cannot parse username'))
        o.username = i, ae('_parseConnect: packet.username: %s', o.username)
      }
      if (s.password) {
        if (n = this._parseBuffer(), n === null)
          return this._emitError(new Error('Cannot parse password'))
        o.password = n
      }
      return this.settings = o, ae('_parseConnect: complete'), o
    }

    _parseConnack() {
      ae('_parseConnack')
      let e = this.packet
      if (this._list.length < 1)
        return null
      let r = this._list.readUInt8(this._pos++)
      if (r > 1)
        return this._emitError(new Error('Invalid connack flags, bits 7-1 must be set to 0'))
      if (e.sessionPresent = !!(r & pe.SESSIONPRESENT_MASK), this.settings.protocolVersion === 5) {
        this._list.length >= 2
          ? e.reasonCode = this._list.readUInt8(this._pos++)
          : e.reasonCode = 0
      }
      else {
        if (this._list.length < 2)
          return null
        e.returnCode = this._list.readUInt8(this._pos++)
      }
      if (e.returnCode === -1 || e.reasonCode === -1)
        return this._emitError(new Error('Cannot parse return code'))
      if (this.settings.protocolVersion === 5) {
        let n = this._parseProperties()
        Object.getOwnPropertyNames(n).length && (e.properties = n)
      }
      ae('_parseConnack: complete')
    }

    _parsePublish() {
      ae('_parsePublish')
      let e = this.packet
      if (e.topic = this._parseString(), e.topic === null)
        return this._emitError(new Error('Cannot parse topic'))
      if (!(e.qos > 0 && !this._parseMessageId())) {
        if (this.settings.protocolVersion === 5) {
          let r = this._parseProperties()
          Object.getOwnPropertyNames(r).length && (e.properties = r)
        }
        e.payload = this._list.slice(this._pos, e.length), ae('_parsePublish: payload from buffer list: %o', e.payload)
      }
    }

    _parseSubscribe() {
      ae('_parseSubscribe')
      let e = this.packet; let r; let n; let i; let s; let o; let u; let c
      if (e.subscriptions = [], !!this._parseMessageId()) {
        if (this.settings.protocolVersion === 5) {
          let f = this._parseProperties()
          Object.getOwnPropertyNames(f).length && (e.properties = f)
        }
        if (e.length <= 0)
          return this._emitError(new Error('Malformed subscribe, no payload specified'))
        for (;this._pos < e.length;) {
          if (r = this._parseString(), r === null)
            return this._emitError(new Error('Cannot parse topic'))
          if (this._pos >= e.length)
            return this._emitError(new Error('Malformed Subscribe Payload'))
          if (n = this._parseByte(), this.settings.protocolVersion === 5) {
            if (n & 192)
              return this._emitError(new Error('Invalid subscribe topic flag bits, bits 7-6 must be 0'))
          }
          else if (n & 252) {
            return this._emitError(new Error('Invalid subscribe topic flag bits, bits 7-2 must be 0'))
          }
          if (i = n & pe.SUBSCRIBE_OPTIONS_QOS_MASK, i > 2)
            return this._emitError(new Error('Invalid subscribe QoS, must be <= 2'))
          if (u = (n >> pe.SUBSCRIBE_OPTIONS_NL_SHIFT & pe.SUBSCRIBE_OPTIONS_NL_MASK) !== 0, o = (n >> pe.SUBSCRIBE_OPTIONS_RAP_SHIFT & pe.SUBSCRIBE_OPTIONS_RAP_MASK) !== 0, s = n >> pe.SUBSCRIBE_OPTIONS_RH_SHIFT & pe.SUBSCRIBE_OPTIONS_RH_MASK, s > 2)
            return this._emitError(new Error('Invalid retain handling, must be <= 2'))
          c = { topic: r, qos: i }, this.settings.protocolVersion === 5
            ? (c.nl = u, c.rap = o, c.rh = s)
            : this.settings.bridgeMode && (c.rh = 0, c.rap = true, c.nl = true), ae('_parseSubscribe: push subscription `%s` to subscription', c), e.subscriptions.push(c)
        }
      }
    }

    _parseSuback() {
      ae('_parseSuback')
      let e = this.packet
      if (this.packet.granted = [], !!this._parseMessageId()) {
        if (this.settings.protocolVersion === 5) {
          let r = this._parseProperties()
          Object.getOwnPropertyNames(r).length && (e.properties = r)
        }
        if (e.length <= 0)
          return this._emitError(new Error('Malformed suback, no payload specified'))
        for (;this._pos < this.packet.length;) {
          let r = this._list.readUInt8(this._pos++)
          if (this.settings.protocolVersion === 5) {
            if (!pe.MQTT5_SUBACK_CODES[r])
              return this._emitError(new Error('Invalid suback code'))
          }
          else if (r > 2 && r !== 128) {
            return this._emitError(new Error('Invalid suback QoS, must be 0, 1, 2 or 128'))
          }
          this.packet.granted.push(r)
        }
      }
    }

    _parseUnsubscribe() {
      ae('_parseUnsubscribe')
      let e = this.packet
      if (e.unsubscriptions = [], !!this._parseMessageId()) {
        if (this.settings.protocolVersion === 5) {
          let r = this._parseProperties()
          Object.getOwnPropertyNames(r).length && (e.properties = r)
        }
        if (e.length <= 0)
          return this._emitError(new Error('Malformed unsubscribe, no payload specified'))
        for (;this._pos < e.length;) {
          let r = this._parseString()
          if (r === null)
            return this._emitError(new Error('Cannot parse topic'))
          ae('_parseUnsubscribe: push topic `%s` to unsubscriptions', r), e.unsubscriptions.push(r)
        }
      }
    }

    _parseUnsuback() {
      ae('_parseUnsuback')
      let e = this.packet
      if (!this._parseMessageId())
        return this._emitError(new Error('Cannot parse messageId'))
      if ((this.settings.protocolVersion === 3 || this.settings.protocolVersion === 4) && e.length !== 2)
        return this._emitError(new Error('Malformed unsuback, payload length must be 2'))
      if (e.length <= 0)
        return this._emitError(new Error('Malformed unsuback, no payload specified'))
      if (this.settings.protocolVersion === 5) {
        let r = this._parseProperties()
        for (Object.getOwnPropertyNames(r).length && (e.properties = r), e.granted = []; this._pos < this.packet.length;) {
          let n = this._list.readUInt8(this._pos++)
          if (!pe.MQTT5_UNSUBACK_CODES[n])
            return this._emitError(new Error('Invalid unsuback code'))
          this.packet.granted.push(n)
        }
      }
    }

    _parseConfirmation() {
      ae('_parseConfirmation: packet.cmd: `%s`', this.packet.cmd)
      let e = this.packet
      if (this._parseMessageId(), this.settings.protocolVersion === 5) {
        if (e.length > 2) {
          switch (e.reasonCode = this._parseByte(), this.packet.cmd) {
            case 'puback':
            case 'pubrec':
              if (!pe.MQTT5_PUBACK_PUBREC_CODES[e.reasonCode])
                return this._emitError(new Error(`Invalid ${this.packet.cmd} reason code`))
              break
            case 'pubrel':
            case 'pubcomp':
              if (!pe.MQTT5_PUBREL_PUBCOMP_CODES[e.reasonCode])
                return this._emitError(new Error(`Invalid ${this.packet.cmd} reason code`))
              break
          }
          ae('_parseConfirmation: packet.reasonCode `%d`', e.reasonCode)
        }
        else {
          e.reasonCode = 0
        }
        if (e.length > 3) {
          let r = this._parseProperties()
          Object.getOwnPropertyNames(r).length && (e.properties = r)
        }
      }
      return true
    }

    _parseDisconnect() {
      let e = this.packet
      if (ae('_parseDisconnect'), this.settings.protocolVersion === 5) {
        this._list.length > 0
          ? (e.reasonCode = this._parseByte(), pe.MQTT5_DISCONNECT_CODES[e.reasonCode] || this._emitError(new Error('Invalid disconnect reason code')))
          : e.reasonCode = 0
        let r = this._parseProperties()
        Object.getOwnPropertyNames(r).length && (e.properties = r)
      }
      return ae('_parseDisconnect result: true'), true
    }

    _parseAuth() {
      ae('_parseAuth')
      let e = this.packet
      if (this.settings.protocolVersion !== 5)
        return this._emitError(new Error('Not supported auth packet for this version MQTT'))
      if (e.reasonCode = this._parseByte(), !pe.MQTT5_AUTH_CODES[e.reasonCode])
        return this._emitError(new Error('Invalid auth reason code'))
      let r = this._parseProperties()
      return Object.getOwnPropertyNames(r).length && (e.properties = r), ae('_parseAuth: result: true'), true
    }

    _parseMessageId() {
      let e = this.packet
      return e.messageId = this._parseNum(), e.messageId === null
        ? (this._emitError(new Error('Cannot parse messageId')), false)
        : (ae('_parseMessageId: packet.messageId %d', e.messageId), true)
    }

    _parseString(e) {
      let r = this._parseNum(); let n = r + this._pos
      if (r === -1 || n > this._list.length || n > this.packet.length)
        return null
      let i = this._list.toString('utf8', this._pos, n)
      return this._pos += r, ae('_parseString: result: %s', i), i
    }

    _parseStringPair() {
      return ae('_parseStringPair'), {
        name: this._parseString(),
        value: this._parseString(),
      }
    }

    _parseBuffer() {
      let e = this._parseNum(); let r = e + this._pos
      if (e === -1 || r > this._list.length || r > this.packet.length)
        return null
      let n = this._list.slice(this._pos, r)
      return this._pos += e, ae('_parseBuffer: result: %o', n), n
    }

    _parseNum() {
      if (this._list.length - this._pos < 2)
        return -1
      let e = this._list.readUInt16BE(this._pos)
      return this._pos += 2, ae('_parseNum: result: %s', e), e
    }

    _parse4ByteNum() {
      if (this._list.length - this._pos < 4)
        return -1
      let e = this._list.readUInt32BE(this._pos)
      return this._pos += 4, ae('_parse4ByteNum: result: %s', e), e
    }

    _parseVarByteNum(e) {
      ae('_parseVarByteNum')
      let r = 4; let n = 0; let i = 1; let s = 0; let o = false; let u; let c = this._pos ? this._pos : 0
      for (;n < r && c + n < this._list.length;) {
        if (u = this._list.readUInt8(c + n++), s += i * (u & pe.VARBYTEINT_MASK), i *= 128, (u & pe.VARBYTEINT_FIN_MASK) === 0) {
          o = true
          break
        }
        if (this._list.length <= n)
          break
      }
      return !o && n === r && this._list.length >= n && this._emitError(new Error('Invalid variable byte integer')), c && (this._pos += n), o
        ? e
          ? o = { bytes: n, value: s }
          : o = s
        : o = false, ae('_parseVarByteNum: result: %o', o), o
    }

    _parseByte() {
      let e
      return this._pos < this._list.length && (e = this._list.readUInt8(this._pos), this._pos++), ae('_parseByte: result: %o', e), e
    }

    _parseByType(e) {
      switch (ae('_parseByType: type: %s', e), e) {
        case 'byte':
          return this._parseByte() !== 0
        case 'int8':
          return this._parseByte()
        case 'int16':
          return this._parseNum()
        case 'int32':
          return this._parse4ByteNum()
        case 'var':
          return this._parseVarByteNum()
        case 'string':
          return this._parseString()
        case 'pair':
          return this._parseStringPair()
        case 'binary':
          return this._parseBuffer()
      }
    }

    _parseProperties() {
      ae('_parseProperties')
      let e = this._parseVarByteNum(); let n = this._pos + e; let i = {}
      for (;this._pos < n;) {
        let s = this._parseByte()
        if (!s)
          return this._emitError(new Error('Cannot parse property code type')), false
        let o = pe.propertiesCodes[s]
        if (!o)
          return this._emitError(new Error('Unknown property')), false
        if (o === 'userProperties') {
          i[o] || (i[o] = Object.create(null))
          let u = this._parseByType(pe.propertiesTypes[o])
          if (i[o][u.name]) {
            if (Array.isArray(i[o][u.name])) {
              i[o][u.name].push(u.value)
            }
            else {
              let c = i[o][u.name]
              i[o][u.name] = [c], i[o][u.name].push(u.value)
            }
          }
          else {
            i[o][u.name] = u.value
          }
          continue
        }
        i[o]
          ? Array.isArray(i[o])
            ? i[o].push(this._parseByType(pe.propertiesTypes[o]))
            : (i[o] = [i[o]], i[o].push(this._parseByType(pe.propertiesTypes[o])))
          : i[o] = this._parseByType(pe.propertiesTypes[o])
      }
      return i
    }

    _newPacket() {
      return ae('_newPacket'), this.packet && (this._list.consume(this.packet.length), ae('_newPacket: parser emit packet: packet.cmd: %s, packet.payload: %s, packet.length: %d', this.packet.cmd, this.packet.payload, this.packet.length), this.emit('packet', this.packet)), ae('_newPacket: new packet'), this.packet = new kh(), this._pos = 0, true
    }

    _emitError(e) {
      ae('_emitError', e), this.error = e, this.emit('error', e)
    }
  }
  Ch.exports = Gs
})
let qh = H((xM, Lh) => {
  x()
  T()
  P()
  let { Buffer: Sn } = (Re(), ge(Be)); let w0 = 65536; let Bh = {}; let v0 = Sn.isBuffer(Sn.from([1, 2]).subarray(0, 1))
  function Nh(t) {
    let e = Sn.allocUnsafe(2)
    return e.writeUInt8(t >> 8, 0), e.writeUInt8(t & 255, 1), e
  }
  function S0() {
    for (let t = 0; t < w0; t++)
      Bh[t] = Nh(t)
  }
  function E0(t) {
    let r = 0; let n = 0; let i = Sn.allocUnsafe(4)
    do
      r = t % 128 | 0, t = t / 128 | 0, t > 0 && (r = r | 128), i.writeUInt8(r, n++)
    while (t > 0 && n < 4)
    return t > 0 && (n = 0), v0
      ? i.subarray(0, n)
      : i.slice(0, n)
  }
  function A0(t) {
    let e = Sn.allocUnsafe(4)
    return e.writeUInt32BE(t, 0), e
  }
  Lh.exports = {
    cache: Bh,
    generateCache: S0,
    generateNumber: Nh,
    genBufVariableByteInt: E0,
    generate4ByteBuffer: A0,
  }
})
let Dh = H((LM, Qs) => {
  x()
  T()
  P()
  typeof L > 'u' || !L.version || L.version.indexOf('v0.') === 0 || L.version.indexOf('v1.') === 0 && L.version.indexOf('v1.8.') !== 0
    ? Qs.exports = { nextTick: I0 }
    : Qs.exports = L
  function I0(t, e, r, n) {
    if (typeof t != 'function')
      throw new TypeError('"callback" argument must be a function')
    let i = arguments.length; let s; let o
    switch (i) {
      case 0:
      case 1:
        return L.nextTick(t)
      case 2:
        return L.nextTick(() => {
          t.call(null, e)
        })
      case 3:
        return L.nextTick(() => {
          t.call(null, e, r)
        })
      case 4:
        return L.nextTick(() => {
          t.call(null, e, r, n)
        })
      default:
        for (s = new Array(i - 1), o = 0; o < s.length;)
          s[o++] = arguments[o]
        return L.nextTick(() => {
          t.apply(null, s)
        })
    }
  }
})
let Js = H((zM, zh) => {
  x()
  T()
  P()
  let ue = zs(); let { Buffer: se } = (Re(), ge(Be)); let x0 = se.allocUnsafe(0); let P0 = se.from([0]); let En = qh(); let T0 = Dh().nextTick; let Ze = Yt()('mqtt-packet:writeToStream'); let Hi = En.cache; let O0 = En.generateNumber; let R0 = En.generateCache; let Ks = En.genBufVariableByteInt; let k0 = En.generate4ByteBuffer; let We = Ys; let zi = true
  function Vh(t, e, r) {
    switch (Ze('generate called'), e.cork && (e.cork(), T0(C0, e)), zi && (zi = false, R0()), Ze('generate: packet.cmd: %s', t.cmd), t.cmd) {
      case 'connect':
        return M0(t, e, r)
      case 'connack':
        return B0(t, e, r)
      case 'publish':
        return N0(t, e, r)
      case 'puback':
      case 'pubrec':
      case 'pubrel':
      case 'pubcomp':
        return L0(t, e, r)
      case 'subscribe':
        return q0(t, e, r)
      case 'suback':
        return D0(t, e, r)
      case 'unsubscribe':
        return U0(t, e, r)
      case 'unsuback':
        return F0(t, e, r)
      case 'pingreq':
      case 'pingresp':
        return j0(t, e, r)
      case 'disconnect':
        return $0(t, e, r)
      case 'auth':
        return W0(t, e, r)
      default:
        return e.destroy(new Error('Unknown command')), false
    }
  }
  Object.defineProperty(Vh, 'cacheNumbers', {
    get() {
      return We === Ys
    },
    set(t) {
      t
        ? ((!Hi || Object.keys(Hi).length === 0) && (zi = true), We = Ys)
        : (zi = false, We = V0)
    },
  })
  function C0(t) {
    t.uncork()
  }
  function M0(t, e, r) {
    let n = t || {}; let i = n.protocolId || 'MQTT'; let s = n.protocolVersion || 4; let o = n.will; let u = n.clean; let c = n.keepalive || 0; let f = n.clientId || ''; let d = n.username; let h = n.password; let m = n.properties
    u === undefined && (u = true)
    let g = 0
    if (!i || typeof i != 'string' && !se.isBuffer(i))
      return e.destroy(new Error('Invalid protocolId')), false
    if (g += i.length + 2, s !== 3 && s !== 4 && s !== 5)
      return e.destroy(new Error('Invalid protocol version')), false
    if (g += 1, (typeof f == 'string' || se.isBuffer(f)) && (f || s >= 4) && (f || u)) {
      g += se.byteLength(f) + 2
    }
    else {
      if (s < 4)
        return e.destroy(new Error('clientId must be supplied before 3.1.1')), false
      if (u * 1 === 0)
        return e.destroy(new Error('clientId must be given if cleanSession set to 0')), false
    }
    if (typeof c != 'number' || c < 0 || c > 65535 || c % 1 !== 0)
      return e.destroy(new Error('Invalid keepalive')), false
    g += 2, g += 1
    let I, S
    if (s === 5) {
      if (I = Jt(e, m), !I)
        return false
      g += I.length
    }
    if (o) {
      if (typeof o != 'object')
        return e.destroy(new Error('Invalid will')), false
      if (!o.topic || typeof o.topic != 'string')
        return e.destroy(new Error('Invalid will topic')), false
      if (g += se.byteLength(o.topic) + 2, g += 2, o.payload) {
        if (o.payload.length >= 0) {
          typeof o.payload == 'string'
            ? g += se.byteLength(o.payload)
            : g += o.payload.length
        }
        else {
          return e.destroy(new Error('Invalid will payload')), false
        }
      }
      if (S = {}, s === 5) {
        if (S = Jt(e, o.properties), !S)
          return false
        g += S.length
      }
    }
    let b = false
    if (d != null) {
      if (Wh(d))
        b = true, g += se.byteLength(d) + 2
      else
        return e.destroy(new Error('Invalid username')), false
    }
    if (h != null) {
      if (!b)
        return e.destroy(new Error('Username is required to use password')), false
      if (Wh(h))
        g += Hh(h) + 2
      else
        return e.destroy(new Error('Invalid password')), false
    }
    e.write(ue.CONNECT_HEADER), et(e, g), zr(e, i), n.bridgeMode && (s += 128), e.write(s === 131
      ? ue.VERSION131
      : s === 132
        ? ue.VERSION132
        : s === 4
          ? ue.VERSION4
          : s === 5
            ? ue.VERSION5
            : ue.VERSION3)
    let _ = 0
    return _ |= d != null
      ? ue.USERNAME_MASK
      : 0, _ |= h != null
      ? ue.PASSWORD_MASK
      : 0, _ |= o && o.retain
      ? ue.WILL_RETAIN_MASK
      : 0, _ |= o && o.qos
      ? o.qos << ue.WILL_QOS_SHIFT
      : 0, _ |= o ? ue.WILL_FLAG_MASK : 0, _ |= u ? ue.CLEAN_SESSION_MASK : 0, e.write(se.from([_])), We(e, c), s === 5 && I.write(), zr(e, f), o && (s === 5 && S.write(), wr(e, o.topic), zr(e, o.payload)), d != null && zr(e, d), h != null && zr(e, h), true
  }
  function B0(t, e, r) {
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = n === 5
      ? i.reasonCode
      : i.returnCode; let o = i.properties; let u = 2
    if (typeof s != 'number')
      return e.destroy(new Error('Invalid return code')), false
    let c = null
    if (n === 5) {
      if (c = Jt(e, o), !c)
        return false
      u += c.length
    }
    return e.write(ue.CONNACK_HEADER), et(e, u), e.write(i.sessionPresent ? ue.SESSIONPRESENT_HEADER : P0), e.write(se.from([s])), c?.write(), true
  }
  function N0(t, e, r) {
    Ze('publish: packet: %o', t)
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.qos || 0; let o = i.retain ? ue.RETAIN_MASK : 0; let u = i.topic; let c = i.payload || x0; let f = i.messageId; let d = i.properties; let h = 0
    if (typeof u == 'string')
      h += se.byteLength(u) + 2
    else if (se.isBuffer(u))
      h += u.length + 2
    else
      return e.destroy(new Error('Invalid topic')), false
    if (se.isBuffer(c)
      ? h += c.length
      : h += se.byteLength(c), s && typeof f != 'number') {
      return e.destroy(new Error('Invalid messageId')), false
    }
    s && (h += 2)
    let m = null
    if (n === 5) {
      if (m = Jt(e, d), !m)
        return false
      h += m.length
    }
    return e.write(ue.PUBLISH_HEADER[s][i.dup ? 1 : 0][o ? 1 : 0]), et(e, h), We(e, Hh(u)), e.write(u), s > 0 && We(e, f), m?.write(), Ze('publish: payload: %o', c), e.write(c)
  }
  function L0(t, e, r) {
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.cmd || 'puback'; let o = i.messageId; let u = i.dup && s === 'pubrel'
      ? ue.DUP_MASK
      : 0; let c = 0; let f = i.reasonCode; let d = i.properties; let h = n === 5
      ? 3
      : 2
    if (s === 'pubrel' && (c = 1), typeof o != 'number')
      return e.destroy(new Error('Invalid messageId')), false
    let m = null
    if (n === 5 && typeof d == 'object') {
      if (m = An(e, d, r, h), !m)
        return false
      h += m.length
    }
    return e.write(ue.ACKS[s][c][u][0]), h === 3 && (h += f !== 0
      ? 1
      : -1), et(e, h), We(e, o), n === 5 && h !== 2 && e.write(se.from([f])), m !== null
      ? m.write()
      : h === 4 && e.write(se.from([0])), true
  }
  function q0(t, e, r) {
    Ze('subscribe: packet: ')
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.dup ? ue.DUP_MASK : 0; let o = i.messageId; let u = i.subscriptions; let c = i.properties; let f = 0
    if (typeof o != 'number')
      return e.destroy(new Error('Invalid messageId')), false
    f += 2
    let d = null
    if (n === 5) {
      if (d = Jt(e, c), !d)
        return false
      f += d.length
    }
    if (typeof u == 'object' && u.length) {
      for (let m = 0; m < u.length; m += 1) {
        let g = u[m].topic; let I = u[m].qos
        if (typeof g != 'string')
          return e.destroy(new Error('Invalid subscriptions - invalid topic')), false
        if (typeof I != 'number')
          return e.destroy(new Error('Invalid subscriptions - invalid qos')), false
        if (n === 5) {
          if (typeof (u[m].nl || false) != 'boolean')
            return e.destroy(new Error('Invalid subscriptions - invalid No Local')), false
          if (typeof (u[m].rap || false) != 'boolean')
            return e.destroy(new Error('Invalid subscriptions - invalid Retain as Published')), false
          let _ = u[m].rh || 0
          if (typeof _ != 'number' || _ > 2)
            return e.destroy(new Error('Invalid subscriptions - invalid Retain Handling')), false
        }
        f += se.byteLength(g) + 2 + 1
      }
    }
    else {
      return e.destroy(new Error('Invalid subscriptions')), false
    }
    Ze('subscribe: writing to stream: %o', ue.SUBSCRIBE_HEADER), e.write(ue.SUBSCRIBE_HEADER[1][s ? 1 : 0][0]), et(e, f), We(e, o), d !== null && d.write()
    let h = true
    for (let m of u) {
      let { topic: g, qos: I } = m; let S = +m.nl; let b = +m.rap; let _ = m.rh; let w
      wr(e, g), w = ue.SUBSCRIBE_OPTIONS_QOS[I], n === 5 && (w |= S ? ue.SUBSCRIBE_OPTIONS_NL : 0, w |= b ? ue.SUBSCRIBE_OPTIONS_RAP : 0, w |= _ ? ue.SUBSCRIBE_OPTIONS_RH[_] : 0), h = e.write(se.from([w]))
    }
    return h
  }
  function D0(t, e, r) {
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.messageId; let o = i.granted; let u = i.properties; let c = 0
    if (typeof s != 'number')
      return e.destroy(new Error('Invalid messageId')), false
    if (c += 2, typeof o == 'object' && o.length) {
      for (let d = 0; d < o.length; d += 1) {
        if (typeof o[d] != 'number')
          return e.destroy(new Error('Invalid qos vector')), false
        c += 1
      }
    }
    else {
      return e.destroy(new Error('Invalid qos vector')), false
    }
    let f = null
    if (n === 5) {
      if (f = An(e, u, r, c), !f)
        return false
      c += f.length
    }
    return e.write(ue.SUBACK_HEADER), et(e, c), We(e, s), f !== null && f.write(), e.write(se.from(o))
  }
  function U0(t, e, r) {
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.messageId; let o = i.dup ? ue.DUP_MASK : 0; let u = i.unsubscriptions; let c = i.properties; let f = 0
    if (typeof s != 'number')
      return e.destroy(new Error('Invalid messageId')), false
    if (f += 2, typeof u == 'object' && u.length) {
      for (let m = 0; m < u.length; m += 1) {
        if (typeof u[m] != 'string')
          return e.destroy(new Error('Invalid unsubscriptions')), false
        f += se.byteLength(u[m]) + 2
      }
    }
    else {
      return e.destroy(new Error('Invalid unsubscriptions')), false
    }
    let d = null
    if (n === 5) {
      if (d = Jt(e, c), !d)
        return false
      f += d.length
    }
    e.write(ue.UNSUBSCRIBE_HEADER[1][o ? 1 : 0][0]), et(e, f), We(e, s), d !== null && d.write()
    let h = true
    for (let m = 0; m < u.length; m++)
      h = wr(e, u[m])
    return h
  }
  function F0(t, e, r) {
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.messageId; let o = i.dup ? ue.DUP_MASK : 0; let u = i.granted; let c = i.properties; let f = i.cmd; let d = 0; let h = 2
    if (typeof s != 'number')
      return e.destroy(new Error('Invalid messageId')), false
    if (n === 5) {
      if (typeof u == 'object' && u.length) {
        for (let g = 0; g < u.length; g += 1) {
          if (typeof u[g] != 'number')
            return e.destroy(new Error('Invalid qos vector')), false
          h += 1
        }
      }
      else {
        return e.destroy(new Error('Invalid qos vector')), false
      }
    }
    let m = null
    if (n === 5) {
      if (m = An(e, c, r, h), !m)
        return false
      h += m.length
    }
    return e.write(ue.ACKS[f][d][o][0]), et(e, h), We(e, s), m !== null && m.write(), n === 5 && e.write(se.from(u)), true
  }
  function j0(t, e, r) {
    return e.write(ue.EMPTY[t.cmd])
  }
  function $0(t, e, r) {
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.reasonCode; let o = i.properties; let u = n === 5
      ? 1
      : 0; let c = null
    if (n === 5) {
      if (c = An(e, o, r, u), !c)
        return false
      u += c.length
    }
    return e.write(se.from([ue.codes.disconnect << 4])), et(e, u), n === 5 && e.write(se.from([s])), c !== null && c.write(), true
  }
  function W0(t, e, r) {
    let n = r ? r.protocolVersion : 4; let i = t || {}; let s = i.reasonCode; let o = i.properties; let u = n === 5
      ? 1
      : 0
    n !== 5 && e.destroy(new Error('Invalid mqtt version for auth packet'))
    let c = An(e, o, r, u)
    return c
      ? (u += c.length, e.write(se.from([ue.codes.auth << 4])), et(e, u), e.write(se.from([s])), c !== null && c.write(), true)
      : false
  }
  var Uh = {}
  function et(t, e) {
    if (e > ue.VARBYTEINT_MAX)
      return t.destroy(new Error(`Invalid variable byte integer: ${e}`)), false
    let r = Uh[e]
    return r || (r = Ks(e), e < 16384 && (Uh[e] = r)), Ze('writeVarByteInt: writing to stream: %o', r), t.write(r)
  }
  function wr(t, e) {
    let r = se.byteLength(e)
    return We(t, r), Ze('writeString: %s', e), t.write(e, 'utf8')
  }
  function Fh(t, e, r) {
    wr(t, e), wr(t, r)
  }
  function Ys(t, e) {
    return Ze('writeNumberCached: number: %d', e), Ze('writeNumberCached: %o', Hi[e]), t.write(Hi[e])
  }
  function V0(t, e) {
    let r = O0(e)
    return Ze('writeNumberGenerated: %o', r), t.write(r)
  }
  function H0(t, e) {
    let r = k0(e)
    return Ze('write4ByteNumber: %o', r), t.write(r)
  }
  function zr(t, e) {
    typeof e == 'string'
      ? wr(t, e)
      : e
        ? (We(t, e.length), t.write(e))
        : We(t, 0)
  }
  function Jt(t, e) {
    if (typeof e != 'object' || e.length != null) {
      return {
        length: 1,
        write() {
          $h(t, {}, 0)
        },
      }
    }
    let r = 0
    function n(s, o) {
      let u = ue.propertiesTypes[s]; let c = 0
      switch (u) {
        case 'byte': {
          if (typeof o != 'boolean')
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += 2
          break
        }
        case 'int8': {
          if (typeof o != 'number' || o < 0 || o > 255)
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += 2
          break
        }
        case 'binary': {
          if (o && o === null)
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += 1 + se.byteLength(o) + 2
          break
        }
        case 'int16': {
          if (typeof o != 'number' || o < 0 || o > 65535)
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += 3
          break
        }
        case 'int32': {
          if (typeof o != 'number' || o < 0 || o > 4294967295)
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += 5
          break
        }
        case 'var': {
          if (typeof o != 'number' || o < 0 || o > 268435455)
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += 1 + se.byteLength(Ks(o))
          break
        }
        case 'string': {
          if (typeof o != 'string')
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += 3 + se.byteLength(o.toString())
          break
        }
        case 'pair': {
          if (typeof o != 'object')
            return t.destroy(new Error(`Invalid ${s}: ${o}`)), false
          c += Object.getOwnPropertyNames(o).reduce((f, d) => {
            let h = o[d]
            return Array.isArray(h)
              ? f += h.reduce((m, g) => (m += 3 + se.byteLength(d.toString()) + 2 + se.byteLength(g.toString()), m), 0)
              : f += 3 + se.byteLength(d.toString()) + 2 + se.byteLength(o[d].toString()), f
          }, 0)
          break
        }
        default:
          return t.destroy(new Error(`Invalid property ${s}: ${o}`)), false
      }
      return c
    }
    if (e) {
      for (let s in e) {
        let o = 0; let u = 0; let c = e[s]
        if (c !== undefined) {
          if (Array.isArray(c)) {
            for (let f = 0; f < c.length; f++) {
              if (u = n(s, c[f]), !u)
                return false
              o += u
            }
          }
          else {
            if (u = n(s, c), !u)
              return false
            o = u
          }
          if (!o)
            return false
          r += o
        }
      }
    }
    return {
      length: se.byteLength(Ks(r)) + r,
      write() {
        $h(t, e, r)
      },
    }
  }
  function An(t, e, r, n) {
    let i = ['reasonString', 'userProperties']; let s = r && r.properties && r.properties.maximumPacketSize
      ? r.properties.maximumPacketSize
      : 0; let o = Jt(t, e)
    if (s) {
      for (;n + o.length > s;) {
        let u = i.shift()
        if (u && e[u])
          delete e[u], o = Jt(t, e)
        else
          return false
      }
    }
    return o
  }
  function jh(t, e, r) {
    switch (ue.propertiesTypes[e]) {
      case 'byte': {
        t.write(se.from([ue.properties[e]])), t.write(se.from([+r]))
        break
      }
      case 'int8': {
        t.write(se.from([ue.properties[e]])), t.write(se.from([r]))
        break
      }
      case 'binary': {
        t.write(se.from([ue.properties[e]])), zr(t, r)
        break
      }
      case 'int16': {
        t.write(se.from([ue.properties[e]])), We(t, r)
        break
      }
      case 'int32': {
        t.write(se.from([ue.properties[e]])), H0(t, r)
        break
      }
      case 'var': {
        t.write(se.from([ue.properties[e]])), et(t, r)
        break
      }
      case 'string': {
        t.write(se.from([ue.properties[e]])), wr(t, r)
        break
      }
      case 'pair': {
        Object.getOwnPropertyNames(r).forEach((i) => {
          let s = r[i]
          Array.isArray(s)
            ? s.forEach((o) => {
                t.write(se.from([ue.properties[e]])), Fh(t, i.toString(), o.toString())
              })
            : (t.write(se.from([ue.properties[e]])), Fh(t, i.toString(), s.toString()))
        })
        break
      }
      default:
        return t.destroy(new Error(`Invalid property ${e} value: ${r}`)), false
    }
  }
  function $h(t, e, r) {
    et(t, r)
    for (let n in e) {
      if (Object.hasOwn(e, n) && e[n] != null) {
        let i = e[n]
        if (Array.isArray(i)) {
          for (let s = 0; s < i.length; s++)
            jh(t, n, i[s])
        }
        else {
          jh(t, n, i)
        }
      }
    }
  }
  function Hh(t) {
    return t
      ? t instanceof se
        ? t.length
        : se.byteLength(t)
      : 0
  }
  function Wh(t) {
    return typeof t == 'string' || t instanceof se
  }
  zh.exports = Vh
})
let Kh = H((r2, Qh) => {
  x()
  T()
  P()
  let z0 = Js(); let { EventEmitter: G0 } = (Vt(), ge(Wt)); let { Buffer: Gh } = (Re(), ge(Be))
  function Q0(t, e) {
    let r = new Xs()
    return z0(t, r, e), r.concat()
  }
  var Xs = class extends G0 {
    constructor() {
      super(), this._array = new Array(20), this._i = 0
    }

    write(e) {
      return this._array[this._i++] = e, true
    }

    concat() {
      let e = 0; let r = new Array(this._array.length); let n = this._array; let i = 0; let s
      for (s = 0; s < n.length && n[s] !== undefined; s++) {
        typeof n[s] != 'string'
          ? r[s] = n[s].length
          : r[s] = Gh.byteLength(n[s]), e += r[s]
      }
      let o = Gh.allocUnsafe(e)
      for (s = 0; s < n.length && n[s] !== undefined; s++) {
        typeof n[s] != 'string'
          ? (n[s].copy(o, i), i += r[s])
          : (o.write(n[s], i), i += r[s])
      }
      return o
    }

    destroy(e) {
      e && this.emit('error', e)
    }
  }
  Qh.exports = Q0
})
let Yh = H((Gi) => {
  x()
  T()
  P()
  Gi.parser = Mh().parser
  Gi.generate = Kh()
  Gi.writeToStream = Js()
})
let Xh = H((S2, Jh) => {
  x()
  T()
  P()
  Jh.exports = K0
  function Gr(t) {
    return t instanceof $
      ? $.from(t)
      : new t.constructor(t.buffer.slice(), t.byteOffset, t.length)
  }
  function K0(t) {
    if (t = t || {}, t.circles)
      return Y0(t)
    let e = new Map()
    if (e.set(Date, o => new Date(o)), e.set(Map, (o, u) => new Map(n(Array.from(o), u))), e.set(Set, (o, u) => new Set(n(Array.from(o), u))), t.constructorHandlers) {
      for (let o of t.constructorHandlers)
        e.set(o[0], o[1])
    }
    let r = null
    return t.proto ? s : i
    function n(o, u) {
      let c = Object.keys(o); let f = new Array(c.length)
      for (let d = 0; d < c.length; d++) {
        let h = c[d]; let m = o[h]
        typeof m != 'object' || m === null
          ? f[h] = m
          : m.constructor !== Object && (r = e.get(m.constructor))
            ? f[h] = r(m, u)
            : ArrayBuffer.isView(m)
              ? f[h] = Gr(m)
              : f[h] = u(m)
      }
      return f
    }
    function i(o) {
      if (typeof o != 'object' || o === null)
        return o
      if (Array.isArray(o))
        return n(o, i)
      if (o.constructor !== Object && (r = e.get(o.constructor)))
        return r(o, i)
      let u = {}
      for (let c in o) {
        if (Object.hasOwnProperty.call(o, c) === false)
          continue
        let f = o[c]
        typeof f != 'object' || f === null
          ? u[c] = f
          : f.constructor !== Object && (r = e.get(f.constructor))
            ? u[c] = r(f, i)
            : ArrayBuffer.isView(f)
              ? u[c] = Gr(f)
              : u[c] = i(f)
      }
      return u
    }
    function s(o) {
      if (typeof o != 'object' || o === null)
        return o
      if (Array.isArray(o))
        return n(o, s)
      if (o.constructor !== Object && (r = e.get(o.constructor)))
        return r(o, s)
      let u = {}
      for (let c in o) {
        let f = o[c]
        typeof f != 'object' || f === null
          ? u[c] = f
          : f.constructor !== Object && (r = e.get(f.constructor))
            ? u[c] = r(f, s)
            : ArrayBuffer.isView(f)
              ? u[c] = Gr(f)
              : u[c] = s(f)
      }
      return u
    }
  }
  function Y0(t) {
    let e = []; let r = []; let n = new Map()
    if (n.set(Date, c => new Date(c)), n.set(Map, (c, f) => new Map(s(Array.from(c), f))), n.set(Set, (c, f) => new Set(s(Array.from(c), f))), t.constructorHandlers) {
      for (let c of t.constructorHandlers)
        n.set(c[0], c[1])
    }
    let i = null
    return t.proto ? u : o
    function s(c, f) {
      let d = Object.keys(c); let h = new Array(d.length)
      for (let m = 0; m < d.length; m++) {
        let g = d[m]; let I = c[g]
        if (typeof I != 'object' || I === null) {
          h[g] = I
        }
        else if (I.constructor !== Object && (i = n.get(I.constructor))) {
          h[g] = i(I, f)
        }
        else if (ArrayBuffer.isView(I)) {
          h[g] = Gr(I)
        }
        else {
          let S = e.indexOf(I)
          S !== -1
            ? h[g] = r[S]
            : h[g] = f(I)
        }
      }
      return h
    }
    function o(c) {
      if (typeof c != 'object' || c === null)
        return c
      if (Array.isArray(c))
        return s(c, o)
      if (c.constructor !== Object && (i = n.get(c.constructor)))
        return i(c, o)
      let f = {}
      e.push(c), r.push(f)
      for (let d in c) {
        if (Object.hasOwnProperty.call(c, d) === false)
          continue
        let h = c[d]
        if (typeof h != 'object' || h === null) {
          f[d] = h
        }
        else if (h.constructor !== Object && (i = n.get(h.constructor))) {
          f[d] = i(h, o)
        }
        else if (ArrayBuffer.isView(h)) {
          f[d] = Gr(h)
        }
        else {
          let m = e.indexOf(h)
          m !== -1
            ? f[d] = r[m]
            : f[d] = o(h)
        }
      }
      return e.pop(), r.pop(), f
    }
    function u(c) {
      if (typeof c != 'object' || c === null)
        return c
      if (Array.isArray(c))
        return s(c, u)
      if (c.constructor !== Object && (i = n.get(c.constructor)))
        return i(c, u)
      let f = {}
      e.push(c), r.push(f)
      for (let d in c) {
        let h = c[d]
        if (typeof h != 'object' || h === null) {
          f[d] = h
        }
        else if (h.constructor !== Object && (i = n.get(h.constructor))) {
          f[d] = i(h, u)
        }
        else if (ArrayBuffer.isView(h)) {
          f[d] = Gr(h)
        }
        else {
          let m = e.indexOf(h)
          m !== -1
            ? f[d] = r[m]
            : f[d] = u(h)
        }
      }
      return e.pop(), r.pop(), f
    }
  }
})
let ep = H((C2, Zh) => {
  x()
  T()
  P()
  Zh.exports = Xh()()
})
let Zs = H((Qi) => {
  x()
  T()
  P()
  Object.defineProperty(Qi, '__esModule', { value: true })
  Qi.validateTopic = tp
  Qi.validateTopics = J0
  function tp(t) {
    let e = t.split('/')
    for (let r = 0; r < e.length; r++) {
      if (e[r] !== '+') {
        if (e[r] === '#')
          return r === e.length - 1
        if (e[r].includes('+') || e[r].includes('#'))
          return false
      }
    }
    return true
  }
  function J0(t) {
    if (t.length === 0)
      return 'empty_topic_list'
    for (let e = 0; e < t.length; e++) {
      if (!tp(t[e]))
        return t[e]
    }
    return null
  }
})
let ra = H((ta) => {
  x()
  T()
  P()
  Object.defineProperty(ta, '__esModule', { value: true })
  let X0 = Qt(); let Z0 = { objectMode: true }; let eS = { clean: true }; let ea = class {
    options
    _inflights
    constructor(e) {
      this.options = e || {}, this.options = {
        ...eS,
        ...e,
      }, this._inflights = new Map()
    }

    put(e, r) {
      return this._inflights.set(e.messageId, e), r && r(), this
    }

    createStream() {
      let e = new X0.Readable(Z0); let r = []; let n = false; let i = 0
      return this._inflights.forEach((s, o) => {
        r.push(s)
      }), e._read = () => {
        !n && i < r.length
          ? e.push(r[i++])
          : e.push(null)
      }, e.destroy = (s) => {
        if (!n) {
          return n = true, setTimeout(() => {
            e.emit('close')
          }, 0), e
        }
      }, e
    }

    del(e, r) {
      let n = this._inflights.get(e.messageId)
      return n
        ? (this._inflights.delete(e.messageId), r(null, n))
        : r && r(new Error('missing packet')), this
    }

    get(e, r) {
      let n = this._inflights.get(e.messageId)
      return n
        ? r(null, n)
        : r && r(new Error('missing packet')), this
    }

    close(e) {
      this.options.clean && (this._inflights = null), e && e()
    }
  }
  ta.default = ea
})
let rp = H((uB, tS) => {
  tS.exports = { version: '5.17.0' }
})
let Tt = H((ut) => {
  x()
  T()
  P()
  Object.defineProperty(ut, '__esModule', { value: true })
  ut.MQTTJS_VERSION = ut.nextTick = ut.ErrorWithSubackPacket = ut.ErrorWithReasonCode = undefined
  ut.applyMixin = rS
  let na = class t extends Error {
    code
    constructor(e, r) {
      super(e), this.code = r, Object.setPrototypeOf(this, t.prototype), Object.getPrototypeOf(this).name = 'ErrorWithReasonCode'
    }
  }
  ut.ErrorWithReasonCode = na
  let ia = class t extends Error {
    packet
    constructor(e, r) {
      super(e), this.packet = r, Object.setPrototypeOf(this, t.prototype), Object.getPrototypeOf(this).name = 'ErrorWithSubackPacket'
    }
  }
  ut.ErrorWithSubackPacket = ia
  function rS(t, e, r = false) {
    let n = [e]
    for (;;) {
      let i = n[0]; let s = Object.getPrototypeOf(i)
      if (s?.prototype)
        n.unshift(s)
      else
        break
    }
    for (let i of n) {
      for (let s of Object.getOwnPropertyNames(i.prototype))
        (r || s !== 'constructor') && Object.defineProperty(t.prototype, s, Object.getOwnPropertyDescriptor(i.prototype, s) ?? Object.create(null))
    }
  }
  ut.nextTick = typeof L?.nextTick == 'function'
    ? L.nextTick
    : (t) => {
        setTimeout(t, 0)
      }
  ut.MQTTJS_VERSION = rp().version
})
let ip = H((oa) => {
  x()
  T()
  P()
  Object.defineProperty(oa, '__esModule', { value: true })
  let nS = Tt(); let np = [
    0,
    16,
    128,
    131,
    135,
    144,
    145,
    151,
    153,
  ]; let iS = 148; let oS = 130; let Ki = (t, e, r, n, i = iS) => {
    n?.discardParsedPackets(), (!n || n.isCurrent()) && t._cleanUp(true), r(), t.emit('error', new nS.ErrorWithReasonCode(e, i))
  }; let Yi = (t, e, r) => {
    r(), t.emit('error', e)
  }; let sS = (t, e, r, n) => {
    t.log('handlePublish: packet %o', e), r = typeof r < 'u'
      ? r
      : t.noop
    let i = e.topic.toString(); let s = e.payload; let { qos: o } = e; let { messageId: u } = e; let { options: c } = t
    if (t.options.protocolVersion === 5) {
      let f
      if (e.properties && (f = e.properties.topicAlias), typeof f < 'u') {
        let d = t.topicAliasRecv
        if (!d) {
          t.log('handlePublish :: received unexpected topic alias. alias: %d', f), Ki(t, 'Received a PUBLISH Topic Alias but no Topic Alias Maximum was advertised', r, n)
          return
        }
        if (i.length === 0) {
          if (f > 0 && f <= 65535) {
            let h = d.getTopicByAlias(f)
            if (h) {
              i = h, e.topic = i, t.log('handlePublish :: topic complemented by alias. topic: %s - alias: %d', i, f)
            }
            else {
              t.log('handlePublish :: unregistered topic alias. alias: %d', f), Ki(t, 'Received unregistered Topic Alias', r, n, oS)
              return
            }
          }
          else {
            t.log('handlePublish :: topic alias out of range. alias: %d', f), Ki(t, `Received Topic Alias ${f} is outside the valid range 1-65535`, r, n)
            return
          }
        }
        else if (d.put(i, f)) {
          t.log('handlePublish :: registered topic: %s - alias: %d', i, f)
        }
        else {
          t.log('handlePublish :: topic alias outside the advertised maximum. alias: %d - max: %d', f, d.max), Ki(t, `Received Topic Alias ${f} is outside the advertised Topic Alias Maximum range 1-${d.max}`, r, n)
          return
        }
      }
    }
    switch (t.log('handlePublish: qos %d', o), o) {
      case 2: {
        c.customHandleAcks(i, s, e, (f, d) => {
          if (typeof f == 'number' && (d = f, f = null), f)
            return Yi(t, f, r)
          if (!np.includes(d))
            return Yi(t, new Error('Wrong reason code for pubrec'), r)
          if (d) {
            t._sendPacket({ cmd: 'pubrec', messageId: u, reasonCode: d }, r)
          }
          else {
            if (!t._trackIncomingQoS2Publish(u, r, n))
              return
            t.incomingStore.put(e, () => {
              t._sendPacket({ cmd: 'pubrec', messageId: u }, r)
            })
          }
        })
        break
      }
      case 1: {
        c.customHandleAcks(i, s, e, (f, d) => {
          if (typeof f == 'number' && (d = f, f = null), f)
            return Yi(t, f, r)
          if (!np.includes(d))
            return Yi(t, new Error('Wrong reason code for puback'), r)
          d || t.emit('message', i, s, e), t.handleMessage(e, (h) => {
            if (h)
              return r && r(h)
            t._sendPacket({ cmd: 'puback', messageId: u, reasonCode: d }, r)
          })
        })
        break
      }
      case 0:
        t.emit('message', i, s, e), t.handleMessage(e, r)
        break
      default:
        t.log('handlePublish: unknown QoS. Doing nothing.')
        break
    }
  }
  oa.default = sS
})
let op = H((sa) => {
  x()
  T()
  P()
  Object.defineProperty(sa, '__esModule', { value: true })
  let In = Tt(); let xn = 130; let Qr = (t, e, r) => {
    t.log('handleAuth :: %s', e.message), r?.discardParsedPackets(), (!r || r.isCurrent()) && t._cleanUp(true), t.emit('error', e)
  }; let aS = (t, e, r) => {
    let { options: n } = t; let i = n.protocolVersion; let s = i === 5
      ? e.reasonCode
      : e.returnCode
    if (i !== 5) {
      Qr(t, new In.ErrorWithReasonCode(`Protocol error: Auth packets are only supported in MQTT 5. Your version:${i}`, xn), r)
      return
    }
    let o = t._authenticationMethod
    if (!o) {
      Qr(t, new In.ErrorWithReasonCode('Protocol error: Auth packet received but enhanced authentication was not requested', xn), r)
      return
    }
    if (e.properties?.authenticationMethod !== o) {
      Qr(t, new In.ErrorWithReasonCode(`Protocol error: Auth packet Authentication Method does not match the "${o}" sent in CONNECT`, xn), r)
      return
    }
    t.handleAuth(e, (u, c) => {
      if (u) {
        Qr(t, u, r)
        return
      }
      if (s === 0) {
        t.log('handleAuth :: authentication exchange completed successfully')
        return
      }
      if (s === 24) {
        if (!c) {
          Qr(t, new In.ErrorWithReasonCode('Protocol error: No auth packet to continue the authentication exchange', xn), r)
          return
        }
        t.reconnecting = false, t._sendPacket(c)
        return
      }
      Qr(t, new In.ErrorWithReasonCode(`Protocol error: Auth packet reason code ${s} is not one a broker may send`, xn), r)
    })
  }
  sa.default = aS
})
let Pn = H((Ot) => {
  x()
  T()
  P()
  Object.defineProperty(Ot, '__esModule', { value: true })
  Ot.ReasonCodes = undefined
  let aa = Tt()
  Ot.ReasonCodes = {
    0: '',
    1: 'Unacceptable protocol version',
    2: 'Identifier rejected',
    3: 'Server unavailable',
    4: 'Bad username or password',
    5: 'Not authorized',
    16: 'No matching subscribers',
    17: 'No subscription existed',
    128: 'Unspecified error',
    129: 'Malformed Packet',
    130: 'Protocol Error',
    131: 'Implementation specific error',
    132: 'Unsupported Protocol Version',
    133: 'Client Identifier not valid',
    134: 'Bad User Name or Password',
    135: 'Not authorized',
    136: 'Server unavailable',
    137: 'Server busy',
    138: 'Banned',
    139: 'Server shutting down',
    140: 'Bad authentication method',
    141: 'Keep Alive timeout',
    142: 'Session taken over',
    143: 'Topic Filter invalid',
    144: 'Topic Name invalid',
    145: 'Packet identifier in use',
    146: 'Packet Identifier not found',
    147: 'Receive Maximum exceeded',
    148: 'Topic Alias invalid',
    149: 'Packet too large',
    150: 'Message rate too high',
    151: 'Quota exceeded',
    152: 'Administrative action',
    153: 'Payload format invalid',
    154: 'Retain not supported',
    155: 'QoS not supported',
    156: 'Use another server',
    157: 'Server moved',
    158: 'Shared Subscriptions not supported',
    159: 'Connection rate exceeded',
    160: 'Maximum connect time',
    161: 'Subscription Identifiers not supported',
    162: 'Wildcard Subscriptions not supported',
  }
  let uS = {
    publish: ['puback', 'pubrec', 'pubcomp'],
    pubrel: ['pubcomp'],
    subscribe: ['suback'],
    unsubscribe: ['unsuback'],
  }; let lS = (t, e) => {
    let { messageId: r } = e; let n = e.cmd; let i = null; let s = t.outgoing[r]; let o = s ? s.cb : null; let u = null
    if (!o) {
      t.log('_handleAck :: Server sent an ack in error. Ignoring.')
      return
    }
    if (!uS[s.cmd]?.includes(n)) {
      t.log('_handleAck :: %s does not answer the pending %s on message id %d. Ignoring.', n, s.cmd, r), t.emit('error', new Error(`Protocol error: ${n} does not answer the ${s.cmd} pending on message id ${r}`))
      return
    }
    switch (t.log('_handleAck :: packet type', n), n) {
      case 'pubcomp':
      case 'puback': {
        let c = e.reasonCode
        c && c > 0 && c !== 16
          ? (u = new aa.ErrorWithReasonCode(`Publish error: ${Ot.ReasonCodes[c]}`, c), t._removeOutgoingAndStoreMessage(r, () => {
              o(u, e)
            }))
          : t._removeOutgoingAndStoreMessage(r, o)
        break
      }
      case 'pubrec': {
        i = { cmd: 'pubrel', qos: 2, messageId: r }
        let c = e.reasonCode
        c && c > 0 && c !== 16
          ? (u = new aa.ErrorWithReasonCode(`Publish error: ${Ot.ReasonCodes[c]}`, c), t._removeOutgoingAndStoreMessage(r, () => {
              o(u, e)
            }))
          : t._sendPacket(i)
        break
      }
      case 'suback': {
        delete t.outgoing[r], t.messageIdProvider.deallocate(r)
        let c = e.granted; let f = t.messageIdToTopic[r]
        for (let d = 0; d < c.length; d++) {
          let h = c[d]
          if ((h & 128) !== 0) {
            u = new Error(`Subscribe error: ${Ot.ReasonCodes[h]}`), u.code = h
            let m = f?.[d]
            m !== undefined && delete t._resubscribeTopics[m]
          }
        }
        delete t.messageIdToTopic[r], t._invokeStoreProcessingQueue(), o(u, e)
        break
      }
      case 'unsuback': {
        delete t.outgoing[r], t.messageIdProvider.deallocate(r), t._invokeStoreProcessingQueue()
        let c = (e.granted ?? []).find(f => (f & 128) !== 0)
        c !== undefined && (u = new aa.ErrorWithReasonCode(`Unsubscribe error: ${Ot.ReasonCodes[c]}`, c)), o(u, e)
        break
      }
      default:
        t.emit('error', new Error('unrecognized packet type'))
    }
    t.disconnecting && Object.keys(t.outgoing).length === 0 && t.emit('outgoingEmpty')
  }
  Ot.default = lS
})
let cp = H((Xi) => {
  x()
  T()
  P()
  Object.defineProperty(Xi, '__esModule', { value: true })
  Xi.LRUCache = undefined
  let Kr = typeof performance == 'object' && performance && typeof performance.now == 'function'
    ? performance
    : Date; let ap = new Set(); let ua = typeof L == 'object' && L
    ? L
    : {}; let up = (t, e, r, n) => {
    typeof ua.emitWarning == 'function'
      ? ua.emitWarning(t, e, r, n)
      : console.error(`[${r}] ${e}: ${t}`)
  }; let Ji = globalThis.AbortController; let sp = globalThis.AbortSignal
  if (typeof Ji > 'u') {
    sp = class {
      onabort
      _onabort = []
      reason
      aborted = false
      addEventListener(n, i) {
        this._onabort.push(i)
      }
    }, Ji = class {
      constructor() {
        e()
      }

      signal = new sp()
      abort(n) {
        if (!this.signal.aborted) {
          this.signal.reason = n, this.signal.aborted = true
          for (let i of this.signal._onabort)
            i(n)
          this.signal.onabort?.(n)
        }
      }
    }
    let t = ua.env?.LRU_CACHE_IGNORE_AC_WARNING !== '1'; let e = () => {
      t && (t = false, up('AbortController is not defined. If using lru-cache in node 14, load an AbortController polyfill from the `node-abort-controller` package. A minimal polyfill is provided for use by LRUCache.fetch(), but it should not be relied upon in other contexts (eg, passing it to other APIs that use AbortController/AbortSignal might have undesirable effects). You may disable this with LRU_CACHE_IGNORE_AC_WARNING=1 in the env.', 'NO_ABORT_CONTROLLER', 'ENOTSUP', e))
    }
  }
  let cS = t => !ap.has(t); let JB = Symbol('type'); let Xt = t => t && t === Math.floor(t) && t > 0 && isFinite(t); let lp = t => Xt(t)
    ? t <= 2 ** 8
      ? Uint8Array
      : t <= 2 ** 16
        ? Uint16Array
        : t <= 2 ** 32
          ? Uint32Array
          : t <= Number.MAX_SAFE_INTEGER
            ? Yr
            : null
    : null; var Yr = class extends Array {
    constructor(e) {
      super(e), this.fill(0)
    }
  }; let la = class t {
    heap
    length
    static #u = false
    static create(e) {
      let r = lp(e)
      if (!r)
        return []
      t.#u = true
      let n = new t(e, r)
      return t.#u = false, n
    }

    constructor(e, r) {
      if (!t.#u)
        throw new TypeError('instantiate Stack using Stack.create(n)')
      this.heap = new r(e), this.length = 0
    }

    push(e) {
      this.heap[this.length++] = e
    }

    pop() {
      return this.heap[--this.length]
    }
  }; let ca = class t {
    #u
    #f
    #g
    #y
    #R
    #k
    ttl
    ttlResolution
    ttlAutopurge
    updateAgeOnGet
    updateAgeOnHas
    allowStale
    noDisposeOnSet
    noUpdateTTL
    maxEntrySize
    sizeCalculation
    noDeleteOnFetchRejection
    noDeleteOnStaleGet
    allowStaleOnFetchAbort
    allowStaleOnFetchRejection
    ignoreFetchAbort
    #i
    #b
    #n
    #r
    #e
    #l
    #d
    #a
    #o
    #m
    #s
    #_
    #w
    #h
    #v
    #x
    #c
    static unsafeExposeInternals(e) {
      return {
        starts: e.#w,
        ttls: e.#h,
        sizes: e.#_,
        keyMap: e.#n,
        keyList: e.#r,
        valList: e.#e,
        next: e.#l,
        prev: e.#d,
        get head() {
          return e.#a
        },
        get tail() {
          return e.#o
        },
        free: e.#m,
        isBackgroundFetch: r => e.#t(r),
        backgroundFetch: (r, n, i, s) => e.#B(r, n, i, s),
        moveToTail: r => e.#O(r),
        indexes: r => e.#S(r),
        rindexes: r => e.#E(r),
        isStale: r => e.#p(r),
      }
    }

    get max() {
      return this.#u
    }

    get maxSize() {
      return this.#f
    }

    get calculatedSize() {
      return this.#b
    }

    get size() {
      return this.#i
    }

    get fetchMethod() {
      return this.#R
    }

    get memoMethod() {
      return this.#k
    }

    get dispose() {
      return this.#g
    }

    get disposeAfter() {
      return this.#y
    }

    constructor(e) {
      let { max: r = 0, ttl: n, ttlResolution: i = 1, ttlAutopurge: s, updateAgeOnGet: o, updateAgeOnHas: u, allowStale: c, dispose: f, disposeAfter: d, noDisposeOnSet: h, noUpdateTTL: m, maxSize: g = 0, maxEntrySize: I = 0, sizeCalculation: S, fetchMethod: b, memoMethod: _, noDeleteOnFetchRejection: w, noDeleteOnStaleGet: R, allowStaleOnFetchRejection: A, allowStaleOnFetchAbort: y, ignoreFetchAbort: O } = e
      if (r !== 0 && !Xt(r))
        throw new TypeError('max option must be a nonnegative integer')
      let v = r
        ? lp(r)
        : Array
      if (!v)
        throw new Error(`invalid max value: ${r}`)
      if (this.#u = r, this.#f = g, this.maxEntrySize = I || this.#f, this.sizeCalculation = S, this.sizeCalculation) {
        if (!this.#f && !this.maxEntrySize)
          throw new TypeError('cannot set sizeCalculation without setting maxSize or maxEntrySize')
        if (typeof this.sizeCalculation != 'function')
          throw new TypeError('sizeCalculation set to non-function')
      }
      if (_ !== undefined && typeof _ != 'function')
        throw new TypeError('memoMethod must be a function if defined')
      if (this.#k = _, b !== undefined && typeof b != 'function')
        throw new TypeError('fetchMethod must be a function if specified')
      if (this.#R = b, this.#x = !!b, this.#n = new Map(), this.#r = new Array(r).fill(undefined), this.#e = new Array(r).fill(undefined), this.#l = new v(r), this.#d = new v(r), this.#a = 0, this.#o = 0, this.#m = la.create(r), this.#i = 0, this.#b = 0, typeof f == 'function' && (this.#g = f), typeof d == 'function'
        ? (this.#y = d, this.#s = [])
        : (this.#y = undefined, this.#s = undefined), this.#v = !!this.#g, this.#c = !!this.#y, this.noDisposeOnSet = !!h, this.noUpdateTTL = !!m, this.noDeleteOnFetchRejection = !!w, this.allowStaleOnFetchRejection = !!A, this.allowStaleOnFetchAbort = !!y, this.ignoreFetchAbort = !!O, this.maxEntrySize !== 0) {
        if (this.#f !== 0 && !Xt(this.#f))
          throw new TypeError('maxSize must be a positive integer if specified')
        if (!Xt(this.maxEntrySize))
          throw new TypeError('maxEntrySize must be a positive integer if specified')
        this.#j()
      }
      if (this.allowStale = !!c, this.noDeleteOnStaleGet = !!R, this.updateAgeOnGet = !!o, this.updateAgeOnHas = !!u, this.ttlResolution = Xt(i) || i === 0
        ? i
        : 1, this.ttlAutopurge = !!s, this.ttl = n || 0, this.ttl) {
        if (!Xt(this.ttl))
          throw new TypeError('ttl must be a positive integer if specified')
        this.#N()
      }
      if (this.#u === 0 && this.ttl === 0 && this.#f === 0)
        throw new TypeError('At least one of max, maxSize, or ttl is required')
      if (!this.ttlAutopurge && !this.#u && !this.#f) {
        let B = 'LRU_CACHE_UNBOUNDED'
        cS(B) && (ap.add(B), up('TTL caching without ttlAutopurge, max, or maxSize can result in unbounded memory consumption.', 'UnboundedCacheWarning', B, t))
      }
    }

    getRemainingTTL(e) {
      return this.#n.has(e)
        ? 1 / 0
        : 0
    }

    #N() {
      let e = new Yr(this.#u); let r = new Yr(this.#u)
      this.#h = e, this.#w = r, this.#L = (s, o, u = Kr.now()) => {
        if (r[s] = o !== 0
          ? u
          : 0, e[s] = o, o !== 0 && this.ttlAutopurge) {
          let c = setTimeout(() => {
            this.#p(s) && this.#A(this.#r[s], 'expire')
          }, o + 1)
          c.unref && c.unref()
        }
      }, this.#P = (s) => {
        r[s] = e[s] !== 0
          ? Kr.now()
          : 0
      }, this.#I = (s, o) => {
        if (e[o]) {
          let u = e[o]; let c = r[o]
          if (!u || !c)
            return
          s.ttl = u, s.start = c, s.now = n || i()
          let f = s.now - c
          s.remainingTTL = u - f
        }
      }
      let n = 0; let i = () => {
        let s = Kr.now()
        if (this.ttlResolution > 0) {
          n = s
          let o = setTimeout(() => n = 0, this.ttlResolution)
          o.unref && o.unref()
        }
        return s
      }
      this.getRemainingTTL = (s) => {
        let o = this.#n.get(s)
        if (o === undefined)
          return 0
        let u = e[o]; let c = r[o]
        if (!u || !c)
          return 1 / 0
        let f = (n || i()) - c
        return u - f
      }, this.#p = (s) => {
        let o = r[s]; let u = e[s]
        return !!u && !!o && (n || i()) - o > u
      }
    }

    #P = () => {}
    #I = () => {}
    #L = () => {}
    #p = () => false
    #j() {
      let e = new Yr(this.#u)
      this.#b = 0, this.#_ = e, this.#T = (r) => {
        this.#b -= e[r], e[r] = 0
      }, this.#q = (r, n, i, s) => {
        if (this.#t(n))
          return 0
        if (!Xt(i)) {
          if (s) {
            if (typeof s != 'function')
              throw new TypeError('sizeCalculation must be a function')
            if (i = s(n, r), !Xt(i))
              throw new TypeError('sizeCalculation return invalid (expect positive integer)')
          }
          else {
            throw new TypeError('invalid size value (must be positive integer). When maxSize or maxEntrySize is used, sizeCalculation or size must be set.')
          }
        }
        return i
      }, this.#C = (r, n, i) => {
        if (e[r] = n, this.#f) {
          let s = this.#f - e[r]
          for (;this.#b > s;)
            this.#M(true)
        }
        this.#b += e[r], i && (i.entrySize = n, i.totalCalculatedSize = this.#b)
      }
    }

    #T = (e) => {}
    #C = (e, r, n) => {}
    #q = (e, r, n, i) => {
      if (n || i)
        throw new TypeError('cannot set size without setting maxSize or maxEntrySize on cache')
      return 0
    };

    * #S({ allowStale: e = this.allowStale } = {}) {
      if (this.#i) {
        for (let r = this.#o; !(!this.#D(r) || ((e || !this.#p(r)) && (yield r), r === this.#a));)
          r = this.#d[r]
      }
    }

    * #E({ allowStale: e = this.allowStale } = {}) {
      if (this.#i) {
        for (let r = this.#a; !(!this.#D(r) || ((e || !this.#p(r)) && (yield r), r === this.#o));)
          r = this.#l[r]
      }
    }

    #D(e) {
      return e !== undefined && this.#n.get(this.#r[e]) === e
    }

    * entries() {
      for (let e of this.#S())
        this.#e[e] !== undefined && this.#r[e] !== undefined && !this.#t(this.#e[e]) && (yield [this.#r[e], this.#e[e]])
    }

    * rentries() {
      for (let e of this.#E())
        this.#e[e] !== undefined && this.#r[e] !== undefined && !this.#t(this.#e[e]) && (yield [this.#r[e], this.#e[e]])
    }

    * keys() {
      for (let e of this.#S()) {
        let r = this.#r[e]
        r !== undefined && !this.#t(this.#e[e]) && (yield r)
      }
    }

    * rkeys() {
      for (let e of this.#E()) {
        let r = this.#r[e]
        r !== undefined && !this.#t(this.#e[e]) && (yield r)
      }
    }

    * values() {
      for (let e of this.#S())
        this.#e[e] !== undefined && !this.#t(this.#e[e]) && (yield this.#e[e])
    }

    * rvalues() {
      for (let e of this.#E())
        this.#e[e] !== undefined && !this.#t(this.#e[e]) && (yield this.#e[e])
    }

    [Symbol.iterator]() {
      return this.entries()
    }

    [Symbol.toStringTag] = 'LRUCache'
    find(e, r = {}) {
      for (let n of this.#S()) {
        let i = this.#e[n]; let s = this.#t(i)
          ? i.__staleWhileFetching
          : i
        if (s !== undefined && e(s, this.#r[n], this))
          return this.get(this.#r[n], r)
      }
    }

    forEach(e, r = this) {
      for (let n of this.#S()) {
        let i = this.#e[n]; let s = this.#t(i)
          ? i.__staleWhileFetching
          : i
        s !== undefined && e.call(r, s, this.#r[n], this)
      }
    }

    rforEach(e, r = this) {
      for (let n of this.#E()) {
        let i = this.#e[n]; let s = this.#t(i)
          ? i.__staleWhileFetching
          : i
        s !== undefined && e.call(r, s, this.#r[n], this)
      }
    }

    purgeStale() {
      let e = false
      for (let r of this.#E({ allowStale: true }))
        this.#p(r) && (this.#A(this.#r[r], 'expire'), e = true)
      return e
    }

    info(e) {
      let r = this.#n.get(e)
      if (r === undefined)
        return
      let n = this.#e[r]; let i = this.#t(n)
        ? n.__staleWhileFetching
        : n
      if (i === undefined)
        return
      let s = { value: i }
      if (this.#h && this.#w) {
        let o = this.#h[r]; let u = this.#w[r]
        if (o && u) {
          let c = o - (Kr.now() - u)
          s.ttl = c, s.start = Date.now()
        }
      }
      return this.#_ && (s.size = this.#_[r]), s
    }

    dump() {
      let e = []
      for (let r of this.#S({ allowStale: true })) {
        let n = this.#r[r]; let i = this.#e[r]; let s = this.#t(i)
          ? i.__staleWhileFetching
          : i
        if (s === undefined || n === undefined)
          continue
        let o = { value: s }
        if (this.#h && this.#w) {
          o.ttl = this.#h[r]
          let u = Kr.now() - this.#w[r]
          o.start = Math.floor(Date.now() - u)
        }
        this.#_ && (o.size = this.#_[r]), e.unshift([n, o])
      }
      return e
    }

    load(e) {
      this.clear()
      for (let [r, n] of e) {
        if (n.start) {
          let i = Date.now() - n.start
          n.start = Kr.now() - i
        }
        this.set(r, n.value, n)
      }
    }

    set(e, r, n = {}) {
      if (r === undefined)
        return this.delete(e), this
      let { ttl: i = this.ttl, start: s, noDisposeOnSet: o = this.noDisposeOnSet, sizeCalculation: u = this.sizeCalculation, status: c } = n; let { noUpdateTTL: f = this.noUpdateTTL } = n; let d = this.#q(e, r, n.size || 0, u)
      if (this.maxEntrySize && d > this.maxEntrySize)
        return c && (c.set = 'miss', c.maxEntrySizeExceeded = true), this.#A(e, 'set'), this
      let h = this.#i === 0
        ? undefined
        : this.#n.get(e)
      if (h === undefined) {
        h = this.#i === 0
          ? this.#o
          : this.#m.length !== 0
            ? this.#m.pop()
            : this.#i === this.#u
              ? this.#M(false)
              : this.#i, this.#r[h] = e, this.#e[h] = r, this.#n.set(e, h), this.#l[this.#o] = h, this.#d[h] = this.#o, this.#o = h, this.#i++, this.#C(h, d, c), c && (c.set = 'add'), f = false
      }
      else {
        this.#O(h)
        let m = this.#e[h]
        if (r !== m) {
          if (this.#x && this.#t(m)) {
            m.__abortController.abort(new Error('replaced'))
            let { __staleWhileFetching: g } = m
            g !== undefined && !o && (this.#v && this.#g?.(g, e, 'set'), this.#c && this.#s?.push([g, e, 'set']))
          }
          else {
            o || (this.#v && this.#g?.(m, e, 'set'), this.#c && this.#s?.push([m, e, 'set']))
          }
          if (this.#T(h), this.#C(h, d, c), this.#e[h] = r, c) {
            c.set = 'replace'
            let g = m && this.#t(m)
              ? m.__staleWhileFetching
              : m
            g !== undefined && (c.oldValue = g)
          }
        }
        else {
          c && (c.set = 'update')
        }
      }
      if (i !== 0 && !this.#h && this.#N(), this.#h && (f || this.#L(h, i, s), c && this.#I(c, h)), !o && this.#c && this.#s) {
        let m = this.#s; let g
        for (;g = m?.shift();)
          this.#y?.(...g)
      }
      return this
    }

    pop() {
      try {
        for (;this.#i;) {
          let e = this.#e[this.#a]
          if (this.#M(true), this.#t(e)) {
            if (e.__staleWhileFetching)
              return e.__staleWhileFetching
          }
          else if (e !== undefined) {
            return e
          }
        }
      }
      finally {
        if (this.#c && this.#s) {
          let e = this.#s; let r
          for (;r = e?.shift();)
            this.#y?.(...r)
        }
      }
    }

    #M(e) {
      let r = this.#a; let n = this.#r[r]; let i = this.#e[r]
      return this.#x && this.#t(i)
        ? i.__abortController.abort(new Error('evicted'))
        : (this.#v || this.#c) && (this.#v && this.#g?.(i, n, 'evict'), this.#c && this.#s?.push([i, n, 'evict'])), this.#T(r), e && (this.#r[r] = undefined, this.#e[r] = undefined, this.#m.push(r)), this.#i === 1
        ? (this.#a = this.#o = 0, this.#m.length = 0)
        : this.#a = this.#l[r], this.#n.delete(n), this.#i--, r
    }

    has(e, r = {}) {
      let { updateAgeOnHas: n = this.updateAgeOnHas, status: i } = r; let s = this.#n.get(e)
      if (s !== undefined) {
        let o = this.#e[s]
        if (this.#t(o) && o.__staleWhileFetching === undefined)
          return false
        if (this.#p(s))
          i && (i.has = 'stale', this.#I(i, s))
        else
          return n && this.#P(s), i && (i.has = 'hit', this.#I(i, s)), true
      }
      else {
        i && (i.has = 'miss')
      }
      return false
    }

    peek(e, r = {}) {
      let { allowStale: n = this.allowStale } = r; let i = this.#n.get(e)
      if (i === undefined || !n && this.#p(i))
        return
      let s = this.#e[i]
      return this.#t(s)
        ? s.__staleWhileFetching
        : s
    }

    #B(e, r, n, i) {
      let s = r === undefined
        ? undefined
        : this.#e[r]
      if (this.#t(s))
        return s
      let o = new Ji(); let { signal: u } = n
      u?.addEventListener('abort', () => o.abort(u.reason), { signal: o.signal })
      let c = { signal: o.signal, options: n, context: i }; let f = (S, b = false) => {
        let { aborted: _ } = o.signal; let w = n.ignoreFetchAbort && S !== undefined
        if (n.status && (_ && !b
          ? (n.status.fetchAborted = true, n.status.fetchError = o.signal.reason, w && (n.status.fetchAbortIgnored = true))
          : n.status.fetchResolved = true), _ && !w && !b) {
          return h(o.signal.reason)
        }
        let R = g
        return this.#e[r] === g && (S === undefined
          ? R.__staleWhileFetching
            ? this.#e[r] = R.__staleWhileFetching
            : this.#A(e, 'fetch')
          : (n.status && (n.status.fetchUpdated = true), this.set(e, S, c.options))), S
      }; let d = S => (n.status && (n.status.fetchRejected = true, n.status.fetchError = S), h(S)); let h = (S) => {
        let { aborted: b } = o.signal; let _ = b && n.allowStaleOnFetchAbort; let w = _ || n.allowStaleOnFetchRejection; let R = w || n.noDeleteOnFetchRejection; let A = g
        if (this.#e[r] === g && (!R || A.__staleWhileFetching === undefined
          ? this.#A(e, 'fetch')
          : _ || (this.#e[r] = A.__staleWhileFetching)), w) {
          return n.status && A.__staleWhileFetching !== undefined && (n.status.returnedStale = true), A.__staleWhileFetching
        }
        if (A.__returned === A)
          throw S
      }; let m = (S, b) => {
        let _ = this.#R?.(e, s, c)
        _ && _ instanceof Promise && _.then(w => S(w === undefined
          ? undefined
          : w), b), o.signal.addEventListener('abort', () => {
          (!n.ignoreFetchAbort || n.allowStaleOnFetchAbort) && (S(undefined), n.allowStaleOnFetchAbort && (S = w => f(w, true)))
        })
      }
      n.status && (n.status.fetchDispatched = true)
      let g = new Promise(m).then(f, d); let I = Object.assign(g, { __abortController: o, __staleWhileFetching: s, __returned: undefined })
      return r === undefined
        ? (this.set(e, I, { ...c.options, status: undefined }), r = this.#n.get(e))
        : this.#e[r] = I, I
    }

    #t(e) {
      if (!this.#x)
        return false
      let r = e
      return !!r && r instanceof Promise && Object.hasOwn(r, '__staleWhileFetching') && r.__abortController instanceof Ji
    }

    async fetch(e, r = {}) {
      let { allowStale: n = this.allowStale, updateAgeOnGet: i = this.updateAgeOnGet, noDeleteOnStaleGet: s = this.noDeleteOnStaleGet, ttl: o = this.ttl, noDisposeOnSet: u = this.noDisposeOnSet, size: c = 0, sizeCalculation: f = this.sizeCalculation, noUpdateTTL: d = this.noUpdateTTL, noDeleteOnFetchRejection: h = this.noDeleteOnFetchRejection, allowStaleOnFetchRejection: m = this.allowStaleOnFetchRejection, ignoreFetchAbort: g = this.ignoreFetchAbort, allowStaleOnFetchAbort: I = this.allowStaleOnFetchAbort, context: S, forceRefresh: b = false, status: _, signal: w } = r
      if (!this.#x) {
        return _ && (_.fetch = 'get'), this.get(e, {
          allowStale: n,
          updateAgeOnGet: i,
          noDeleteOnStaleGet: s,
          status: _,
        })
      }
      let R = {
        allowStale: n,
        updateAgeOnGet: i,
        noDeleteOnStaleGet: s,
        ttl: o,
        noDisposeOnSet: u,
        size: c,
        sizeCalculation: f,
        noUpdateTTL: d,
        noDeleteOnFetchRejection: h,
        allowStaleOnFetchRejection: m,
        allowStaleOnFetchAbort: I,
        ignoreFetchAbort: g,
        status: _,
        signal: w,
      }; let A = this.#n.get(e)
      if (A === undefined) {
        _ && (_.fetch = 'miss')
        let y = this.#B(e, A, R, S)
        return y.__returned = y
      }
      else {
        let y = this.#e[A]
        if (this.#t(y)) {
          let q = n && y.__staleWhileFetching !== undefined
          return _ && (_.fetch = 'inflight', q && (_.returnedStale = true)), q
            ? y.__staleWhileFetching
            : y.__returned = y
        }
        let O = this.#p(A)
        if (!b && !O)
          return _ && (_.fetch = 'hit'), this.#O(A), i && this.#P(A), _ && this.#I(_, A), y
        let v = this.#B(e, A, R, S); let D = v.__staleWhileFetching !== undefined && n
        return _ && (_.fetch = O ? 'stale' : 'refresh', D && O && (_.returnedStale = true)), D
          ? v.__staleWhileFetching
          : v.__returned = v
      }
    }

    async forceFetch(e, r = {}) {
      let n = await this.fetch(e, r)
      if (n === undefined)
        throw new Error('fetch() returned undefined')
      return n
    }

    memo(e, r = {}) {
      let n = this.#k
      if (!n)
        throw new Error('no memoMethod provided to constructor')
      let { context: i, forceRefresh: s, ...o } = r; let u = this.get(e, o)
      if (!s && u !== undefined)
        return u
      let c = n(e, u, { options: o, context: i })
      return this.set(e, c, o), c
    }

    get(e, r = {}) {
      let { allowStale: n = this.allowStale, updateAgeOnGet: i = this.updateAgeOnGet, noDeleteOnStaleGet: s = this.noDeleteOnStaleGet, status: o } = r; let u = this.#n.get(e)
      if (u !== undefined) {
        let c = this.#e[u]; let f = this.#t(c)
        return o && this.#I(o, u), this.#p(u)
          ? (o && (o.get = 'stale'), f
              ? (o && n && c.__staleWhileFetching !== undefined && (o.returnedStale = true), n ? c.__staleWhileFetching : undefined)
              : (s || this.#A(e, 'expire'), o && n && (o.returnedStale = true), n ? c : undefined))
          : (o && (o.get = 'hit'), f
              ? c.__staleWhileFetching
              : (this.#O(u), i && this.#P(u), c))
      }
      else {
        o && (o.get = 'miss')
      }
    }

    #U(e, r) {
      this.#d[r] = e, this.#l[e] = r
    }

    #O(e) {
      e !== this.#o && (e === this.#a
        ? this.#a = this.#l[e]
        : this.#U(this.#d[e], this.#l[e]), this.#U(this.#o, e), this.#o = e)
    }

    delete(e) {
      return this.#A(e, 'delete')
    }

    #A(e, r) {
      let n = false
      if (this.#i !== 0) {
        let i = this.#n.get(e)
        if (i !== undefined) {
          if (n = true, this.#i === 1) {
            this.#F(r)
          }
          else {
            this.#T(i)
            let s = this.#e[i]
            if (this.#t(s)
              ? s.__abortController.abort(new Error('deleted'))
              : (this.#v || this.#c) && (this.#v && this.#g?.(s, e, r), this.#c && this.#s?.push([s, e, r])), this.#n.delete(e), this.#r[i] = undefined, this.#e[i] = undefined, i === this.#o) {
              this.#o = this.#d[i]
            }
            else if (i === this.#a) {
              this.#a = this.#l[i]
            }
            else {
              let o = this.#d[i]
              this.#l[o] = this.#l[i]
              let u = this.#l[i]
              this.#d[u] = this.#d[i]
            }
            this.#i--, this.#m.push(i)
          }
        }
      }
      if (this.#c && this.#s?.length) {
        let i = this.#s; let s
        for (;s = i?.shift();)
          this.#y?.(...s)
      }
      return n
    }

    clear() {
      return this.#F('delete')
    }

    #F(e) {
      for (let r of this.#E({ allowStale: true })) {
        let n = this.#e[r]
        if (this.#t(n)) {
          n.__abortController.abort(new Error('deleted'))
        }
        else {
          let i = this.#r[r]
          this.#v && this.#g?.(n, i, e), this.#c && this.#s?.push([n, i, e])
        }
      }
      if (this.#n.clear(), this.#e.fill(undefined), this.#r.fill(undefined), this.#h && this.#w && (this.#h.fill(0), this.#w.fill(0)), this.#_ && this.#_.fill(0), this.#a = 0, this.#o = 0, this.#m.length = 0, this.#b = 0, this.#i = 0, this.#c && this.#s) {
        let r = this.#s; let n
        for (;n = r?.shift();)
          this.#y?.(...n)
      }
    }
  }
  Xi.LRUCache = ca
})
let da = H((Zi) => {
  x()
  T()
  P()
  Object.defineProperty(Zi, '__esModule', { value: true })
  Zi.NumberAllocator = undefined
  let fa = class {
    used
    min
    max
    lowWaterMark
    constructor(e, r) {
      this.min = e, this.max = r, this.used = new Set(), this.lowWaterMark = e
    }

    firstVacant() {
      if (this.used.size === this.max - this.min + 1)
        return null
      for (let e = this.lowWaterMark; e <= this.max; e++) {
        if (!this.used.has(e))
          return e
      }
      return null
    }

    alloc() {
      if (this.used.size === this.max - this.min + 1)
        return null
      for (let e = this.lowWaterMark; e <= this.max; e++) {
        if (!this.used.has(e))
          return this.used.add(e), this.lowWaterMark = e + 1, e
      }
      return null
    }

    use(e) {
      return e < this.min || e > this.max || this.used.has(e)
        ? false
        : (this.used.add(e), true)
    }

    free(e) {
      e < this.min || e > this.max || (this.used.delete(e), e < this.lowWaterMark && (this.lowWaterMark = e))
    }

    clear() {
      this.used.clear(), this.lowWaterMark = this.min
    }
  }
  Zi.NumberAllocator = fa
})
let fp = H((pa) => {
  x()
  T()
  P()
  Object.defineProperty(pa, '__esModule', { value: true })
  let fS = cp(); let dS = da(); let ha = class {
    aliasToTopic
    topicToAlias
    max
    numberAllocator
    length
    constructor(e) {
      e > 0 && (this.aliasToTopic = new fS.LRUCache({ max: e }), this.topicToAlias = {}, this.numberAllocator = new dS.NumberAllocator(1, e), this.max = e, this.length = 0)
    }

    put(e, r) {
      if (r === 0 || r > this.max)
        return false
      let n = this.aliasToTopic.get(r)
      return n && delete this.topicToAlias[n], this.aliasToTopic.set(r, e), this.topicToAlias[e] = r, this.numberAllocator.use(r), this.length = this.aliasToTopic.size, true
    }

    getTopicByAlias(e) {
      return this.aliasToTopic.get(e)
    }

    getAliasByTopic(e) {
      let r = this.topicToAlias[e]
      return typeof r < 'u' && this.aliasToTopic.get(r), r
    }

    clear() {
      this.aliasToTopic.clear(), this.topicToAlias = {}, this.numberAllocator.clear(), this.length = 0
    }

    getLruAlias() {
      let e = this.numberAllocator.firstVacant()
      return e || [
        ...this.aliasToTopic.keys(),
      ][this.aliasToTopic.size - 1]
    }
  }
  pa.default = ha
})
let hp = H((Tn) => {
  x()
  T()
  P()
  let hS = Tn && Tn.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(Tn, '__esModule', { value: true })
  let pS = Pn(); let gS = hS(fp()); let dp = Tt(); let yS = (t, e, r) => {
    t.log('_handleConnack')
    let { options: n } = t; let s = n.protocolVersion === 5
      ? e.reasonCode
      : e.returnCode
    if (t.connackReceived) {
      let o = new dp.ErrorWithReasonCode('Protocol error: duplicate CONNACK on the same network connection', 130)
      r?.discardParsedPackets(), t._cleanUp(true), t.emit('error', o)
      return
    }
    if (t.connackReceived = true, clearTimeout(t.connackTimer), delete t.topicAliasSend, t._serverProperties = e.properties, e.properties && e.properties.topicAliasMaximum) {
      if (e.properties.topicAliasMaximum > 65535) {
        r?.discardParsedPackets(), t._cleanUp(true), t.emit('error', new Error('topicAliasMaximum from broker is out of range'))
        return
      }
      e.properties.topicAliasMaximum > 0 && (t.topicAliasSend = new gS.default(e.properties.topicAliasMaximum))
    }
    if (s === 0) {
      t.reconnecting = false, t._onConnect(e)
    }
    else if (s > 0) {
      t.log('_handleConnack :: connection refused with reason code %d', s)
      let o = new dp.ErrorWithReasonCode(`Connection refused: ${pS.ReasonCodes[s]}`, s)
      r?.discardParsedPackets(), t.reconnectSuppressed = true, t._cleanUp(true)
      try {
        t.emit('error', o)
      }
      finally {
        n.reconnectOnConnackError && (t.reconnectSuppressed = false, t._setupReconnect())
      }
    }
  }
  Tn.default = yS
})
let pp = H((ga) => {
  x()
  T()
  P()
  Object.defineProperty(ga, '__esModule', { value: true })
  let bS = (t, e, r) => {
    t.log('handling pubrel packet')
    let n = typeof r < 'u'
      ? r
      : t.noop; let { messageId: i } = e; let s = { cmd: 'pubcomp', messageId: i }
    t.incomingStore.get(e, (o, u) => {
      o
        ? t._sendPacket(s, n)
        : (t.emit('message', u.topic, u.payload, u), t.handleMessage(u, (c) => {
            if (c)
              return n(c)
            t.incomingStore.del(u, t.noop), t._releaseIncomingQoS2Publish(i), t._sendPacket(s, n)
          }))
    })
  }
  ga.default = bS
})
let gp = H((On) => {
  x()
  T()
  P()
  let Rn = On && On.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(On, '__esModule', { value: true })
  let mS = Rn(ip()); let _S = Rn(op()); let wS = Rn(hp()); let vS = Rn(Pn()); let SS = Rn(pp()); let ES = Tt(); let AS = t => t < 128
    ? 1
    : t < 16384
      ? 2
      : t < 2097152
        ? 3
        : 4; let IS = t => 1 + AS(t) + t; let xS = (t, e, r, n) => {
    let { options: i } = t; let s = i.properties?.maximumPacketSize; let o = IS(e.length)
    if (i.protocolVersion === 5 && s && s < o)
      return t.log('_handlePacket :: %s packet of %d bytes exceeds the advertised maximumPacketSize %d', e.cmd, o, s), n?.discardParsedPackets(), t._cleanUp(true), r(), t.emit('error', new ES.ErrorWithReasonCode(`exceeding packets size ${e.cmd}: ${o} bytes, maximumPacketSize is ${s}`, 149)), t
    switch (t.log('_handlePacket :: emitting packetreceive'), t.emit('packetreceive', e), e.cmd) {
      case 'publish':
        (0, mS.default)(t, e, r, n)
        break
      case 'puback':
      case 'pubrec':
      case 'pubcomp':
      case 'suback':
      case 'unsuback':
        t.reschedulePing()
        try {
          (0, vS.default)(t, e)
        }
        finally {
          r()
        }
        break
      case 'pubrel':
        t.reschedulePing(), (0, SS.default)(t, e, r)
        break
      case 'connack':
        try {
          (0, wS.default)(t, e, n)
        }
        finally {
          r()
        }
        break
      case 'auth':
        t.reschedulePing()
        try {
          (0, _S.default)(t, e, n)
        }
        finally {
          r()
        }
        break
      case 'pingresp':
        t.log('_handlePacket :: received pingresp'), t.reschedulePing(true), r()
        break
      case 'disconnect':
        t.emit('disconnect', e), r()
        break
      default:
        t.log('_handlePacket :: unknown command'), r()
        break
    }
  }
  On.default = xS
})
let ma = H((ba) => {
  x()
  T()
  P()
  Object.defineProperty(ba, '__esModule', { value: true })
  let ya = class {
    nextId
    constructor() {
      this.nextId = Math.max(1, Math.floor(Math.random() * 65535))
    }

    allocate() {
      let e = this.nextId++
      return this.nextId === 65536 && (this.nextId = 1), e
    }

    getLastAllocated() {
      return this.nextId === 1
        ? 65535
        : this.nextId - 1
    }

    register(e) {
      return true
    }

    deallocate(e) {}
    clear() {}
  }
  ba.default = ya
})
let yp = H((wa) => {
  x()
  T()
  P()
  Object.defineProperty(wa, '__esModule', { value: true })
  let _a = class {
    aliasToTopic
    max
    length
    constructor(e) {
      this.aliasToTopic = {}, this.max = e
    }

    put(e, r) {
      return r === 0 || r > this.max
        ? false
        : (this.aliasToTopic[r] = e, this.length = Object.keys(this.aliasToTopic).length, true)
    }

    getTopicByAlias(e) {
      return this.aliasToTopic[e]
    }

    clear() {
      this.aliasToTopic = {}
    }
  }
  wa.default = _a
})
let bp = H((Jr) => {
  x()
  T()
  P()
  let PS = Jr && Jr.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(Jr, '__esModule', { value: true })
  Jr.TypedEventEmitter = undefined
  let TS = PS((Vt(), ge(Wt))); let OS = Tt(); let eo = class {
  }
  Jr.TypedEventEmitter = eo;
  (0, OS.applyMixin)(eo, TS.default)
})
let va = H((to, mp) => {
  x()
  T()
  P();
  (function (t, e) {
    typeof to == 'object' && typeof mp < 'u'
      ? e(to)
      : typeof define == 'function' && define.amd
        ? define(['exports'], e)
        : (t = typeof globalThis < 'u'
            ? globalThis
            : t || self, e(t.fastUniqueNumbers = {}))
  })(to, (t) => {
    let e = function (m) {
      return function (g) {
        let I = m(g)
        return g.add(I), I
      }
    }; let r = function (m) {
      return function (g, I) {
        return m.set(g, I), I
      }
    }; let n = Number.MAX_SAFE_INTEGER === undefined
      ? 9007199254740991
      : Number.MAX_SAFE_INTEGER; let i = 536870912; let s = i * 2; let o = function (m, g) {
      return function (I) {
        let S = g.get(I); let b = S === undefined
          ? I.size
          : S < s
            ? S + 1
            : 0
        if (!I.has(b))
          return m(I, b)
        if (I.size < i) {
          for (;I.has(b);)
            b = Math.floor(Math.random() * s)
          return m(I, b)
        }
        if (I.size > n)
          throw new Error('Congratulations, you created a collection of unique numbers which uses all available integers!')
        for (;I.has(b);)
          b = Math.floor(Math.random() * n)
        return m(I, b)
      }
    }; let u = new WeakMap(); let c = r(u); let f = o(c, u); let d = e(f)
    t.addUniqueNumber = d, t.generateUniqueNumber = f
  })
})
let kn = H((WL, Rt) => {
  x()
  T()
  P()
  function Sa(t) {
    '@babel/helpers - typeof'
    return Rt.exports = Sa = typeof Symbol == 'function' && typeof Symbol.iterator == 'symbol'
      ? function (e) {
        return typeof e
      }
      : function (e) {
        return e && typeof Symbol == 'function' && e.constructor === Symbol && e !== Symbol.prototype
          ? 'symbol'
          : typeof e
      }, Rt.exports.__esModule = true, Rt.exports.default = Rt.exports, Sa(t)
  }
  Rt.exports = Sa, Rt.exports.__esModule = true, Rt.exports.default = Rt.exports
})
let wp = H((ZL, Cn) => {
  x()
  T()
  P()
  let _p = kn().default
  function RS(t, e) {
    if (_p(t) != 'object' || !t)
      return t
    let r = t[Symbol.toPrimitive]
    if (r !== undefined) {
      let n = r.call(t, e || 'default')
      if (_p(n) != 'object')
        return n
      throw new TypeError('@@toPrimitive must return a primitive value.')
    }
    return (e === 'string'
      ? String
      : Number)(t)
  }
  Cn.exports = RS, Cn.exports.__esModule = true, Cn.exports.default = Cn.exports
})
let vp = H((lq, Mn) => {
  x()
  T()
  P()
  let kS = kn().default; let CS = wp()
  function MS(t) {
    let e = CS(t, 'string')
    return kS(e) == 'symbol'
      ? e
      : `${e}`
  }
  Mn.exports = MS, Mn.exports.__esModule = true, Mn.exports.default = Mn.exports
})
let Sp = H((_q, Bn) => {
  x()
  T()
  P()
  let BS = vp()
  function NS(t, e, r) {
    return (e = BS(e)) in t
      ? Object.defineProperty(t, e, {
          value: r,
          enumerable: true,
          configurable: true,
          writable: true,
        })
      : t[e] = r, t
  }
  Bn.exports = NS, Bn.exports.__esModule = true, Bn.exports.default = Bn.exports
})
let Ep = H((Oq, Nn) => {
  x()
  T()
  P()
  function LS(t) {
    if (Array.isArray(t))
      return t
  }
  Nn.exports = LS, Nn.exports.__esModule = true, Nn.exports.default = Nn.exports
})
let Ap = H((Uq, Ln) => {
  x()
  T()
  P()
  function qS(t, e) {
    let r = t == null
      ? null
      : typeof Symbol < 'u' && t[Symbol.iterator] || t['@@iterator']
    if (r != null) {
      let n; let i; let s; let o; let u = []; let c = true; let f = false
      try {
        if (s = (r = r.call(t)).next, e === 0) {
          if (Object(r) !== r)
            return
          c = false
        }
        else {
          for (;!(c = (n = s.call(r)).done) && (u.push(n.value), u.length !== e); c = true)
            ;
        }
      }
      catch (d) {
        f = true, i = d
      }
      finally {
        try {
          if (!c && r.return != null && (o = r.return(), Object(o) !== o))
            return
        }
        finally {
          if (f)
            throw i
        }
      }
      return u
    }
  }
  Ln.exports = qS, Ln.exports.__esModule = true, Ln.exports.default = Ln.exports
})
let Ip = H((Kq, qn) => {
  x()
  T()
  P()
  function DS(t, e) {
    (e == null || e > t.length) && (e = t.length)
    for (var r = 0, n = new Array(e); r < e; r++)
      n[r] = t[r]
    return n
  }
  qn.exports = DS, qn.exports.__esModule = true, qn.exports.default = qn.exports
})
let Pp = H((oD, Dn) => {
  x()
  T()
  P()
  let xp = Ip()
  function US(t, e) {
    if (t) {
      if (typeof t == 'string')
        return xp(t, e)
      let r = {}.toString.call(t).slice(8, -1)
      return r === 'Object' && t.constructor && (r = t.constructor.name), r === 'Map' || r === 'Set'
        ? Array.from(t)
        : r === 'Arguments' || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r)
          ? xp(t, e)
          : undefined
    }
  }
  Dn.exports = US, Dn.exports.__esModule = true, Dn.exports.default = Dn.exports
})
let Tp = H((gD, Un) => {
  x()
  T()
  P()
  function FS() {
    throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)
  }
  Un.exports = FS, Un.exports.__esModule = true, Un.exports.default = Un.exports
})
let Op = H((ID, Fn) => {
  x()
  T()
  P()
  let jS = Ep(); let $S = Ap(); let WS = Pp(); let VS = Tp()
  function HS(t, e) {
    return jS(t) || $S(t, e) || WS(t, e) || VS()
  }
  Fn.exports = HS, Fn.exports.__esModule = true, Fn.exports.default = Fn.exports
})
let kp = H((ND, jn) => {
  x()
  T()
  P()
  function Rp(t, e, r, n, i, s, o) {
    try {
      var u = t[s](o); var c = u.value
    }
    catch (f) {
      return void r(f)
    }
    u.done
      ? e(c)
      : Promise.resolve(c).then(n, i)
  }
  function zS(t) {
    return function () {
      let e = this; let r = arguments
      return new Promise((n, i) => {
        let s = t.apply(e, r)
        function o(c) {
          Rp(s, n, i, o, u, 'next', c)
        }
        function u(c) {
          Rp(s, n, i, o, u, 'throw', c)
        }
        o(undefined)
      })
    }
  }
  jn.exports = zS, jn.exports.__esModule = true, jn.exports.default = jn.exports
})
let Ea = H((HD, $n) => {
  x()
  T()
  P()
  function GS(t, e) {
    this.v = t, this.k = e
  }
  $n.exports = GS, $n.exports.__esModule = true, $n.exports.default = $n.exports
})
let Aa = H((tU, kt) => {
  x()
  T()
  P()
  function ro(t, e, r, n) {
    let i = Object.defineProperty
    try {
      i({}, '', {})
    }
    catch {
      i = 0
    }
    kt.exports = ro = function (o, u, c, f) {
      function d(h, m) {
        ro(o, h, function (g) {
          return this._invoke(h, m, g)
        })
      }
      u
        ? i
          ? i(o, u, {
              value: c,
              enumerable: !f,
              configurable: !f,
              writable: !f,
            })
          : o[u] = c
        : (d('next', 0), d('throw', 1), d('return', 2))
    }, kt.exports.__esModule = true, kt.exports.default = kt.exports, ro(t, e, r, n)
  }
  kt.exports = ro, kt.exports.__esModule = true, kt.exports.default = kt.exports
})
let Ia = H((fU, Ct) => {
  x()
  T()
  P()
  let bt = Aa()
  function Cp() {
    let t; let e; let r = typeof Symbol == 'function'
      ? Symbol
      : {}; let n = r.iterator || '@@iterator'; let i = r.toStringTag || '@@toStringTag'
    function s(g, I, S, b) {
      let _ = I && I.prototype instanceof u
        ? I
        : u; let w = Object.create(_.prototype)
      return bt(w, '_invoke', (function (R, A, y) {
        let O; let v; let B; let D = 0; let q = y || []; let K = false; var U = {
          p: 0,
          n: 0,
          v: t,
          a: W,
          f: W.bind(t, 4),
          d(J, ee) {
            return O = J, v = 0, B = t, U.n = ee, o
          },
        }
        function W(G, J) {
          for (v = G, B = J, e = 0; !K && D && !ee && e < q.length; e++) {
            var ee; let z = q[e]; let V = U.p; let te = z[2]
            G > 3
              ? (ee = te === J) && (B = z[(v = z[4])
                  ? 5
                  : (v = 3, 3)], z[4] = z[5] = t)
              : z[0] <= V && ((ee = G < 2 && V < z[1])
                ? (v = 0, U.v = J, U.n = z[1])
                : V < te && (ee = G < 3 || z[0] > J || J > te) && (z[4] = G, z[5] = J, U.n = te, v = 0))
          }
          if (ee || G > 1)
            return o
          throw K = true, J
        }
        return function (G, J, ee) {
          if (D > 1)
            throw new TypeError('Generator is already running')
          for (K && J === 1 && W(J, ee), v = J, B = ee; (e = v < 2
            ? t
            : B) || !K;) {
            O || (v
              ? v < 3
                ? (v > 1 && (U.n = -1), W(v, B))
                : U.n = B
              : U.v = B)
            try {
              if (D = 2, O) {
                if (v || (G = 'next'), e = O[G]) {
                  if (!(e = e.call(O, B)))
                    throw new TypeError('iterator result is not an object')
                  if (!e.done)
                    return e
                  B = e.value, v < 2 && (v = 0)
                }
                else {
                  v === 1 && (e = O.return) && e.call(O), v < 2 && (B = new TypeError(`The iterator does not provide a '${G}' method`), v = 1)
                }
                O = t
              }
              else if ((e = (K = U.n < 0)
                ? B
                : R.call(A, U)) !== o) {
                break
              }
            }
            catch (z) {
              O = t, v = 1, B = z
            }
            finally {
              D = 1
            }
          }
          return { value: e, done: K }
        }
      }(g, S, b)), true), w
    }
    var o = {}
    function u() {}
    function c() {}
    function f() {}
    e = Object.getPrototypeOf
    let d = [][n]
      ? e(e([][n]()))
      : (bt(e = {}, n, function () {
          return this
        }), e); let h = f.prototype = u.prototype = Object.create(d)
    function m(g) {
      return Object.setPrototypeOf
        ? Object.setPrototypeOf(g, f)
        : (g.__proto__ = f, bt(g, i, 'GeneratorFunction')), g.prototype = Object.create(h), g
    }
    return c.prototype = f, bt(h, 'constructor', f), bt(f, 'constructor', c), c.displayName = 'GeneratorFunction', bt(f, i, 'GeneratorFunction'), bt(h), bt(h, i, 'Generator'), bt(h, n, function () {
      return this
    }), bt(h, 'toString', () => {
      return '[object Generator]'
    }), (Ct.exports = Cp = function () {
      return { w: s, m }
    }, Ct.exports.__esModule = true, Ct.exports.default = Ct.exports)()
  }
  Ct.exports = Cp, Ct.exports.__esModule = true, Ct.exports.default = Ct.exports
})
let Ta = H((vU, Wn) => {
  x()
  T()
  P()
  let QS = Ea(); let xa = Aa()
  function Pa(t, e) {
    function r(i, s, o, u) {
      try {
        let c = t[i](s); let f = c.value
        return f instanceof QS
          ? e.resolve(f.v).then((d) => {
              r('next', d, o, u)
            }, (d) => {
              r('throw', d, o, u)
            })
          : e.resolve(f).then((d) => {
              c.value = d, o(c)
            }, (d) => {
              return r('throw', d, o, u)
            })
      }
      catch (d) {
        u(d)
      }
    }
    let n
    this.next || (xa(Pa.prototype), xa(Pa.prototype, typeof Symbol == 'function' && Symbol.asyncIterator || '@asyncIterator', function () {
      return this
    })), xa(this, '_invoke', (i, s, o) => {
      function u() {
        return new e((c, f) => {
          r(i, o, c, f)
        })
      }
      return n = n
        ? n.then(u, u)
        : u()
    }, true)
  }
  Wn.exports = Pa, Wn.exports.__esModule = true, Wn.exports.default = Wn.exports
})
let Oa = H((kU, Vn) => {
  x()
  T()
  P()
  let KS = Ia(); let YS = Ta()
  function JS(t, e, r, n, i) {
    return new YS(KS().w(t, e, r, n), i || Promise)
  }
  Vn.exports = JS, Vn.exports.__esModule = true, Vn.exports.default = Vn.exports
})
let Mp = H((jU, Hn) => {
  x()
  T()
  P()
  let XS = Oa()
  function ZS(t, e, r, n, i) {
    let s = XS(t, e, r, n, i)
    return s.next().then((o) => {
      return o.done
        ? o.value
        : s.next()
    })
  }
  Hn.exports = ZS, Hn.exports.__esModule = true, Hn.exports.default = Hn.exports
})
let Bp = H((JU, zn) => {
  x()
  T()
  P()
  function eE(t) {
    let e = new Object(t); let r = []
    for (var n in e)
      r.unshift(n)
    return function i() {
      for (;r.length;) {
        if ((n = r.pop()) in e)
          return i.value = n, i.done = false, i
      }
      return i.done = true, i
    }
  }
  zn.exports = eE, zn.exports.__esModule = true, zn.exports.default = zn.exports
})
let Np = H((a3, Gn) => {
  x()
  T()
  P()
  let tE = kn().default
  function rE(t) {
    if (t != null) {
      let e = t[typeof Symbol == 'function' && Symbol.iterator || '@@iterator']; let r = 0
      if (e)
        return e.call(t)
      if (typeof t.next == 'function')
        return t
      if (!Number.isNaN(t.length)) {
        return {
          next() {
            return t && r >= t.length && (t = undefined), { value: t && t[r++], done: !t }
          },
        }
      }
    }
    throw new TypeError(`${tE(t)} is not iterable`)
  }
  Gn.exports = rE, Gn.exports.__esModule = true, Gn.exports.default = Gn.exports
})
let qp = H((b3, Mt) => {
  x()
  T()
  P()
  let nE = Ea(); let iE = Ia(); let oE = Mp(); let sE = Oa(); let aE = Ta(); let uE = Bp(); let Lp = Np()
  function Ra() {
    let t = iE(); let e = t.m(Ra); let r = (Object.getPrototypeOf
      ? Object.getPrototypeOf(e)
      : e.__proto__).constructor
    function n(o) {
      let u = typeof o == 'function' && o.constructor
      return !!u && (u === r || (u.displayName || u.name) === 'GeneratorFunction')
    }
    let i = {
      throw: 1,
      return: 2,
      break: 3,
      continue: 3,
    }
    function s(o) {
      let u, c
      return function (f) {
        u || (u = {
          stop() {
            return c(f.a, 2)
          },
          catch() {
            return f.v
          },
          abrupt(h, m) {
            return c(f.a, i[h], m)
          },
          delegateYield(h, m, g) {
            return u.resultName = m, c(f.d, Lp(h), g)
          },
          finish(h) {
            return c(f.f, h)
          },
        }, c = function (h, m, g) {
          f.p = u.prev, f.n = u.next
          try {
            return h(m, g)
          }
          finally {
            u.next = f.n
          }
        }), u.resultName && (u[u.resultName] = f.v, u.resultName = undefined), u.sent = f.v, u.next = f.n
        try {
          return o.call(this, u)
        }
        finally {
          f.p = u.prev, f.n = u.next
        }
      }
    }
    return (Mt.exports = Ra = function () {
      return {
        wrap(c, f, d, h) {
          return t.w(s(c), f, d, h && h.reverse())
        },
        isGeneratorFunction: n,
        mark: t.m,
        awrap(c, f) {
          return new nE(c, f)
        },
        AsyncIterator: aE,
        async(c, f, d, h, m) {
          return (n(f)
            ? sE
            : oE)(s(c), f, d, h, m)
        },
        keys: uE,
        values: Lp,
      }
    }, Mt.exports.__esModule = true, Mt.exports.default = Mt.exports)()
  }
  Mt.exports = Ra, Mt.exports.__esModule = true, Mt.exports.default = Mt.exports
})
let Up = H((P3, Dp) => {
  x()
  T()
  P()
  let no = qp()()
  Dp.exports = no
  try {
    regeneratorRuntime = no
  }
  catch {
    typeof globalThis == 'object'
      ? globalThis.regeneratorRuntime = no
      : new Function('r', 'regeneratorRuntime = r')(no)
  }
})
let jp = H((io, Fp) => {
  x()
  T()
  P();
  (function (t, e) {
    typeof io == 'object' && typeof Fp < 'u'
      ? e(io, va(), Sp(), Op(), kp(), Up())
      : typeof define == 'function' && define.amd
        ? define([
            'exports',
            'fast-unique-numbers',
            '@babel/runtime/helpers/defineProperty',
            '@babel/runtime/helpers/slicedToArray',
            '@babel/runtime/helpers/asyncToGenerator',
            '@babel/runtime/regenerator',
          ], e)
        : (t = typeof globalThis < 'u'
            ? globalThis
            : t || self, e(t.brokerFactory = {}, t.fastUniqueNumbers, t._defineProperty, t._slicedToArray, t._asyncToGenerator, t._regeneratorRuntime))
  })(io, (t, e, r, n, i, s) => {
    function o(S, b) {
      let _ = Object.keys(S)
      if (Object.getOwnPropertySymbols) {
        let w = Object.getOwnPropertySymbols(S)
        b && (w = w.filter((R) => {
          return Object.getOwnPropertyDescriptor(S, R).enumerable
        })), _.push.apply(_, w)
      }
      return _
    }
    function u(S) {
      for (let b = 1; b < arguments.length; b++) {
        var _ = arguments[b] ?? {}
        b % 2
          ? o(new Object(_), true).forEach((w) => {
              r(S, w, _[w])
            })
          : Object.getOwnPropertyDescriptors
            ? Object.defineProperties(S, Object.getOwnPropertyDescriptors(_))
            : o(new Object(_)).forEach((w) => {
                Object.defineProperty(S, w, Object.getOwnPropertyDescriptor(_, w))
              })
      }
      return S
    }
    let c = function (b, _, w, R) {
      return function (A) {
        let y = _(A)
        return function (O) {
          let v = b(O)
          O.addEventListener('message', (ee) => {
            let z = ee.data; let V = z.id
            if (V !== null && v.has(V)) {
              let te = v.get(V); let Y = te.reject; let X = te.resolve
              v.delete(V), z.error === undefined
                ? X(z.result)
                : Y(new Error(z.error.message))
            }
          }), R(O) && O.start()
          for (var B = function (z) {
              let V = arguments.length > 1 && arguments[1] !== undefined
                ? arguments[1]
                : null; let te = arguments.length > 2 && arguments[2] !== undefined
                ? arguments[2]
                : []
              return new Promise((Y, X) => {
                let ce = w(v)
                v.set(ce, { reject: X, resolve: Y }), V === null
                  ? O.postMessage({ id: ce, method: z }, te)
                  : O.postMessage({ id: ce, method: z, params: V }, te)
              })
            }, D = function (z, V) {
              let te = arguments.length > 2 && arguments[2] !== undefined
                ? arguments[2]
                : []
              O.postMessage({ id: null, method: z, params: V }, te)
            }, q = {}, K = 0, U = Object.entries(y); K < U.length; K++) {
            let W = n(U[K], 2); let G = W[0]; let J = W[1]
            q = u(u({}, q), {}, r({}, G, J({ call: B, notify: D })))
          }
          return u({}, q)
        }
      }
    }; let f = function (b) {
      return function (_) {
        if (b.has(_))
          return b.get(_)
        let w = new Map()
        return b.set(_, w), w
      }
    }
    function d(S, b) {
      let _ = Object.keys(S)
      if (Object.getOwnPropertySymbols) {
        let w = Object.getOwnPropertySymbols(S)
        b && (w = w.filter((R) => {
          return Object.getOwnPropertyDescriptor(S, R).enumerable
        })), _.push.apply(_, w)
      }
      return _
    }
    function h(S) {
      for (let b = 1; b < arguments.length; b++) {
        var _ = arguments[b] ?? {}
        b % 2
          ? d(new Object(_), true).forEach((w) => {
              r(S, w, _[w])
            })
          : Object.getOwnPropertyDescriptors
            ? Object.defineProperties(S, Object.getOwnPropertyDescriptors(_))
            : d(new Object(_)).forEach((w) => {
                Object.defineProperty(S, w, Object.getOwnPropertyDescriptor(_, w))
              })
      }
      return S
    }
    let m = function (b) {
      return function (_) {
        return h(h({}, _), {}, {
          connect(R) {
            let A = R.call
            return i(s.mark(function y() {
              let O, v, B, D
              return s.wrap((q) => {
                for (;;) {
                  switch (q.prev = q.next) {
                    case 0:
                      return O = new MessageChannel(), v = O.port1, B = O.port2, q.next = 1, A('connect', { port: v }, [v])
                    case 1:
                      return D = q.sent, b.set(B, D), q.abrupt('return', B)
                    case 2:
                    case 'end':
                      return q.stop()
                  }
                }
              }, y)
            }))
          },
          disconnect(R) {
            let A = R.call
            return (function () {
              let y = i(s.mark(function O(v) {
                let B
                return s.wrap((D) => {
                  for (;;) {
                    switch (D.prev = D.next) {
                      case 0:
                        if (B = b.get(v), B !== undefined) {
                          D.next = 1
                          break
                        }
                        throw new Error('The given port is not connected.')
                      case 1:
                        return D.next = 2, A('disconnect', { portId: B })
                      case 2:
                      case 'end':
                        return D.stop()
                    }
                  }
                }, O)
              }))
              return function (O) {
                return y.apply(this, arguments)
              }
            }())
          },
          isSupported(R) {
            let A = R.call
            return function () {
              return A('isSupported')
            }
          },
        })
      }
    }; let g = function (b) {
      return typeof b.start == 'function'
    }; let I = c(f(new WeakMap()), m(new WeakMap()), e.generateUniqueNumber, g)
    t.createBroker = I
  })
})
let Wp = H((oo, $p) => {
  x()
  T()
  P();
  (function (t, e) {
    typeof oo == 'object' && typeof $p < 'u'
      ? e(oo, jp(), va(), kn())
      : typeof define == 'function' && define.amd
        ? define([
            'exports',
            'broker-factory',
            'fast-unique-numbers',
            '@babel/runtime/helpers/typeof',
          ], e)
        : (t = typeof globalThis < 'u'
            ? globalThis
            : t || self, e(t.workerTimersBroker = {}, t.brokerFactory, t.fastUniqueNumbers, t._typeof))
  })(oo, (t, e, r, n) => {
    let i = function (_) {
      return function (w) {
        return function (R) {
          n(_.get(R)) === 'symbol' && (_.set(R, null), w(R).then(() => {
            _.delete(R)
          }))
        }
      }
    }; let s = function (_) {
      return function (w) {
        return function (R) {
          n(_.get(R)) === 'symbol' && (_.set(R, null), w(R).then(() => {
            _.delete(R)
          }))
        }
      }
    }; let o = function (_, w) {
      return function (R) {
        return function (A) {
          for (var y = arguments.length > 1 && arguments[1] !== undefined
              ? arguments[1]
              : 0, O = arguments.length, v = new Array(O > 2
              ? O - 2
              : 0), B = 2; B < O; B++)
            v[B - 2] = arguments[B]
          let D = Symbol(); let q = _(w)
          w.set(q, D)
          let K = function () {
            return R(y, q).then(() => {
              let W = w.get(q)
              if (W === undefined)
                throw new Error('The timer is in an undefined state.')
              W === D && (A.apply(undefined, v), w.get(q) === D && K())
            })
          }
          return K(), q
        }
      }
    }; let u = function (_, w) {
      return function (R) {
        return function (A) {
          for (var y = arguments.length > 1 && arguments[1] !== undefined
              ? arguments[1]
              : 0, O = arguments.length, v = new Array(O > 2
              ? O - 2
              : 0), B = 2; B < O; B++)
            v[B - 2] = arguments[B]
          let D = Symbol(); let q = _(w)
          return w.set(q, D), R(y, q).then(() => {
            let K = w.get(q)
            if (K === undefined)
              throw new Error('The timer is in an undefined state.')
            K === D && (w.delete(q), A.apply(undefined, v))
          }), q
        }
      }
    }; let c = new Map([
      [0, null],
    ]); let f = new Map([
      [0, null],
    ]); let d = i(c); let h = s(f); let m = o(r.generateUniqueNumber, c); let g = u(r.generateUniqueNumber, f); let I = e.createBroker({
      clearInterval(_) {
        let w = _.call
        return d((R) => {
          return w('clear', { timerId: R, timerType: 'interval' })
        })
      },
      clearTimeout(_) {
        let w = _.call
        return h((R) => {
          return w('clear', { timerId: R, timerType: 'timeout' })
        })
      },
      setInterval(_) {
        let w = _.call
        return m((R, A) => {
          return w('set', {
            delay: R,
            now: performance.timeOrigin + performance.now(),
            timerId: A,
            timerType: 'interval',
          })
        })
      },
      setTimeout(_) {
        let w = _.call
        return g((R, A) => {
          return w('set', {
            delay: R,
            now: performance.timeOrigin + performance.now(),
            timerId: A,
            timerType: 'timeout',
          })
        })
      },
    }); let S = function (_) {
      let w = new Worker(_)
      return I(w)
    }
    t.load = S, t.wrap = I
  })
})
let Hp = H((so, Vp) => {
  x()
  T()
  P();
  (function (t, e) {
    typeof so == 'object' && typeof Vp < 'u'
      ? e(so, Wp())
      : typeof define == 'function' && define.amd
        ? define(['exports', 'worker-timers-broker'], e)
        : (t = typeof globalThis < 'u'
            ? globalThis
            : t || self, e(t.workerTimers = {}, t.workerTimersBroker))
  })(so, (t, e) => {
    let r = function (d, h) {
      let m = null
      return function () {
        if (m !== null)
          return m
        let g = new Blob([h], { type: 'application/javascript; charset=utf-8' }); let I = URL.createObjectURL(g)
        return m = d(I), setTimeout(() => {
          return URL.revokeObjectURL(I)
        }), m
      }
    }; let n = `(()=>{var e={389(e,t){!function(e){"use strict";var t=function(e){return function(t){var r=e(t);return t.add(r),r}},r=function(e){return function(t,r){return e.set(t,r),r}},n=void 0===Number.MAX_SAFE_INTEGER?9007199254740991:Number.MAX_SAFE_INTEGER,o=536870912,u=2*o,a=function(e,t){return function(r){var a=t.get(r),i=void 0===a?r.size:a<u?a+1:0;if(!r.has(i))return e(r,i);if(r.size<o){for(;r.has(i);)i=Math.floor(Math.random()*u);return e(r,i)}if(r.size>n)throw new Error("Congratulations, you created a collection of unique numbers which uses all available integers!");for(;r.has(i);)i=Math.floor(Math.random()*n);return e(r,i)}},i=new WeakMap,s=r(i),c=a(s,i),f=t(c);e.addUniqueNumber=f,e.generateUniqueNumber=c}(t)},623(e,t,r){!function(e,t,r,n,o){"use strict";var u={INTERNAL_ERROR:-32603,INVALID_PARAMS:-32602,METHOD_NOT_FOUND:-32601},a=function(e,t){return Object.assign(new Error(e),{status:t})},i=function(e){return a('The requested method called "'.concat(e,'" is not supported.'),u.METHOD_NOT_FOUND)},s=function(e){return a('The handler of the method called "'.concat(e,'" returned no required result.'),u.INTERNAL_ERROR)},c=function(e){return a('The handler of the method called "'.concat(e,'" returned an unexpected result.'),u.INTERNAL_ERROR)},f=function(e){return a('The specified parameter called "portId" with the given value "'.concat(e,'" does not identify a port connected to this worker.'),u.INVALID_PARAMS)},l=function(e,n){return function(){var o=t(r.mark(function t(o){var u,a,f,l,p,d,v,x,y,b,h,m,_,g,w;return r.wrap(function(t){for(;;)switch(t.prev=t.next){case 0:if(u=o.data,a=u.id,f=u.method,l=u.params,p=n[f],t.prev=1,void 0!==p){t.next=2;break}throw i(f);case 2:if(void 0!==(d=void 0===l?p():p(l))){t.next=3;break}throw s(f);case 3:if(!(d instanceof Promise)){t.next=5;break}return t.next=4,d;case 4:g=t.sent,t.next=6;break;case 5:g=d;case 6:if(v=g,null!==a){t.next=8;break}if(void 0===v.result){t.next=7;break}throw c(f);case 7:t.next=10;break;case 8:if(void 0!==v.result){t.next=9;break}throw c(f);case 9:x=v.result,y=v.transferables,b=void 0===y?[]:y,e.postMessage({id:a,result:x},b);case 10:t.next=12;break;case 11:t.prev=11,w=t.catch(1),h=w.message,m=w.status,_=void 0===m?-32603:m,e.postMessage({error:{code:_,message:h},id:a});case 12:case"end":return t.stop()}},t,null,[[1,11]])}));return function(e){return o.apply(this,arguments)}}()},p=function(){return new Promise(function(e){var t=new ArrayBuffer(0),r=new MessageChannel,n=r.port1,o=r.port2;n.onmessage=function(t){var r=t.data;return e(null!==r)},o.postMessage(t,[t])})};function d(e,t){var r=Object.keys(e);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(e);t&&(n=n.filter(function(t){return Object.getOwnPropertyDescriptor(e,t).enumerable})),r.push.apply(r,n)}return r}function v(e){for(var t=1;t<arguments.length;t++){var r=null!=arguments[t]?arguments[t]:{};t%2?d(Object(r),!0).forEach(function(t){n(e,t,r[t])}):Object.getOwnPropertyDescriptors?Object.defineProperties(e,Object.getOwnPropertyDescriptors(r)):d(Object(r)).forEach(function(t){Object.defineProperty(e,t,Object.getOwnPropertyDescriptor(r,t))})}return e}var x=new Map,y=function(e,n,u){return v(v({},n),{},{connect:function(t){var r=t.port;r.start();var u=e(r,n),a=o.generateUniqueNumber(x);return x.set(a,function(){u(),r.close(),x.delete(a)}),{result:a}},disconnect:function(e){var t=e.portId,r=x.get(t);if(void 0===r)throw f(t);return r(),{result:null}},isSupported:function(){var e=t(r.mark(function e(){var t,n,o;return r.wrap(function(e){for(;;)switch(e.prev=e.next){case 0:return e.next=1,p();case 1:if(!e.sent){e.next=5;break}if(!((t=u())instanceof Promise)){e.next=3;break}return e.next=2,t;case 2:o=e.sent,e.next=4;break;case 3:o=t;case 4:return n=o,e.abrupt("return",{result:n});case 5:return e.abrupt("return",{result:!1});case 6:case"end":return e.stop()}},e)}));function n(){return e.apply(this,arguments)}return n}()})},b=function(e,t){var r=y(b,t,arguments.length>2&&void 0!==arguments[2]?arguments[2]:function(){return!0}),n=l(e,r);return e.addEventListener("message",n),function(){return e.removeEventListener("message",n)}};e.createWorker=b,e.isSupported=p}(t,r(293),r(756),r(693),r(389))},472(e,t,r){!function(e,t,r,n){"use strict";var o=function(e,t){return function(r){var o=t.get(r);if(void 0===o)return Promise.resolve(!1);var u=n(o,2),a=u[0],i=u[1];return e(a),t.delete(r),i(!1),Promise.resolve(!0)}},u=function(e,t){var r=function(n,o,u,a){var i=n-e.now();i>0?o.set(a,[t(r,i,n,o,u,a),u]):(o.delete(a),u(!0))};return r},a=function(e,t,r,n){return function(o,u,a){var i=o+u-t.timeOrigin,s=i-t.now();return new Promise(function(t){e.set(a,[r(n,s,i,e,t,a),t])})}},i=new Map,s=o(globalThis.clearTimeout,i),c=new Map,f=o(globalThis.clearTimeout,c),l=u(performance,globalThis.setTimeout),p=a(i,performance,globalThis.setTimeout,l),d=a(c,performance,globalThis.setTimeout,l);r.createWorker(self,{clear:function(){var r=e(t.mark(function e(r){var n,o,u;return t.wrap(function(e){for(;;)switch(e.prev=e.next){case 0:return n=r.timerId,o=r.timerType,e.next=1,"interval"===o?s(n):f(n);case 1:return u=e.sent,e.abrupt("return",{result:u});case 2:case"end":return e.stop()}},e)}));function n(e){return r.apply(this,arguments)}return n}(),set:function(){var r=e(t.mark(function e(r){var n,o,u,a,i;return t.wrap(function(e){for(;;)switch(e.prev=e.next){case 0:return n=r.delay,o=r.now,u=r.timerId,a=r.timerType,e.next=1,("interval"===a?p:d)(n,o,u);case 1:return i=e.sent,e.abrupt("return",{result:i});case 2:case"end":return e.stop()}},e)}));function n(e){return r.apply(this,arguments)}return n}()})}(r(293),r(756),r(623),r(715))},172(e){e.exports=function(e,t){this.v=e,this.k=t},e.exports.__esModule=!0,e.exports.default=e.exports},79(e){e.exports=function(e,t){(null==t||t>e.length)&&(t=e.length);for(var r=0,n=Array(t);r<t;r++)n[r]=e[r];return n},e.exports.__esModule=!0,e.exports.default=e.exports},987(e){e.exports=function(e){if(Array.isArray(e))return e},e.exports.__esModule=!0,e.exports.default=e.exports},293(e){function t(e,t,r,n,o,u,a){try{var i=e[u](a),s=i.value}catch(e){return void r(e)}i.done?t(s):Promise.resolve(s).then(n,o)}e.exports=function(e){return function(){var r=this,n=arguments;return new Promise(function(o,u){var a=e.apply(r,n);function i(e){t(a,o,u,i,s,"next",e)}function s(e){t(a,o,u,i,s,"throw",e)}i(void 0)})}},e.exports.__esModule=!0,e.exports.default=e.exports},693(e,t,r){var n=r(736);e.exports=function(e,t,r){return(t=n(t))in e?Object.defineProperty(e,t,{value:r,enumerable:!0,configurable:!0,writable:!0}):e[t]=r,e},e.exports.__esModule=!0,e.exports.default=e.exports},156(e){e.exports=function(e,t){var r=null==e?null:"undefined"!=typeof Symbol&&e[Symbol.iterator]||e["@@iterator"];if(null!=r){var n,o,u,a,i=[],s=!0,c=!1;try{if(u=(r=r.call(e)).next,0===t){if(Object(r)!==r)return;s=!1}else for(;!(s=(n=u.call(r)).done)&&(i.push(n.value),i.length!==t);s=!0);}catch(e){c=!0,o=e}finally{try{if(!s&&null!=r.return&&(a=r.return(),Object(a)!==a))return}finally{if(c)throw o}}return i}},e.exports.__esModule=!0,e.exports.default=e.exports},752(e){e.exports=function(){throw new TypeError("Invalid attempt to destructure non-iterable instance.\\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")},e.exports.__esModule=!0,e.exports.default=e.exports},993(e,t,r){var n=r(546);function o(){var t,r,u="function"==typeof Symbol?Symbol:{},a=u.iterator||"@@iterator",i=u.toStringTag||"@@toStringTag";function s(e,o,u,a){var i=o&&o.prototype instanceof f?o:f,s=Object.create(i.prototype);return n(s,"_invoke",function(e,n,o){var u,a,i,s=0,f=o||[],l=!1,p={p:0,n:0,v:t,a:d,f:d.bind(t,4),d:function(e,r){return u=e,a=0,i=t,p.n=r,c}};function d(e,n){for(a=e,i=n,r=0;!l&&s&&!o&&r<f.length;r++){var o,u=f[r],d=p.p,v=u[2];e>3?(o=v===n)&&(i=u[(a=u[4])?5:(a=3,3)],u[4]=u[5]=t):u[0]<=d&&((o=e<2&&d<u[1])?(a=0,p.v=n,p.n=u[1]):d<v&&(o=e<3||u[0]>n||n>v)&&(u[4]=e,u[5]=n,p.n=v,a=0))}if(o||e>1)return c;throw l=!0,n}return function(o,f,v){if(s>1)throw TypeError("Generator is already running");for(l&&1===f&&d(f,v),a=f,i=v;(r=a<2?t:i)||!l;){u||(a?a<3?(a>1&&(p.n=-1),d(a,i)):p.n=i:p.v=i);try{if(s=2,u){if(a||(o="next"),r=u[o]){if(!(r=r.call(u,i)))throw TypeError("iterator result is not an object");if(!r.done)return r;i=r.value,a<2&&(a=0)}else 1===a&&(r=u.return)&&r.call(u),a<2&&(i=TypeError("The iterator does not provide a '"+o+"' method"),a=1);u=t}else if((r=(l=p.n<0)?i:e.call(n,p))!==c)break}catch(e){u=t,a=1,i=e}finally{s=1}}return{value:r,done:l}}}(e,u,a),!0),s}var c={};function f(){}function l(){}function p(){}r=Object.getPrototypeOf;var d=[][a]?r(r([][a]())):(n(r={},a,function(){return this}),r),v=p.prototype=f.prototype=Object.create(d);function x(e){return Object.setPrototypeOf?Object.setPrototypeOf(e,p):(e.__proto__=p,n(e,i,"GeneratorFunction")),e.prototype=Object.create(v),e}return l.prototype=p,n(v,"constructor",p),n(p,"constructor",l),l.displayName="GeneratorFunction",n(p,i,"GeneratorFunction"),n(v),n(v,i,"Generator"),n(v,a,function(){return this}),n(v,"toString",function(){return"[object Generator]"}),(e.exports=o=function(){return{w:s,m:x}},e.exports.__esModule=!0,e.exports.default=e.exports)()}e.exports=o,e.exports.__esModule=!0,e.exports.default=e.exports},869(e,t,r){var n=r(887);e.exports=function(e,t,r,o,u){var a=n(e,t,r,o,u);return a.next().then(function(e){return e.done?e.value:a.next()})},e.exports.__esModule=!0,e.exports.default=e.exports},887(e,t,r){var n=r(993),o=r(791);e.exports=function(e,t,r,u,a){return new o(n().w(e,t,r,u),a||Promise)},e.exports.__esModule=!0,e.exports.default=e.exports},791(e,t,r){var n=r(172),o=r(546);e.exports=function e(t,r){function u(e,o,a,i){try{var s=t[e](o),c=s.value;return c instanceof n?r.resolve(c.v).then(function(e){u("next",e,a,i)},function(e){u("throw",e,a,i)}):r.resolve(c).then(function(e){s.value=e,a(s)},function(e){return u("throw",e,a,i)})}catch(e){i(e)}}var a;this.next||(o(e.prototype),o(e.prototype,"function"==typeof Symbol&&Symbol.asyncIterator||"@asyncIterator",function(){return this})),o(this,"_invoke",function(e,t,n){function o(){return new r(function(t,r){u(e,n,t,r)})}return a=a?a.then(o,o):o()},!0)},e.exports.__esModule=!0,e.exports.default=e.exports},546(e){function t(r,n,o,u){var a=Object.defineProperty;try{a({},"",{})}catch(r){a=0}e.exports=t=function(e,r,n,o){function u(r,n){t(e,r,function(e){return this._invoke(r,n,e)})}r?a?a(e,r,{value:n,enumerable:!o,configurable:!o,writable:!o}):e[r]=n:(u("next",0),u("throw",1),u("return",2))},e.exports.__esModule=!0,e.exports.default=e.exports,t(r,n,o,u)}e.exports=t,e.exports.__esModule=!0,e.exports.default=e.exports},373(e){e.exports=function(e){var t=Object(e),r=[];for(var n in t)r.unshift(n);return function e(){for(;r.length;)if((n=r.pop())in t)return e.value=n,e.done=!1,e;return e.done=!0,e}},e.exports.__esModule=!0,e.exports.default=e.exports},633(e,t,r){var n=r(172),o=r(993),u=r(869),a=r(887),i=r(791),s=r(373),c=r(579);function f(){"use strict";var t=o(),r=t.m(f),l=(Object.getPrototypeOf?Object.getPrototypeOf(r):r.__proto__).constructor;function p(e){var t="function"==typeof e&&e.constructor;return!!t&&(t===l||"GeneratorFunction"===(t.displayName||t.name))}var d={throw:1,return:2,break:3,continue:3};function v(e){var t,r;return function(n){t||(t={stop:function(){return r(n.a,2)},catch:function(){return n.v},abrupt:function(e,t){return r(n.a,d[e],t)},delegateYield:function(e,o,u){return t.resultName=o,r(n.d,c(e),u)},finish:function(e){return r(n.f,e)}},r=function(e,r,o){n.p=t.prev,n.n=t.next;try{return e(r,o)}finally{t.next=n.n}}),t.resultName&&(t[t.resultName]=n.v,t.resultName=void 0),t.sent=n.v,t.next=n.n;try{return e.call(this,t)}finally{n.p=t.prev,n.n=t.next}}}return(e.exports=f=function(){return{wrap:function(e,r,n,o){return t.w(v(e),r,n,o&&o.reverse())},isGeneratorFunction:p,mark:t.m,awrap:function(e,t){return new n(e,t)},AsyncIterator:i,async:function(e,t,r,n,o){return(p(t)?a:u)(v(e),t,r,n,o)},keys:s,values:c}},e.exports.__esModule=!0,e.exports.default=e.exports)()}e.exports=f,e.exports.__esModule=!0,e.exports.default=e.exports},579(e,t,r){var n=r(738).default;e.exports=function(e){if(null!=e){var t=e["function"==typeof Symbol&&Symbol.iterator||"@@iterator"],r=0;if(t)return t.call(e);if("function"==typeof e.next)return e;if(!isNaN(e.length))return{next:function(){return e&&r>=e.length&&(e=void 0),{value:e&&e[r++],done:!e}}}}throw new TypeError(n(e)+" is not iterable")},e.exports.__esModule=!0,e.exports.default=e.exports},715(e,t,r){var n=r(987),o=r(156),u=r(122),a=r(752);e.exports=function(e,t){return n(e)||o(e,t)||u(e,t)||a()},e.exports.__esModule=!0,e.exports.default=e.exports},45(e,t,r){var n=r(738).default;e.exports=function(e,t){if("object"!=n(e)||!e)return e;var r=e[Symbol.toPrimitive];if(void 0!==r){var o=r.call(e,t||"default");if("object"!=n(o))return o;throw new TypeError("@@toPrimitive must return a primitive value.")}return("string"===t?String:Number)(e)},e.exports.__esModule=!0,e.exports.default=e.exports},736(e,t,r){var n=r(738).default,o=r(45);e.exports=function(e){var t=o(e,"string");return"symbol"==n(t)?t:t+""},e.exports.__esModule=!0,e.exports.default=e.exports},738(e){function t(r){return e.exports=t="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(e){return typeof e}:function(e){return e&&"function"==typeof Symbol&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},e.exports.__esModule=!0,e.exports.default=e.exports,t(r)}e.exports=t,e.exports.__esModule=!0,e.exports.default=e.exports},122(e,t,r){var n=r(79);e.exports=function(e,t){if(e){if("string"==typeof e)return n(e,t);var r={}.toString.call(e).slice(8,-1);return"Object"===r&&e.constructor&&(r=e.constructor.name),"Map"===r||"Set"===r?Array.from(e):"Arguments"===r||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r)?n(e,t):void 0}},e.exports.__esModule=!0,e.exports.default=e.exports},756(e,t,r){var n=r(633)();e.exports=n;try{regeneratorRuntime=n}catch(e){"object"==typeof globalThis?globalThis.regeneratorRuntime=n:Function("r","regeneratorRuntime = r")(n)}}},t={};function r(n){var o=t[n];if(void 0!==o)return o.exports;var u=t[n]={exports:{}};return e[n].call(u.exports,u,u.exports,r),u.exports}r.n=e=>{var t=e&&e.__esModule?()=>e.default:()=>e;return r.d(t,{a:t}),t},r.d=(e,t)=>{for(var n in t)r.o(t,n)&&!r.o(e,n)&&Object.defineProperty(e,n,{enumerable:!0,get:t[n]})},r.o=(e,t)=>Object.prototype.hasOwnProperty.call(e,t),(()=>{"use strict";r(472)})()})();`; let i = r(e.load, n); let s = function (d) {
      return i().clearInterval(d)
    }; let o = function (d) {
      return i().clearTimeout(d)
    }; let u = function () {
      let d
      return (d = i()).setInterval.apply(d, arguments)
    }; let c = function () {
      let d
      return (d = i()).setTimeout.apply(d, arguments)
    }
    t.clearInterval = s, t.clearTimeout = o, t.setInterval = u, t.setTimeout = c
  })
})
let Qn = H((vr) => {
  x()
  T()
  P()
  Object.defineProperty(vr, '__esModule', { value: true })
  vr.isReactNativeBrowser = vr.isWebWorker = undefined
  let lE = () => typeof window < 'u'
    ? typeof navigator < 'u' && navigator.userAgent?.toLowerCase().indexOf(' electron/') > -1 && L?.versions
      ? !Object.hasOwn(L.versions, 'electron')
      : typeof window.document < 'u'
    : false; let zp = () => !!(typeof self == 'object' && self?.constructor?.name?.includes('WorkerGlobalScope') && typeof Deno > 'u'); let Gp = () => typeof navigator < 'u' && navigator.product === 'ReactNative'; let cE = lE() || zp() || Gp()
  vr.isWebWorker = zp()
  vr.isReactNativeBrowser = Gp()
  vr.default = cE
})
let Jp = H((Bt) => {
  x()
  T()
  P()
  let fE = Bt && Bt.__createBinding || (Object.create
    ? function (t, e, r, n) {
      n === undefined && (n = r)
      let i = Object.getOwnPropertyDescriptor(e, r);
      (!i || ('get' in i
        ? !e.__esModule
        : i.writable || i.configurable)) && (i = {
        enumerable: true,
        get() {
          return e[r]
        },
      }), Object.defineProperty(t, n, i)
    }
    : function (t, e, r, n) {
      n === undefined && (n = r), t[n] = e[r]
    }); let dE = Bt && Bt.__setModuleDefault || (Object.create
    ? function (t, e) {
      Object.defineProperty(t, 'default', { enumerable: true, value: e })
    }
    : function (t, e) {
      t.default = e
    }); let hE = Bt && Bt.__importStar || (function () {
    let t = function (e) {
      return t = Object.getOwnPropertyNames || function (r) {
        let n = []
        for (let i in r)
          Object.hasOwn(r, i) && (n[n.length] = i)
        return n
      }, t(e)
    }
    return function (e) {
      if (e && e.__esModule)
        return e
      let r = {}
      if (e != null) {
        for (let n = t(e), i = 0; i < n.length; i++)
          n[i] !== 'default' && fE(r, e, n[i])
      }
      return dE(r, e), r
    }
  }())
  Object.defineProperty(Bt, '__esModule', { value: true })
  let Qp = Hp(); let ka = hE(Qn()); let Kp = { set: Qp.setInterval, clear: Qp.clearInterval }; let Yp = {
    set: (t, e) => setInterval(t, e),
    clear: t => clearInterval(t),
  }; let pE = (t) => {
    switch (t) {
      case 'native':
        return Yp
      case 'worker':
        return Kp
      case 'auto':
      default:
        return ka.default && !ka.isWebWorker && !ka.isReactNativeBrowser
          ? Kp
          : Yp
    }
  }
  Bt.default = pE
})
let Ma = H((Kn) => {
  x()
  T()
  P()
  let gE = Kn && Kn.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(Kn, '__esModule', { value: true })
  let yE = gE(Jp()); let Ca = class {
    _keepalive
    timerId
    timer
    destroyed = false
    counter
    client
    _keepaliveTimeoutTimestamp
    _intervalEvery
    get keepaliveTimeoutTimestamp() {
      return this._keepaliveTimeoutTimestamp
    }

    get intervalEvery() {
      return this._intervalEvery
    }

    get keepalive() {
      return this._keepalive
    }

    constructor(e, r) {
      this.client = e, this.timer = typeof r == 'object' && 'set' in r && 'clear' in r
        ? r
        : (0, yE.default)(r), this.setKeepalive(e.keepalive)
    }

    clear() {
      this.timerId && (this.timer.clear(this.timerId), this.timerId = null)
    }

    setKeepalive(e) {
      if (e *= 1000, isNaN(e) || e <= 0 || e > 2147483647)
        throw new Error(`Keepalive value must be an integer between 0 and 2147483647. Provided value is ${e}`)
      this._keepalive = e, this.reschedule(), this.client.log(`KeepaliveManager: set keepalive to ${e}ms`)
    }

    destroy() {
      this.clear(), this.destroyed = true
    }

    reschedule() {
      if (this.destroyed)
        return
      this.clear(), this.counter = 0
      let e = Math.ceil(this._keepalive * 1.5)
      this._keepaliveTimeoutTimestamp = Date.now() + e, this._intervalEvery = Math.ceil(this._keepalive / 2), this.timerId = this.timer.set(() => {
        this.destroyed || (this.counter += 1, this.counter === 2
          ? this.client.sendPing()
          : this.counter > 2 && this.client.onKeepaliveTimeout())
      }, this._intervalEvery)
    }
  }
  Kn.default = Ca
})
let co = H((lt) => {
  x()
  T()
  P()
  let bE = lt && lt.__createBinding || (Object.create
    ? function (t, e, r, n) {
      n === undefined && (n = r)
      let i = Object.getOwnPropertyDescriptor(e, r);
      (!i || ('get' in i
        ? !e.__esModule
        : i.writable || i.configurable)) && (i = {
        enumerable: true,
        get() {
          return e[r]
        },
      }), Object.defineProperty(t, n, i)
    }
    : function (t, e, r, n) {
      n === undefined && (n = r), t[n] = e[r]
    }); let mE = lt && lt.__setModuleDefault || (Object.create
    ? function (t, e) {
      Object.defineProperty(t, 'default', { enumerable: true, value: e })
    }
    : function (t, e) {
      t.default = e
    }); let og = lt && lt.__importStar || (function () {
    let t = function (e) {
      return t = Object.getOwnPropertyNames || function (r) {
        let n = []
        for (let i in r)
          Object.hasOwn(r, i) && (n[n.length] = i)
        return n
      }, t(e)
    }
    return function (e) {
      if (e && e.__esModule)
        return e
      let r = {}
      if (e != null) {
        for (let n = t(e), i = 0; i < n.length; i++)
          n[i] !== 'default' && bE(r, e, n[i])
      }
      return mE(r, e), r
    }
  }()); let Zt = lt && lt.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(lt, '__esModule', { value: true })
  let lo = Zt(Yh()); let _E = Qt(); let Xp = Zt(ep()); let wE = Zt(Yt()); let Zp = og(Zs()); let Xr = Zt(ra()); let vE = Zt(gp()); let eg = Pn(); let SE = Zt(ma()); let EE = Zt(yp()); let Nt = Tt(); let AE = bp(); let IE = Zt(Ma()); let tg = og(Qn()); let ao = globalThis.setImmediate || ((...t) => {
    let e = t.shift();
    (0, Nt.nextTick)(() => {
      e(...t)
    })
  }); let uo = 65535; let rg = 147; let Ba = 129; let xE = (t, e) => {
    let r = 0; let n = {
      write(i) {
        return r += typeof i == 'string'
          ? $.byteLength(i)
          : i.length, true
      },
      destroy() {},
    }
    return lo.default.writeToStream(t, n, e), r
  }; let Na = t => t == null
    ? 0
    : typeof t == 'string' || ArrayBuffer.isView(t)
      ? $.byteLength(t)
      : 1 / 0; let ng = (t, e) => typeof e == 'string'
    ? 5 + $.byteLength(t) + $.byteLength(e)
    : 1 / 0; let PE = (t) => {
    let n = 16 + Na(t.topic) + Na(t.payload); let i = t.properties
    if (!i)
      return n
    for (let s in i) {
      let o = i[s]
      if (o != null) {
        if (typeof o == 'number' || typeof o == 'boolean') {
          n += 5
        }
        else if (s === 'userProperties') {
          for (let u in o) {
            let c = o[u]
            if (!Array.isArray(c)) {
              n += ng(u, c)
            }
            else {
              for (let f of c)
                n += ng(u, f)
            }
          }
        }
        else {
          n += 3 + Na(o)
        }
      }
    }
    return n
  }; let ig = {
    keepalive: 60,
    reschedulePings: true,
    protocolId: 'MQTT',
    protocolVersion: 4,
    reconnectPeriod: 1000,
    connectTimeout: 30 * 1000,
    clean: true,
    resubscribe: true,
    subscribeBatchSize: null,
    writeCache: true,
    timerVariant: 'auto',
  }; let La = class t extends AE.TypedEventEmitter {
    static VERSION = Nt.MQTTJS_VERSION
    connected
    disconnecting
    disconnected
    reconnecting
    incomingStore
    outgoingStore
    options
    queueQoSZero
    _reconnectCount
    log
    messageIdProvider
    outgoing
    messageIdToTopic
    noop
    keepaliveManager
    stream
    queue
    streamBuilder
    _resubscribeTopics
    connackTimer
    reconnectTimer
    _storeProcessing
    _packetIdsDuringStoreProcessing
    _storeProcessingQueue
    _firstConnection
    topicAliasRecv
    topicAliasSend
    _incomingQoS2Ids
    _receiveMaximum
    _deferredReconnect
    _currentPump
    connackReceived
    reconnectSuppressed
    _authenticationMethod
    connackPacket
    _serverProperties
    static defaultId() {
      return `mqttjs_${Math.random().toString(16).substr(2, 8)}`
    }

    constructor(e, r) {
      super(), this.options = r || {}
      for (let i in ig) {
        typeof this.options[i] > 'u'
          ? this.options[i] = ig[i]
          : this.options[i] = r[i]
      }
      this.log = this.options.log || (0, wE.default)('mqttjs:client'), this.noop = this._noop.bind(this), this.log('MqttClient :: version:', t.VERSION), tg.isWebWorker
        ? this.log('MqttClient :: environment', 'webworker')
        : this.log('MqttClient :: environment', tg.default ? 'browser' : 'node'), this.log('MqttClient :: options.protocol', r.protocol), this.log('MqttClient :: options.protocolVersion', r.protocolVersion), this.log('MqttClient :: options.username', r.username), this.log('MqttClient :: options.keepalive', r.keepalive), this.log('MqttClient :: options.reconnectPeriod', r.reconnectPeriod), this.log('MqttClient :: options.rejectUnauthorized', r.rejectUnauthorized), this.log('MqttClient :: options.properties.topicAliasMaximum', r.properties ? r.properties.topicAliasMaximum : undefined), this.options.clientId = typeof r.clientId == 'string'
        ? r.clientId
        : t.defaultId(), this.log('MqttClient :: clientId', this.options.clientId), this.options.customHandleAcks = r.protocolVersion === 5 && r.customHandleAcks
        ? r.customHandleAcks
        : (...i) => {
            i[3](null, 0)
          }, this.options.writeCache || (lo.default.writeToStream.cacheNumbers = false), this.streamBuilder = e, this.messageIdProvider = typeof this.options.messageIdProvider > 'u'
        ? new SE.default()
        : this.options.messageIdProvider, this.outgoingStore = r.outgoingStore || new Xr.default(), this.incomingStore = r.incomingStore || new Xr.default(), this._incomingQoS2Ids = new Set(), this._receiveMaximum = uo
      let n = r.properties?.receiveMaximum
      n !== undefined && (Number.isInteger(n) && n >= 1 && n <= uo
        ? this._receiveMaximum = n
        : this.log('MqttClient :: options.properties.receiveMaximum %o is not an integer between 1 and %d, enforcing and advertising %d instead', n, uo, uo)), this.queueQoSZero = r.queueQoSZero === undefined
        ? true
        : r.queueQoSZero, this._resubscribeTopics = {}, this.messageIdToTopic = {}, this.keepaliveManager = null, this.connected = false, this.disconnecting = false, this.reconnecting = false, this.queue = [], this.connackTimer = null, this.connackReceived = false, this.reconnectSuppressed = false, this.reconnectTimer = null, this._storeProcessing = false, this._packetIdsDuringStoreProcessing = {}, this._storeProcessingQueue = [], this.outgoing = {}, this._firstConnection = true, r.properties && r.properties.topicAliasMaximum > 0 && (r.properties.topicAliasMaximum > 65535
        ? this.log('MqttClient :: options.properties.topicAliasMaximum is out of range')
        : this.topicAliasRecv = new EE.default(r.properties.topicAliasMaximum)), this.on('connect', () => {
        let { queue: i } = this; let s = () => {
          let o = i.shift()
          this.log('deliver :: entry %o', o)
          let u = null
          if (!o) {
            this._resubscribe()
            return
          }
          u = o.packet, this.log('deliver :: call _sendPacket for %o', u)
          let c = true
          u.messageId && u.messageId !== 0 && (this.messageIdProvider.register(u.messageId) || (c = false)), c
            ? this._sendPacket(u, (f) => {
                o.cb && o.cb(f), s()
              })
            : (this.log('messageId: %d has already used. The message is skipped and removed.', u.messageId), s())
        }
        this.log('connect :: sending queued packets'), s()
      }), this.on('close', () => {
        this.log('close :: connected set to `false`'), this.connected = false, this.log('close :: clearing connackTimer'), clearTimeout(this.connackTimer), this._destroyKeepaliveManager(), this._serverProperties = undefined, this.topicAliasRecv && this.topicAliasRecv.clear(), this.log('close :: calling _setupReconnect'), this._setupReconnect()
      }), this.options.manualConnect || (this.log('MqttClient :: setting up stream'), this.connect())
    }

    handleAuth(e, r) {
      r()
    }

    handleMessage(e, r) {
      r()
    }

    _nextId() {
      let e = []; let r = null
      for (let n = 0; n < 65535; n++) {
        let i = this.messageIdProvider.allocate()
        if (i === null || !this.outgoing[i]) {
          r = i
          break
        }
        e.push(i)
      }
      for (let n of e)
        this.messageIdProvider.deallocate(n)
      return r
    }

    getLastMessageId() {
      return this.messageIdProvider.getLastAllocated()
    }

    _trackIncomingQoS2Publish(e, r, n) {
      return this._incomingQoS2Ids.has(e)
        ? true
        : this.options.protocolVersion === 5 && this._incomingQoS2Ids.size >= this._receiveMaximum
          ? (this.log('_trackIncomingQoS2Publish :: inbound QoS 2 messages exceeded receiveMaximum %d', this._receiveMaximum), n?.discardParsedPackets(), (!n || n.isCurrent()) && this._cleanUp(true), r(), this.emit('error', new Nt.ErrorWithReasonCode(`${eg.ReasonCodes[rg]}: ${this._incomingQoS2Ids.size + 1} inbound QoS 2 messages in flight, receiveMaximum is ${this._receiveMaximum}`, rg)), false)
          : (this._incomingQoS2Ids.add(e), true)
    }

    _releaseIncomingQoS2Publish(e) {
      this._incomingQoS2Ids.delete(e)
    }

    _discardIncomingQoS2State() {
      if (this._incomingQoS2Ids.size !== 0) {
        this.log('_discardIncomingQoS2State :: session not resumed, dropping %d inbound QoS 2 message(s)', this._incomingQoS2Ids.size)
        for (let e of this._incomingQoS2Ids)
          this.incomingStore.del({ messageId: e }, this.noop)
        this._incomingQoS2Ids.clear()
      }
    }

    connect() {
      let e = new _E.Writable(); let r = lo.default.parser(this.options); let n = null; let i = []; let s = {
        discardParsedPackets: () => {
          i.length = 0
        },
        isCurrent: () => this._currentPump === s,
      }
      this._currentPump = s, this.connackReceived = false, this.reconnectSuppressed = false, this.log('connect :: calling method to clear reconnect'), this._clearReconnect(), this._serverProperties = undefined, this.disconnected && !this.reconnecting && (this.incomingStore = this.options.incomingStore || new Xr.default(), this.outgoingStore = this.options.outgoingStore || new Xr.default(), this._incomingQoS2Ids.clear(), this.disconnecting = false, this.disconnected = false), this.log('connect :: using streamBuilder provided to client to create stream'), this.stream = this.streamBuilder(this), r.on('packet', (h) => {
        this.log('parser :: on packet push to packets array.'), i.push(h)
      })
      let o = () => {
        this.log('work :: getting next packet in queue'), this._currentPump !== s && (this.log('work :: pump superseded, dropping %d queued packets', i.length), i.length = 0)
        let h = i.shift()
        if (h) {
          this.log('work :: packet pulled from queue'), (0, vE.default)(this, h, u, s)
        }
        else {
          this.log('work :: no packets in queue')
          let m = n
          n = null, this.log('work :: done flag is %s', !!m), m && m()
        }
      }; let u = () => {
        if (i.length) {
          (0, Nt.nextTick)(o)
        }
        else {
          let h = n
          n = null, h && h()
        }
      }; let c = false
      e._write = (h, m, g) => {
        if (c) {
          this.log('writable stream :: dropping chunk after a parser error'), g()
          return
        }
        n = g, this.log('writable stream :: parsing buffer'), r.parse(h), o()
      }
      let f = (h) => {
        this.log('streamErrorHandler :: error', h.message), h.code
          ? (this.log('streamErrorHandler :: emitting error'), this.emit('error', h))
          : this.noop(h)
      }
      this.log('connect :: pipe stream to writable stream'), this.stream.pipe(e), this.stream.on('error', f), this.stream.on('close', () => {
        this.log('(%s)stream :: on close', this.options.clientId), this._flushVolatile(), this.log('stream: emit close to MqttClient'), this.emit('close')
      }), this.log('connect: sending packet `connect`')
      let d = {
        cmd: 'connect',
        protocolId: this.options.protocolId,
        protocolVersion: this.options.protocolVersion,
        clean: this.options.clean,
        clientId: this.options.clientId,
        keepalive: this.options.keepalive,
        username: this.options.username,
        password: this.options.password,
        properties: this.options.properties
          ? { ...this.options.properties }
          : undefined,
      }
      if (d.properties?.receiveMaximum !== undefined && (d.properties.receiveMaximum = this._receiveMaximum), this.options.will && (d.will = { ...this.options.will, payload: this.options.will?.payload }), this.topicAliasRecv && (d.properties || (d.properties = {}), this.topicAliasRecv && (d.properties.topicAliasMaximum = this.topicAliasRecv.max)), this._authenticationMethod = d.properties?.authenticationMethod, this._writePacket(d), r.on('error', (h) => {
        c = true, this._onParserError(h, s)
      }), this.options.properties) {
        if (!this.options.properties.authenticationMethod && this.options.properties.authenticationData)
          return this.end(() => this.emit('error', new Error('Packet has no Authentication Method'))), this
        if (this.options.properties.authenticationMethod && this.options.authPacket && typeof this.options.authPacket == 'object') {
          let h = { cmd: 'auth', reasonCode: 0, ...this.options.authPacket }
          this._writePacket(h)
        }
      }
      return this.stream.setMaxListeners(1000), clearTimeout(this.connackTimer), this.connackTimer = setTimeout(() => this._onConnackTimeout(), this.options.connectTimeout), this
    }

    _onParserError(e, r) {
      if (r.discardParsedPackets(), r.isCurrent()) {
        if (this.log('_onParserError :: malformed packet, closing: %s', e.message), this.options.protocolVersion === 5 && !this.disconnecting && this.stream.writable) {
          this._writePacket({ cmd: 'disconnect', reasonCode: Ba })
          do
            this.stream.uncork()
          while (this.stream.writableCorked > 0)
        }
        this._cleanUp(true)
      }
      else {
        this.log('_onParserError :: stale connection: %s', e.message)
      }
      this.emit('error', new Nt.ErrorWithReasonCode(`${eg.ReasonCodes[Ba]}: ${e.message}`, Ba))
    }

    _onConnackTimeout() {
      this.log('!!connectTimeout hit!! Calling _cleanUp with force `true`'), this._cleanUp(true), this.emit('error', new Error('connack timeout'))
    }

    publish(e, r, n, i) {
      this.log('publish :: message `%s` to topic `%s`', r, e)
      let { options: s } = this
      typeof n == 'function' && (i = n, n = null), n = n || {}, n = {
        ...{ qos: 0, retain: false, dup: false },
        ...n,
      }
      let { qos: u, retain: c, dup: f, properties: d, cbStorePut: h } = n
      if (this._checkDisconnecting(i))
        return this
      let m = () => {
        let g = 0
        if ((u === 1 || u === 2) && (g = this._nextId(), g === null))
          return this.log('No messageId left'), false
        let I = {
          cmd: 'publish',
          topic: e,
          payload: r,
          qos: u,
          retain: c,
          messageId: g,
          dup: u === 1 || u === 2
            ? f
            : false,
        }
        switch (s.protocolVersion === 5 && (I.properties = d), this.log('publish :: qos', u), u) {
          case 1:
          case 2:
            this.outgoing[I.messageId] = { volatile: false, cmd: 'publish', cb: i || this.noop }, this.log('MqttClient:publish: packet cmd: %s', I.cmd), this._sendPacket(I, undefined, h)
            break
          default:
            this.log('MqttClient:publish: packet cmd: %s', I.cmd), this._sendPacket(I, i, h)
            break
        }
        return true
      }
      return (this._storeProcessing || this._storeProcessingQueue.length > 0 || !m()) && this._storeProcessingQueue.push({ invoke: m, cbStorePut: n.cbStorePut, callback: i }), this
    }

    publishAsync(e, r, n) {
      return new Promise((i, s) => {
        this.publish(e, r, n, (o, u) => {
          o
            ? s(o)
            : i(u)
        })
      })
    }

    subscribe(e, r, n) {
      let i = this.options.protocolVersion
      typeof r == 'function' && (n = r), n = n || this.noop
      let s = false; let o = []
      typeof e == 'string'
        ? (e = [e], o = e)
        : Array.isArray(e)
          ? o = e
          : typeof e == 'object' && (s = e.resubscribe, delete e.resubscribe, o = Object.keys(e))
      let u = Zp.validateTopics(o)
      if (u !== null)
        return ao(n, new Error(`Invalid topic ${u}`)), this
      if (this._checkDisconnecting(n))
        return this.log('subscribe: discconecting true'), this
      let c = { qos: 0 }
      i === 5 && (c.nl = false, c.rap = false, c.rh = 0), r = {
        ...c,
        ...r,
      }
      let { properties: f } = r; let d = []; let h = (I, S) => {
        if (S = S || r, !Object.hasOwn(this._resubscribeTopics, I) || this._resubscribeTopics[I].qos < S.qos || s) {
          let b = { topic: I, qos: S.qos }
          i === 5 && (b.nl = S.nl, b.rap = S.rap, b.rh = S.rh, b.properties = f), this.log('subscribe: pushing topic `%s` and qos `%s` to subs list', b.topic, b.qos), d.push(b)
        }
      }
      if (Array.isArray(e)
        ? e.forEach((I) => {
            this.log('subscribe: array topic %s', I), h(I)
          })
        : Object.keys(e).forEach((I) => {
            this.log('subscribe: object topic %s, %o', I, e[I]), h(I, e[I])
          }), !d.length) {
        return n(null, []), this
      }
      let m = (I, S) => {
        let b = { cmd: 'subscribe', subscriptions: I, messageId: S }
        if (f && (b.properties = f), this.options.resubscribe) {
          this.log('subscribe :: resubscribe true')
          let w = []
          I.forEach((R) => {
            if (this.options.reconnectPeriod > 0) {
              let A = { qos: R.qos }
              i === 5 && (A.nl = R.nl || false, A.rap = R.rap || false, A.rh = R.rh || 0, A.properties = R.properties), this._resubscribeTopics[R.topic] = A, w.push(R.topic)
            }
          }), this.messageIdToTopic[b.messageId] = w
        }
        let _ = new Promise((w, R) => {
          this.outgoing[b.messageId] = {
            volatile: true,
            cmd: 'subscribe',
            cb: (A, y) => {
              if (A) {
                R(new Nt.ErrorWithSubackPacket(A.message, y))
                return
              }
              let { granted: O } = y
              if (O.length !== I.length) {
                R(new Nt.ErrorWithSubackPacket(`Protocol error: suback granted ${O.length} reason code(s) for ${I.length} subscription(s)`, y)), this._cleanUp(true)
                return
              }
              for (let v = 0; v < O.length; v += 1)
                I[v].qos = O[v]
              w(y)
            },
          }
        })
        return this.log('subscribe :: call _sendPacket'), this._sendPacket(b), _
      }; let g = () => {
        let I = this.options.subscribeBatchSize ?? d.length; let S = []
        for (let b = 0; b < d.length; b += I) {
          let _ = d.slice(b, b + I); let w = this._nextId()
          if (w === null)
            return this.log('No messageId left'), false
          S.push(m(_, w))
        }
        return Promise.all(S).then((b) => {
          n(null, d, b.at(-1))
        }).catch((b) => {
          n(b, d, b.packet)
        }), true
      }
      return (this._storeProcessing || this._storeProcessingQueue.length > 0 || !g()) && this._storeProcessingQueue.push({ invoke: g, callback: n }), this
    }

    subscribeAsync(e, r) {
      return new Promise((n, i) => {
        this.subscribe(e, r, (s, o) => {
          s
            ? i(s)
            : n(o)
        })
      })
    }

    unsubscribe(e, r, n) {
      typeof e == 'string' && (e = [e]), typeof r == 'function' && (n = r), n = n || this.noop
      let i = Zp.validateTopics(e)
      if (i !== null)
        return ao(n, new Error(`Invalid topic ${i}`)), this
      if (this._checkDisconnecting(n))
        return this
      let s = () => {
        let o = this._nextId()
        if (o === null)
          return this.log('No messageId left'), false
        let u = { cmd: 'unsubscribe', messageId: o, unsubscriptions: [] }
        return typeof e == 'string'
          ? u.unsubscriptions = [e]
          : Array.isArray(e) && (u.unsubscriptions = e), this.options.resubscribe && u.unsubscriptions.forEach((c) => {
          delete this._resubscribeTopics[c]
        }), typeof r == 'object' && r.properties && (u.properties = r.properties), this.outgoing[u.messageId] = { volatile: true, cmd: 'unsubscribe', cb: n }, this.log('unsubscribe: call _sendPacket'), this._sendPacket(u), true
      }
      return (this._storeProcessing || this._storeProcessingQueue.length > 0 || !s()) && this._storeProcessingQueue.push({ invoke: s, callback: n }), this
    }

    unsubscribeAsync(e, r) {
      return new Promise((n, i) => {
        this.unsubscribe(e, r, (s, o) => {
          s
            ? i(s)
            : n(o)
        })
      })
    }

    end(e, r, n) {
      this.log('end :: (%s)', this.options.clientId), (e == null || typeof e != 'boolean') && (n = n || r, r = e, e = false), typeof r != 'object' && (n = n || r, r = null), this.log('end :: cb? %s', !!n), (!n || typeof n != 'function') && (n = this.noop)
      let i = () => {
        this.log('end :: closeStores: closing incoming and outgoing stores'), this.disconnected = true, this._incomingQoS2Ids.clear(), this.incomingStore.close((o) => {
          this.outgoingStore.close((u) => {
            if (this.log('end :: closeStores: emitting end'), this.emit('end'), n) {
              let c = o || u
              this.log('end :: closeStores: invoking callback with args'), n(c)
            }
          })
        }), this._deferredReconnect
          ? this._deferredReconnect()
          : (this.options.reconnectPeriod === 0 || this.options.manualConnect) && (this.disconnecting = false)
      }; let s = () => {
        this.log('end :: (%s) :: finish :: calling _cleanUp with force %s', this.options.clientId, e), this._cleanUp(e, () => {
          this.log('end :: finish :: calling process.nextTick on closeStores'), (0, Nt.nextTick)(i)
        }, r)
      }
      return this.disconnecting
        ? (n(), this)
        : (this._clearReconnect(), this.disconnecting = true, !e && Object.keys(this.outgoing).length > 0
            ? (this.log('end :: (%s) :: calling finish in 10ms once outgoing is empty', this.options.clientId), this.once('outgoingEmpty', setTimeout.bind(null, s, 10)))
            : (this.log('end :: (%s) :: immediately calling finish', this.options.clientId), s()), this)
    }

    endAsync(e, r) {
      return new Promise((n, i) => {
        this.end(e, r, (s) => {
          s
            ? i(s)
            : n()
        })
      })
    }

    removeOutgoingMessage(e) {
      if (this.outgoing[e]) {
        let { cb: r } = this.outgoing[e]
        this._removeOutgoingAndStoreMessage(e, () => {
          r(new Error('Message removed'))
        })
      }
      return this
    }

    reconnect(e) {
      this.log('client reconnect')
      let r = () => {
        e
          ? (this.options.incomingStore = e.incomingStore, this.options.outgoingStore = e.outgoingStore)
          : (this.options.incomingStore = null, this.options.outgoingStore = null), this.incomingStore = this.options.incomingStore || new Xr.default(), this.outgoingStore = this.options.outgoingStore || new Xr.default(), this._incomingQoS2Ids.clear(), this.disconnecting = false, this.disconnected = false, this._deferredReconnect = null, this._reconnect()
      }
      return this.disconnecting && !this.disconnected
        ? this._deferredReconnect = r
        : r(), this
    }

    _flushVolatile() {
      this.outgoing && (this.log('_flushVolatile :: deleting volatile messages from the queue and setting their callbacks as error function'), Object.keys(this.outgoing).forEach((e) => {
        this.outgoing[e].volatile && typeof this.outgoing[e].cb == 'function' && (this.outgoing[e].cb(new Error('Connection closed')), delete this.outgoing[e])
      }))
    }

    _flush() {
      this.outgoing && (this.log('_flush: queue exists? %b', !!this.outgoing), Object.keys(this.outgoing).forEach((e) => {
        typeof this.outgoing[e].cb == 'function' && (this.outgoing[e].cb(new Error('Connection closed')), delete this.outgoing[e])
      }))
    }

    _removeTopicAliasAndRecoverTopicName(e) {
      let r
      e.properties && (r = e.properties.topicAlias)
      let n = e.topic.toString()
      if (this.log('_removeTopicAliasAndRecoverTopicName :: alias %d, topic %o', r, n), n.length === 0) {
        if (typeof r > 'u')
          return new Error('Unregistered Topic Alias')
        if (n = this.topicAliasSend.getTopicByAlias(r), typeof n > 'u')
          return new Error('Unregistered Topic Alias')
        e.topic = n
      }
      r && delete e.properties.topicAlias
    }

    _checkDisconnecting(e) {
      return this.disconnecting && (e && e !== this.noop
        ? e(new Error('client disconnecting'))
        : this.emit('error', new Error('client disconnecting'))), this.disconnecting
    }

    _reconnect() {
      this.log('_reconnect: emitting reconnect to client'), this.emit('reconnect'), this.connected && !this.stream.destroyed
        ? (this.end(() => {
            this.connect()
          }), this.log('client already connected. disconnecting first.'))
        : (this.log('_reconnect: calling connect'), this.connect())
    }

    _setupReconnect() {
      !this.disconnecting && !this.reconnectSuppressed && !this.reconnectTimer && this.options.reconnectPeriod > 0
        ? (this.reconnecting || (this.log('_setupReconnect :: emit `offline` state'), this.emit('offline'), this.log('_setupReconnect :: set `reconnecting` to `true`'), this.reconnecting = true), this.log('_setupReconnect :: setting reconnectTimer for %d ms', this.options.reconnectPeriod), this.reconnectTimer = setInterval(() => {
            this.log('reconnectTimer :: reconnect triggered!'), this._reconnect()
          }, this.options.reconnectPeriod))
        : this.log('_setupReconnect :: doing nothing...')
    }

    _clearReconnect() {
      this.log('_clearReconnect : clearing reconnect timer'), this.reconnectTimer && (clearInterval(this.reconnectTimer), this.reconnectTimer = null)
    }

    _cleanUp(e, r, n = {}) {
      if (r && (this.log('_cleanUp :: done callback provided for on stream close'), this.stream.on('close', r)), this.log('_cleanUp :: forced? %s', e), e) {
        this.options.reconnectPeriod === 0 && this.options.clean && this._flush(), this.log('_cleanUp :: (%s) :: destroying stream', this.options.clientId), this.stream.destroy()
      }
      else {
        let i = { cmd: 'disconnect', ...n }
        this.log('_cleanUp :: (%s) :: call _sendPacket with disconnect packet', this.options.clientId), this._sendPacket(i, () => {
          this.log('_cleanUp :: (%s) :: destroying stream', this.options.clientId), ao(() => {
            this.stream.end(() => {
              this.log('_cleanUp :: (%s) :: stream destroyed', this.options.clientId)
            })
          })
        })
      }
      !this.disconnecting && !this.reconnecting && (this.log('_cleanUp :: client not disconnecting/reconnecting. Clearing and resetting reconnect.'), this._clearReconnect(), this._setupReconnect()), this._destroyKeepaliveManager(), r && !this.connected && (this.log('_cleanUp :: (%s) :: removing stream `done` callback `close` listener', this.options.clientId), this.stream.removeListener('close', r), r())
    }

    _storeAndSend(e, r, n) {
      this.log('storeAndSend :: store packet with cmd %s to outgoingStore', e.cmd)
      let i = e; let s
      if (i.cmd === 'publish' && (i = {
        ...(0, Xp.default)(e),
        dup: true,
      }, s = this._removeTopicAliasAndRecoverTopicName(i), s)) {
        return r && r(s)
      }
      this.outgoingStore.put(i, (o) => {
        if (o)
          return r && r(o)
        n(), this._writePacket(e, r)
      })
    }

    _applyTopicAlias(e) {
      if (this.options.protocolVersion === 5 && e.cmd === 'publish') {
        let r
        e.properties && (r = e.properties.topicAlias)
        let n = e.topic.toString()
        if (r === 0)
          return this.log('applyTopicAlias :: error out of range. topic: %s - alias: %d', n, r), new Error('Sending Topic Alias out of range')
        if (this.topicAliasSend) {
          if (r) {
            if (n.length !== 0 && (this.log('applyTopicAlias :: register topic: %s - alias: %d', n, r), !this.topicAliasSend.put(n, r)))
              return this.log('applyTopicAlias :: error out of range. topic: %s - alias: %d', n, r), new Error('Sending Topic Alias out of range')
          }
          else {
            n.length !== 0 && (this.options.autoAssignTopicAlias
              ? (r = this.topicAliasSend.getAliasByTopic(n), r
                  ? (e.topic = '', e.properties = { ...e.properties, topicAlias: r }, this.log('applyTopicAlias :: auto assign(use) topic: %s - alias: %d', n, r))
                  : (r = this.topicAliasSend.getLruAlias(), this.topicAliasSend.put(n, r), e.properties = { ...e.properties, topicAlias: r }, this.log('applyTopicAlias :: auto assign topic: %s - alias: %d', n, r)))
              : this.options.autoUseTopicAlias && (r = this.topicAliasSend.getAliasByTopic(n), r && (e.topic = '', e.properties = { ...e.properties, topicAlias: r }, this.log('applyTopicAlias :: auto use topic: %s - alias: %d', n, r))))
          }
        }
        else if (r) {
          return this.log('applyTopicAlias :: error out of range. topic: %s - alias: %d', n, r), new Error('Sending Topic Alias out of range')
        }
      }
    }

    _checkOutgoingPublish(e) {
      if (this.options.protocolVersion !== 5 || e.cmd !== 'publish')
        return
      if (e.properties?.subscriptionIdentifier !== undefined)
        return new Error('Publish refused: a client must not send a Subscription Identifier')
      let r = this._serverProperties
      if (!(!r || !this.connected)) {
        if (r.maximumQoS !== undefined && e.qos > r.maximumQoS)
          return new Error(`Publish refused: QoS ${e.qos} exceeds the server Maximum QoS ${r.maximumQoS}`)
        if (e.retain && r.retainAvailable === false)
          return new Error('Publish refused: the server does not support retained messages (Retain Available is 0)')
        if (r.maximumPacketSize && PE(e) > r.maximumPacketSize) {
          let n = xE(this._publishAsSent(e), this.options)
          if (n > r.maximumPacketSize)
            return new Error(`Publish refused: packet size ${n} exceeds the server Maximum Packet Size ${r.maximumPacketSize}`)
        }
      }
    }

    _publishAsSent(e) {
      let r = e.topic.toString(); let { autoAssignTopicAlias: n, autoUseTopicAlias: i } = this.options
      if (!this.topicAliasSend || r.length === 0 || e.properties?.topicAlias || !(n || i))
        return e
      let s = this.topicAliasSend.getAliasByTopic(r)
      return s
        ? {
            ...e,
            topic: '',
            properties: { ...e.properties, topicAlias: s },
          }
        : n
          ? {
              ...e,
              properties: { ...e.properties, topicAlias: 1 },
            }
          : e
    }

    _failPublish(e, r, n) {
      this.log('_failPublish :: %s', r.message)
      let { messageId: i } = e; let s = e.qos > 0
        ? this.outgoing[i]
        : undefined
      if (!s) {
        n(r)
        return
      }
      delete this.outgoing[i], this.outgoingStore.del({ messageId: i }, () => {
        this.messageIdProvider.deallocate(i), ao(() => {
          s.cb(r), this._invokeStoreProcessingQueue()
        })
      })
    }

    _noop(e) {
      this.log('noop ::', e)
    }

    _writePacket(e, r) {
      this.log('_writePacket :: packet: %O', e), this.log('_writePacket :: emitting `packetsend`'), this.emit('packetsend', e), this.log('_writePacket :: writing to stream')
      let n = lo.default.writeToStream(e, this.stream, this.options)
      this.log('_writePacket :: writeToStream result %s', n), !n && r && r !== this.noop
        ? (this.log('_writePacket :: handle events on `drain` once through callback.'), this.stream.once('drain', r))
        : r && (this.log('_writePacket :: invoking cb'), r())
    }

    _sendPacket(e, r, n, i) {
      this.log('_sendPacket :: (%s) ::  start', this.options.clientId), n = n || this.noop, r = r || this.noop
      let s = this._checkOutgoingPublish(e) || this._applyTopicAlias(e)
      if (s) {
        this._failPublish(e, s, r)
        return
      }
      if (!this.connected) {
        if (e.cmd === 'auth') {
          this._writePacket(e, r)
          return
        }
        this.log('_sendPacket :: client not connected. Storing packet offline.'), this._storePacket(e, r, n)
        return
      }
      if (i) {
        this._writePacket(e, r)
        return
      }
      switch (e.cmd) {
        case 'publish':
          break
        case 'pubrel':
          this._storeAndSend(e, r, n)
          return
        default:
          this._writePacket(e, r)
          return
      }
      switch (e.qos) {
        case 2:
        case 1:
          this._storeAndSend(e, r, n)
          break
        case 0:
        default:
          this._writePacket(e, r)
          break
      }
      this.log('_sendPacket :: (%s) ::  end', this.options.clientId)
    }

    _storePacket(e, r, n) {
      this.log('_storePacket :: packet: %o', e), this.log('_storePacket :: cb? %s', !!r), n = n || this.noop
      let i = e
      if (i.cmd === 'publish') {
        i = (0, Xp.default)(e)
        let o = this._removeTopicAliasAndRecoverTopicName(i)
        if (o)
          return r && r(o)
      }
      let s = i.qos || 0
      s === 0 && this.queueQoSZero || i.cmd !== 'publish'
        ? this.queue.push({ packet: i, cb: r })
        : s > 0
          ? (r = this.outgoing[i.messageId] ? this.outgoing[i.messageId].cb : null, this.outgoingStore.put(i, (o) => {
              if (o)
                return r && r(o)
              n()
            }))
          : r && r(new Error('No connection to broker'))
    }

    get serverProperties() {
      return this._serverProperties
    }

    get keepalive() {
      let e = this.connected ? this._serverProperties?.serverKeepAlive : undefined
      return e && this.options.keepalive
        ? e
        : this.options.keepalive
    }

    _setupKeepaliveManager() {
      this.log('_setupKeepaliveManager :: keepalive %d (seconds)', this.keepalive), !this.keepaliveManager && this.keepalive && (this.keepaliveManager = new IE.default(this, this.options.timerVariant))
    }

    _destroyKeepaliveManager() {
      this.keepaliveManager && (this.log('_destroyKeepaliveManager :: destroying keepalive manager'), this.keepaliveManager.destroy(), this.keepaliveManager = null)
    }

    reschedulePing(e = false) {
      this.keepaliveManager && this.keepalive && (e || this.options.reschedulePings) && this._reschedulePing()
    }

    _reschedulePing() {
      this.log('_reschedulePing :: rescheduling ping'), this.keepaliveManager.reschedule()
    }

    sendPing() {
      this.log('_sendPing :: sending pingreq'), this._sendPacket({ cmd: 'pingreq' })
    }

    onKeepaliveTimeout() {
      this.log('onKeepaliveTimeout :: calling _cleanUp with force true'), this._cleanUp(true), this.emit('error', new Error('Keepalive timeout'))
    }

    _resubscribe() {
      this.log('_resubscribe')
      let e = Object.keys(this._resubscribeTopics)
      if (!this._firstConnection && (this.options.clean || this.options.protocolVersion >= 4 && !this.connackPacket.sessionPresent) && e.length > 0) {
        if (this.options.resubscribe) {
          if (this.options.protocolVersion === 5) {
            this.log('_resubscribe: protocolVersion 5')
            for (let r = 0; r < e.length; r++) {
              let n = {}
              n[e[r]] = this._resubscribeTopics[e[r]], n.resubscribe = true, this.subscribe(n, { properties: n[e[r]].properties })
            }
          }
          else {
            this._resubscribeTopics.resubscribe = true, this.subscribe(this._resubscribeTopics)
          }
        }
        else {
          this._resubscribeTopics = {}
        }
      }
      this._firstConnection = false
    }

    _onConnect(e) {
      if (this.disconnected) {
        this.emit('connect', e)
        return
      }
      this.connackPacket = e
      let r = !this.options.clean && (this.options.protocolVersion < 4 || e.sessionPresent === true)
      r || this._discardIncomingQoS2State()
      let n = this.options.protocolVersion === 5 && !this.options.clean && !r
      n && this.log('_onConnect :: session not resumed, dropping sent messages from the outgoing store'), this.messageIdProvider.clear(), this.connected = true, this._setupKeepaliveManager()
      let i = () => {
        let s = this.outgoingStore.createStream(); let o = () => {
          s.destroy(), s = null, this._flushStoreProcessingQueue(), u()
        }; let u = () => {
          this._storeProcessing = false, this._packetIdsDuringStoreProcessing = {}
        }
        this.once('close', o), s.on('error', (f) => {
          u(), this._flushStoreProcessingQueue(), this.removeListener('close', o), this.emit('error', f)
        })
        let c = () => {
          if (!s)
            return
          let f = s.read(1); let d
          if (!f) {
            s.once('readable', c)
            return
          }
          if (this._storeProcessing = true, this._packetIdsDuringStoreProcessing[f.messageId]) {
            c()
            return
          }
          let h = f.cmd === 'publish' && !f.dup
          if (n && !h) {
            this._discardOutgoingSessionPacket(f, c)
            return
          }
          !this.disconnecting && !this.reconnectTimer
            ? (d = this.outgoing[f.messageId] ? this.outgoing[f.messageId].cb : null, this.outgoing[f.messageId] = {
                volatile: false,
                cmd: f.cmd,
                cb(m, g) {
                  d && d(m, g), c()
                },
              }, this._packetIdsDuringStoreProcessing[f.messageId] = true, this.messageIdProvider.register(f.messageId)
                ? h
                  ? this._sendNeverSentPacket(f)
                  : this._sendPacket(f, undefined, undefined, true)
                : this.log('messageId: %d has already used.', f.messageId))
            : s.destroy && s.destroy()
        }
        s.on('end', () => {
          let f = true
          for (let d in this._packetIdsDuringStoreProcessing) {
            if (!this._packetIdsDuringStoreProcessing[d]) {
              f = false
              break
            }
          }
          this.removeListener('close', o), f
            ? (u(), this._invokeAllStoreProcessingQueue(), this.emit('connect', e))
            : i()
        }), c()
      }
      i()
    }

    _invokeStoreProcessingQueue() {
      if (!this._storeProcessing && this._storeProcessingQueue.length > 0) {
        let e = this._storeProcessingQueue[0]
        if (e && e.invoke())
          return this._storeProcessingQueue.shift(), true
      }
      return false
    }

    _invokeAllStoreProcessingQueue() {
      for (;this._invokeStoreProcessingQueue();)
        ;
    }

    _flushStoreProcessingQueue() {
      for (let e of this._storeProcessingQueue)
        e.cbStorePut && e.cbStorePut(new Error('Connection closed')), e.callback && e.callback(new Error('Connection closed'))
      this._storeProcessingQueue.splice(0)
    }

    _sendNeverSentPacket(e) {
      this.outgoingStore.put({ ...e, dup: true }, (r) => {
        r && this.log('_sendNeverSentPacket :: put error for messageId %d, sending anyway: %o', e.messageId, r), this._sendPacket(e, undefined, undefined, true)
      })
    }

    _discardOutgoingSessionPacket(e, r) {
      let { messageId: n } = e; let i = this.outgoing[n]
      delete this.outgoing[n], this._packetIdsDuringStoreProcessing[n] = true, this.log('_discardOutgoingSessionPacket :: session not resumed, dropping %s %d (topic %s, %s)', e.cmd, n, e.topic, i ? 'callback failed' : 'no pending callback'), this.outgoingStore.del({ messageId: n }, (s) => {
        s && this.log('_discardOutgoingSessionPacket :: del error for messageId %d: %o', n, s), i && i.cb(new Error(e.cmd === 'pubrel'
          ? 'Session lost (Session Present 0) before PUBCOMP: the delivery outcome of the QoS 2 message is unknown'
          : 'Session lost (Session Present 0): the message was sent but not acknowledged, and is not sent again')), (0, Nt.nextTick)(r)
      })
    }

    _removeOutgoingAndStoreMessage(e, r) {
      delete this.outgoing[e], this.outgoingStore.del({ messageId: e }, (n, i) => {
        r(n, i), this.messageIdProvider.deallocate(e), this._invokeStoreProcessingQueue()
      })
    }
  }
  lt.default = La
})
let sg = H((Da) => {
  x()
  T()
  P()
  Object.defineProperty(Da, '__esModule', { value: true })
  let TE = da(); let qa = class {
    numberAllocator
    lastId
    constructor() {
      this.numberAllocator = new TE.NumberAllocator(1, 65535)
    }

    allocate() {
      return this.lastId = this.numberAllocator.alloc(), this.lastId
    }

    getLastAllocated() {
      return this.lastId
    }

    register(e) {
      return this.numberAllocator.use(e)
    }

    deallocate(e) {
      this.numberAllocator.free(e)
    }

    clear() {
      this.numberAllocator.clear()
    }
  }
  Da.default = qa
})
function OE() {
  if (ag)
    return Ua
  ag = true
  let t = 2147483647; let e = 36; let r = 1; let n = 26; let i = 38; let s = 700; let o = 72; let u = 128; let c = '-'; let f = /^xn--/; let d = /[^\0-\x7F]/; let h = /[\x2E\u3002\uFF0E\uFF61]/g; let m = { 'overflow': 'Overflow: input needs wider integers to process', 'not-basic': 'Illegal input >= 0x80 (not a basic code point)', 'invalid-input': 'Invalid input' }; let g = e - r; let I = Math.floor; let S = String.fromCharCode
  function b(W) {
    throw new RangeError(m[W])
  }
  function _(W, G) {
    let J = []; let ee = W.length
    for (;ee--;)
      J[ee] = G(W[ee])
    return J
  }
  function w(W, G) {
    let J = W.split('@'); let ee = ''
    J.length > 1 && (ee = `${J[0]}@`, W = J[1]), W = W.replace(h, '.')
    let z = W.split('.'); let V = _(z, G).join('.')
    return ee + V
  }
  function R(W) {
    let G = []; let J = 0; let ee = W.length
    for (;J < ee;) {
      let z = W.charCodeAt(J++)
      if (z >= 55296 && z <= 56319 && J < ee) {
        let V = W.charCodeAt(J++);
        (V & 64512) == 56320
          ? G.push(((z & 1023) << 10) + (V & 1023) + 65536)
          : (G.push(z), J--)
      }
      else {
        G.push(z)
      }
    }
    return G
  }
  let A = W => String.fromCodePoint(...W); let y = function (W) {
    return W >= 48 && W < 58
      ? 26 + (W - 48)
      : W >= 65 && W < 91
        ? W - 65
        : W >= 97 && W < 123
          ? W - 97
          : e
  }; let O = function (W, G) {
    return W + 22 + 75 * (W < 26) - ((G != 0) << 5)
  }; let v = function (W, G, J) {
    let ee = 0
    for (W = J
      ? I(W / s)
      : W >> 1, W += I(W / G); W > g * n >> 1; ee += e)
      W = I(W / g)
    return I(ee + (g + 1) * W / (W + i))
  }; let B = function (W) {
    let G = []; let J = W.length; let ee = 0; let z = u; let V = o; let te = W.lastIndexOf(c)
    te < 0 && (te = 0)
    for (let Y = 0; Y < te; ++Y)
      W.charCodeAt(Y) >= 128 && b('not-basic'), G.push(W.charCodeAt(Y))
    for (let Y = te > 0
      ? te + 1
      : 0; Y < J;) {
      let X = ee
      for (let Z = 1, ne = e; ; ne += e) {
        Y >= J && b('invalid-input')
        let de = y(W.charCodeAt(Y++))
        de >= e && b('invalid-input'), de > I((t - ee) / Z) && b('overflow'), ee += de * Z
        let me = ne <= V
          ? r
          : ne >= V + n
            ? n
            : ne - V
        if (de < me)
          break
        let ye = e - me
        Z > I(t / ye) && b('overflow'), Z *= ye
      }
      let ce = G.length + 1
      V = v(ee - X, ce, X == 0), I(ee / ce) > t - z && b('overflow'), z += I(ee / ce), ee %= ce, G.splice(ee++, 0, z)
    }
    return String.fromCodePoint(...G)
  }; let D = function (W) {
    let G = []
    W = R(W)
    let J = W.length; let ee = u; let z = 0; let V = o
    for (let X of W)
      X < 128 && G.push(S(X))
    let te = G.length; let Y = te
    for (te && G.push(c); Y < J;) {
      let X = t
      for (let Z of W)
        Z >= ee && Z < X && (X = Z)
      let ce = Y + 1
      X - ee > I((t - z) / ce) && b('overflow'), z += (X - ee) * ce, ee = X
      for (let Z of W) {
        if (Z < ee && ++z > t && b('overflow'), Z === ee) {
          let ne = z
          for (let de = e; ; de += e) {
            let me = de <= V
              ? r
              : de >= V + n
                ? n
                : de - V
            if (ne < me)
              break
            let ye = ne - me; let Ae = e - me
            G.push(S(O(me + ye % Ae, 0))), ne = I(ye / Ae)
          }
          G.push(S(O(ne, 0))), V = v(z, ce, Y === te), z = 0, ++Y
        }
      }
      ++z, ++ee
    }
    return G.join('')
  }
  return Ua = {
    version: '2.3.1',
    ucs2: { decode: R, encode: A },
    decode: B,
    encode: D,
    toASCII(W) {
      return w(W, (G) => {
        return d.test(G)
          ? `xn--${D(G)}`
          : G
      })
    },
    toUnicode(W) {
      return w(W, (G) => {
        return f.test(G)
          ? B(G.slice(4).toLowerCase())
          : G
      })
    },
  }, Ua
}
var Ua
var ag
let er
let s8
let a8
let u8
let l8
let c8
let f8
let ug = je(() => {
  x()
  T()
  P()
  Ua = {}, ag = false
  er = OE(), s8 = er.decode, a8 = er.encode, u8 = er.toASCII, l8 = er.toUnicode, c8 = er.ucs2, f8 = er.version
})
function RE() {
  return lg || (lg = true, Fa = function () {
    if (typeof Symbol != 'function' || typeof Object.getOwnPropertySymbols != 'function')
      return false
    if (typeof Symbol.iterator == 'symbol')
      return true
    let e = {}; let r = Symbol('test'); let n = new Object(r)
    if (typeof r == 'string' || Object.prototype.toString.call(r) !== '[object Symbol]' || Object.prototype.toString.call(n) !== '[object Symbol]')
      return false
    let i = 42
    e[r] = i
    for (r in e)
      return false
    if (typeof Object.keys == 'function' && Object.keys(e).length !== 0 || typeof Object.getOwnPropertyNames == 'function' && Object.getOwnPropertyNames(e).length !== 0)
      return false
    let s = Object.getOwnPropertySymbols(e)
    if (s.length !== 1 || s[0] !== r || !Object.prototype.propertyIsEnumerable.call(e, r))
      return false
    if (typeof Object.getOwnPropertyDescriptor == 'function') {
      let o = Object.getOwnPropertyDescriptor(e, r)
      if (o.value !== i || o.enumerable !== true)
        return false
    }
    return true
  }), Fa
}
function kE() {
  return cg || (cg = true, ja = Error), ja
}
function CE() {
  return fg || (fg = true, $a = EvalError), $a
}
function ME() {
  return dg || (dg = true, Wa = RangeError), Wa
}
function BE() {
  return hg || (hg = true, Va = ReferenceError), Va
}
function Rg() {
  return pg || (pg = true, Ha = SyntaxError), Ha
}
function Zr() {
  return gg || (gg = true, za = TypeError), za
}
function NE() {
  return yg || (yg = true, Ga = URIError), Ga
}
function LE() {
  if (bg)
    return Qa
  bg = true
  let t = typeof Symbol < 'u' && Symbol; let e = RE()
  return Qa = function () {
    return typeof t != 'function' || typeof Symbol != 'function' || typeof t('foo') != 'symbol' || typeof Symbol('bar') != 'symbol'
      ? false
      : e()
  }, Qa
}
function qE() {
  if (mg)
    return Ka
  mg = true
  let t = { __proto__: null, foo: {} }; let e = Object
  return Ka = function () {
    return { __proto__: t }.foo === t.foo && !(t instanceof e)
  }, Ka
}
function DE() {
  if (_g)
    return Ya
  _g = true
  let t = 'Function.prototype.bind called on incompatible '; let e = Object.prototype.toString; let r = Math.max; let n = '[object Function]'; let i = function (c, f) {
    for (var d = [], h = 0; h < c.length; h += 1)
      d[h] = c[h]
    for (let m = 0; m < f.length; m += 1)
      d[m + c.length] = f[m]
    return d
  }; let s = function (c, f) {
    for (var d = [], h = f, m = 0; h < c.length; h += 1, m += 1)
      d[m] = c[h]
    return d
  }; let o = function (u, c) {
    for (var f = '', d = 0; d < u.length; d += 1)
      f += u[d], d + 1 < u.length && (f += c)
    return f
  }
  return Ya = function (c) {
    let f = this
    if (typeof f != 'function' || e.apply(f) !== n)
      throw new TypeError(t + f)
    for (var d = s(arguments, 1), h, m = function () {
        if (this instanceof h) {
          let _ = f.apply(this, i(d, arguments))
          return Object(_) === _
            ? _
            : this
        }
        return f.apply(c, i(d, arguments))
      }, g = r(0, f.length - d.length), I = [], S = 0; S < g; S++)
      I[S] = `$${S}`
    if (h = new Function('binder', `return function (${o(I, ',')}){ return binder.apply(this,arguments); }`)(m), f.prototype) {
      let b = function () {}
      b.prototype = f.prototype, h.prototype = new b(), b.prototype = null
    }
    return h
  }, Ya
}
function su() {
  if (wg)
    return Ja
  wg = true
  let t = DE()
  return Ja = Function.prototype.bind || t, Ja
}
function UE() {
  if (vg)
    return Xa
  vg = true
  let t = Function.prototype.call; let e = Object.prototype.hasOwnProperty; let r = su()
  return Xa = r.call(t, e), Xa
}
function Sr() {
  if (Sg)
    return Za
  Sg = true
  let t; let e = kE(); let r = CE(); let n = ME(); let i = BE(); let s = Rg(); let o = Zr(); let u = NE(); let c = Function; let f = function (z) {
    try {
      return new c(`"use strict"; return (${z}).constructor;`)()
    }
    catch {}
  }; let d = Object.getOwnPropertyDescriptor
  if (d) {
    try {
      d({}, '')
    }
    catch {
      d = null
    }
  }
  let h = function () {
    throw new o()
  }; let m = d
    ? (function () {
        try {
          return arguments.callee, h
        }
        catch {
          try {
            return d(arguments, 'callee').get
          }
          catch {
            return h
          }
        }
      }())
    : h; let g = LE()(); let I = qE()(); let S = Object.getPrototypeOf || (I
    ? function (z) {
      return z.__proto__
    }
    : null); let b = {}; let _ = typeof Uint8Array > 'u' || !S
    ? t
    : S(Uint8Array); let w = {
    '__proto__': null,
    '%AggregateError%': typeof AggregateError > 'u'
      ? t
      : AggregateError,
    '%Array%': Array,
    '%ArrayBuffer%': typeof ArrayBuffer > 'u'
      ? t
      : ArrayBuffer,
    '%ArrayIteratorPrototype%': g && S
      ? S([][Symbol.iterator]())
      : t,
    '%AsyncFromSyncIteratorPrototype%': t,
    '%AsyncFunction%': b,
    '%AsyncGenerator%': b,
    '%AsyncGeneratorFunction%': b,
    '%AsyncIteratorPrototype%': b,
    '%Atomics%': typeof Atomics > 'u'
      ? t
      : Atomics,
    '%BigInt%': typeof BigInt > 'u'
      ? t
      : BigInt,
    '%BigInt64Array%': typeof BigInt64Array > 'u'
      ? t
      : BigInt64Array,
    '%BigUint64Array%': typeof BigUint64Array > 'u'
      ? t
      : BigUint64Array,
    '%Boolean%': Boolean,
    '%DataView%': typeof DataView > 'u'
      ? t
      : DataView,
    '%Date%': Date,
    '%decodeURI%': decodeURI,
    '%decodeURIComponent%': decodeURIComponent,
    '%encodeURI%': encodeURI,
    '%encodeURIComponent%': encodeURIComponent,
    '%Error%': e,
    '%eval%': eval,
    '%EvalError%': r,
    '%Float32Array%': typeof Float32Array > 'u'
      ? t
      : Float32Array,
    '%Float64Array%': typeof Float64Array > 'u'
      ? t
      : Float64Array,
    '%FinalizationRegistry%': typeof FinalizationRegistry > 'u'
      ? t
      : FinalizationRegistry,
    '%Function%': c,
    '%GeneratorFunction%': b,
    '%Int8Array%': typeof Int8Array > 'u'
      ? t
      : Int8Array,
    '%Int16Array%': typeof Int16Array > 'u'
      ? t
      : Int16Array,
    '%Int32Array%': typeof Int32Array > 'u'
      ? t
      : Int32Array,
    '%isFinite%': isFinite,
    '%isNaN%': isNaN,
    '%IteratorPrototype%': g && S
      ? S(S([][Symbol.iterator]()))
      : t,
    '%JSON%': typeof JSON == 'object'
      ? JSON
      : t,
    '%Map%': typeof Map > 'u'
      ? t
      : Map,
    '%MapIteratorPrototype%': typeof Map > 'u' || !g || !S
      ? t
      : S(new Map()[Symbol.iterator]()),
    '%Math%': Math,
    '%Number%': Number,
    '%Object%': Object,
    '%parseFloat%': Number.parseFloat,
    '%parseInt%': Number.parseInt,
    '%Promise%': typeof Promise > 'u'
      ? t
      : Promise,
    '%Proxy%': typeof Proxy > 'u'
      ? t
      : Proxy,
    '%RangeError%': n,
    '%ReferenceError%': i,
    '%Reflect%': typeof Reflect > 'u'
      ? t
      : Reflect,
    '%RegExp%': RegExp,
    '%Set%': typeof Set > 'u'
      ? t
      : Set,
    '%SetIteratorPrototype%': typeof Set > 'u' || !g || !S
      ? t
      : S(new Set()[Symbol.iterator]()),
    '%SharedArrayBuffer%': typeof SharedArrayBuffer > 'u'
      ? t
      : SharedArrayBuffer,
    '%String%': String,
    '%StringIteratorPrototype%': g && S
      ? S(''[Symbol.iterator]())
      : t,
    '%Symbol%': g ? Symbol : t,
    '%SyntaxError%': s,
    '%ThrowTypeError%': m,
    '%TypedArray%': _,
    '%TypeError%': o,
    '%Uint8Array%': typeof Uint8Array > 'u'
      ? t
      : Uint8Array,
    '%Uint8ClampedArray%': typeof Uint8ClampedArray > 'u'
      ? t
      : Uint8ClampedArray,
    '%Uint16Array%': typeof Uint16Array > 'u'
      ? t
      : Uint16Array,
    '%Uint32Array%': typeof Uint32Array > 'u'
      ? t
      : Uint32Array,
    '%URIError%': u,
    '%WeakMap%': typeof WeakMap > 'u'
      ? t
      : WeakMap,
    '%WeakRef%': typeof WeakRef > 'u'
      ? t
      : WeakRef,
    '%WeakSet%': typeof WeakSet > 'u'
      ? t
      : WeakSet,
  }
  if (S) {
    try {
      null.error
    }
    catch (z) {
      let R = S(S(z))
      w['%Error.prototype%'] = R
    }
  }
  let A = function z(V) {
    let te
    if (V === '%AsyncFunction%') {
      te = f('async function () {}')
    }
    else if (V === '%GeneratorFunction%') {
      te = f('function* () {}')
    }
    else if (V === '%AsyncGeneratorFunction%') {
      te = f('async function* () {}')
    }
    else if (V === '%AsyncGenerator%') {
      let Y = z('%AsyncGeneratorFunction%')
      Y && (te = Y.prototype)
    }
    else if (V === '%AsyncIteratorPrototype%') {
      let X = z('%AsyncGenerator%')
      X && S && (te = S(X.prototype))
    }
    return w[V] = te, te
  }; let y = {
    '__proto__': null,
    '%ArrayBufferPrototype%': ['ArrayBuffer', 'prototype'],
    '%ArrayPrototype%': ['Array', 'prototype'],
    '%ArrayProto_entries%': ['Array', 'prototype', 'entries'],
    '%ArrayProto_forEach%': ['Array', 'prototype', 'forEach'],
    '%ArrayProto_keys%': ['Array', 'prototype', 'keys'],
    '%ArrayProto_values%': ['Array', 'prototype', 'values'],
    '%AsyncFunctionPrototype%': ['AsyncFunction', 'prototype'],
    '%AsyncGenerator%': ['AsyncGeneratorFunction', 'prototype'],
    '%AsyncGeneratorPrototype%': ['AsyncGeneratorFunction', 'prototype', 'prototype'],
    '%BooleanPrototype%': ['Boolean', 'prototype'],
    '%DataViewPrototype%': ['DataView', 'prototype'],
    '%DatePrototype%': ['Date', 'prototype'],
    '%ErrorPrototype%': ['Error', 'prototype'],
    '%EvalErrorPrototype%': ['EvalError', 'prototype'],
    '%Float32ArrayPrototype%': ['Float32Array', 'prototype'],
    '%Float64ArrayPrototype%': ['Float64Array', 'prototype'],
    '%FunctionPrototype%': ['Function', 'prototype'],
    '%Generator%': ['GeneratorFunction', 'prototype'],
    '%GeneratorPrototype%': ['GeneratorFunction', 'prototype', 'prototype'],
    '%Int8ArrayPrototype%': ['Int8Array', 'prototype'],
    '%Int16ArrayPrototype%': ['Int16Array', 'prototype'],
    '%Int32ArrayPrototype%': ['Int32Array', 'prototype'],
    '%JSONParse%': ['JSON', 'parse'],
    '%JSONStringify%': ['JSON', 'stringify'],
    '%MapPrototype%': ['Map', 'prototype'],
    '%NumberPrototype%': ['Number', 'prototype'],
    '%ObjectPrototype%': ['Object', 'prototype'],
    '%ObjProto_toString%': ['Object', 'prototype', 'toString'],
    '%ObjProto_valueOf%': ['Object', 'prototype', 'valueOf'],
    '%PromisePrototype%': ['Promise', 'prototype'],
    '%PromiseProto_then%': ['Promise', 'prototype', 'then'],
    '%Promise_all%': ['Promise', 'all'],
    '%Promise_reject%': ['Promise', 'reject'],
    '%Promise_resolve%': ['Promise', 'resolve'],
    '%RangeErrorPrototype%': ['RangeError', 'prototype'],
    '%ReferenceErrorPrototype%': ['ReferenceError', 'prototype'],
    '%RegExpPrototype%': ['RegExp', 'prototype'],
    '%SetPrototype%': ['Set', 'prototype'],
    '%SharedArrayBufferPrototype%': ['SharedArrayBuffer', 'prototype'],
    '%StringPrototype%': ['String', 'prototype'],
    '%SymbolPrototype%': ['Symbol', 'prototype'],
    '%SyntaxErrorPrototype%': ['SyntaxError', 'prototype'],
    '%TypedArrayPrototype%': ['TypedArray', 'prototype'],
    '%TypeErrorPrototype%': ['TypeError', 'prototype'],
    '%Uint8ArrayPrototype%': ['Uint8Array', 'prototype'],
    '%Uint8ClampedArrayPrototype%': ['Uint8ClampedArray', 'prototype'],
    '%Uint16ArrayPrototype%': ['Uint16Array', 'prototype'],
    '%Uint32ArrayPrototype%': ['Uint32Array', 'prototype'],
    '%URIErrorPrototype%': ['URIError', 'prototype'],
    '%WeakMapPrototype%': ['WeakMap', 'prototype'],
    '%WeakSetPrototype%': ['WeakSet', 'prototype'],
  }; let O = su(); let v = UE(); let B = O.call(Function.call, Array.prototype.concat); let D = O.call(Function.apply, Array.prototype.splice); let q = O.call(Function.call, String.prototype.replace); let K = O.call(Function.call, String.prototype.slice); let U = O.call(Function.call, RegExp.prototype.exec); let W = /[^%.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|%$))/g; let G = /\\(\\)?/g; let J = function (V) {
    let te = K(V, 0, 1); let Y = K(V, -1)
    if (te === '%' && Y !== '%')
      throw new s('invalid intrinsic syntax, expected closing `%`')
    if (Y === '%' && te !== '%')
      throw new s('invalid intrinsic syntax, expected opening `%`')
    let X = []
    return q(V, W, (ce, Z, ne, de) => {
      X[X.length] = ne
        ? q(de, G, '$1')
        : Z || ce
    }), X
  }; let ee = function (V, te) {
    let Y = V; let X
    if (v(y, Y) && (X = y[Y], Y = `%${X[0]}%`), v(w, Y)) {
      let ce = w[Y]
      if (ce === b && (ce = A(Y)), typeof ce > 'u' && !te)
        throw new o(`intrinsic ${V} exists, but is not available. Please file an issue!`)
      return { alias: X, name: Y, value: ce }
    }
    throw new s(`intrinsic ${V} does not exist!`)
  }
  return Za = function (V, te) {
    if (typeof V != 'string' || V.length === 0)
      throw new o('intrinsic name must be a non-empty string')
    if (arguments.length > 1 && typeof te != 'boolean')
      throw new o('"allowMissing" argument must be a boolean')
    if (U(/^%?[^%]*%?$/, V) === null)
      throw new s('`%` may not be present anywhere but at the beginning and end of the intrinsic name')
    let Y = J(V); let X = Y.length > 0
      ? Y[0]
      : ''; let ce = ee(`%${X}%`, te); let Z = ce.name; let ne = ce.value; let de = false; let me = ce.alias
    me && (X = me[0], D(Y, B([0, 1], me)))
    for (let ye = 1, Ae = true; ye < Y.length; ye += 1) {
      let we = Y[ye]; let ve = K(we, 0, 1); let Te = K(we, -1)
      if ((ve === '"' || ve === '\'' || ve === '`' || Te === '"' || Te === '\'' || Te === '`') && ve !== Te)
        throw new s('property names with quotes must have matching quotes')
      if ((we === 'constructor' || !Ae) && (de = true), X += `.${we}`, Z = `%${X}%`, v(w, Z)) {
        ne = w[Z]
      }
      else if (ne != null) {
        if (!(we in ne)) {
          if (!te)
            throw new o(`base intrinsic for ${V} exists, but the property is not available.`)
          return
        }
        if (d && ye + 1 >= Y.length) {
          let xe = d(ne, we)
          Ae = !!xe, Ae && 'get' in xe && !('originalValue' in xe.get)
            ? ne = xe.get
            : ne = ne[we]
        }
        else {
          Ae = v(ne, we), ne = ne[we]
        }
        Ae && !de && (w[Z] = ne)
      }
    }
    return ne
  }, Za
}
function au() {
  if (Eg)
    return eu
  Eg = true
  let t = Sr(); let e = t('%Object.defineProperty%', true) || false
  if (e) {
    try {
      e({}, 'a', { value: 1 })
    }
    catch {
      e = false
    }
  }
  return eu = e, eu
}
function kg() {
  if (Ag)
    return tu
  Ag = true
  let t = Sr(); let e = t('%Object.getOwnPropertyDescriptor%', true)
  if (e) {
    try {
      e([], 'length')
    }
    catch {
      e = null
    }
  }
  return tu = e, tu
}
function FE() {
  if (Ig)
    return ru
  Ig = true
  let t = au(); let e = Rg(); let r = Zr(); let n = kg()
  return ru = function (s, o, u) {
    if (!s || typeof s != 'object' && typeof s != 'function')
      throw new r('`obj` must be an object or a function`')
    if (typeof o != 'string' && typeof o != 'symbol')
      throw new r('`property` must be a string or a symbol`')
    if (arguments.length > 3 && typeof arguments[3] != 'boolean' && arguments[3] !== null)
      throw new r('`nonEnumerable`, if provided, must be a boolean or null')
    if (arguments.length > 4 && typeof arguments[4] != 'boolean' && arguments[4] !== null)
      throw new r('`nonWritable`, if provided, must be a boolean or null')
    if (arguments.length > 5 && typeof arguments[5] != 'boolean' && arguments[5] !== null)
      throw new r('`nonConfigurable`, if provided, must be a boolean or null')
    if (arguments.length > 6 && typeof arguments[6] != 'boolean')
      throw new r('`loose`, if provided, must be a boolean')
    let c = arguments.length > 3
      ? arguments[3]
      : null; let f = arguments.length > 4
      ? arguments[4]
      : null; let d = arguments.length > 5
      ? arguments[5]
      : null; let h = arguments.length > 6
      ? arguments[6]
      : false; let m = !!n && n(s, o)
    if (t) {
      t(s, o, {
        configurable: d === null && m
          ? m.configurable
          : !d,
        enumerable: c === null && m
          ? m.enumerable
          : !c,
        value: u,
        writable: f === null && m
          ? m.writable
          : !f,
      })
    }
    else if (h || !c && !f && !d) {
      s[o] = u
    }
    else {
      throw new e('This environment does not support defining a property as non-configurable, non-writable, or non-enumerable.')
    }
  }, ru
}
function jE() {
  if (xg)
    return nu
  xg = true
  let t = au(); let e = function () {
    return !!t
  }
  return e.hasArrayLengthDefineBug = function () {
    if (!t)
      return null
    try {
      return t([], 'length', { value: 1 }).length !== 1
    }
    catch {
      return true
    }
  }, nu = e, nu
}
function $E() {
  if (Pg)
    return iu
  Pg = true
  let t = Sr(); let e = FE(); let r = jE()(); let n = kg(); let i = Zr(); let s = t('%Math.floor%')
  return iu = function (u, c) {
    if (typeof u != 'function')
      throw new i('`fn` is not a function')
    if (typeof c != 'number' || c < 0 || c > 4294967295 || s(c) !== c)
      throw new i('`length` must be a positive 32-bit integer')
    let f = arguments.length > 2 && !!arguments[2]; let d = true; let h = true
    if ('length' in u && n) {
      let m = n(u, 'length')
      m && !m.configurable && (d = false), m && !m.writable && (h = false)
    }
    return (d || h || !f) && (r
      ? e(u, 'length', c, true, true)
      : e(u, 'length', c)), u
  }, iu
}
function WE() {
  if (Tg)
    return Yn
  Tg = true
  let t = su(); let e = Sr(); let r = $E(); let n = Zr(); let i = e('%Function.prototype.apply%'); let s = e('%Function.prototype.call%'); let o = e('%Reflect.apply%', true) || t.call(s, i); let u = au(); let c = e('%Math.max%')
  Yn = function (h) {
    if (typeof h != 'function')
      throw new n('a function is required')
    let m = o(t, s, arguments)
    return r(m, 1 + c(0, h.length - (arguments.length - 1)), true)
  }
  let f = function () {
    return o(t, i, arguments)
  }
  return u
    ? u(Yn, 'apply', { value: f })
    : Yn.apply = f, Yn
}
function Cg() {
  if (Og)
    return ou
  Og = true
  let t = Sr(); let e = WE(); let r = e(t('String.prototype.indexOf'))
  return ou = function (i, s) {
    let o = t(i, !!s)
    return typeof o == 'function' && r(i, '.prototype.') > -1
      ? e(o)
      : o
  }, ou
}
var Fa
var lg
var ja
var cg
var $a
var fg
var Wa
var dg
var Va
var hg
var Ha
var pg
var za
var gg
var Ga
var yg
var Qa
var bg
var Ka
var mg
var Ya
var _g
var Ja
var wg
var Xa
var vg
var Za
var Sg
var eu
var Eg
var tu
var Ag
var ru
var Ig
var nu
var xg
var iu
var Pg
var Yn
var Tg
var ou
var Og
let Mg = je(() => {
  x()
  T()
  P()
  Fa = {}, lg = false
  ja = {}, cg = false
  $a = {}, fg = false
  Wa = {}, dg = false
  Va = {}, hg = false
  Ha = {}, pg = false
  za = {}, gg = false
  Ga = {}, yg = false
  Qa = {}, bg = false
  Ka = {}, mg = false
  Ya = {}, _g = false
  Ja = {}, wg = false
  Xa = {}, vg = false
  Za = {}, Sg = false
  eu = {}, Eg = false
  tu = {}, Ag = false
  ru = {}, Ig = false
  nu = {}, xg = false
  iu = {}, Pg = false
  Yn = {}, Tg = false
  ou = {}, Og = false
})
function fu(t) {
  throw new Error(`Node.js process ${t} is not supported by JSPM core outside of Node.js`)
}
function VE() {
  !en || !Er || (en = false, Er.length
    ? Lt = Er.concat(Lt)
    : fo = -1, Lt.length && Bg())
}
function Bg() {
  if (!en) {
    let t = setTimeout(VE, 0)
    en = true
    for (let e = Lt.length; e;) {
      for (Er = Lt, Lt = []; ++fo < e;)
        Er && Er[fo].run()
      fo = -1, e = Lt.length
    }
    Er = null, en = false, clearTimeout(t)
  }
}
function HE(t) {
  let e = new Array(arguments.length - 1)
  if (arguments.length > 1) {
    for (let r = 1; r < arguments.length; r++)
      e[r - 1] = arguments[r]
  }
  Lt.push(new Ng(t, e)), Lt.length === 1 && !en && setTimeout(Bg, 0)
}
function Ng(t, e) {
  this.fun = t, this.array = e
}
function Fe() {}
function u1(t) {
  fu('_linkedBinding')
}
function d1(t) {
  fu('dlopen')
}
function h1() {
  return []
}
function p1() {
  return []
}
function E1(t, e) {
  if (!t)
    throw new Error(e || 'assertion error')
}
function P1() {
  return false
}
function V1() {
  return tr.now() / 1000
}
function cu(t) {
  let e = Math.floor((Date.now() - tr.now()) * 0.001); let r = tr.now() * 0.001; let n = Math.floor(r) + e; let i = Math.floor(r % 1 * 1e9)
  return t && (n = n - t[0], i = i - t[1], i < 0 && (n--, i += lu)), [n, i]
}
function rr() {
  return hu
}
function rA(t) {
  return []
}
var Lt
var en
var Er
var fo
let zE
let GE
let QE
let KE
let YE
let JE
let XE
let ZE
let e1
let t1
let r1
let n1
let i1
let o1
let s1
let a1
let l1
let c1
let f1
let g1
let y1
let du
let b1
let m1
let _1
let w1
let v1
let S1
let A1
let I1
let x1
let T1
let O1
let R1
let k1
let C1
let M1
let B1
let N1
let L1
let q1
let D1
let U1
let F1
let j1
let $1
let W1
var tr
let uu
var lu
let H1
let z1
let G1
let Q1
let K1
let Y1
let J1
let X1
let Z1
let eA
let tA
var hu
let pu = je(() => {
  x()
  T()
  P()
  Lt = [], en = false, fo = -1
  Ng.prototype.run = function () {
    this.fun.apply(null, this.array)
  }
  zE = 'browser', GE = 'x64', QE = 'browser', KE = {
    PATH: '/usr/bin',
    LANG: `${navigator.language}.UTF-8`,
    PWD: '/',
    HOME: '/home',
    TMP: '/tmp',
  }, YE = ['/usr/bin/node'], JE = [], XE = 'v16.8.0', ZE = {}, e1 = function (t, e) {
    console.warn((e
      ? `${e}: `
      : '') + t)
  }, t1 = function (t) {
    fu('binding')
  }, r1 = function (t) {
    return 0
  }, n1 = function () {
    return '/'
  }, i1 = function (t) {}, o1 = {
    name: 'node',
    sourceUrl: '',
    headersUrl: '',
    libUrl: '',
  }
  s1 = Fe, a1 = []
  l1 = {}, c1 = false, f1 = {}
  g1 = Fe, y1 = Fe, du = function () {
    return {}
  }, b1 = du, m1 = du, _1 = Fe, w1 = Fe, v1 = Fe, S1 = {}
  A1 = {
    inspector: false,
    debug: false,
    uv: false,
    ipv6: false,
    tls_alpn: false,
    tls_sni: false,
    tls_ocsp: false,
    tls: false,
    cached_builtins: true,
  }, I1 = Fe, x1 = Fe
  T1 = Fe, O1 = Fe, R1 = Fe, k1 = Fe, C1 = Fe, M1 = undefined, B1 = undefined, N1 = undefined, L1 = Fe, q1 = 2, D1 = 1, U1 = '/bin/usr/node', F1 = 9229, j1 = 'node', $1 = [], W1 = Fe, tr = {
    now: typeof performance < 'u'
      ? performance.now.bind(performance)
      : undefined,
    timing: typeof performance < 'u'
      ? performance.timing
      : undefined,
  }
  tr.now === undefined && (uu = Date.now(), tr.timing && tr.timing.navigationStart && (uu = tr.timing.navigationStart), tr.now = () => Date.now() - uu)
  lu = 1e9
  cu.bigint = function (t) {
    let e = cu(t)
    return typeof BigInt > 'u'
      ? e[0] * lu + e[1]
      : BigInt(e[0] * lu) + BigInt(e[1])
  }
  H1 = 10, z1 = {}, G1 = 0
  Q1 = rr, K1 = rr, Y1 = rr, J1 = rr, X1 = rr, Z1 = Fe, eA = rr, tA = rr
  hu = {
    version: XE,
    versions: ZE,
    arch: GE,
    platform: QE,
    release: o1,
    _rawDebug: s1,
    moduleLoadList: a1,
    binding: t1,
    _linkedBinding: u1,
    _events: z1,
    _eventsCount: G1,
    _maxListeners: H1,
    on: rr,
    addListener: Q1,
    once: K1,
    off: Y1,
    removeListener: J1,
    removeAllListeners: X1,
    emit: Z1,
    prependListener: eA,
    prependOnceListener: tA,
    listeners: rA,
    domain: l1,
    _exiting: c1,
    config: f1,
    dlopen: d1,
    uptime: V1,
    _getActiveRequests: h1,
    _getActiveHandles: p1,
    reallyExit: g1,
    _kill: y1,
    cpuUsage: du,
    resourceUsage: b1,
    memoryUsage: m1,
    kill: _1,
    exit: w1,
    openStdin: v1,
    allowedNodeEnvironmentFlags: S1,
    assert: E1,
    features: A1,
    _fatalExceptions: I1,
    setUncaughtExceptionCaptureCallback: x1,
    hasUncaughtExceptionCaptureCallback: P1,
    emitWarning: e1,
    nextTick: HE,
    _tickCallback: T1,
    _debugProcess: O1,
    _debugEnd: R1,
    _startProfilerIdleNotifier: k1,
    _stopProfilerIdleNotifier: C1,
    stdout: M1,
    stdin: N1,
    stderr: B1,
    abort: L1,
    umask: r1,
    chdir: i1,
    cwd: n1,
    env: KE,
    title: zE,
    argv: YE,
    execArgv: JE,
    pid: q1,
    ppid: D1,
    execPath: U1,
    debugPort: F1,
    hrtime: cu,
    argv0: j1,
    _preload_modules: $1,
    setSourceMapsEnabled: W1,
  }
})
function nA() {
  if (Lg)
    return gu
  Lg = true
  let t = hu
  function e(s) {
    if (typeof s != 'string')
      throw new TypeError(`Path must be a string. Received ${JSON.stringify(s)}`)
  }
  function r(s, o) {
    for (var u = '', c = 0, f = -1, d = 0, h, m = 0; m <= s.length; ++m) {
      if (m < s.length) {
        h = s.charCodeAt(m)
      }
      else {
        if (h === 47)
          break
        h = 47
      }
      if (h === 47) {
        if (!(f === m - 1 || d === 1)) {
          if (f !== m - 1 && d === 2) {
            if (u.length < 2 || c !== 2 || u.charCodeAt(u.length - 1) !== 46 || u.charCodeAt(u.length - 2) !== 46) {
              if (u.length > 2) {
                let g = u.lastIndexOf('/')
                if (g !== u.length - 1) {
                  g === -1
                    ? (u = '', c = 0)
                    : (u = u.slice(0, g), c = u.length - 1 - u.lastIndexOf('/')), f = m, d = 0
                  continue
                }
              }
              else if (u.length === 2 || u.length === 1) {
                u = '', c = 0, f = m, d = 0
                continue
              }
            }
            o && (u.length > 0
              ? u += '/..'
              : u = '..', c = 2)
          }
          else {
            u.length > 0
              ? u += `/${s.slice(f + 1, m)}`
              : u = s.slice(f + 1, m), c = m - f - 1
          }
        }
        f = m, d = 0
      }
      else {
        h === 46 && d !== -1
          ? ++d
          : d = -1
      }
    }
    return u
  }
  function n(s, o) {
    let u = o.dir || o.root; let c = o.base || (o.name || '') + (o.ext || '')
    return u
      ? u === o.root
        ? u + c
        : u + s + c
      : c
  }
  var i = {
    resolve() {
      for (var o = '', u = false, c, f = arguments.length - 1; f >= -1 && !u; f--) {
        var d
        f >= 0
          ? d = arguments[f]
          : (c === undefined && (c = t.cwd()), d = c), e(d), d.length !== 0 && (o = `${d}/${o}`, u = d.charCodeAt(0) === 47)
      }
      return o = r(o, !u), u
        ? o.length > 0
          ? `/${o}`
          : '/'
        : o.length > 0
          ? o
          : '.'
    },
    normalize(o) {
      if (e(o), o.length === 0)
        return '.'
      let u = o.charCodeAt(0) === 47; let c = o.charCodeAt(o.length - 1) === 47
      return o = r(o, !u), o.length === 0 && !u && (o = '.'), o.length > 0 && c && (o += '/'), u
        ? `/${o}`
        : o
    },
    isAbsolute(o) {
      return e(o), o.length > 0 && o.charCodeAt(0) === 47
    },
    join() {
      if (arguments.length === 0)
        return '.'
      for (var o, u = 0; u < arguments.length; ++u) {
        let c = arguments[u]
        e(c), c.length > 0 && (o === undefined
          ? o = c
          : o += `/${c}`)
      }
      return o === undefined
        ? '.'
        : i.normalize(o)
    },
    relative(o, u) {
      if (e(o), e(u), o === u || (o = i.resolve(o), u = i.resolve(u), o === u))
        return ''
      for (var c = 1; c < o.length && o.charCodeAt(c) === 47; ++c)
        ;
      for (var f = o.length, d = f - c, h = 1; h < u.length && u.charCodeAt(h) === 47; ++h)
        ;
      for (var m = u.length, g = m - h, I = d < g
          ? d
          : g, S = -1, b = 0; b <= I; ++b) {
        if (b === I) {
          if (g > I) {
            if (u.charCodeAt(h + b) === 47)
              return u.slice(h + b + 1)
            if (b === 0)
              return u.slice(h + b)
          }
          else {
            d > I && (o.charCodeAt(c + b) === 47
              ? S = b
              : b === 0 && (S = 0))
          }
          break
        }
        let _ = o.charCodeAt(c + b); let w = u.charCodeAt(h + b)
        if (_ !== w)
          break
        _ === 47 && (S = b)
      }
      let R = ''
      for (b = c + S + 1; b <= f; ++b) {
        (b === f || o.charCodeAt(b) === 47) && (R.length === 0
          ? R += '..'
          : R += '/..')
      }
      return R.length > 0
        ? R + u.slice(h + S)
        : (h += S, u.charCodeAt(h) === 47 && ++h, u.slice(h))
    },
    _makeLong(o) {
      return o
    },
    dirname(o) {
      if (e(o), o.length === 0)
        return '.'
      for (var u = o.charCodeAt(0), c = u === 47, f = -1, d = true, h = o.length - 1; h >= 1; --h) {
        if (u = o.charCodeAt(h), u === 47) {
          if (!d) {
            f = h
            break
          }
        }
        else {
          d = false
        }
      }
      return f === -1
        ? c ? '/' : '.'
        : c && f === 1
          ? '//'
          : o.slice(0, f)
    },
    basename(o, u) {
      if (u !== undefined && typeof u != 'string')
        throw new TypeError('"ext" argument must be a string')
      e(o)
      let c = 0; let f = -1; let d = true; let h
      if (u !== undefined && u.length > 0 && u.length <= o.length) {
        if (u.length === o.length && u === o)
          return ''
        let m = u.length - 1; let g = -1
        for (h = o.length - 1; h >= 0; --h) {
          let I = o.charCodeAt(h)
          if (I === 47) {
            if (!d) {
              c = h + 1
              break
            }
          }
          else {
            g === -1 && (d = false, g = h + 1), m >= 0 && (I === u.charCodeAt(m)
              ? --m === -1 && (f = h)
              : (m = -1, f = g))
          }
        }
        return c === f
          ? f = g
          : f === -1 && (f = o.length), o.slice(c, f)
      }
      else {
        for (h = o.length - 1; h >= 0; --h) {
          if (o.charCodeAt(h) === 47) {
            if (!d) {
              c = h + 1
              break
            }
          }
          else {
            f === -1 && (d = false, f = h + 1)
          }
        }
        return f === -1
          ? ''
          : o.slice(c, f)
      }
    },
    extname(o) {
      e(o)
      for (var u = -1, c = 0, f = -1, d = true, h = 0, m = o.length - 1; m >= 0; --m) {
        let g = o.charCodeAt(m)
        if (g === 47) {
          if (!d) {
            c = m + 1
            break
          }
          continue
        }
        f === -1 && (d = false, f = m + 1), g === 46
          ? u === -1
            ? u = m
            : h !== 1 && (h = 1)
          : u !== -1 && (h = -1)
      }
      return u === -1 || f === -1 || h === 0 || h === 1 && u === f - 1 && u === c + 1
        ? ''
        : o.slice(u, f)
    },
    format(o) {
      if (o === null || typeof o != 'object')
        throw new TypeError(`The "pathObject" argument must be of type Object. Received type ${typeof o}`)
      return n('/', o)
    },
    parse(o) {
      e(o)
      let u = {
        root: '',
        dir: '',
        base: '',
        ext: '',
        name: '',
      }
      if (o.length === 0)
        return u
      let c = o.charCodeAt(0); let f = c === 47; let d
      f
        ? (u.root = '/', d = 1)
        : d = 0
      for (var h = -1, m = 0, g = -1, I = true, S = o.length - 1, b = 0; S >= d; --S) {
        if (c = o.charCodeAt(S), c === 47) {
          if (!I) {
            m = S + 1
            break
          }
          continue
        }
        g === -1 && (I = false, g = S + 1), c === 46
          ? h === -1
            ? h = S
            : b !== 1 && (b = 1)
          : h !== -1 && (b = -1)
      }
      return h === -1 || g === -1 || b === 0 || b === 1 && h === g - 1 && h === m + 1
        ? g !== -1 && (m === 0 && f
          ? u.base = u.name = o.slice(1, g)
          : u.base = u.name = o.slice(m, g))
        : (m === 0 && f
            ? (u.name = o.slice(1, h), u.base = o.slice(1, g))
            : (u.name = o.slice(m, h), u.base = o.slice(m, g)), u.ext = o.slice(h, g)), m > 0
        ? u.dir = o.slice(0, m - 1)
        : f && (u.dir = '/'), u
    },
    sep: '/',
    delimiter: ':',
    win32: null,
    posix: null,
  }
  return i.posix = i, gu = i, gu
}
var gu
var Lg
let yu
let qg = je(() => {
  x()
  T()
  P()
  pu()
  gu = {}, Lg = false
  yu = nA()
})
let Kg = {}
Tr(Kg, {
  URL: () => bA,
  Url: () => dA,
  default: () => Ve,
  fileURLToPath: () => Gg,
  format: () => hA,
  parse: () => yA,
  pathToFileURL: () => Qg,
  resolve: () => pA,
  resolveObject: () => gA,
})
function oA() {
  if (Dg)
    return bu
  Dg = true
  let t = typeof Map == 'function' && Map.prototype; let e = Object.getOwnPropertyDescriptor && t
    ? Object.getOwnPropertyDescriptor(Map.prototype, 'size')
    : null; let r = t && e && typeof e.get == 'function'
    ? e.get
    : null; let n = t && Map.prototype.forEach; let i = typeof Set == 'function' && Set.prototype; let s = Object.getOwnPropertyDescriptor && i
    ? Object.getOwnPropertyDescriptor(Set.prototype, 'size')
    : null; let o = i && s && typeof s.get == 'function'
    ? s.get
    : null; let u = i && Set.prototype.forEach; let c = typeof WeakMap == 'function' && WeakMap.prototype; let f = c ? WeakMap.prototype.has : null; let d = typeof WeakSet == 'function' && WeakSet.prototype; let h = d ? WeakSet.prototype.has : null; let m = typeof WeakRef == 'function' && WeakRef.prototype; let g = m ? WeakRef.prototype.deref : null; let I = Boolean.prototype.valueOf; let S = Object.prototype.toString; let b = Function.prototype.toString; let _ = String.prototype.match; let w = String.prototype.slice; let R = String.prototype.replace; let A = String.prototype.toUpperCase; let y = String.prototype.toLowerCase; let O = RegExp.prototype.test; let v = Array.prototype.concat; let B = Array.prototype.join; let D = Array.prototype.slice; let q = Math.floor; let K = typeof BigInt == 'function'
    ? BigInt.prototype.valueOf
    : null; let U = Object.getOwnPropertySymbols; let W = typeof Symbol == 'function' && typeof Symbol.iterator == 'symbol'
    ? Symbol.prototype.toString
    : null; let G = typeof Symbol == 'function' && typeof Symbol.iterator == 'object'; let J = typeof Symbol == 'function' && Symbol.toStringTag && (typeof Symbol.toStringTag === G || true)
    ? Symbol.toStringTag
    : null; let ee = Object.prototype.propertyIsEnumerable; let z = (typeof Reflect == 'function'
    ? Reflect.getPrototypeOf
    : Object.getPrototypeOf) || ([].__proto__ === Array.prototype
    ? function (k) {
      return k.__proto__
    }
    : null)
  function V(k, M) {
    if (k === 1 / 0 || k === -1 / 0 || k !== k || k && k > -1000 && k < 1000 || O.call(/e/, M))
      return M
    let re = /\d(?=(?:\d{3})+(?!\d))/g
    if (typeof k == 'number') {
      let ie = k < 0
        ? -q(-k)
        : q(k)
      if (ie !== k) {
        let oe = String(ie); let fe = w.call(M, oe.length + 1)
        return `${R.call(oe, re, '$&_')}.${R.call(R.call(fe, /(\d{3})/g, '$&_'), /_$/, '')}`
      }
    }
    return R.call(M, re, '$&_')
  }
  let te = iA; let Y = te.custom; let X = Te(Y)
    ? Y
    : null
  bu = function k(M, re, ie, oe) {
    let fe = re || {}
    if (Oe(fe, 'quoteStyle') && fe.quoteStyle !== 'single' && fe.quoteStyle !== 'double')
      throw new TypeError('option "quoteStyle" must be "single" or "double"')
    if (Oe(fe, 'maxStringLength') && (typeof fe.maxStringLength == 'number'
      ? fe.maxStringLength < 0 && fe.maxStringLength !== 1 / 0
      : fe.maxStringLength !== null)) {
      throw new TypeError('option "maxStringLength", if provided, must be a positive integer, Infinity, or `null`')
    }
    let Ut = Oe(fe, 'customInspect')
      ? fe.customInspect
      : true
    if (typeof Ut != 'boolean' && Ut !== 'symbol')
      throw new TypeError('option "customInspect", if provided, must be `true`, `false`, or `\'symbol\'`')
    if (Oe(fe, 'indent') && fe.indent !== null && fe.indent !== '\t' && !(parseInt(fe.indent, 10) === fe.indent && fe.indent > 0))
      throw new TypeError('option "indent" must be "\\t", an integer > 0, or `null`')
    if (Oe(fe, 'numericSeparator') && typeof fe.numericSeparator != 'boolean')
      throw new TypeError('option "numericSeparator", if provided, must be `true` or `false`')
    let or = fe.numericSeparator
    if (typeof M > 'u')
      return 'undefined'
    if (M === null)
      return 'null'
    if (typeof M == 'boolean')
      return M ? 'true' : 'false'
    if (typeof M == 'string')
      return nt(M, fe)
    if (typeof M == 'number') {
      if (M === 0) {
        return 1 / 0 / M > 0
          ? '0'
          : '-0'
      }
      let Ge = String(M)
      return or
        ? V(M, Ge)
        : Ge
    }
    if (typeof M == 'bigint') {
      let Ft = `${String(M)}n`
      return or
        ? V(M, Ft)
        : Ft
    }
    let mo = typeof fe.depth > 'u'
      ? 5
      : fe.depth
    if (typeof ie > 'u' && (ie = 0), ie >= mo && mo > 0 && typeof M == 'object') {
      return ne(M)
        ? '[Array]'
        : '[Object]'
    }
    let xr = C(fe, ie)
    if (typeof oe > 'u')
      oe = []
    else if (wt(oe, M) >= 0)
      return '[Circular]'
    function it(Pr, oi, wy) {
      if (oi && (oe = D.call(oe), oe.push(oi)), wy) {
        let tl = { depth: fe.depth }
        return Oe(fe, 'quoteStyle') && (tl.quoteStyle = fe.quoteStyle), k(Pr, tl, ie + 1, oe)
      }
      return k(Pr, fe, ie + 1, oe)
    }
    if (typeof M == 'function' && !me(M)) {
      let Qu = _t(M); let Ku = F(M, it)
      return `[Function${Qu
        ? `: ${Qu}`
        : ' (anonymous)'}]${Ku.length > 0
        ? ` { ${B.call(Ku, ', ')} }`
        : ''}`
    }
    if (Te(M)) {
      let Yu = G
        ? R.call(String(M), /^(Symbol\(.*\))_[^)]*$/, '$1')
        : W.call(M)
      return typeof M == 'object' && !G
        ? p(Yu)
        : Yu
    }
    if (yo(M)) {
      for (var sn = `<${y.call(String(M.nodeName))}`, _o = M.attributes || [], ii = 0; ii < _o.length; ii++)
        sn += ` ${_o[ii].name}=${ce(Z(_o[ii].value), 'double', fe)}`
      return sn += '>', M.childNodes && M.childNodes.length && (sn += '...'), sn += `</${y.call(String(M.nodeName))}>`, sn
    }
    if (ne(M)) {
      if (M.length === 0)
        return '[]'
      let wo = F(M, it)
      return xr && !E(wo)
        ? `[${N(wo, xr)}]`
        : `[ ${B.call(wo, ', ')} ]`
    }
    if (ye(M)) {
      let vo = F(M, it)
      return !('cause' in Error.prototype) && 'cause' in M && !ee.call(M, 'cause')
        ? `{ [${String(M)}] ${B.call(v.call(`[cause]: ${it(M.cause)}`, vo), ', ')} }`
        : vo.length === 0
          ? `[${String(M)}]`
          : `{ [${String(M)}] ${B.call(vo, ', ')} }`
    }
    if (typeof M == 'object' && Ut) {
      if (X && typeof M[X] == 'function' && te)
        return te(M, { depth: mo - ie })
      if (Ut !== 'symbol' && typeof M.inspect == 'function')
        return M.inspect()
    }
    if (nn(M)) {
      let Ju = []
      return n && n.call(M, (Pr, oi) => {
        Ju.push(`${it(oi, M, true)} => ${it(Pr, M)}`)
      }), l('Map', r.call(M), Ju, xr)
    }
    if (Ye(M)) {
      let Xu = []
      return u && u.call(M, (Pr) => {
        Xu.push(it(Pr, M))
      }), l('Set', o.call(M), Xu, xr)
    }
    if (ni(M))
      return a('WeakMap')
    if (on(M))
      return a('WeakSet')
    if (Ir(M))
      return a('WeakRef')
    if (we(M))
      return p(it(Number(M)))
    if (xe(M))
      return p(it(K.call(M)))
    if (ve(M))
      return p(I.call(M))
    if (Ae(M))
      return p(it(String(M)))
    if (typeof window < 'u' && M === window)
      return '{ [object Window] }'
    if (typeof globalThis < 'u' && M === globalThis || typeof mu < 'u' && M === mu)
      return '{ [object globalThis] }'
    if (!de(M) && !me(M)) {
      let So = F(M, it); let Zu = z
        ? z(M) === Object.prototype
        : M instanceof Object || M.constructor === Object; let Eo = M instanceof Object
        ? ''
        : 'null prototype'; let el = !Zu && J && Object(M) === M && J in M
        ? w.call(Me(M), 8, -1)
        : Eo ? 'Object' : ''; let _y = Zu || typeof M.constructor != 'function'
        ? ''
        : M.constructor.name
          ? `${M.constructor.name} `
          : ''; let Ao = _y + (el || Eo
        ? `[${B.call(v.call([], el || [], Eo || []), ': ')}] `
        : '')
      return So.length === 0
        ? `${Ao}{}`
        : xr
          ? `${Ao}{${N(So, xr)}}`
          : `${Ao}{ ${B.call(So, ', ')} }`
    }
    return String(M)
  }
  function ce(k, M, re) {
    let ie = (re.quoteStyle || M) === 'double'
      ? '"'
      : '\''
    return ie + k + ie
  }
  function Z(k) {
    return R.call(String(k), /"/g, '&quot;')
  }
  function ne(k) {
    return Me(k) === '[object Array]' && (!J || !(typeof k == 'object' && (J in k)))
  }
  function de(k) {
    return Me(k) === '[object Date]' && (!J || !(typeof k == 'object' && (J in k)))
  }
  function me(k) {
    return Me(k) === '[object RegExp]' && (!J || !(typeof k == 'object' && (J in k)))
  }
  function ye(k) {
    return Me(k) === '[object Error]' && (!J || !(typeof k == 'object' && (J in k)))
  }
  function Ae(k) {
    return Me(k) === '[object String]' && (!J || !(typeof k == 'object' && (J in k)))
  }
  function we(k) {
    return Me(k) === '[object Number]' && (!J || !(typeof k == 'object' && (J in k)))
  }
  function ve(k) {
    return Me(k) === '[object Boolean]' && (!J || !(typeof k == 'object' && (J in k)))
  }
  function Te(k) {
    if (G)
      return k && typeof k == 'object' && k instanceof Symbol
    if (typeof k == 'symbol')
      return true
    if (!k || typeof k != 'object' || !W)
      return false
    try {
      return W.call(k), true
    }
    catch {}
    return false
  }
  function xe(k) {
    if (!k || typeof k != 'object' || !K)
      return false
    try {
      return K.call(k), true
    }
    catch {}
    return false
  }
  var rt = Object.prototype.hasOwnProperty || function (k) {
    return k in (this || mu)
  }
  function Oe(k, M) {
    return rt.call(k, M)
  }
  function Me(k) {
    return S.call(k)
  }
  function _t(k) {
    if (k.name)
      return k.name
    let M = _.call(b.call(k), /^function\s*([\w$]+)/)
    return M ? M[1] : null
  }
  function wt(k, M) {
    if (k.indexOf)
      return k.indexOf(M)
    for (let re = 0, ie = k.length; re < ie; re++) {
      if (k[re] === M)
        return re
    }
    return -1
  }
  function nn(k) {
    if (!r || !k || typeof k != 'object')
      return false
    try {
      r.call(k)
      try {
        o.call(k)
      }
      catch {
        return true
      }
      return k instanceof Map
    }
    catch {}
    return false
  }
  function ni(k) {
    if (!f || !k || typeof k != 'object')
      return false
    try {
      f.call(k, f)
      try {
        h.call(k, h)
      }
      catch {
        return true
      }
      return k instanceof WeakMap
    }
    catch {}
    return false
  }
  function Ir(k) {
    if (!g || !k || typeof k != 'object')
      return false
    try {
      return g.call(k), true
    }
    catch {}
    return false
  }
  function Ye(k) {
    if (!o || !k || typeof k != 'object')
      return false
    try {
      o.call(k)
      try {
        r.call(k)
      }
      catch {
        return true
      }
      return k instanceof Set
    }
    catch {}
    return false
  }
  function on(k) {
    if (!h || !k || typeof k != 'object')
      return false
    try {
      h.call(k, h)
      try {
        f.call(k, f)
      }
      catch {
        return true
      }
      return k instanceof WeakSet
    }
    catch {}
    return false
  }
  function yo(k) {
    return !k || typeof k != 'object'
      ? false
      : typeof HTMLElement < 'u' && k instanceof HTMLElement
        ? true
        : typeof k.nodeName == 'string' && typeof k.getAttribute == 'function'
  }
  function nt(k, M) {
    if (k.length > M.maxStringLength) {
      let re = k.length - M.maxStringLength; let ie = `... ${re} more character${re > 1
        ? 's'
        : ''}`
      return nt(w.call(k, 0, M.maxStringLength), M) + ie
    }
    let oe = R.call(R.call(k, /(['\\])/g, '\\$1'), /[\x00-\x1F]/g, bo)
    return ce(oe, 'single', M)
  }
  function bo(k) {
    let M = k.charCodeAt(0); let re = {
      8: 'b',
      9: 't',
      10: 'n',
      12: 'f',
      13: 'r',
    }[M]
    return re
      ? `\\${re}`
      : `\\x${M < 16
        ? '0'
        : ''}${A.call(M.toString(16))}`
  }
  function p(k) {
    return `Object(${k})`
  }
  function a(k) {
    return `${k} { ? }`
  }
  function l(k, M, re, ie) {
    let oe = ie
      ? N(re, ie)
      : B.call(re, ', ')
    return `${k} (${M}) {${oe}}`
  }
  function E(k) {
    for (let M = 0; M < k.length; M++) {
      if (wt(k[M], `
`) >= 0) {
        return false
      }
    }
    return true
  }
  function C(k, M) {
    let re
    if (k.indent === '\t')
      re = '\t'
    else if (typeof k.indent == 'number' && k.indent > 0)
      re = B.call(new Array(k.indent + 1), ' ')
    else
      return null
    return {
      base: re,
      prev: B.call(new Array(M + 1), re),
    }
  }
  function N(k, M) {
    if (k.length === 0)
      return ''
    let re = `
${M.prev}${M.base}`
    return `${re + B.call(k, `,${re}`)}
${M.prev}`
  }
  function F(k, M) {
    let re = ne(k); let ie = []
    if (re) {
      ie.length = k.length
      for (let oe = 0; oe < k.length; oe++) {
        ie[oe] = Oe(k, oe)
          ? M(k[oe], k)
          : ''
      }
    }
    let fe = typeof U == 'function'
      ? U(k)
      : []; let Ut
    if (G) {
      Ut = {}
      for (let or = 0; or < fe.length; or++)
        Ut[`$${fe[or]}`] = fe[or]
    }
    for (let Ge in k) {
      Oe(k, Ge) && (re && String(Number(Ge)) === Ge && Ge < k.length || G && Ut[`$${Ge}`] instanceof Symbol || (O.call(/[^\w$]/, Ge)
        ? ie.push(`${M(Ge, k)}: ${M(k[Ge], k)}`)
        : ie.push(`${Ge}: ${M(k[Ge], k)}`)))
    }
    if (typeof U == 'function') {
      for (let Ft = 0; Ft < fe.length; Ft++)
        ee.call(k, fe[Ft]) && ie.push(`[${M(fe[Ft])}]: ${M(k[fe[Ft]], k)}`)
    }
    return ie
  }
  return bu
}
function sA() {
  if (Ug)
    return _u
  Ug = true
  let t = Sr(); let e = Cg(); let r = oA(); let n = Zr(); let i = t('%WeakMap%', true); let s = t('%Map%', true); let o = e('WeakMap.prototype.get', true); let u = e('WeakMap.prototype.set', true); let c = e('WeakMap.prototype.has', true); let f = e('Map.prototype.get', true); let d = e('Map.prototype.set', true); let h = e('Map.prototype.has', true); let m = function (b, _) {
    for (var w = b, R; (R = w.next) !== null; w = R) {
      if (R.key === _)
        return w.next = R.next, R.next = b.next, b.next = R, R
    }
  }; let g = function (b, _) {
    let w = m(b, _)
    return w && w.value
  }; let I = function (b, _, w) {
    let R = m(b, _)
    R
      ? R.value = w
      : b.next = { key: _, next: b.next, value: w }
  }; let S = function (b, _) {
    return !!m(b, _)
  }
  return _u = function () {
    let _; let w; let R; var A = {
      assert(y) {
        if (!A.has(y))
          throw new n(`Side channel does not contain ${r(y)}`)
      },
      get(y) {
        if (i && y && (typeof y == 'object' || typeof y == 'function')) {
          if (_)
            return o(_, y)
        }
        else if (s) {
          if (w)
            return f(w, y)
        }
        else if (R) {
          return g(R, y)
        }
      },
      has(y) {
        if (i && y && (typeof y == 'object' || typeof y == 'function')) {
          if (_)
            return c(_, y)
        }
        else if (s) {
          if (w)
            return h(w, y)
        }
        else if (R) {
          return S(R, y)
        }
        return false
      },
      set(y, O) {
        i && y && (typeof y == 'object' || typeof y == 'function')
          ? (_ || (_ = new i()), u(_, y, O))
          : s
            ? (w || (w = new s()), d(w, y, O))
            : (R || (R = { key: {}, next: null }), I(R, y, O))
      },
    }
    return A
  }, _u
}
function xu() {
  if (Fg)
    return wu
  Fg = true
  let t = String.prototype.replace; let e = /%20/g; let r = { RFC1738: 'RFC1738', RFC3986: 'RFC3986' }
  return wu = {
    default: r.RFC3986,
    formatters: {
      RFC1738(n) {
        return t.call(n, e, '+')
      },
      RFC3986(n) {
        return String(n)
      },
    },
    RFC1738: r.RFC1738,
    RFC3986: r.RFC3986,
  }, wu
}
function zg() {
  if (jg)
    return vu
  jg = true
  let t = xu(); let e = Object.prototype.hasOwnProperty; let r = Array.isArray; let n = (function () {
    for (var b = [], _ = 0; _ < 256; ++_) {
      b.push(`%${((_ < 16
        ? '0'
        : '') + _.toString(16)).toUpperCase()}`)
    }
    return b
  }()); let i = function (_) {
    for (;_.length > 1;) {
      let w = _.pop(); let R = w.obj[w.prop]
      if (r(R)) {
        for (var A = [], y = 0; y < R.length; ++y)
          typeof R[y] < 'u' && A.push(R[y])
        w.obj[w.prop] = A
      }
    }
  }; let s = function (_, w) {
    for (var R = w && w.plainObjects
        ? Object.create(null)
        : {}, A = 0; A < _.length; ++A)
      typeof _[A] < 'u' && (R[A] = _[A])
    return R
  }; let o = function b(_, w, R) {
    if (!w)
      return _
    if (typeof w != 'object') {
      if (r(_))
        _.push(w)
      else if (_ && typeof _ == 'object')
        (R && (R.plainObjects || R.allowPrototypes) || !e.call(Object.prototype, w)) && (_[w] = true)
      else
        return [_, w]
      return _
    }
    if (!_ || typeof _ != 'object')
      return [_].concat(w)
    let A = _
    return r(_) && !r(w) && (A = s(_, R)), r(_) && r(w)
      ? (w.forEach((y, O) => {
          if (e.call(_, O)) {
            let v = _[O]
            v && typeof v == 'object' && y && typeof y == 'object'
              ? _[O] = b(v, y, R)
              : _.push(y)
          }
          else {
            _[O] = y
          }
        }), _)
      : Object.keys(w).reduce((y, O) => {
          let v = w[O]
          return e.call(y, O)
            ? y[O] = b(y[O], v, R)
            : y[O] = v, y
        }, A)
  }; let u = function (_, w) {
    return Object.keys(w).reduce((R, A) => {
      return R[A] = w[A], R
    }, _)
  }; let c = function (b, _, w) {
    let R = b.replace(/\+/g, ' ')
    if (w === 'iso-8859-1')
      return R.replace(/%[0-9a-f]{2}/gi, unescape)
    try {
      return decodeURIComponent(R)
    }
    catch {
      return R
    }
  }; let f = 1024; let d = function (_, w, R, A, y) {
    if (_.length === 0)
      return _
    let O = _
    if (typeof _ == 'symbol'
      ? O = Symbol.prototype.toString.call(_)
      : typeof _ != 'string' && (O = String(_)), R === 'iso-8859-1') {
      return escape(O).replace(/%u[0-9a-f]{4}/gi, (W) => {
        return `%26%23${Number.parseInt(W.slice(2), 16)}%3B`
      })
    }
    for (var v = '', B = 0; B < O.length; B += f) {
      for (var D = O.length >= f
          ? O.slice(B, B + f)
          : O, q = [], K = 0; K < D.length; ++K) {
        let U = D.charCodeAt(K)
        if (U === 45 || U === 46 || U === 95 || U === 126 || U >= 48 && U <= 57 || U >= 65 && U <= 90 || U >= 97 && U <= 122 || y === t.RFC1738 && (U === 40 || U === 41)) {
          q[q.length] = D.charAt(K)
          continue
        }
        if (U < 128) {
          q[q.length] = n[U]
          continue
        }
        if (U < 2048) {
          q[q.length] = n[192 | U >> 6] + n[128 | U & 63]
          continue
        }
        if (U < 55296 || U >= 57344) {
          q[q.length] = n[224 | U >> 12] + n[128 | U >> 6 & 63] + n[128 | U & 63]
          continue
        }
        K += 1, U = 65536 + ((U & 1023) << 10 | D.charCodeAt(K) & 1023), q[q.length] = n[240 | U >> 18] + n[128 | U >> 12 & 63] + n[128 | U >> 6 & 63] + n[128 | U & 63]
      }
      v += q.join('')
    }
    return v
  }; let h = function (_) {
    for (var w = [
        {
          obj: { o: _ },
          prop: 'o',
        },
      ], R = [], A = 0; A < w.length; ++A) {
      for (let y = w[A], O = y.obj[y.prop], v = Object.keys(O), B = 0; B < v.length; ++B) {
        let D = v[B]; let q = O[D]
        typeof q == 'object' && q !== null && !R.includes(q) && (w.push({ obj: O, prop: D }), R.push(q))
      }
    }
    return i(w), _
  }; let m = function (_) {
    return Object.prototype.toString.call(_) === '[object RegExp]'
  }; let g = function (_) {
    return !_ || typeof _ != 'object'
      ? false
      : !!(_.constructor && _.constructor.isBuffer && _.constructor.isBuffer(_))
  }; let I = function (_, w) {
    return [].concat(_, w)
  }; let S = function (_, w) {
    if (r(_)) {
      for (var R = [], A = 0; A < _.length; A += 1)
        R.push(w(_[A]))
      return R
    }
    return w(_)
  }
  return vu = {
    arrayToObject: s,
    assign: u,
    combine: I,
    compact: h,
    decode: c,
    encode: d,
    isBuffer: g,
    isRegExp: m,
    maybeMap: S,
    merge: o,
  }, vu
}
function aA() {
  if ($g)
    return Su
  $g = true
  let t = sA(); let e = zg(); let r = xu(); let n = Object.prototype.hasOwnProperty; let i = {
    brackets(b) {
      return `${b}[]`
    },
    comma: 'comma',
    indices(b, _) {
      return `${b}[${_}]`
    },
    repeat(b) {
      return b
    },
  }; let s = Array.isArray; let o = Array.prototype.push; let u = function (S, b) {
    o.apply(S, s(b)
      ? b
      : [b])
  }; let c = Date.prototype.toISOString; let f = r.default; let d = {
    addQueryPrefix: false,
    allowDots: false,
    allowEmptyArrays: false,
    arrayFormat: 'indices',
    charset: 'utf-8',
    charsetSentinel: false,
    delimiter: '&',
    encode: true,
    encodeDotInKeys: false,
    encoder: e.encode,
    encodeValuesOnly: false,
    format: f,
    formatter: r.formatters[f],
    indices: false,
    serializeDate(b) {
      return c.call(b)
    },
    skipNulls: false,
    strictNullHandling: false,
  }; let h = function (b) {
    return typeof b == 'string' || typeof b == 'number' || typeof b == 'boolean' || typeof b == 'symbol' || typeof b == 'bigint'
  }; let m = {}; let g = function S(b, _, w, R, A, y, O, v, B, D, q, K, U, W, G, J, ee, z) {
    for (var V = b, te = z, Y = 0, X = false; (te = te.get(m)) !== undefined && !X;) {
      let ce = te.get(b)
      if (Y += 1, typeof ce < 'u') {
        if (ce === Y)
          throw new RangeError('Cyclic object value')
        X = true
      }
      typeof te.get(m) > 'u' && (Y = 0)
    }
    if (typeof D == 'function'
      ? V = D(_, V)
      : V instanceof Date
        ? V = U(V)
        : w === 'comma' && s(V) && (V = e.maybeMap(V, (Me) => {
          return Me instanceof Date
            ? U(Me)
            : Me
        })), V === null) {
      if (y) {
        return B && !J
          ? B(_, d.encoder, ee, 'key', W)
          : _
      }
      V = ''
    }
    if (h(V) || e.isBuffer(V)) {
      if (B) {
        let Z = J
          ? _
          : B(_, d.encoder, ee, 'key', W)
        return [`${G(Z)}=${G(B(V, d.encoder, ee, 'value', W))}`]
      }
      return [`${G(_)}=${G(String(V))}`]
    }
    let ne = []
    if (typeof V > 'u')
      return ne
    let de
    if (w === 'comma' && s(V)) {
      J && B && (V = e.maybeMap(V, B)), de = [
        {
          value: V.length > 0
            ? V.join(',') || null
            : undefined,
        },
      ]
    }
    else if (s(D)) {
      de = D
    }
    else {
      let me = Object.keys(V)
      de = q
        ? me.sort(q)
        : me
    }
    let ye = v
      ? _.replace(/\./g, '%2E')
      : _; let Ae = R && s(V) && V.length === 1
      ? `${ye}[]`
      : ye
    if (A && s(V) && V.length === 0)
      return `${Ae}[]`
    for (let we = 0; we < de.length; ++we) {
      let ve = de[we]; let Te = typeof ve == 'object' && typeof ve.value < 'u'
        ? ve.value
        : V[ve]
      if (!(O && Te === null)) {
        let xe = K && v
          ? ve.replace(/\./g, '%2E')
          : ve; let rt = s(V)
          ? typeof w == 'function'
            ? w(Ae, xe)
            : Ae
          : Ae + (K
            ? `.${xe}`
            : `[${xe}]`)
        z.set(b, Y)
        let Oe = t()
        Oe.set(m, z), u(ne, S(Te, rt, w, R, A, y, O, v, w === 'comma' && J && s(V)
          ? null
          : B, D, q, K, U, W, G, J, ee, Oe))
      }
    }
    return ne
  }; let I = function (b) {
    if (!b)
      return d
    if (typeof b.allowEmptyArrays < 'u' && typeof b.allowEmptyArrays != 'boolean')
      throw new TypeError('`allowEmptyArrays` option can only be `true` or `false`, when provided')
    if (typeof b.encodeDotInKeys < 'u' && typeof b.encodeDotInKeys != 'boolean')
      throw new TypeError('`encodeDotInKeys` option can only be `true` or `false`, when provided')
    if (b.encoder !== null && typeof b.encoder < 'u' && typeof b.encoder != 'function')
      throw new TypeError('Encoder has to be a function.')
    let _ = b.charset || d.charset
    if (typeof b.charset < 'u' && b.charset !== 'utf-8' && b.charset !== 'iso-8859-1')
      throw new TypeError('The charset option must be either utf-8, iso-8859-1, or undefined')
    let w = r.default
    if (typeof b.format < 'u') {
      if (!n.call(r.formatters, b.format))
        throw new TypeError('Unknown format option provided.')
      w = b.format
    }
    let R = r.formatters[w]; let A = d.filter;
    (typeof b.filter == 'function' || s(b.filter)) && (A = b.filter)
    let y
    if (b.arrayFormat in i
      ? y = b.arrayFormat
      : ('indices' in b)
          ? y = b.indices ? 'indices' : 'repeat'
          : y = d.arrayFormat, 'commaRoundTrip' in b && typeof b.commaRoundTrip != 'boolean') {
      throw new TypeError('`commaRoundTrip` must be a boolean, or absent')
    }
    let O = typeof b.allowDots > 'u'
      ? b.encodeDotInKeys === true
        ? true
        : d.allowDots
      : !!b.allowDots
    return {
      addQueryPrefix: typeof b.addQueryPrefix == 'boolean'
        ? b.addQueryPrefix
        : d.addQueryPrefix,
      allowDots: O,
      allowEmptyArrays: typeof b.allowEmptyArrays == 'boolean'
        ? !!b.allowEmptyArrays
        : d.allowEmptyArrays,
      arrayFormat: y,
      charset: _,
      charsetSentinel: typeof b.charsetSentinel == 'boolean'
        ? b.charsetSentinel
        : d.charsetSentinel,
      commaRoundTrip: b.commaRoundTrip,
      delimiter: typeof b.delimiter > 'u'
        ? d.delimiter
        : b.delimiter,
      encode: typeof b.encode == 'boolean'
        ? b.encode
        : d.encode,
      encodeDotInKeys: typeof b.encodeDotInKeys == 'boolean'
        ? b.encodeDotInKeys
        : d.encodeDotInKeys,
      encoder: typeof b.encoder == 'function'
        ? b.encoder
        : d.encoder,
      encodeValuesOnly: typeof b.encodeValuesOnly == 'boolean'
        ? b.encodeValuesOnly
        : d.encodeValuesOnly,
      filter: A,
      format: w,
      formatter: R,
      serializeDate: typeof b.serializeDate == 'function'
        ? b.serializeDate
        : d.serializeDate,
      skipNulls: typeof b.skipNulls == 'boolean'
        ? b.skipNulls
        : d.skipNulls,
      sort: typeof b.sort == 'function'
        ? b.sort
        : null,
      strictNullHandling: typeof b.strictNullHandling == 'boolean'
        ? b.strictNullHandling
        : d.strictNullHandling,
    }
  }
  return Su = function (S, b) {
    let _ = S; let w = I(b); let R; let A
    typeof w.filter == 'function'
      ? (A = w.filter, _ = A('', _))
      : s(w.filter) && (A = w.filter, R = A)
    let y = []
    if (typeof _ != 'object' || _ === null)
      return ''
    let O = i[w.arrayFormat]; let v = O === 'comma' && w.commaRoundTrip
    R || (R = Object.keys(_)), w.sort && R.sort(w.sort)
    for (let B = t(), D = 0; D < R.length; ++D) {
      let q = R[D]
      w.skipNulls && _[q] === null || u(y, g(_[q], q, O, v, w.allowEmptyArrays, w.strictNullHandling, w.skipNulls, w.encodeDotInKeys, w.encode ? w.encoder : null, w.filter, w.sort, w.allowDots, w.serializeDate, w.format, w.formatter, w.encodeValuesOnly, w.charset, B))
    }
    let K = y.join(w.delimiter); let U = w.addQueryPrefix === true
      ? '?'
      : ''
    return w.charsetSentinel && (w.charset === 'iso-8859-1'
      ? U += 'utf8=%26%2310003%3B&'
      : U += 'utf8=%E2%9C%93&'), K.length > 0
      ? U + K
      : ''
  }, Su
}
function uA() {
  if (Wg)
    return Eu
  Wg = true
  let t = zg(); let e = Object.prototype.hasOwnProperty; let r = Array.isArray; let n = {
    allowDots: false,
    allowEmptyArrays: false,
    allowPrototypes: false,
    allowSparse: false,
    arrayLimit: 20,
    charset: 'utf-8',
    charsetSentinel: false,
    comma: false,
    decodeDotInKeys: false,
    decoder: t.decode,
    delimiter: '&',
    depth: 5,
    duplicates: 'combine',
    ignoreQueryPrefix: false,
    interpretNumericEntities: false,
    parameterLimit: 1000,
    parseArrays: true,
    plainObjects: false,
    strictDepth: false,
    strictNullHandling: false,
  }; let i = function (m) {
    return m.replace(/&#(\d+);/g, (g, I) => {
      return String.fromCharCode(parseInt(I, 10))
    })
  }; let s = function (m, g) {
    return m && typeof m == 'string' && g.comma && m.includes(',')
      ? m.split(',')
      : m
  }; let o = 'utf8=%26%2310003%3B'; let u = 'utf8=%E2%9C%93'; let c = function (g, I) {
    let S = { __proto__: null }; let b = I.ignoreQueryPrefix
      ? g.replace(/^\?/, '')
      : g
    b = b.replace(/%5B/gi, '[').replace(/%5D/gi, ']')
    let _ = I.parameterLimit === 1 / 0
      ? undefined
      : I.parameterLimit; let w = b.split(I.delimiter, _); let R = -1; let A; let y = I.charset
    if (I.charsetSentinel) {
      for (A = 0; A < w.length; ++A) {
        w[A].indexOf('utf8=') === 0 && (w[A] === u
          ? y = 'utf-8'
          : w[A] === o && (y = 'iso-8859-1'), R = A, A = w.length)
      }
    }
    for (A = 0; A < w.length; ++A) {
      if (A !== R) {
        let O = w[A]; let v = O.indexOf(']='); let B = v === -1
          ? O.indexOf('=')
          : v + 1; var D; var q
        B === -1
          ? (D = I.decoder(O, n.decoder, y, 'key'), q = I.strictNullHandling ? null : '')
          : (D = I.decoder(O.slice(0, B), n.decoder, y, 'key'), q = t.maybeMap(s(O.slice(B + 1), I), (U) => {
              return I.decoder(U, n.decoder, y, 'value')
            })), q && I.interpretNumericEntities && y === 'iso-8859-1' && (q = i(q)), O.includes('[]=') && (q = r(q)
          ? [q]
          : q)
        let K = e.call(S, D)
        K && I.duplicates === 'combine'
          ? S[D] = t.combine(S[D], q)
          : (!K || I.duplicates === 'last') && (S[D] = q)
      }
    }
    return S
  }; let f = function (m, g, I, S) {
    for (var b = S
        ? g
        : s(g, I), _ = m.length - 1; _ >= 0; --_) {
      var w; let R = m[_]
      if (R === '[]' && I.parseArrays) {
        w = I.allowEmptyArrays && (b === '' || I.strictNullHandling && b === null)
          ? []
          : [].concat(b)
      }
      else {
        w = I.plainObjects
          ? Object.create(null)
          : {}
        let A = R.charAt(0) === '[' && R.charAt(R.length - 1) === ']'
          ? R.slice(1, -1)
          : R; let y = I.decodeDotInKeys
          ? A.replace(/%2E/g, '.')
          : A; let O = parseInt(y, 10)
        !I.parseArrays && y === ''
          ? w = { 0: b }
          : !isNaN(O) && R !== y && String(O) === y && O >= 0 && I.parseArrays && O <= I.arrayLimit
              ? (w = [], w[O] = b)
              : y !== '__proto__' && (w[y] = b)
      }
      b = w
    }
    return b
  }; let d = function (g, I, S, b) {
    if (g) {
      let _ = S.allowDots
        ? g.replace(/\.([^.[]+)/g, '[$1]')
        : g; let w = /(\[[^[\]]*\])/; let R = /(\[[^[\]]*\])/g; let A = S.depth > 0 && w.exec(_); let y = A
        ? _.slice(0, A.index)
        : _; let O = []
      if (y) {
        if (!S.plainObjects && e.call(Object.prototype, y) && !S.allowPrototypes)
          return
        O.push(y)
      }
      for (let v = 0; S.depth > 0 && (A = R.exec(_)) !== null && v < S.depth;) {
        if (v += 1, !S.plainObjects && e.call(Object.prototype, A[1].slice(1, -1)) && !S.allowPrototypes)
          return
        O.push(A[1])
      }
      if (A) {
        if (S.strictDepth === true)
          throw new RangeError(`Input depth exceeded depth option of ${S.depth} and strictDepth is true`)
        O.push(`[${_.slice(A.index)}]`)
      }
      return f(O, I, S, b)
    }
  }; let h = function (g) {
    if (!g)
      return n
    if (typeof g.allowEmptyArrays < 'u' && typeof g.allowEmptyArrays != 'boolean')
      throw new TypeError('`allowEmptyArrays` option can only be `true` or `false`, when provided')
    if (typeof g.decodeDotInKeys < 'u' && typeof g.decodeDotInKeys != 'boolean')
      throw new TypeError('`decodeDotInKeys` option can only be `true` or `false`, when provided')
    if (g.decoder !== null && typeof g.decoder < 'u' && typeof g.decoder != 'function')
      throw new TypeError('Decoder has to be a function.')
    if (typeof g.charset < 'u' && g.charset !== 'utf-8' && g.charset !== 'iso-8859-1')
      throw new TypeError('The charset option must be either utf-8, iso-8859-1, or undefined')
    let I = typeof g.charset > 'u'
      ? n.charset
      : g.charset; let S = typeof g.duplicates > 'u'
      ? n.duplicates
      : g.duplicates
    if (S !== 'combine' && S !== 'first' && S !== 'last')
      throw new TypeError('The duplicates option must be either combine, first, or last')
    let b = typeof g.allowDots > 'u'
      ? g.decodeDotInKeys === true
        ? true
        : n.allowDots
      : !!g.allowDots
    return {
      allowDots: b,
      allowEmptyArrays: typeof g.allowEmptyArrays == 'boolean'
        ? !!g.allowEmptyArrays
        : n.allowEmptyArrays,
      allowPrototypes: typeof g.allowPrototypes == 'boolean'
        ? g.allowPrototypes
        : n.allowPrototypes,
      allowSparse: typeof g.allowSparse == 'boolean'
        ? g.allowSparse
        : n.allowSparse,
      arrayLimit: typeof g.arrayLimit == 'number'
        ? g.arrayLimit
        : n.arrayLimit,
      charset: I,
      charsetSentinel: typeof g.charsetSentinel == 'boolean'
        ? g.charsetSentinel
        : n.charsetSentinel,
      comma: typeof g.comma == 'boolean'
        ? g.comma
        : n.comma,
      decodeDotInKeys: typeof g.decodeDotInKeys == 'boolean'
        ? g.decodeDotInKeys
        : n.decodeDotInKeys,
      decoder: typeof g.decoder == 'function'
        ? g.decoder
        : n.decoder,
      delimiter: typeof g.delimiter == 'string' || t.isRegExp(g.delimiter)
        ? g.delimiter
        : n.delimiter,
      depth: typeof g.depth == 'number' || g.depth === false
        ? +g.depth
        : n.depth,
      duplicates: S,
      ignoreQueryPrefix: g.ignoreQueryPrefix === true,
      interpretNumericEntities: typeof g.interpretNumericEntities == 'boolean'
        ? g.interpretNumericEntities
        : n.interpretNumericEntities,
      parameterLimit: typeof g.parameterLimit == 'number'
        ? g.parameterLimit
        : n.parameterLimit,
      parseArrays: g.parseArrays !== false,
      plainObjects: typeof g.plainObjects == 'boolean'
        ? g.plainObjects
        : n.plainObjects,
      strictDepth: typeof g.strictDepth == 'boolean'
        ? !!g.strictDepth
        : n.strictDepth,
      strictNullHandling: typeof g.strictNullHandling == 'boolean'
        ? g.strictNullHandling
        : n.strictNullHandling,
    }
  }
  return Eu = function (m, g) {
    let I = h(g)
    if (m === '' || m === null || typeof m > 'u') {
      return I.plainObjects
        ? Object.create(null)
        : {}
    }
    for (var S = typeof m == 'string'
        ? c(m, I)
        : m, b = I.plainObjects
        ? Object.create(null)
        : {}, _ = Object.keys(S), w = 0; w < _.length; ++w) {
      let R = _[w]; let A = d(R, S[R], I, typeof m == 'string')
      b = t.merge(b, A, I)
    }
    return I.allowSparse === true
      ? b
      : t.compact(b)
  }, Eu
}
function lA() {
  if (Vg)
    return Au
  Vg = true
  let t = aA(); let e = uA(); let r = xu()
  return Au = { formats: r, parse: e, stringify: t }, Au
}
function cA() {
  if (Hg)
    return Ar
  Hg = true
  let t = er
  function e() {
    this.protocol = null, this.slashes = null, this.auth = null, this.host = null, this.port = null, this.hostname = null, this.hash = null, this.search = null, this.query = null, this.pathname = null, this.path = null, this.href = null
  }
  let r = /^([a-z0-9.+-]+:)/i; let n = /:\d*$/; let i = /^(\/\/?(?!\/)[^?\s]*)(\?\S*)?$/; let s = ['<', '>', '"', '`', ' ', '\r', `
`, '\t']; let o = ['{', '}', '|', '\\', '^', '`'].concat(s); let u = ['\''].concat(o); let c = ['%', '/', '?', ';', '#'].concat(u); let f = ['/', '?', '#']; let d = 255; let h = /^[+\w-]{0,63}$/; let m = /^([+\w-]{0,63})(.*)$/; let g = { 'javascript': true, 'javascript:': true }; let I = { 'javascript': true, 'javascript:': true }; let S = {
    'http': true,
    'https': true,
    'ftp': true,
    'gopher': true,
    'file': true,
    'http:': true,
    'https:': true,
    'ftp:': true,
    'gopher:': true,
    'file:': true,
  }; let b = lA()
  function _(y, O, v) {
    if (y && typeof y == 'object' && y instanceof e)
      return y
    let B = new e()
    return B.parse(y, O, v), B
  }
  e.prototype.parse = function (y, O, v) {
    if (typeof y != 'string')
      throw new TypeError(`Parameter 'url' must be a string, not ${typeof y}`)
    let B = y.indexOf('?'); let D = B !== -1 && B < y.indexOf('#')
      ? '?'
      : '#'; let q = y.split(D); let K = /\\/g
    q[0] = q[0].replace(K, '/'), y = q.join(D)
    let U = y
    if (U = U.trim(), !v && y.split('#').length === 1) {
      let W = i.exec(U)
      if (W) {
        return this.path = U, this.href = U, this.pathname = W[1], W[2]
          ? (this.search = W[2], O
              ? this.query = b.parse(this.search.substr(1))
              : this.query = this.search.substr(1))
          : O && (this.search = '', this.query = {}), this
      }
    }
    let G = r.exec(U)
    if (G) {
      G = G[0]
      var J = G.toLowerCase()
      this.protocol = J, U = U.substr(G.length)
    }
    if (v || G || /^\/\/[^@/]+@[^@/]+/.test(U)) {
      var ee = U.substr(0, 2) === '//'
      ee && !(G && I[G]) && (U = U.substr(2), this.slashes = true)
    }
    if (!I[G] && (ee || G && !S[G])) {
      for (var z = -1, V = 0; V < f.length; V++) {
        var te = U.indexOf(f[V])
        te !== -1 && (z === -1 || te < z) && (z = te)
      }
      let Y, X
      z === -1
        ? X = U.lastIndexOf('@')
        : X = U.lastIndexOf('@', z), X !== -1 && (Y = U.slice(0, X), U = U.slice(X + 1), this.auth = decodeURIComponent(Y)), z = -1
      for (var V = 0; V < c.length; V++) {
        var te = U.indexOf(c[V])
        te !== -1 && (z === -1 || te < z) && (z = te)
      }
      z === -1 && (z = U.length), this.host = U.slice(0, z), U = U.slice(z), this.parseHost(), this.hostname = this.hostname || ''
      let ce = this.hostname[0] === '[' && this.hostname[this.hostname.length - 1] === ']'
      if (!ce) {
        for (var Z = this.hostname.split(/\./), V = 0, ne = Z.length; V < ne; V++) {
          let de = Z[V]
          if (de && !h.test(de)) {
            for (var me = '', ye = 0, Ae = de.length; ye < Ae; ye++) {
              de.charCodeAt(ye) > 127
                ? me += 'x'
                : me += de[ye]
            }
            if (!h.test(me)) {
              let we = Z.slice(0, V); let ve = Z.slice(V + 1); let Te = de.match(m)
              Te && (we.push(Te[1]), ve.unshift(Te[2])), ve.length && (U = `/${ve.join('.')}${U}`), this.hostname = we.join('.')
              break
            }
          }
        }
      }
      this.hostname.length > d
        ? this.hostname = ''
        : this.hostname = this.hostname.toLowerCase(), ce || (this.hostname = t.toASCII(this.hostname))
      var xe = this.port
        ? `:${this.port}`
        : ''; let rt = this.hostname || ''
      this.host = rt + xe, this.href += this.host, ce && (this.hostname = this.hostname.substr(1, this.hostname.length - 2), U[0] !== '/' && (U = `/${U}`))
    }
    if (!g[J]) {
      for (var V = 0, ne = u.length; V < ne; V++) {
        let Oe = u[V]
        if (U.includes(Oe)) {
          let Me = encodeURIComponent(Oe)
          Me === Oe && (Me = escape(Oe)), U = U.split(Oe).join(Me)
        }
      }
    }
    let _t = U.indexOf('#')
    _t !== -1 && (this.hash = U.substr(_t), U = U.slice(0, _t))
    let wt = U.indexOf('?')
    if (wt !== -1
      ? (this.search = U.substr(wt), this.query = U.substr(wt + 1), O && (this.query = b.parse(this.query)), U = U.slice(0, wt))
      : O && (this.search = '', this.query = {}), U && (this.pathname = U), S[J] && this.hostname && !this.pathname && (this.pathname = '/'), this.pathname || this.search) {
      var xe = this.pathname || ''; let nn = this.search || ''
      this.path = xe + nn
    }
    return this.href = this.format(), this
  }
  function w(y) {
    return typeof y == 'string' && (y = _(y)), y instanceof e
      ? y.format()
      : e.prototype.format.call(y)
  }
  e.prototype.format = function () {
    let y = this.auth || ''
    y && (y = encodeURIComponent(y), y = y.replace(/%3A/i, ':'), y += '@')
    let O = this.protocol || ''; let v = this.pathname || ''; let B = this.hash || ''; let D = false; let q = ''
    this.host
      ? D = y + this.host
      : this.hostname && (D = y + (!this.hostname.includes(':')
        ? this.hostname
        : `[${this.hostname}]`), this.port && (D += `:${this.port}`)), this.query && typeof this.query == 'object' && Object.keys(this.query).length && (q = b.stringify(this.query, { arrayFormat: 'repeat', addQueryPrefix: false }))
    let K = this.search || q && `?${q}` || ''
    return O && O.substr(-1) !== ':' && (O += ':'), this.slashes || (!O || S[O]) && D !== false
      ? (D = `//${D || ''}`, v && v.charAt(0) !== '/' && (v = `/${v}`))
      : D || (D = ''), B && B.charAt(0) !== '#' && (B = `#${B}`), K && K.charAt(0) !== '?' && (K = `?${K}`), v = v.replace(/[?#]/g, (U) => {
      return encodeURIComponent(U)
    }), K = K.replace('#', '%23'), O + D + v + K + B
  }
  function R(y, O) {
    return _(y, false, true).resolve(O)
  }
  e.prototype.resolve = function (y) {
    return this.resolveObject(_(y, false, true)).format()
  }
  function A(y, O) {
    return y
      ? _(y, false, true).resolveObject(O)
      : O
  }
  return e.prototype.resolveObject = function (y) {
    if (typeof y == 'string') {
      let O = new e()
      O.parse(y, false, true), y = O
    }
    for (var v = new e(), B = Object.keys(this), D = 0; D < B.length; D++) {
      let q = B[D]
      v[q] = this[q]
    }
    if (v.hash = y.hash, y.href === '')
      return v.href = v.format(), v
    if (y.slashes && !y.protocol) {
      for (let K = Object.keys(y), U = 0; U < K.length; U++) {
        let W = K[U]
        W !== 'protocol' && (v[W] = y[W])
      }
      return S[v.protocol] && v.hostname && !v.pathname && (v.pathname = '/', v.path = v.pathname), v.href = v.format(), v
    }
    if (y.protocol && y.protocol !== v.protocol) {
      if (!S[y.protocol]) {
        for (let G = Object.keys(y), J = 0; J < G.length; J++) {
          let ee = G[J]
          v[ee] = y[ee]
        }
        return v.href = v.format(), v
      }
      if (v.protocol = y.protocol, !y.host && !I[y.protocol]) {
        for (var ne = (y.pathname || '').split('/'); ne.length && !(y.host = ne.shift());)
          ;
        y.host || (y.host = ''), y.hostname || (y.hostname = ''), ne[0] !== '' && ne.unshift(''), ne.length < 2 && ne.unshift(''), v.pathname = ne.join('/')
      }
      else {
        v.pathname = y.pathname
      }
      if (v.search = y.search, v.query = y.query, v.host = y.host || '', v.auth = y.auth, v.hostname = y.hostname || y.host, v.port = y.port, v.pathname || v.search) {
        let z = v.pathname || ''; let V = v.search || ''
        v.path = z + V
      }
      return v.slashes = v.slashes || y.slashes, v.href = v.format(), v
    }
    let te = v.pathname && v.pathname.charAt(0) === '/'; let Y = y.host || y.pathname && y.pathname.charAt(0) === '/'; let X = Y || te || v.host && y.pathname; let ce = X; let Z = v.pathname && v.pathname.split('/') || []; var ne = y.pathname && y.pathname.split('/') || []; let de = v.protocol && !S[v.protocol]
    if (de && (v.hostname = '', v.port = null, v.host && (Z[0] === ''
      ? Z[0] = v.host
      : Z.unshift(v.host)), v.host = '', y.protocol && (y.hostname = null, y.port = null, y.host && (ne[0] === ''
      ? ne[0] = y.host
      : ne.unshift(y.host)), y.host = null), X = X && (ne[0] === '' || Z[0] === '')), Y) {
      v.host = y.host || y.host === ''
        ? y.host
        : v.host, v.hostname = y.hostname || y.hostname === ''
        ? y.hostname
        : v.hostname, v.search = y.search, v.query = y.query, Z = ne
    }
    else if (ne.length) {
      Z || (Z = []), Z.pop(), Z = Z.concat(ne), v.search = y.search, v.query = y.query
    }
    else if (y.search != null) {
      if (de) {
        v.host = Z.shift(), v.hostname = v.host
        var me = v.host && v.host.indexOf('@') > 0
          ? v.host.split('@')
          : false
        me && (v.auth = me.shift(), v.hostname = me.shift(), v.host = v.hostname)
      }
      return v.search = y.search, v.query = y.query, (v.pathname !== null || v.search !== null) && (v.path = (v.pathname ? v.pathname : '') + (v.search ? v.search : '')), v.href = v.format(), v
    }
    if (!Z.length) {
      return v.pathname = null, v.search
        ? v.path = `/${v.search}`
        : v.path = null, v.href = v.format(), v
    }
    for (var ye = Z.slice(-1)[0], Ae = (v.host || y.host || Z.length > 1) && (ye === '.' || ye === '..') || ye === '', we = 0, ve = Z.length; ve >= 0; ve--) {
      ye = Z[ve], ye === '.'
        ? Z.splice(ve, 1)
        : ye === '..'
          ? (Z.splice(ve, 1), we++)
          : we && (Z.splice(ve, 1), we--)
    }
    if (!X && !ce) {
      for (;we--; we)
        Z.unshift('..')
    }
    X && Z[0] !== '' && (!Z[0] || Z[0].charAt(0) !== '/') && Z.unshift(''), Ae && Z.join('/').substr(-1) !== '/' && Z.push('')
    let Te = Z[0] === '' || Z[0] && Z[0].charAt(0) === '/'
    if (de) {
      v.hostname = Te
        ? ''
        : Z.length
          ? Z.shift()
          : '', v.host = v.hostname
      var me = v.host && v.host.indexOf('@') > 0
        ? v.host.split('@')
        : false
      me && (v.auth = me.shift(), v.hostname = me.shift(), v.host = v.hostname)
    }
    return X = X || v.host && Z.length, X && !Te && Z.unshift(''), Z.length > 0
      ? v.pathname = Z.join('/')
      : (v.pathname = null, v.path = null), (v.pathname !== null || v.search !== null) && (v.path = (v.pathname ? v.pathname : '') + (v.search ? v.search : '')), v.auth = y.auth || v.auth, v.slashes = v.slashes || y.slashes, v.href = v.format(), v
  }, e.prototype.parseHost = function () {
    let y = this.host; let O = n.exec(y)
    O && (O = O[0], O !== ':' && (this.port = O.substr(1)), y = y.substr(0, y.length - O.length)), y && (this.hostname = y)
  }, Ar.parse = _, Ar.resolve = R, Ar.resolveObject = A, Ar.format = w, Ar.Url = e, Ar
}
function Gg(t) {
  if (typeof t == 'string')
    t = new URL(t)
  else if (!(t instanceof URL))
    throw new Deno.errors.InvalidData('invalid argument path , must be a string or URL')
  if (t.protocol !== 'file:')
    throw new Deno.errors.InvalidData('invalid url scheme')
  return Iu
    ? TA(t)
    : OA(t)
}
function TA(t) {
  let { hostname: e, pathname: r } = t
  for (let n = 0; n < r.length; n++) {
    if (r[n] === '%') {
      let i = r.codePointAt(n + 2) || 32
      if (r[n + 1] === '2' && i === 102 || r[n + 1] === '5' && i === 99)
        throw new Deno.errors.InvalidData('must not include encoded \\ or / characters')
    }
  }
  if (r = r.replace(SA, '\\'), r = decodeURIComponent(r), e !== '')
    return `\\\\${e}${r}`
  {
    let n = r.codePointAt(1) | 32; let i = r[2]
    if (n < wA || n > vA || i !== ':')
      throw new Deno.errors.InvalidData('file url path must be absolute')
    return r.slice(1)
  }
}
function OA(t) {
  if (t.hostname !== '')
    throw new Deno.errors.InvalidData('invalid file url hostname')
  let e = t.pathname
  for (let r = 0; r < e.length; r++) {
    if (e[r] === '%') {
      let n = e.codePointAt(r + 2) || 32
      if (e[r + 1] === '2' && n === 102)
        throw new Deno.errors.InvalidData('must not include encoded / characters')
    }
  }
  return decodeURIComponent(e)
}
function Qg(t) {
  let e = yu.resolve(t); let r = t.charCodeAt(t.length - 1);
  (r === _A || Iu && r === mA) && e[e.length - 1] !== yu.sep && (e += '/')
  let n = new URL('file://')
  return e.includes('%') && (e = e.replace(EA, '%25')), !Iu && e.includes('\\') && (e = e.replace(AA, '%5C')), e.includes(`
`) && (e = e.replace(IA, '%0A')), e.includes('\r') && (e = e.replace(xA, '%0D')), e.includes('\t') && (e = e.replace(PA, '%09')), n.pathname = e, n
}
var iA
var bu
var Dg
var mu
var _u
var Ug
var wu
var Fg
var vu
var jg
var Su
var $g
var Eu
var Wg
var Au
var Vg
var Ar
var Hg
var Ve
let fA
var dA
var hA
var pA
var gA
var yA
var bA
var mA
var _A
var wA
var vA
var Iu
var SA
var EA
var AA
var IA
var xA
var PA
let Yg = je(() => {
  x()
  T()
  P()
  ug()
  Mg()
  qg()
  pu()
  iA = Object.freeze(Object.create(null)), bu = {}, Dg = false, mu = typeof globalThis < 'u'
    ? globalThis
    : typeof self < 'u'
      ? self
      : global
  _u = {}, Ug = false
  wu = {}, Fg = false
  vu = {}, jg = false
  Su = {}, $g = false
  Eu = {}, Wg = false
  Au = {}, Vg = false
  Ar = {}, Hg = false
  Ve = cA()
  Ve.parse
  Ve.resolve
  Ve.resolveObject
  Ve.format
  Ve.Url
  fA = typeof Deno < 'u'
    ? Deno.build.os === 'windows'
      ? 'win32'
      : Deno.build.os
    : undefined
  Ve.URL = typeof URL < 'u'
    ? URL
    : null
  Ve.pathToFileURL = Qg
  Ve.fileURLToPath = Gg
  dA = Ve.Url, hA = Ve.format, pA = Ve.resolve, gA = Ve.resolveObject, yA = Ve.parse, bA = Ve.URL, mA = 92, _A = 47, wA = 97, vA = 122, Iu = fA === 'win32', SA = /\//g, EA = /%/g, AA = /\\/g, IA = /\n/g, xA = /\r/g, PA = /\t/g
})
let Xg = H((d6, Jg) => {
  x()
  T()
  P()
  Jg.exports = function () {
    throw new Error('ws does not work in the browser. Browser clients must use the native WebSocket object')
  }
})
let ho = H((Jn) => {
  x()
  T()
  P()
  Object.defineProperty(Jn, '__esModule', { value: true })
  Jn.BufferedDuplex = undefined
  Jn.writev = ey
  let RA = Qt(); let Zg = (Re(), ge(Be))
  function ey(t, e) {
    let r = new Array(t.length)
    for (let n = 0; n < t.length; n++) {
      typeof t[n].chunk == 'string'
        ? r[n] = Zg.Buffer.from(t[n].chunk, 'utf8')
        : r[n] = t[n].chunk
    }
    this._write(Zg.Buffer.concat(r), 'binary', e)
  }
  let Pu = class extends RA.Duplex {
    socket
    proxy
    isSocketOpen
    writeQueue
    constructor(e, r, n) {
      super({ objectMode: true }), this.proxy = r, this.socket = n, this.writeQueue = [], e.objectMode || (this._writev = ey.bind(this)), this.isSocketOpen = false, this.proxy.on('data', (i) => {
        !this.destroyed && this.readable && this.push(i)
      })
    }

    _read(e) {
      this.proxy.read(e)
    }

    _write(e, r, n) {
      this.isSocketOpen
        ? this.writeToProxy(e, r, n)
        : this.writeQueue.push({ chunk: e, encoding: r, cb: n })
    }

    _final(e) {
      this.writeQueue = [], this.proxy.end(e)
    }

    _destroy(e, r) {
      this.writeQueue = [], this.proxy.destroy(), r(e)
    }

    socketReady() {
      this.emit('connect'), this.isSocketOpen = true, this.processWriteQueue()
    }

    writeToProxy(e, r, n) {
      this.proxy.write(e, r) === false
        ? this.proxy.once('drain', n)
        : n()
    }

    processWriteQueue() {
      for (;this.writeQueue.length > 0;) {
        let { chunk: e, encoding: r, cb: n } = this.writeQueue.shift()
        this.writeToProxy(e, r, n)
      }
    }
  }
  Jn.BufferedDuplex = Pu
})
let Xn = H((ir) => {
  x()
  T()
  P()
  let Ou = ir && ir.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(ir, '__esModule', { value: true })
  ir.streamBuilder = ir.browserStreamBuilder = undefined
  let po = (Re(), ge(Be)); let ty = Ou(Xg()); let kA = Ou(Yt()); let CA = Qt(); let MA = Ou(Qn()); let Tu = ho(); let nr = (0, kA.default)('mqttjs:ws'); let BA = [
    'rejectUnauthorized',
    'ca',
    'cert',
    'key',
    'pfx',
    'passphrase',
  ]
  function ry(t, e) {
    let r = `${t.protocol}://${t.hostname}:${t.port}${t.path}`
    return typeof t.transformWsUrl == 'function' && (r = t.transformWsUrl(r, t, e)), r
  }
  function ny(t) {
    let e = t
    return t.port || (t.protocol === 'wss'
      ? e.port = 443
      : e.port = 80), t.path || (e.path = '/'), t.wsOptions || (e.wsOptions = {}), !MA.default && !t.forceNativeWebSocket && t.protocol === 'wss' && BA.forEach((r) => {
      Object.hasOwn(t, r) && !Object.hasOwn(t.wsOptions, r) && (e.wsOptions[r] = t[r])
    }), e
  }
  function NA(t) {
    let e = ny(t)
    if (e.hostname || (e.hostname = e.host), !e.hostname) {
      if (typeof document > 'u')
        throw new TypeError('Could not determine host. Specify host manually.')
      let r = new URL(document.URL)
      e.hostname = r.hostname, e.port || (e.port = Number(r.port))
    }
    return e.objectMode === undefined && (e.objectMode = !(e.binary === true || e.binary === undefined)), e
  }
  function LA(t, e, r) {
    nr('createWebSocket'), nr(`protocol: ${r.protocolId} ${r.protocolVersion}`)
    let n = r.protocolId === 'MQIsdp' && r.protocolVersion === 3
      ? 'mqttv3.1'
      : 'mqtt'
    nr(`creating new Websocket for url: ${e} and protocol: ${n}`)
    let i
    return r.createWebsocket
      ? i = r.createWebsocket(e, [n], r)
      : i = new ty.default(e, [n], r.wsOptions), i
  }
  function qA(t, e) {
    let r = e.protocolId === 'MQIsdp' && e.protocolVersion === 3
      ? 'mqttv3.1'
      : 'mqtt'; let n = ry(e, t); let i
    return e.createWebsocket
      ? i = e.createWebsocket(n, [r], e)
      : i = new WebSocket(n, [r]), i.binaryType = 'arraybuffer', i
  }
  let DA = (t, e) => {
    nr('streamBuilder')
    let r = ny(e)
    r.hostname = r.hostname || r.host || 'localhost'
    let n = ry(r, t); let i = LA(t, n, r); let s = ty.default.createWebSocketStream(i, r.wsOptions)
    return s.url = n, i.on('close', () => {
      s.destroy()
    }), s
  }
  ir.streamBuilder = DA
  let UA = (t, e) => {
    nr('browserStreamBuilder')
    let r; let i = NA(e).browserBufferSize || 1024 * 512; let s = e.browserBufferTimeout || 1000; let o = !e.objectMode; let u = qA(t, e); let c = d(e, S, b)
    e.objectMode || (c._writev = Tu.writev.bind(c)), c.on('close', () => {
      u.close()
    })
    let f = typeof u.addEventListener < 'u'
    u.readyState === u.OPEN
      ? (r = c, r.socket = u)
      : (r = new Tu.BufferedDuplex(e, c, u), f
          ? u.addEventListener('open', h)
          : u.onopen = h), f
      ? (u.addEventListener('close', m), u.addEventListener('error', g), u.addEventListener('message', I))
      : (u.onclose = m, u.onerror = g, u.onmessage = I)
    function d(_, w, R) {
      let A = new CA.Transform({ objectMode: _.objectMode })
      return A._write = w, A._flush = R, A
    }
    function h() {
      nr('WebSocket onOpen'), r instanceof Tu.BufferedDuplex && r.socketReady()
    }
    function m(_) {
      nr('WebSocket onClose', _), r.end(), r.destroy()
    }
    function g(_) {
      nr('WebSocket onError', _)
      let w = new Error('WebSocket error')
      w.event = _, r.destroy(w)
    }
    async function I(_) {
      if (!c || !c.readable || !c.writable)
        return
      let { data: w } = _
      w instanceof ArrayBuffer
        ? w = po.Buffer.from(w)
        : w instanceof Blob
          ? w = po.Buffer.from(await new Response(w).arrayBuffer())
          : w = po.Buffer.from(w, 'utf8'), c.push(w)
    }
    function S(_, w, R) {
      if (u.bufferedAmount > i) {
        setTimeout(S, s, _, w, R)
        return
      }
      o && typeof _ == 'string' && (_ = po.Buffer.from(_, 'utf8'))
      try {
        u.send(_)
      }
      catch (A) {
        return R(A)
      }
      R()
    }
    function b(_) {
      u.close(), _()
    }
    return r
  }
  ir.browserStreamBuilder = UA
})
let Ru = {}
Tr(Ru, {
  Server: () => Qe,
  Socket: () => Qe,
  Stream: () => Qe,
  _createServerHandle: () => Qe,
  _normalizeArgs: () => Qe,
  _setSimultaneousAccepts: () => Qe,
  connect: () => Qe,
  createConnection: () => Qe,
  createServer: () => Qe,
  default: () => FA,
  isIP: () => Qe,
  isIPv4: () => Qe,
  isIPv6: () => Qe,
})
function Qe() {
  throw new Error('Node.js net module is not supported by JSPM core outside of Node.js')
}
var FA
let ku = je(() => {
  x()
  T()
  P()
  FA = {
    _createServerHandle: Qe,
    _normalizeArgs: Qe,
    _setSimultaneousAccepts: Qe,
    connect: Qe,
    createConnection: Qe,
    createServer: Qe,
    isIP: Qe,
    isIPv4: Qe,
    isIPv6: Qe,
    Server: Qe,
    Socket: Qe,
    Stream: Qe,
  }
})
let Cu = H((J6, iy) => {
  x()
  T()
  P()
  iy.exports = {}
})
let Bu = H((Zn) => {
  x()
  T()
  P()
  let Mu = Zn && Zn.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(Zn, '__esModule', { value: true })
  let jA = Mu((ku(), ge(Ru))); let $A = Mu(Yt()); let WA = Mu(Cu()); let VA = (0, $A.default)('mqttjs:tcp'); let HA = (t, e) => {
    if (e.port = e.port || 1883, e.hostname = e.hostname || e.host || 'localhost', e.socksProxy)
      return (0, WA.default)(e.hostname, e.port, e.socksProxy, { timeout: e.socksTimeout })
    let { port: r, path: n } = e; let i = e.hostname
    return VA('port %d and host %s', r, i), jA.default.createConnection({ port: r, host: i, path: n })
  }
  Zn.default = HA
})
let oy = {}
Tr(oy, {
  default: () => zA,
})
var zA
let sy = je(() => {
  x()
  T()
  P()
  zA = {}
})
let Lu = H((ei) => {
  x()
  T()
  P()
  let Nu = ei && ei.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(ei, '__esModule', { value: true })
  let ay = (sy(), ge(oy)); let GA = Nu((ku(), ge(Ru))); let QA = Nu(Yt()); let KA = Nu(Cu()); let YA = (0, QA.default)('mqttjs:tls')
  function JA(t) {
    let { host: e, port: r, socksProxy: n, ...i } = t
    if (n !== undefined) {
      let s = (0, KA.default)(e, r, n, { timeout: t.socksTimeout })
      return (0, ay.connect)({ ...i, socket: s })
    }
    return (0, ay.connect)(t)
  }
  let XA = (t, e) => {
    e.port = e.port || 8883, e.host = e.hostname || e.host || 'localhost', e.rejectUnauthorized = e.rejectUnauthorized !== false, delete e.path, YA('port %d host %s rejectUnauthorized %b', e.port, e.host, e.rejectUnauthorized)
    let r = e.servername || (GA.default.isIP(e.host) === 0
      ? e.host
      : undefined); let n = JA({ ...e, servername: r })
    n.on('secureConnect', () => {
      e.rejectUnauthorized && !n.authorized
        ? n.emit('error', new Error('TLS not authorized'))
        : n.removeListener('error', i)
    })
    function i(s) {
      e.rejectUnauthorized && t.emit('error', s), n.end()
    }
    return n.on('error', i), n
  }
  ei.default = XA
})
let Uu = H((Du) => {
  x()
  T()
  P()
  Object.defineProperty(Du, '__esModule', { value: true })
  let uy = (Re(), ge(Be)); let ZA = Qt(); let eI = ho(); let mt; let qu; let Ke
  function tI() {
    let t = new ZA.Transform()
    return t._write = (e, r, n) => {
      mt.send({
        data: e.buffer,
        success() {
          n()
        },
        fail(i) {
          n(new Error(i))
        },
      })
    }, t._flush = (e) => {
      mt.close({
        success() {
          e()
        },
      })
    }, t
  }
  function rI(t) {
    t.hostname || (t.hostname = 'localhost'), t.path || (t.path = '/'), t.wsOptions || (t.wsOptions = {})
  }
  function nI(t, e) {
    let r = t.protocol === 'wxs'
      ? 'wss'
      : 'ws'; let n = `${r}://${t.hostname}${t.path}`
    return t.port && t.port !== 80 && t.port !== 443 && (n = `${r}://${t.hostname}:${t.port}${t.path}`), typeof t.transformWsUrl == 'function' && (n = t.transformWsUrl(n, t, e)), n
  }
  function iI() {
    mt.onOpen(() => {
      Ke.socketReady()
    }), mt.onMessage((t) => {
      let { data: e } = t
      e instanceof ArrayBuffer
        ? e = uy.Buffer.from(e)
        : e = uy.Buffer.from(e, 'utf8'), qu.push(e)
    }), mt.onClose(() => {
      Ke.emit('close'), Ke.end(), Ke.destroy()
    }), mt.onError((t) => {
      let e = new Error(t.errMsg)
      Ke.destroy(e)
    })
  }
  let oI = (t, e) => {
    if (e.hostname = e.hostname || e.host, !e.hostname)
      throw new Error('Could not determine host. Specify host manually.')
    let r = e.protocolId === 'MQIsdp' && e.protocolVersion === 3
      ? 'mqttv3.1'
      : 'mqtt'
    rI(e)
    let n = nI(e, t)
    mt = wx.connectSocket({
      url: n,
      protocols: [r],
    }), qu = tI(), Ke = new eI.BufferedDuplex(e, qu, mt), Ke._destroy = (s, o) => {
      mt.close({
        success() {
          o && o(s)
        },
      })
    }
    let i = Ke.destroy
    return Ke.destroy = (s, o) => (Ke.destroy = i, setTimeout(() => {
      mt.close({
        fail() {
          Ke._destroy(s, o)
        },
      })
    }, 0), Ke), iI(), Ke
  }
  Du.default = oI
})
let $u = H((ju) => {
  x()
  T()
  P()
  Object.defineProperty(ju, '__esModule', { value: true })
  let Fu = (Re(), ge(Be)); let sI = Qt(); let aI = ho(); let qt; let ti; let tn; let ly = false
  function uI() {
    let t = new sI.Transform()
    return t._write = (e, r, n) => {
      qt.sendSocketMessage({
        data: e.buffer,
        success() {
          n()
        },
        fail() {
          n(new Error())
        },
      })
    }, t._flush = (e) => {
      qt.closeSocket({
        success() {
          e()
        },
      })
    }, t
  }
  function lI(t) {
    t.hostname || (t.hostname = 'localhost'), t.path || (t.path = '/'), t.wsOptions || (t.wsOptions = {})
  }
  function cI(t, e) {
    let r = t.protocol === 'alis'
      ? 'wss'
      : 'ws'; let n = `${r}://${t.hostname}${t.path}`
    return t.port && t.port !== 80 && t.port !== 443 && (n = `${r}://${t.hostname}:${t.port}${t.path}`), typeof t.transformWsUrl == 'function' && (n = t.transformWsUrl(n, t, e)), n
  }
  function fI() {
    ly || (ly = true, qt.onSocketOpen(() => {
      tn.socketReady()
    }), qt.onSocketMessage((t) => {
      if (typeof t.data == 'string') {
        let e = Fu.Buffer.from(t.data, 'base64')
        ti.push(e)
      }
      else {
        let e = new FileReader()
        e.addEventListener('load', () => {
          if (e.result instanceof ArrayBuffer) {
            ti.push(Fu.Buffer.from(e.result))
            return
          }
          ti.push(Fu.Buffer.from(e.result, 'utf-8'))
        }), e.readAsArrayBuffer(t.data)
      }
    }), qt.onSocketClose(() => {
      tn.end(), tn.destroy()
    }), qt.onSocketError((t) => {
      tn.destroy(t)
    }))
  }
  let dI = (t, e) => {
    if (e.hostname = e.hostname || e.host, !e.hostname)
      throw new Error('Could not determine host. Specify host manually.')
    let r = e.protocolId === 'MQIsdp' && e.protocolVersion === 3
      ? 'mqttv3.1'
      : 'mqtt'
    lI(e)
    let n = cI(e, t)
    return qt = e.my, qt.connectSocket({ url: n, protocols: r }), ti = uI(), tn = new aI.BufferedDuplex(e, ti, qt), fI(), tn
  }
  ju.default = dI
})
let dy = H((rn) => {
  x()
  T()
  P()
  let go = rn && rn.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(rn, '__esModule', { value: true })
  rn.connectAsync = wI
  let hI = go(Yt()); let pI = go((Yg(), ge(Kg))); let gI = go(co()); let Wu = go(Qn())
  typeof L?.nextTick != 'function' && (L.nextTick = setImmediate)
  let Vu = (0, hI.default)('mqttjs'); let ct = null; let Dt = null
  function yI() {
    return ct || (ct = {}, ct.ws = Xn().streamBuilder, ct.wss = Xn().streamBuilder, ct.mqtt = Bu().default, ct.tcp = Bu().default, ct.ssl = Lu().default, ct.tls = ct.ssl, ct.mqtts = Lu().default), ct
  }
  function bI() {
    return Dt || (Dt = {}, Dt.ws = Xn().browserStreamBuilder, Dt.wss = Xn().browserStreamBuilder, Dt.wx = Uu().default, Dt.wxs = Uu().default, Dt.ali = $u().default, Dt.alis = $u().default), Dt
  }
  let Hu = [
    'mqtts',
    'tls',
    'ssl',
    'wss',
    'wxs',
    'alis',
  ]
  function mI() {
    return typeof location < 'u'
      ? location.protocol === 'https:'
        ? 'wss'
        : 'ws'
      : typeof document < 'u' && new URL(document.URL).protocol === 'https:'
        ? 'wss'
        : 'ws'
  }
  function _I(t) {
    if (t.auth) {
      let e = t.auth.indexOf(':')
      e !== -1
        ? (t.username = t.auth.slice(0, e), t.password = t.auth.slice(e + 1))
        : t.username = t.auth
    }
  }
  function cy(t) {
    return t?.replace(/:$/, '').toLowerCase()
  }
  function fy(t, e) {
    if (Vu('connecting to an MQTT broker...'), typeof t == 'object' && !e && (e = t, t = ''), e = e || {}, t && typeof t == 'string') {
      let s = pI.default.parse(t, true); let o = {}; let u = !s.protocol && !s.hostname && s.path?.startsWith('/') && (Wu.default || e.forceNativeWebSocket)
      if (s.port != null && (o.port = Number(s.port)), o.host = s.hostname, o.query = s.query, o.auth = s.auth, o.protocol = s.protocol, o.path = s.path, e = {
        ...o,
        ...e,
      }, !e.protocol && !u) {
        throw new Error('Missing protocol')
      }
      e.protocol = e.protocol || mI()
    }
    if (e.protocol = cy(e.protocol), e.unixSocket = e.unixSocket || e.protocol?.includes('+unix'), e.unixSocket
      ? e.protocol = e.protocol.replace('+unix', '')
      : !e.protocol?.startsWith('ws') && !e.protocol?.startsWith('wx') && delete e.path, _I(e), e.query && typeof e.query.clientId == 'string' && (e.clientId = e.query.clientId), Wu.default || e.unixSocket
      ? e.socksProxy = undefined
      : e.socksProxy === undefined && typeof L < 'u' && (e.socksProxy = L.env.MQTTJS_SOCKS_PROXY), e.cert && e.key) {
      if (e.protocol) {
        if (!Hu.includes(e.protocol)) {
          switch (e.protocol) {
            case 'mqtt':
              e.protocol = 'mqtts'
              break
            case 'ws':
              e.protocol = 'wss'
              break
            case 'wx':
              e.protocol = 'wxs'
              break
            case 'ali':
              e.protocol = 'alis'
              break
            default:
              throw new Error(`Unknown protocol for secure connection: "${e.protocol}"!`)
          }
        }
      }
      else {
        throw new Error('Missing secure protocol key')
      }
    }
    let r = Wu.default || e.forceNativeWebSocket
      ? bI()
      : yI()
    if (!r[e.protocol]) {
      let s = e.protocol; let o = Hu.includes(s)
      if (e.protocol = [
        'mqtt',
        'mqtts',
        'ws',
        'wss',
        'wx',
        'wxs',
        'ali',
        'alis',
      ].filter(u => o && !Hu.includes(u)
        ? false
        : typeof r[u] == 'function')[0], o && !e.protocol) {
        throw new Error(`No secure transport available for protocol "${s}"`)
      }
      Vu('no transport for %s, falling back to %s', s, e.protocol)
    }
    if (e.clean === false && !e.clientId)
      throw new Error('Missing clientId for unclean clients')
    e.protocol && (e.defaultProtocol = e.protocol)
    function n(s) {
      return e.servers && ((!s._reconnectCount || s._reconnectCount === e.servers.length) && (s._reconnectCount = 0), e.host = e.servers[s._reconnectCount].host, e.port = e.servers[s._reconnectCount].port, e.protocol = e.servers[s._reconnectCount].protocol
        ? cy(e.servers[s._reconnectCount].protocol)
        : e.defaultProtocol, e.hostname = e.host, s._reconnectCount++), Vu('calling streambuilder for', e.protocol), r[e.protocol](s, e)
    }
    let i = new gI.default(n, e)
    return i.on('error', () => {}), i
  }
  function wI(t, e, r = true) {
    return new Promise((n, i) => {
      let s = fy(t, e); let o = {
        connect: (c) => {
          u(), n(s)
        },
        end: () => {
          u(), n(s)
        },
        error: (c) => {
          u(), s.end(), i(c)
        },
      }
      r === false && (o.close = () => {
        o.error(new Error('Couldn\'t connect to server'))
      })
      function u() {
        Object.keys(o).forEach((c) => {
          s.off(c, o[c])
        })
      }
      Object.keys(o).forEach((c) => {
        s.on(c, o[c])
      })
    })
  }
  rn.default = fy
})
let Gu = H((be) => {
  x()
  T()
  P()
  let hy = be && be.__createBinding || (Object.create
    ? function (t, e, r, n) {
      n === undefined && (n = r)
      let i = Object.getOwnPropertyDescriptor(e, r);
      (!i || ('get' in i
        ? !e.__esModule
        : i.writable || i.configurable)) && (i = {
        enumerable: true,
        get() {
          return e[r]
        },
      }), Object.defineProperty(t, n, i)
    }
    : function (t, e, r, n) {
      n === undefined && (n = r), t[n] = e[r]
    }); let vI = be && be.__setModuleDefault || (Object.create
    ? function (t, e) {
      Object.defineProperty(t, 'default', { enumerable: true, value: e })
    }
    : function (t, e) {
      t.default = e
    }); let SI = be && be.__importStar || (function () {
    let t = function (e) {
      return t = Object.getOwnPropertyNames || function (r) {
        let n = []
        for (let i in r)
          Object.hasOwn(r, i) && (n[n.length] = i)
        return n
      }, t(e)
    }
    return function (e) {
      if (e && e.__esModule)
        return e
      let r = {}
      if (e != null) {
        for (let n = t(e), i = 0; i < n.length; i++)
          n[i] !== 'default' && hy(r, e, n[i])
      }
      return vI(r, e), r
    }
  }()); let zu = be && be.__exportStar || function (t, e) {
    for (let r in t)
      r !== 'default' && !Object.hasOwn(e, r) && hy(e, t, r)
  }; let ri = be && be.__importDefault || function (t) {
    return t && t.__esModule
      ? t
      : { default: t }
  }
  Object.defineProperty(be, '__esModule', { value: true })
  be.ReasonCodes = be.KeepaliveManager = be.UniqueMessageIdProvider = be.DefaultMessageIdProvider = be.Store = be.MqttClient = be.connectAsync = be.connect = be.Client = undefined
  let py = ri(co())
  be.MqttClient = py.default
  let EI = ri(ma())
  be.DefaultMessageIdProvider = EI.default
  let AI = ri(sg())
  be.UniqueMessageIdProvider = AI.default
  let II = ri(ra())
  be.Store = II.default
  let gy = SI(dy())
  be.connect = gy.default
  Object.defineProperty(be, 'connectAsync', {
    enumerable: true,
    get() {
      return gy.connectAsync
    },
  })
  let xI = ri(Ma())
  be.KeepaliveManager = xI.default
  be.Client = py.default
  zu(co(), be)
  zu(Tt(), be)
  zu(Zs(), be)
  let PI = Pn()
  Object.defineProperty(be, 'ReasonCodes', {
    enumerable: true,
    get() {
      return PI.ReasonCodes
    },
  })
})
let by = H((tt) => {
  x()
  T()
  P()
  let yy = tt && tt.__createBinding || (Object.create
    ? function (t, e, r, n) {
      n === undefined && (n = r)
      let i = Object.getOwnPropertyDescriptor(e, r);
      (!i || ('get' in i
        ? !e.__esModule
        : i.writable || i.configurable)) && (i = {
        enumerable: true,
        get() {
          return e[r]
        },
      }), Object.defineProperty(t, n, i)
    }
    : function (t, e, r, n) {
      n === undefined && (n = r), t[n] = e[r]
    }); let TI = tt && tt.__setModuleDefault || (Object.create
    ? function (t, e) {
      Object.defineProperty(t, 'default', { enumerable: true, value: e })
    }
    : function (t, e) {
      t.default = e
    }); let OI = tt && tt.__importStar || (function () {
    let t = function (e) {
      return t = Object.getOwnPropertyNames || function (r) {
        let n = []
        for (let i in r)
          Object.hasOwn(r, i) && (n[n.length] = i)
        return n
      }, t(e)
    }
    return function (e) {
      if (e && e.__esModule)
        return e
      let r = {}
      if (e != null) {
        for (let n = t(e), i = 0; i < n.length; i++)
          n[i] !== 'default' && yy(r, e, n[i])
      }
      return TI(r, e), r
    }
  }()); let RI = tt && tt.__exportStar || function (t, e) {
    for (let r in t)
      r !== 'default' && !Object.hasOwn(e, r) && yy(e, t, r)
  }
  Object.defineProperty(tt, '__esModule', { value: true })
  let kI = OI(Gu())
  tt.default = kI
  RI(Gu(), tt)
})
x()
T()
P()
let my = by()
let C$ = my
/*! Bundled license information:

@jspm/core/nodelibs/browser/chunk-DtuTasat.js:
  (*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> *)

safe-buffer/index.js:
  (*! safe-buffer. MIT License. Feross Aboukhadijeh <https://feross.org/opensource> *)

@babel/runtime/helpers/regenerator.js:
  (*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE *)
*/

// node_modules/@trystero-p2p/core/dist/primitives.mjs
let encoder = /* @__PURE__ */ new TextEncoder()
let decoder = /* @__PURE__ */ new TextDecoder()
let libName = 'Trystero'
let libId = 'trystero'
let domainTag = (name2, version) => `${libId}:${name2}:v${version}`
let socketInitialFailureSymbol = /* @__PURE__ */ Symbol.for(`${libId}.socketInitialFailure`)
let pluginSlotSymbol = /* @__PURE__ */ Symbol.for(`${libId}.slot`)
let mkErr = msg => /* @__PURE__ */ new Error(`${libName}: ${msg}`)
let unreachable = (x2) => {
  throw mkErr(x2)
}
let toJson = JSON.stringify
let fromJson = (s) => {
  try {
    return JSON.parse(s)
  }
  catch {
    throw mkErr(`failed to parse JSON (${s.length} bytes)`)
  }
}
let encodeBytes = txt => encoder.encode(txt)
let encodeBytesInto = (txt, dest) => encoder.encodeInto(txt, dest)
let utf8ByteLength = (txt) => {
  let bytes = 0
  for (let i = 0; i < txt.length; i++) {
    const code = txt.charCodeAt(i)
    if (code < 128) {
      bytes += 1
    }
    else if (code < 2048) {
      bytes += 2
    }
    else if (code >= 55296 && code <= 56319 && i + 1 < txt.length && (txt.charCodeAt(i + 1) & 64512) === 56320) {
      bytes += 4
      i++
    }
    else {
      bytes += 3
    }
  }
  return bytes
}
let decodeBytes = buf => decoder.decode(buf)
let b64UrlEncodeOpts = {
  alphabet: 'base64url',
  omitPadding: true,
}
let b64UrlDecodeOpts = { alphabet: 'base64url' }
let nativeToBase64 = Uint8Array.prototype.toBase64
let nativeFromBase64 = Uint8Array.fromBase64
let toBase64Url = typeof nativeToBase64 === 'function'
  ? bytes => nativeToBase64.call(bytes, b64UrlEncodeOpts)
  : (bytes) => {
      let bin = ''
      for (let i = 0; i < bytes.byteLength; i++)
        bin += String.fromCharCode(bytes[i])
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
    }
let fromBase64Url = typeof nativeFromBase64 === 'function'
  ? b64url => nativeFromBase64(b64url, b64UrlDecodeOpts)
  : (b64url) => {
      const padded = b64url.replace(/-/g, '+').replace(/_/g, '/')
      const bin = atob(padded + '='.repeat((4 - padded.length % 4) % 4))
      const out = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++)
        out[i] = bin.charCodeAt(i)
      return out
    }
let base62Alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
let base64UrlRe = /^[\w-]+$/
let bytesToBigInt = (bytes) => {
  let res = 0n
  for (const b of bytes)
    res = res << 8n | BigInt(b)
  return res
}
let bytesMatch = (a, b) => {
  if (a.byteLength !== b.byteLength)
    return false
  for (let i = 0; i < a.byteLength; i++) {
    if (a[i] !== b[i])
      return false
  }
  return true
}
let hash32 = (str) => {
  const bytes = encodeBytes(str)
  let h = 2166136261
  for (let i = 0; i < bytes.byteLength; i++)
    h = Math.imul(h ^ bytes[i], 16777619)
  h ^= h >>> 16
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  h = Math.imul(h, 3266489909)
  return (h ^ h >>> 16) >>> 0
}
let createBoundedCache = (maxSize = 4096) => {
  const map = /* @__PURE__ */ new Map()
  return {
    get size() {
      return map.size
    },
    get: (key) => {
      if (!map.has(key))
        return
      const value = map.get(key)
      map.delete(key)
      map.set(key, value)
      return value
    },
    has: key => map.has(key),
    set: (key, value) => {
      if (map.has(key)) {
        map.delete(key)
      }
      else if (map.size >= maxSize) {
        const oldest = map.keys().next().value
        if (oldest !== undefined)
          map.delete(oldest)
      }
      map.set(key, value)
    },
    delete: key => map.delete(key),
    clear: () => map.clear(),
    keys: () => [
      ...map.keys(),
    ],
    entries: () => [
      ...map.entries(),
    ],
  }
}

// node_modules/@trystero-p2p/core/dist/emitter.mjs
let noOp = () => {}
let logHandlerErr = (kind, err) => console.error(`${libName} ${kind} error:`, err)
let createEventEmitter = (kind, onActiveChange) => {
  const subs = /* @__PURE__ */ new Set()
  let clearEpoch = 0
  const invoke = (handler, args) => {
    try {
      const res = handler(...args)
      if (res && typeof res.then === 'function')
        Promise.resolve(res).catch(err => logHandlerErr(kind, err))
    }
    catch (err) {
      logHandlerErr(kind, err)
    }
  }
  return [
    (handler, options, getReplayItems) => {
      if (typeof handler !== 'function') {
        throw mkErr(`${kind.endsWith('handler')
          ? kind
          : `${kind} handler`} must be a function`)
      }
      const signal = options?.signal
      if (signal?.aborted)
        return noOp
      const once = Boolean(options?.once)
      const abortCleanup = signal
        ? new AbortController()
        : null
      let state
      const unsub = () => {
        switch (state.phase) {
          case 'closed':
            return
          case 'replaying': {
            const cleanup = state.abortCleanup
            state = { phase: 'closed' }
            cleanup?.abort()
            return
          }
          case 'live': {
            const { entry: liveEntry, abortCleanup: cleanup } = state
            state = { phase: 'closed' }
            cleanup?.abort()
            if (subs.delete(liveEntry) && subs.size === 0)
              onActiveChange?.(false)
            return
          }
          default:
            unreachable(state)
        }
      }
      const entry = [
        (...args) => {
          if (state.phase !== 'live')
            return
          if (once)
            unsub()
          invoke(handler, args)
        },
        unsub,
      ]
      const activateAfterReplay = () => {
        switch (state.phase) {
          case 'replaying': {
            if (state.epoch !== clearEpoch) {
              unsub()
              return
            }
            const wasEmpty = subs.size === 0
            state = {
              phase: 'live',
              entry,
              abortCleanup: state.abortCleanup,
            }
            subs.add(entry)
            if (wasEmpty)
              onActiveChange?.(true)
            return
          }
          case 'live':
          case 'closed':
            return
          default:
            unreachable(state)
        }
      }
      state = {
        phase: 'replaying',
        epoch: clearEpoch,
        abortCleanup,
      }
      if (abortCleanup && signal) {
        signal.addEventListener('abort', unsub, {
          once: true,
          signal: abortCleanup.signal,
        })
      }
      if (options?.replay && getReplayItems) {
        const currentPhase = () => state
        for (const item of getReplayItems()) {
          const cur = currentPhase()
          if (cur.phase !== 'replaying' || cur.epoch !== clearEpoch) {
            unsub()
            break
          }
          if (once)
            unsub()
          invoke(handler, item)
        }
      }
      activateAfterReplay()
      return unsub
    },
    (...args) => {
      for (const sub of Array.from(subs))
        sub[0](...args)
    },
    () => {
      clearEpoch++
      for (const sub of Array.from(subs))
        sub[1]()
    },
    () => subs.size > 0,
  ]
}
let initSingleHandler = (name2, onChange) => {
  let current = null
  return [
    (handler, options) => {
      if (typeof handler !== 'function')
        throw mkErr(`${name2} handler must be a function`)
      const signal = options?.signal
      if (signal?.aborted)
        return noOp
      if (current)
        throw mkErr(`${name2} handler already registered; unsubscribe first`)
      const once = Boolean(options?.once)
      const abortCleanup = signal
        ? new AbortController()
        : null
      let active = true
      const unsub = () => {
        if (!active)
          return
        active = false
        abortCleanup?.abort()
        if (current?.[1] === unsub) {
          current = null
          onChange?.(null)
        }
      }
      const call = (...args) => {
        if (!active)
          return
        if (once)
          unsub()
        return handler(...args)
      }
      current = [call, unsub]
      if (abortCleanup && signal) {
        signal.addEventListener('abort', unsub, {
          once: true,
          signal: abortCleanup.signal,
        })
      }
      onChange?.(call)
      return unsub
    },
    () => current?.[0] ?? null,
    () => current?.[1](),
  ]
}

// node_modules/@trystero-p2p/core/dist/utils.mjs
let lockMethods = (target, methodNames) => {
  for (const name2 of methodNames) {
    const fn = target[name2]
    Object.defineProperty(target, name2, {
      get: () => fn,
      set: () => {
        throw new TypeError(`${libName}: ${name2} is a method; call ${name2}(handler), which returns an unsubscribe function`)
      },
      enumerable: true,
      configurable: true,
    })
  }
  return target
}
let authMetaKey = `__${libId}Auth`
let cmpStr = (a, b) => a < b
  ? -1
  : a > b
    ? 1
    : 0
let warn = msg => console.warn(`${libName}: ${msg}`)
let warnNoPeer = id => warn(`no peer with id ${id} found`)
let warnEphemeralAdmin = () => warn('roles({selfAsAdmin: true}) with an ephemeral identity orphans the room on close; use identity: \'local\' or an imported UserIdentity')
let logErr = (kind, err) => console.error(`${libName} ${kind} error:`, err)
let logActionHandlerErr = err => logErr('action handler', err)
let peerDisconnectedMsg = 'peer disconnected'
let peerDisconnectedErr = /* @__PURE__ */ mkErr(peerDisconnectedMsg)
let peerBannedMsg = 'peer banned'
let peerBannedErr = /* @__PURE__ */ mkErr(peerBannedMsg)
let mkBannedErr = (reason, peerId) => ({
  code: 'banned',
  message: reason
    ? `${peerBannedMsg}: ${reason}`
    : peerBannedMsg,
  ...reason !== undefined
    ? { reason }
    : {},
  ...peerId
    ? { peerId }
    : {},
})
let peerLeftRoomErr = /* @__PURE__ */ mkErr('peer left room')
let roomLeftErr = /* @__PURE__ */ mkErr('room left')
let roomFullMsg = 'room full'
let roomFullErr = /* @__PURE__ */ mkErr(roomFullMsg)
let operationAbortedMsg = 'operation aborted'
let insufficientAuthPrefix = 'insufficient authority'
let invalidP256KeyErr = /* @__PURE__ */ mkErr('invalid ECDSA P-256 public key')
let posSafeIntErr = name2 => mkErr(`${name2} must be a positive safe integer`)
let requiresRolesErr = feature => mkErr(`${feature} requires roles() in joinRoom config`)
let selfCertRoomRolesErr = /* @__PURE__ */ requiresRolesErr('self-certifying room ID')
let actionRedefinedErr = type => mkErr(`action type "${type}" cannot be redefined`)
let invalidActionMsg = what => `invalid action ${what}`
let noActivePeerMsg = id => `no active peer with id ${id}`
let requiredErr = field => mkErr(`${field} is required`)
let { floor } = Math
let alloc = (n, f) => new Array(n).fill(undefined).map(f)
let base62UnbiasedLimit = 248
let genId = (n) => {
  if (n <= 0)
    return ''
  const buf = new Uint8Array(Math.ceil(n * 1.15) + 4)
  let out = ''
  while (out.length < n) {
    crypto.getRandomValues(buf)
    for (let i = 0; i < buf.byteLength && out.length < n; i++) {
      const b = buf[i]
      if (b < base62UnbiasedLimit)
        out += base62Alphabet[b % 62]
    }
  }
  return out
}
let all = /* @__PURE__ */ Promise.all.bind(Promise)
let isBrowser = typeof window !== 'undefined'
let entries = Object.entries
let fromEntries = Object.fromEntries
let keys = Object.keys
let values = Object.values
let noOp2 = () => {}
let candidateType = 'candidate'
let resetTimer = (timer) => {
  if (timer !== null && timer !== undefined)
    clearTimeout(timer)
  return null
}
let unrefTimer = (t) => {
  t?.unref?.()
}
let toErrorMessage = (reason, fallback) => {
  if (reason instanceof Error && reason.message)
    return reason.message
  if (typeof reason === 'string' && reason)
    return reason
  return toJson(reason ?? fallback)
}
let toError = (reason, fallback) => reason instanceof Error
  ? reason
  : mkErr(toErrorMessage(reason, fallback))
let topicPath = (...parts) => toJson(parts)
let shuffle = (xs, seed) => {
  const a = [...xs]
  let state = (Math.trunc(seed) || 1) >>> 0
  const rand = () => {
    state = state + 1831565813 >>> 0
    let t = Math.imul(state ^ state >>> 15, 1 | state)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  let i = a.length
  while (i) {
    const j = floor(rand() * i--)
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}
let strToNum = (str, limit = Number.MAX_SAFE_INTEGER) => hash32(str) % limit
let protocolViolations = /* @__PURE__ */ new WeakSet()
let markProtocolViolation = (err) => {
  protocolViolations.add(err)
  return err
}
let mkViolationErr = msg => markProtocolViolation(mkErr(msg))
let userIdRegex = /* @__PURE__ */ new RegExp(`^[0-9A-Za-z]{${22}}$`)
let selfCertifyingRoomRegex = /* @__PURE__ */ new RegExp(`^(.+)~([0-9A-Za-z]{${22}})$`)
let splitSelfCertRoom = (roomId) => {
  const match = selfCertifyingRoomRegex.exec(roomId)
  return match?.[1] && match[2]
    ? [match[1], match[2]]
    : [roomId, null]
}
let formatSelfCertifyingRoomId = (base, userId) => `${splitSelfCertRoom(base)[0]}~${userId}`
let toPayloadSource = (data) => {
  if (typeof Blob !== 'undefined' && data instanceof Blob)
    return [2, data]
  if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
    return [
      2,
      data instanceof ArrayBuffer
        ? new Uint8Array(data)
        : new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
    ]
  }
  const isText = typeof data === 'string'
  return [
    isText ? 0 : 1,
    encodeBytes(isText
      ? data
      : toJson(data)),
  ]
}
let hasIceUrl = (servers, pattern) => servers.some(({ urls }) => [urls].flat().some(url => pattern.test(url)))
let isObj = v => Boolean(v && typeof v === 'object' && !Array.isArray(v))
let isStr = v => typeof v === 'string' && v.length > 0
let isPosSafeInt = n => typeof n === 'number' && Number.isSafeInteger(n) && n > 0
let isValidSig = s => typeof s === 'string' && s.length >= 64 && s.length <= 128
let validateRoleCertificateShape = c => isObj(c) && c.v === 1 && isStr(c.certId) && isStr(c.issuerPubKey) && isStr(c.subUserId) && isStr(c.appId) && isStr(c.roomId) && Array.isArray(c.roles) && c.roles.length > 0 && c.roles.every(isStr) && isPosSafeInt(c.seq) && isPosSafeInt(c.iat) && isValidSig(c.sig)
let createWindowCounter = (maxEntries, limit, windowMs = 30000) => {
  const map = createBoundedCache(maxEntries)
  return [
    (id) => {
      const now = Date.now()
      let cur = map.get(id)
      if (!cur || now - cur[1] > windowMs) {
        cur = [0, now]
        map.set(id, cur)
      }
      return ++cur[0] >= limit
    },
    (id) => {
      map.delete(id)
    },
    (id) => {
      const cur = map.get(id)
      return Boolean(cur && Date.now() - cur[1] <= windowMs && cur[0] >= limit)
    },
  ]
}

// node_modules/@trystero-p2p/core/dist/anti-entropy.mjs
let defaultFanout = 2
let defaultPullTimeoutMs = 1500
let defaultPeriodicIntervalMs = 15000
let defaultMaxPages = 32
let timeoutCooldownMs = 1e4
let isValidSyncCursor = c => c === undefined || typeof c === 'string' && c.length <= 512
let hashWithSeed = (value, seed) => {
  let h = (2166136261 ^ seed) >>> 0
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h
}
let occupiesFanoutSlot = state => state.phase === 'in-flight' || state.phase === 'completed'
let createAntiEntropySync = ({ fanout = defaultFanout, pullTimeoutMs = defaultPullTimeoutMs, periodicIntervalMs = defaultPeriodicIntervalMs, maxPages = defaultMaxPages, canSync = () => true, getDirectPeers, isPeerSendable, sendPull }) => {
  const seed = crypto.getRandomValues(/* @__PURE__ */ new Uint32Array(1))[0]
  const peerStates = /* @__PURE__ */ new Map()
  let schedulerPhase = 'active'
  let periodicCursor = 0
  const countCompleted = () => {
    let count = 0
    for (const state of peerStates.values()) {
      if (state.phase === 'completed')
        count++
    }
    return count
  }
  const countActiveOrCompleted = () => {
    let count = 0
    for (const state of peerStates.values()) {
      if (occupiesFanoutSlot(state))
        count++
    }
    return count
  }
  const hasInFlight = () => {
    for (const state of peerStates.values()) {
      if (state.phase === 'in-flight')
        return true
    }
    return false
  }
  const clearPeerState = (peerId) => {
    const cur = peerStates.get(peerId)
    if (!cur)
      return
    switch (cur.phase) {
      case 'in-flight':
        resetTimer(cur.timer)
        peerStates.delete(peerId)
        return
      case 'completed':
      case 'cooldown':
        peerStates.delete(peerId)
        return
      default:
        unreachable(cur)
    }
  }
  const isCoolingDown = (peerId, now) => {
    const cur = peerStates.get(peerId)
    if (cur?.phase !== 'cooldown')
      return false
    if (now >= cur.until) {
      peerStates.delete(peerId)
      return false
    }
    return true
  }
  const selectRankedPeers = (skipCooldown = true) => {
    const now = Date.now()
    return getDirectPeers().filter(id => isPeerSendable(id) && (!skipCooldown || !isCoolingDown(id, now))).map(id => [
      id,
      hashWithSeed(id, seed),
    ]).sort((a, b) => a[1] - b[1] || cmpStr(a[0], b[0])).map(([id]) => id)
  }
  const transitionFailedPull = (peerId, pullId) => {
    const cur = peerStates.get(peerId)
    if (schedulerPhase === 'closed' || cur?.phase !== 'in-flight' || cur.pullId !== pullId)
      return
    resetTimer(cur.timer)
    if (isPeerSendable(peerId)) {
      peerStates.set(peerId, {
        phase: 'cooldown',
        until: Date.now() + timeoutCooldownMs,
      })
    }
    else {
      peerStates.delete(peerId)
    }
    if (countCompleted() < fanout)
      fillFanout()
  }
  const makePullTimer = (peerId, pullId) => {
    const timer = setTimeout(transitionFailedPull, pullTimeoutMs, peerId, pullId)
    unrefTimer(timer)
    return timer
  }
  const startPull = (peerId, cursor, pages = 0, preserveStaleDigest = false) => {
    if (schedulerPhase === 'closed' || !canSync() || pages >= maxPages || !isPeerSendable(peerId)) {
      clearPeerState(peerId)
      return false
    }
    const prev = peerStates.get(peerId)
    if (prev?.phase === 'in-flight')
      resetTimer(prev.timer)
    const pullId = Symbol()
    const timer = makePullTimer(peerId, pullId)
    peerStates.set(peerId, {
      phase: 'in-flight',
      pullId,
      timer,
      pages: pages + 1,
      staleDigest: preserveStaleDigest,
    })
    Promise.resolve().then(() => sendPull(peerId, cursor)).catch(() => transitionFailedPull(peerId, pullId))
    return true
  }
  const fillFanout = () => {
    if (schedulerPhase === 'closed' || !canSync())
      return
    let activeOrCompleted = countActiveOrCompleted()
    for (const candidate of selectRankedPeers()) {
      if (activeOrCompleted >= fanout)
        break
      if (!peerStates.has(candidate) && startPull(candidate))
        activeOrCompleted++
    }
  }
  const pullPeer = (peerId, force = false) => {
    if (schedulerPhase === 'closed' || !canSync())
      return
    const cur = peerStates.get(peerId)
    if (!cur) {
      startPull(peerId)
      return
    }
    switch (cur.phase) {
      case 'in-flight':
        if (force && !cur.staleDigest) {
          peerStates.set(peerId, {
            ...cur,
            staleDigest: true,
          })
        }
        return
      case 'completed':
        if (force)
          startPull(peerId)
        return
      case 'cooldown':
        startPull(peerId)
        return
      default:
        unreachable(cur)
    }
  }
  const onSyncPage = (fromPeerId, nextCursor) => {
    const cur = peerStates.get(fromPeerId)
    if (schedulerPhase === 'closed' || cur?.phase !== 'in-flight')
      return
    if (nextCursor && cur.pages < maxPages) {
      startPull(fromPeerId, nextCursor, cur.pages, cur.staleDigest)
      return
    }
    resetTimer(cur.timer)
    if (cur.staleDigest) {
      peerStates.delete(fromPeerId)
      startPull(fromPeerId)
      return
    }
    peerStates.set(fromPeerId, { phase: 'completed' })
  }
  const onPeerJoined = (peerId, forcePull = false) => {
    if (schedulerPhase === 'closed')
      return
    const cur = peerStates.get(peerId)
    if (cur?.phase === 'in-flight') {
      if (!cur.staleDigest) {
        peerStates.set(peerId, {
          ...cur,
          staleDigest: true,
        })
      }
    }
    else {
      peerStates.delete(peerId)
    }
    if (forcePull)
      pullPeer(peerId, true)
    fillFanout()
  }
  const onPeerDisconnected = (peerId) => {
    clearPeerState(peerId)
    if (schedulerPhase !== 'closed' && countCompleted() < fanout)
      fillFanout()
  }
  const scheduleRepull = () => {
    if (schedulerPhase !== 'active' || getDirectPeers().length === 0)
      return
    schedulerPhase = 'repull-queued'
    queueMicrotask(() => {
      if (schedulerPhase !== 'repull-queued')
        return
      schedulerPhase = 'active'
      if (!canSync())
        return
      for (const [pid, state] of peerStates) {
        switch (state.phase) {
          case 'completed':
            peerStates.delete(pid)
            break
          case 'in-flight':
            if (!state.staleDigest) {
              peerStates.set(pid, {
                ...state,
                staleDigest: true,
              })
            }
            break
          case 'cooldown':
            break
          default:
            unreachable(state)
        }
      }
      fillFanout()
    })
  }
  const periodicTimer = periodicIntervalMs > 0
    ? setInterval(() => {
        if (schedulerPhase === 'closed' || !canSync() || hasInFlight())
          return
        let ranked = selectRankedPeers()
        if (ranked.length === 0)
          ranked = selectRankedPeers(false)
        if (ranked.length === 0)
          return
        const pick = ranked[periodicCursor++ % ranked.length]
        startPull(pick)
      }, periodicIntervalMs)
    : undefined
  unrefTimer(periodicTimer)
  const destroy = () => {
    schedulerPhase = 'closed'
    if (periodicTimer !== undefined)
      clearInterval(periodicTimer)
    for (const state of peerStates.values()) {
      if (state.phase === 'in-flight')
        resetTimer(state.timer)
    }
    peerStates.clear()
  }
  return {
    pullPeer,
    onSyncPage,
    onPeerJoined,
    onPeerDisconnected,
    scheduleRepull,
    isPullInFlight: peerId => peerStates.get(peerId)?.phase === 'in-flight',
    destroy,
  }
}

// node_modules/@trystero-p2p/core/dist/crypto.mjs
let ecdsaKeyAlgo = {
  name: 'ECDSA',
  namedCurve: 'P-256',
}
let ecdsaSignAlgo = {
  name: 'ECDSA',
  hash: 'SHA-256',
}
let algo = 'AES-GCM'
let gcmIvBytes = 12
let hmacAlgo = 'HMAC'
let pbkdf2Iterations = 600000
let emptyHkdfSalt = /* @__PURE__ */ new Uint8Array(32)
let roomAesInfo = /* @__PURE__ */ encodeBytes(domainTag('room-aes', 3))
let roomHmacInfo = /* @__PURE__ */ encodeBytes(domainTag('room-hmac', 3))
let topicHashCache = /* @__PURE__ */ createBoundedCache(4096)
let derivedRoomKeysCache = /* @__PURE__ */ createBoundedCache(64)
let p256N = 115792089210356248762697446949407573529996955224135760342422259061068512044369n
let p256HalfN = p256N >> 1n
let normalizeLowSP256Signature = (sig) => {
  if (sig.byteLength !== 64)
    return sig
  const s = bytesToBigInt(sig.subarray(32, 64))
  if (s <= p256HalfN)
    return sig
  const out = sig.slice()
  let lowS = p256N - s
  for (let i = 63; i >= 32; i--) {
    out[i] = Number(lowS & 255n)
    lowS >>= 8n
  }
  return out
}
let isLowSP256Signature = (sig) => {
  if (sig.byteLength !== 64)
    return false
  const r = bytesToBigInt(sig.subarray(0, 32))
  const s = bytesToBigInt(sig.subarray(32, 64))
  return r > 0n && r < p256N && s > 0n && s <= p256HalfN
}
let sha256 = async input => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof input === 'string'
  ? encodeBytes(input)
  : input))
let ecdsaSign = async (privateKey, data) => normalizeLowSP256Signature(new Uint8Array(await crypto.subtle.sign(ecdsaSignAlgo, privateKey, data)))
let ecdsaVerify = (publicKey, sig, data) => crypto.subtle.verify(ecdsaSignAlgo, publicKey, sig, data)
let hashTopic = async (str) => {
  const cached = topicHashCache.get(str)
  if (cached !== undefined)
    return cached
  const digest = toBase64Url(await sha256(str))
  topicHashCache.set(str, digest)
  return digest
}
let derivePasswordRoomKeys = (secret, appId, roomId) => {
  const cacheKey = toJson([
    secret,
    appId,
    roomId,
  ])
  const existing = derivedRoomKeysCache.get(cacheKey)
  if (existing)
    return existing
  const deriveP = (async () => {
    const [baseKey, salt] = await Promise.all([
      crypto.subtle.importKey('raw', encodeBytes(secret), 'PBKDF2', false, ['deriveBits']),
      sha256(toJson([
        domainTag('pbkdf2-master', 3),
        appId,
        roomId,
      ])),
    ])
    const masterBits = new Uint8Array(await crypto.subtle.deriveBits({
      name: 'PBKDF2',
      salt,
      iterations: pbkdf2Iterations,
      hash: 'SHA-256',
    }, baseKey, 256))
    try {
      const hkdfKey = await crypto.subtle.importKey('raw', masterBits, 'HKDF', false, ['deriveKey'])
      const [aesKey, hmacKey] = await Promise.all([
        crypto.subtle.deriveKey({
          name: 'HKDF',
          hash: 'SHA-256',
          salt: emptyHkdfSalt,
          info: roomAesInfo,
        }, hkdfKey, {
          name: algo,
          length: 256,
        }, false, ['encrypt', 'decrypt']),
        crypto.subtle.deriveKey({
          name: 'HKDF',
          hash: 'SHA-256',
          salt: emptyHkdfSalt,
          info: roomHmacInfo,
        }, hkdfKey, {
          name: hmacAlgo,
          hash: 'SHA-256',
          length: 256,
        }, false, ['sign', 'verify']),
      ])
      return {
        aesKey,
        hmacKey,
      }
    }
    finally {
      masterBits.fill(0)
    }
  })()
  deriveP.catch(() => {
    derivedRoomKeysCache.delete(cacheKey)
  })
  derivedRoomKeysCache.set(cacheKey, deriveP)
  return deriveP
}
let genKey = async (secret, appId, roomId) => {
  if (!secret) {
    const aesRaw = await sha256(toJson([
      domainTag('room-aes', 3),
      appId,
      roomId,
    ]))
    return crypto.subtle.importKey('raw', aesRaw, { name: algo }, false, ['encrypt', 'decrypt'])
  }
  return (await derivePasswordRoomKeys(secret, appId, roomId)).aesKey
}
let gcmParams = (iv, aad) => aad === undefined
  ? {
      name: algo,
      iv,
    }
  : {
      name: algo,
      iv,
      additionalData: encodeBytes(aad),
    }
let encrypt = async (keyP, plaintext, aad) => {
  const iv = crypto.getRandomValues(new Uint8Array(gcmIvBytes))
  const ct = new Uint8Array(await crypto.subtle.encrypt(gcmParams(iv, aad), await keyP, encodeBytes(plaintext)))
  const packed = new Uint8Array(gcmIvBytes + ct.byteLength)
  packed.set(iv, 0)
  packed.set(ct, gcmIvBytes)
  return toBase64Url(packed)
}
let decrypt = async (keyP, raw, aad) => {
  if (typeof raw !== 'string' || !base64UrlRe.test(raw))
    throw mkErr('invalid ciphertext')
  const packed = fromBase64Url(raw)
  if (packed.byteLength < 28 || toBase64Url(packed) !== raw)
    throw mkErr('invalid ciphertext')
  return decodeBytes(await crypto.subtle.decrypt(gcmParams(packed.subarray(0, gcmIvBytes), aad), await keyP, packed.subarray(gcmIvBytes)))
}

// node_modules/@trystero-p2p/core/dist/identity-idb.mjs
let lockPrefix = `${libId}:user_identity:v1:`
let idbDbName = `${libId}_identity_v1`
let idbStoreName = 'identities'
let idbErr = op2 => mkErr(`IndexedDB ${op2} failed`)
let idbProbeBytes = /* @__PURE__ */ encodeBytes(domainTag('idb-key-probe', 1))
let buildUserIdentityFromIdbRecord = rec => ({
  userId: rec.userId,
  signPubJwk: rec.signPubJwk,
  sign: payload => ecdsaSign(rec.privateKey, payload),
})
let openIdentityDb = () => new Promise((resolve, reject) => {
  const req = indexedDB.open(idbDbName, 1)
  req.onupgradeneeded = () => {
    const db = req.result
    if (!db.objectStoreNames.contains(idbStoreName))
      db.createObjectStore(idbStoreName)
  }
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error ?? idbErr('open'))
})
let idbGetRecord = (db, appId) => new Promise((resolve, reject) => {
  const req = db.transaction(idbStoreName, 'readonly').objectStore(idbStoreName).get(appId)
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error ?? idbErr('get'))
})
let idbWriteTx = (db, run, op2) => new Promise((resolve, reject) => {
  const tx = db.transaction(idbStoreName, 'readwrite')
  let state
  const stageResult = (value) => {
    switch (state.phase) {
      case 'pending':
      case 'staged':
        state = {
          phase: 'staged',
          value,
        }
        return
      case 'done':
        return
      default:
        unreachable(state)
    }
  }
  const fail = (err) => {
    switch (state.phase) {
      case 'pending':
      case 'staged':
        state = { phase: 'done' }
        reject(err instanceof Error
          ? err
          : tx.error ?? idbErr(op2))
        return
      case 'done':
        return
      default:
        unreachable(state)
    }
  }
  state = { phase: 'pending' }
  tx.oncomplete = () => {
    switch (state.phase) {
      case 'staged': {
        const { value } = state
        state = { phase: 'done' }
        resolve(value)
        return
      }
      case 'pending':
        state = { phase: 'done' }
        reject(idbErr(op2))
        return
      case 'done':
        return
      default:
        unreachable(state)
    }
  }
  tx.onabort = () => fail(tx.error)
  tx.onerror = event => fail(event?.target?.error ?? tx.error)
  try {
    run(tx.objectStore(idbStoreName), stageResult)
  }
  catch (err) {
    fail(err)
  }
})
let idbPutRecord = (db, appId, candidate) => idbWriteTx(db, (store, setResult) => {
  setResult(candidate)
  store.put(candidate, appId)
}, 'put')
let checkThenAddIdbRecord = (db, idbKey, candidate) => idbWriteTx(db, (store, setResult) => {
  const getReq = store.get(idbKey)
  getReq.onsuccess = () => {
    const found = getReq.result
    if (found !== undefined) {
      setResult([found, true])
      return
    }
    setResult([candidate, false])
    store.add(candidate, idbKey)
  }
}, 'add')
let isValidStoredIdbRecord = async (rec, verifyUserIdKey, verifyWithP256) => {
  if (!rec || typeof rec !== 'object' || !rec.userId || !rec.signPubJwk || !rec.privateKey || !await verifyUserIdKey(rec.userId, rec.signPubJwk))
    return false
  try {
    return await verifyWithP256(await ecdsaSign(rec.privateKey, idbProbeBytes), idbProbeBytes, rec.signPubJwk)
  }
  catch {
    return false
  }
}
let withNavigatorLock = async (appId, fn) => {
  const lockName = `${lockPrefix}${appId}`
  const run = async () => {
    const db = await openIdentityDb()
    try {
      return await fn(db)
    }
    finally {
      db.close()
    }
  }
  const locks = typeof navigator !== 'undefined'
    ? navigator.locks
    : undefined
  return typeof locks?.request === 'function'
    ? locks.request(lockName, run)
    : run()
}
let loadOrCreateIdbIdentity = (idbKey, generateRecord, verifyUserIdKey, verifyWithP256) => withNavigatorLock(idbKey, async (db) => {
  const validateOrRepair = async rec => await isValidStoredIdbRecord(rec, verifyUserIdKey, verifyWithP256)
    ? rec
    : idbPutRecord(db, idbKey, await generateRecord())
  const existing = await idbGetRecord(db, idbKey)
  if (existing !== undefined)
    return buildUserIdentityFromIdbRecord(await validateOrRepair(existing))
  const candidate = await generateRecord()
  const [record, wasExisting] = await checkThenAddIdbRecord(db, idbKey, candidate)
  return buildUserIdentityFromIdbRecord(wasExisting
    ? await validateOrRepair(record)
    : record)
})

// node_modules/@trystero-p2p/core/dist/identity.mjs
let base62Radix = 62n
let userKeyPrefix = `${libId}_uk_`
let maxCachedSigPayloadBytes = 4096
let maxSigCacheTotalBytes = 2097152
let maxSigCacheEntries = 8192
let keyPairTestPayload = /* @__PURE__ */ encodeBytes(domainTag('identity-self-test', 1))
let userIdMismatchErr = /* @__PURE__ */ mkErr('invalid custom user identity; userId does not match signPubJwk')
let invalidCustomIdentityErr = /* @__PURE__ */ mkErr('invalid custom user identity; use "local", "none", loader, or importUserIdentity()')
let invalidCustomSignatureErr = /* @__PURE__ */ mkErr('invalid custom user identity signature; sign() must return a valid 64-byte IEEE P1363 ECDSA P-256 SHA-256 signature')
let encodeBase62 = (bytes, length) => {
  const modulus = base62Radix ** BigInt(length)
  let val = bytesToBigInt(bytes) % modulus
  let out = ''
  for (let i = 0; i < length; i++) {
    out = base62Alphabet[Number(val % base62Radix)] + out
    val /= base62Radix
  }
  return out
}
let pubJwkToUncompressedBytes = (pubKeyOrJwk) => {
  let x2
  let y
  if (typeof pubKeyOrJwk === 'string') {
    if (pubKeyOrJwk.length !== 87 || pubKeyOrJwk[43] !== '.')
      return null
    x2 = pubKeyOrJwk.slice(0, 43)
    y = pubKeyOrJwk.slice(44)
  }
  else {
    if (!pubKeyOrJwk || typeof pubKeyOrJwk !== 'object' || pubKeyOrJwk.d !== undefined || pubKeyOrJwk.kty && pubKeyOrJwk.kty !== 'EC' || pubKeyOrJwk.crv && pubKeyOrJwk.crv !== 'P-256' || typeof pubKeyOrJwk.x !== 'string' || typeof pubKeyOrJwk.y !== 'string' || !pubKeyOrJwk.x || !pubKeyOrJwk.y)
      return null
    x2 = pubKeyOrJwk.x
    y = pubKeyOrJwk.y
  }
  try {
    const xBytes = fromBase64Url(x2)
    const yBytes = fromBase64Url(y)
    if (xBytes.byteLength !== 32 || yBytes.byteLength !== 32 || toBase64Url(xBytes) !== x2 || toBase64Url(yBytes) !== y)
      return null
    const uncompressed = /* @__PURE__ */ new Uint8Array(65)
    uncompressed[0] = 4
    uncompressed.set(xBytes, 1)
    uncompressed.set(yBytes, 33)
    return uncompressed
  }
  catch {
    return null
  }
}
let makeP256Jwk = (x2 = '', y = '', crv = 'P-256', kty = 'EC') => ({
  crv,
  kty,
  x: x2,
  y,
})
let toCompactPub = (pubKeyOrJwk) => {
  if (typeof pubKeyOrJwk === 'object' && pubKeyOrJwk !== null) {
    const byRef = cleanJwkRecordCache.get(pubKeyOrJwk)
    if (byRef)
      return byRef.compactPub
  }
  if (!pubJwkToUncompressedBytes(pubKeyOrJwk))
    return null
  return typeof pubKeyOrJwk === 'string'
    ? pubKeyOrJwk
    : `${pubKeyOrJwk.x}.${pubKeyOrJwk.y}`
}
let jwkToCompactPub = (pubKeyOrJwk) => {
  const compact = toCompactPub(pubKeyOrJwk)
  if (!compact)
    throw invalidP256KeyErr
  return compact
}
let compactPubToJwk = pub => typeof pub === 'string' && pubJwkToUncompressedBytes(pub)
  ? makeP256Jwk(pub.slice(0, 43), pub.slice(44))
  : null
let resolvedPubKeyCache = /* @__PURE__ */ createBoundedCache()
var cleanJwkRecordCache = /* @__PURE__ */ new WeakMap()
let pendingPubKeyCache = /* @__PURE__ */ new Map()
let getCachedPubKeyRecord = (pubKeyOrJwk) => {
  if (typeof pubKeyOrJwk === 'object' && pubKeyOrJwk !== null) {
    const byRef = cleanJwkRecordCache.get(pubKeyOrJwk)
    if (byRef)
      return byRef
  }
  const compactPub = toCompactPub(pubKeyOrJwk)
  return compactPub
    ? resolvedPubKeyCache.get(compactPub)
    : undefined
}
let getVerifiedPubKeyRecord = (pubKeyOrJwk, preimportedVerifyKey) => {
  if (typeof pubKeyOrJwk === 'object' && pubKeyOrJwk !== null) {
    const byRef = cleanJwkRecordCache.get(pubKeyOrJwk)
    if (byRef)
      return Promise.resolve(byRef)
  }
  const uncompressed = pubJwkToUncompressedBytes(pubKeyOrJwk)
  if (!uncompressed)
    return Promise.resolve(null)
  const x2 = typeof pubKeyOrJwk === 'string'
    ? pubKeyOrJwk.slice(0, 43)
    : pubKeyOrJwk.x
  const y = typeof pubKeyOrJwk === 'string'
    ? pubKeyOrJwk.slice(44)
    : pubKeyOrJwk.y
  const compactPub = `${x2}.${y}`
  const existing = resolvedPubKeyCache.get(compactPub)
  if (existing)
    return Promise.resolve(existing)
  const inflight = pendingPubKeyCache.get(compactPub)
  if (inflight)
    return inflight
  const p = (async () => {
    try {
      const [verifyKey, peerDigest, userDigest] = await Promise.all([
        preimportedVerifyKey
          ? Promise.resolve(preimportedVerifyKey)
          : crypto.subtle.importKey('raw', uncompressed, ecdsaKeyAlgo, false, ['verify']),
        sha256(`${domainTag('pid', 1)}:${compactPub}`),
        sha256(`${domainTag('uid', 1)}:${compactPub}`),
      ])
      const cleanJwk = Object.freeze(makeP256Jwk(x2, y))
      const record = {
        compactPub,
        cleanJwk,
        verifyKey,
        peerId: encodeBase62(peerDigest, 20),
        userId: encodeBase62(userDigest, 22),
      }
      cleanJwkRecordCache.set(cleanJwk, record)
      resolvedPubKeyCache.set(compactPub, record)
      return record
    }
    catch {
      return null
    }
    finally {
      pendingPubKeyCache.delete(compactPub)
    }
  })()
  pendingPubKeyCache.set(compactPub, p)
  return p
}
let isValidUserId = id => typeof id === 'string' && userIdRegex.test(id)
let createByteBoundedPayloadCache = () => {
  const map = /* @__PURE__ */ new Map()
  let totalBytes = 0
  return {
    get: (key) => {
      const val = map.get(key)
      if (val !== undefined) {
        map.delete(key)
        map.set(key, val)
      }
      return val
    },
    set: (key, val) => {
      const prev = map.get(key)
      if (prev !== undefined) {
        totalBytes -= prev.byteLength
        map.delete(key)
      }
      while (map.size >= maxSigCacheEntries || map.size > 0 && totalBytes + val.byteLength > maxSigCacheTotalBytes) {
        const oldestKey = map.keys().next().value
        if (oldestKey === undefined)
          break
        const oldestVal = map.get(oldestKey)
        if (oldestVal)
          totalBytes -= oldestVal.byteLength
        map.delete(oldestKey)
      }
      map.set(key, val)
      totalBytes += val.byteLength
    },
  }
}
let verifiedSigPayloads = /* @__PURE__ */ createByteBoundedPayloadCache()
let inFlightSigVerifies = /* @__PURE__ */ new Map()
let verifyWithP256 = (sigBytes, payload, pubKeyOrJwk) => {
  if (!sigBytes || sigBytes.byteLength !== 64)
    return false
  const cachedRec = getCachedPubKeyRecord(pubKeyOrJwk)
  if (cachedRec && payload.byteLength <= maxCachedSigPayloadBytes) {
    const cached = verifiedSigPayloads.get(`${cachedRec.compactPub}:${toBase64Url(sigBytes)}`)
    if (cached)
      return bytesMatch(cached, payload)
  }
  return verifyWithP256Async(sigBytes, payload, pubKeyOrJwk, cachedRec)
}
var verifyWithP256Async = async (sigBytes, payload, pubKeyOrJwk, cachedRec) => {
  const rec = cachedRec ?? await getVerifiedPubKeyRecord(pubKeyOrJwk)
  if (!rec)
    return false
  if (payload.byteLength > maxCachedSigPayloadBytes) {
    if (!isLowSP256Signature(sigBytes))
      return false
    try {
      return await ecdsaVerify(rec.verifyKey, sigBytes, payload)
    }
    catch {
      return false
    }
  }
  const cacheKey = `${rec.compactPub}:${toBase64Url(sigBytes)}`
  const cached = verifiedSigPayloads.get(cacheKey)
  if (cached)
    return bytesMatch(cached, payload)
  if (!isLowSP256Signature(sigBytes))
    return false
  const inFlight = inFlightSigVerifies.get(cacheKey)
  if (inFlight && bytesMatch(inFlight[0], payload))
    return inFlight[1]
  const snapshot = payload.slice()
  const promise = ecdsaVerify(rec.verifyKey, sigBytes, snapshot).then((ok) => {
    if (ok) {
      verifiedSigPayloads.set(cacheKey, snapshot)
      if (inFlightSigVerifies.get(cacheKey)?.[1] === promise)
        inFlightSigVerifies.delete(cacheKey)
      return true
    }
    if (inFlightSigVerifies.get(cacheKey)?.[1] === promise)
      inFlightSigVerifies.delete(cacheKey)
    return false
  }, () => {
    if (inFlightSigVerifies.get(cacheKey)?.[1] === promise)
      inFlightSigVerifies.delete(cacheKey)
    return false
  })
  inFlightSigVerifies.set(cacheKey, [snapshot, promise])
  return promise
}
let verifyIdKey = (id, pubKeyOrJwk, field) => {
  const cached = getCachedPubKeyRecord(pubKeyOrJwk)
  return cached
    ? cached[field] === id
    : getVerifiedPubKeyRecord(pubKeyOrJwk).then(rec => Boolean(rec && rec[field] === id))
}
let verifyPeerIdKey = (peerId, pubKeyOrJwk) => Boolean(peerId && typeof peerId === 'string') && verifyIdKey(peerId, pubKeyOrJwk, 'peerId')
let verifyUserIdKey = (userId, pubKeyOrJwk) => isValidUserId(userId) && verifyIdKey(userId, pubKeyOrJwk, 'userId')
let generateP256KeyMaterial = async (extractable) => {
  const keyPair = await crypto.subtle.generateKey(ecdsaKeyAlgo, extractable, ['sign', 'verify'])
  const rawJwk = await crypto.subtle.exportKey('jwk', extractable ? keyPair.privateKey : keyPair.publicKey)
  const rec = await getVerifiedPubKeyRecord(makeP256Jwk(rawJwk.x, rawJwk.y), keyPair.publicKey)
  if (!rec)
    throw invalidP256KeyErr
  return [
    keyPair,
    rawJwk,
    rec,
  ]
}
let defaultAppKey = '__default__'
let maxEpochResolveRetries = 8
let normalizeAppId = appId => appId || defaultAppKey
let appControllers = /* @__PURE__ */ new Map()
let appEndpointCache = /* @__PURE__ */ createBoundedCache()
let runtimeUserIdentityBySlot = /* @__PURE__ */ createBoundedCache()
let getAppController = (appKey) => {
  let ctrl = appControllers.get(appKey)
  if (!ctrl) {
    ctrl = {
      epoch: 0,
      inFlightLoad: null,
      opTail: Promise.resolve(),
    }
    appControllers.set(appKey, ctrl)
  }
  return ctrl
}
let enqueueControllerOp = (ctrl, fn) => {
  const next = ctrl.opTail.catch(noOp2).then(fn)
  ctrl.opTail = next.catch(noOp2)
  return next
}
let nextIdentityClientSeq = 0
let createIdentityClientId = () => `c${++nextIdentityClientSeq}`
let slotForAppKey = (appKey, clientId = '', epoch = getAppController(appKey).epoch) => `${clientId}\x00${epoch}\x00${appKey}`
let createEndpointIdentity = () => generateP256KeyMaterial(false).then(([keyPair, , rec]) => ({
  peerId: rec.peerId,
  signPrivateKey: keyPair.privateKey,
  signPublicKey: keyPair.publicKey,
  signPubJwk: rec.cleanJwk,
  sign: payload => ecdsaSign(keyPair.privateKey, payload),
}))
let getDefaultEndpointIdentity = (appId, clientId) => {
  const appKey = normalizeAppId(appId)
  const slot = slotForAppKey(appKey, clientId)
  const existing = appEndpointCache.get(slot)
  if (existing)
    return existing
  const created = createEndpointIdentity()
  created.catch(() => {
    if (appEndpointCache.get(slot) === created)
      appEndpointCache.delete(slot)
  })
  appEndpointCache.set(slot, created)
  return created
}
let extractableUserKeys = /* @__PURE__ */ new WeakMap()
let trustedUserIdentities = /* @__PURE__ */ new WeakSet()
let generateNonExtractableIdbRecord = async () => {
  const [keyPair, , rec] = await generateP256KeyMaterial(false)
  return {
    userId: rec.userId,
    signPubJwk: rec.cleanJwk,
    privateKey: keyPair.privateKey,
  }
}
let createNonExtractableUserIdentity = () => generateNonExtractableIdbRecord().then((rec) => {
  const id = buildUserIdentityFromIdbRecord(rec)
  trustedUserIdentities.add(id)
  return id
})
let isUserIdentityObjectStructural = val => Boolean(val && typeof val === 'object' && typeof val.userId === 'string' && isValidUserId(val.userId) && val.signPubJwk && pubJwkToUncompressedBytes(val.signPubJwk) && typeof val.sign === 'function')
let withPersistence = (val, persistence, cleanJwk = val.signPubJwk) => {
  const isKnownTrusted = trustedUserIdentities.has(val)
  const wrapped = {
    userId: val.userId,
    signPubJwk: cleanJwk,
    sign: isKnownTrusted
      ? val.sign
      : async payload => normalizeLowSP256Signature(new Uint8Array(await val.sign(payload))),
    persistence,
  }
  const userKey = extractableUserKeys.get(val)
  if (userKey !== undefined)
    extractableUserKeys.set(wrapped, userKey)
  if (isKnownTrusted)
    trustedUserIdentities.add(wrapped)
  return wrapped
}
let coerceCustomUserIdentity = async (val) => {
  if (!isUserIdentityObjectStructural(val))
    throw invalidCustomIdentityErr
  const rec = await getVerifiedPubKeyRecord(val.signPubJwk)
  if (!rec || rec.userId !== val.userId)
    throw userIdMismatchErr
  if (!trustedUserIdentities.has(val)) {
    let rawSig
    try {
      rawSig = new Uint8Array(await val.sign(keyPairTestPayload.slice()))
    }
    catch (cause) {
      throw mkErr(`custom user identity sign() failed startup check: ${cause instanceof Error
        ? cause.message
        : String(cause)}`)
    }
    const normalizedSig = normalizeLowSP256Signature(rawSig)
    if (normalizedSig.byteLength !== 64 || !await ecdsaVerify(rec.verifyKey, normalizedSig, keyPairTestPayload))
      throw invalidCustomSignatureErr
  }
  return withPersistence(val, val.persistence ?? 'custom', rec.cleanJwk)
}
let hasIndexedDB = () => {
  try {
    return typeof globalThis !== 'undefined' && 'indexedDB' in globalThis && Boolean(globalThis.indexedDB)
  }
  catch {
    return false
  }
}
let isEphemeralIdentityConfig = identity => identity === 'none' || (identity === undefined || identity === 'local') && !hasIndexedDB()
let validateIdentityConfig = (config) => {
  const raw = config?.identity
  if (raw === undefined || raw === 'none' || raw === 'local' || typeof raw === 'function')
    return
  if (isUserIdentityObjectStructural(raw)) {
    const cached = getCachedPubKeyRecord(raw.signPubJwk)
    if (cached && cached.userId !== raw.userId)
      throw userIdMismatchErr
    return
  }
  throw invalidCustomIdentityErr
}
let getOrCreateEphemeralIdentity = (appKey, clientId = '', epoch = getAppController(appKey).epoch) => {
  const slot = slotForAppKey(appKey, clientId, epoch)
  const existing = runtimeUserIdentityBySlot.get(slot)
  if (existing)
    return existing
  const created = createNonExtractableUserIdentity().then(id => withPersistence(id, 'none'))
  created.catch(() => {
    if (runtimeUserIdentityBySlot.get(slot) === created)
      runtimeUserIdentityBySlot.delete(slot)
  })
  runtimeUserIdentityBySlot.set(slot, created)
  return created
}
let epochSupersededErr = /* @__PURE__ */ mkErr('identity epoch superseded by clearUserIdentity')
let startAppLocalLoad = (appKey, ctrl, targetEpoch) => {
  const promise = enqueueControllerOp(ctrl, async () => {
    if (ctrl.epoch !== targetEpoch)
      throw epochSupersededErr
    const id = await loadOrCreateIdbIdentity(appKey, generateNonExtractableIdbRecord, verifyUserIdKey, verifyWithP256)
    trustedUserIdentities.add(id)
    return withPersistence(id, 'local')
  }).finally(() => {
    if (ctrl.inFlightLoad?.promise === promise)
      ctrl.inFlightLoad = null
  })
  ctrl.inFlightLoad = {
    epoch: targetEpoch,
    promise,
  }
  return promise
}
let resolveUserIdentity = async (appId, roomId, config, clientId) => {
  const raw = config?.identity
  if (typeof raw === 'function') {
    return coerceCustomUserIdentity(await raw({
      appId,
      roomId,
    }))
  }
  if (raw !== undefined && raw !== 'none' && raw !== 'local')
    return coerceCustomUserIdentity(raw)
  const appKey = normalizeAppId(appId)
  const ctrl = getAppController(appKey)
  if ((raw === 'none' || raw === 'local'
    ? raw
    : hasIndexedDB()
      ? 'local'
      : 'none') === 'none') {
    return getOrCreateEphemeralIdentity(appKey, clientId, ctrl.epoch)
  }
  if (!hasIndexedDB()) {
    warn('IndexedDB unavailable; falling back to identity: \'none\'')
    return getOrCreateEphemeralIdentity(appKey, clientId, ctrl.epoch)
  }
  for (let attempt = 0; attempt < maxEpochResolveRetries; attempt++) {
    const targetEpoch = ctrl.epoch
    const loadPromise = ctrl.inFlightLoad?.epoch === targetEpoch
      ? ctrl.inFlightLoad.promise
      : startAppLocalLoad(appKey, ctrl, targetEpoch)
    try {
      const resolved = await loadPromise
      if (ctrl.epoch === targetEpoch)
        return resolved
    }
    catch {
      if (ctrl.epoch !== targetEpoch)
        continue
      warn('IndexedDB unavailable; falling back to identity: \'none\'')
      return getOrCreateEphemeralIdentity(appKey, clientId, targetEpoch)
    }
  }
  return getOrCreateEphemeralIdentity(appKey, clientId, ctrl.epoch)
}

// node_modules/@trystero-p2p/core/dist/signed-record.mjs
let zeroHlc = [0, 0]
let defaultMaxClockSkewMs = 60000
let stateMaxFutureSkewMs = 1e4
let maxObservedClockDragMs = 5000
let maxJsonDepth = 64
let canonTag = (tag, items, version = 1) => toJson([
  domainTag(tag, version),
  ...items,
])
let isValidHlc = v => Array.isArray(v) && v.length === 2 && isPosSafeInt(v[0]) && typeof v[1] === 'number' && Number.isSafeInteger(v[1]) && v[1] >= 0
let compareHlc = (a, b) => a[0] - b[0] || a[1] - b[1]
let signWith = async (signer, payload) => {
  const bytes = encodeBytes(payload)
  const signature = typeof signer === 'function'
    ? normalizeLowSP256Signature(await signer(bytes))
    : await ecdsaSign(signer, bytes)
  return toBase64Url(signature)
}
let verifySig = (pub, payload, sig) => {
  try {
    const res = verifyWithP256(fromBase64Url(sig), encodeBytes(payload), pub)
    return typeof res === 'boolean'
      ? res
      : res.catch(() => false)
  }
  catch {
    return false
  }
}
let canonicalizeAndMeasureJson = (value, maxBytes = Number.POSITIVE_INFINITY) => {
  const seen = /* @__PURE__ */ new Set()
  const walk = (item, depth) => {
    if (depth > maxJsonDepth)
      return null
    if (item === null || typeof item === 'boolean')
      return String(item)
    if (typeof item === 'number') {
      return Number.isFinite(item)
        ? toJson(item)
        : null
    }
    if (typeof item === 'string')
      return toJson(item)
    if (typeof item !== 'object')
      return null
    const obj = item
    if (seen.has(obj))
      return null
    const isArr = Array.isArray(obj)
    if (!isArr) {
      const proto = Object.getPrototypeOf(obj)
      if (proto !== Object.prototype && proto !== null)
        return null
    }
    seen.add(obj)
    try {
      if (isArr) {
        const parts2 = []
        for (let i = 0; i < obj.length; i++) {
          const serialized = walk(obj[i], depth + 1)
          if (serialized === null)
            return null
          parts2.push(serialized)
        }
        return `[${parts2.join(',')}]`
      }
      const record = obj
      const sortedKeys = keys(record).sort()
      const parts = []
      for (let i = 0; i < sortedKeys.length; i++) {
        const key = sortedKeys[i]
        const prop = record[key]
        if (prop === undefined)
          continue
        const serialized = walk(prop, depth + 1)
        if (serialized === null)
          return null
        parts.push(`${toJson(key)}:${serialized}`)
      }
      return `{${parts.join(',')}}`
    }
    finally {
      seen.delete(obj)
    }
  }
  const json = walk(value, 0)
  if (json === null)
    return 0
  const bytes = utf8ByteLength(json)
  return bytes > maxBytes
    ? 1
    : [json, bytes]
}
let canonicalizeJson = (value) => {
  const res = canonicalizeAndMeasureJson(value)
  if (!Array.isArray(res))
    throw mkErr('value must be valid finite JSON')
  return res[0]
}
let createMonotonicClock = (initial = 0) => {
  let lastWall = initial
  let lastCounter = 0
  return {
    peek: () => lastWall,
    observe: (ts, maxForwardMs = maxObservedClockDragMs) => {
      const bounded = Math.min(ts, Date.now() + maxForwardMs)
      if (bounded > lastWall) {
        lastWall = bounded
        lastCounter = 0
      }
    },
    next: (minTs = 0) => {
      const now = Date.now()
      const target = Math.max(now, lastWall + 1, minTs)
      const maxGlobal = now + maxObservedClockDragMs
      if (target <= maxGlobal)
        lastWall = target
      else if (maxGlobal > lastWall)
        lastWall = maxGlobal
      lastCounter = 0
      return target
    },
    nextHlc: (ns, minHlc = zeroHlc, maxSkewMs = stateMaxFutureSkewMs) => {
      const now = Date.now()
      const targetWall = Math.max(now, lastWall, minHlc[0])
      if (targetWall > now + maxSkewMs)
        throw mkErr(`state clock skew exceeded for "${ns}"`)
      const counter = targetWall > lastWall && targetWall > minHlc[0]
        ? 0
        : Math.max(targetWall === lastWall
          ? lastCounter
          : -1, targetWall === minHlc[0]
          ? minHlc[1]
          : -1) + 1
      const maxGlobal = now + maxObservedClockDragMs
      if (targetWall <= maxGlobal) {
        lastWall = targetWall
        lastCounter = counter
      }
      else if (maxGlobal > lastWall) {
        lastWall = maxGlobal
        lastCounter = 0
      }
      return [targetWall, counter]
    },
  }
}
let createTokenBucketLimiter = (ratePerSec, burst, maxKeys = 512) => {
  const buckets = createBoundedCache(maxKeys)
  return {
    consume: (key, cost = 1) => {
      const now = Date.now()
      const cur = buckets.get(key)
      if (!cur) {
        if (burst < cost)
          return false
        buckets.set(key, [burst - cost, now])
        return true
      }
      const elapsedSec = Math.max(0, now - cur[1]) / 1000
      if (elapsedSec > 0) {
        cur[0] = Math.min(burst, cur[0] + elapsedSec * ratePerSec)
        cur[1] = now
      }
      if (cur[0] < cost)
        return false
      cur[0] -= cost
      return true
    },
    delete: (key) => {
      buckets.delete(key)
    },
    clear: () => {
      buckets.clear()
    },
  }
}
// node_modules/@trystero-p2p/core/dist/relay-manager.mjs
let socketWakeFns = /* @__PURE__ */ new WeakMap()
let defaultIsRelayClosed = relay => Boolean(relay.isClosed)
let getRelays = (config, defaults, defaultN, deriveFromAppId = false) => config.relayConfig?.urls || (deriveFromAppId
  ? shuffle(defaults, strToNum(config.appId))
  : defaults).slice(0, config.relayConfig?.redundancy ?? defaultN)
let relayLeaseReleases = /* @__PURE__ */ new WeakMap()
let releaseRelayLease = (leaseTarget) => {
  if (leaseTarget && typeof leaseTarget === 'object') {
    const release = relayLeaseReleases.get(leaseTarget)
    if (release) {
      relayLeaseReleases.delete(leaseTarget)
      release()
    }
  }
}
let createRelayManager = (getSocket, closeRelay, isRelayClosed) => {
  const pooledByKey = /* @__PURE__ */ new Map()
  const relayKeys = /* @__PURE__ */ new WeakMap()
  const leaseCounts = /* @__PURE__ */ new WeakMap()
  const closedRelays = /* @__PURE__ */ new WeakSet()
  const checkClosed = isRelayClosed ?? defaultIsRelayClosed
  const unpool = (relay) => {
    const key = relayKeys.get(relay)
    if (key !== undefined && pooledByKey.get(key) === relay)
      pooledByKey.delete(key)
  }
  return {
    register: (key, createRelay) => {
      let relay = pooledByKey.get(key)
      if (relay && checkClosed(relay)) {
        unpool(relay)
        leaseCounts.delete(relay)
        relay = undefined
      }
      if (!relay) {
        relay = createRelay()
        pooledByKey.set(key, relay)
        relayKeys.set(relay, key)
      }
      else {
        socketWakeFns.get(relay)?.()
      }
      return relay
    },
    lease: (relay, readyP) => {
      socketWakeFns.get(relay)?.()
      leaseCounts.set(relay, (leaseCounts.get(relay) ?? 0) + 1)
      const leasedP = Promise.resolve(readyP).then(r => r)
      leasedP.catch(noOp2)
      const getInitialFailure = readyP[socketInitialFailureSymbol]
      if (typeof getInitialFailure === 'function') {
        Object.defineProperty(leasedP, socketInitialFailureSymbol, {
          value: getInitialFailure,
          enumerable: false,
          configurable: true,
        })
      }
      let released = false
      relayLeaseReleases.set(leasedP, () => {
        if (released)
          return
        released = true
        const prev = leaseCounts.get(relay)
        if (!prev || prev <= 0)
          return
        if (prev > 1) {
          leaseCounts.set(relay, prev - 1)
          return
        }
        leaseCounts.delete(relay)
        unpool(relay)
        if (!closedRelays.has(relay) && !checkClosed(relay)) {
          closedRelays.add(relay)
          closeRelay?.(relay)
        }
      })
      return leasedP
    },
    evict: unpool,
    getSockets: () => fromEntries([
      ...pooledByKey.entries(),
    ].flatMap(([key, relay]) => {
      const socket = checkClosed(relay)
        ? undefined
        : getSocket(relay)
      return socket
        ? [
            [key, socket],
          ]
        : []
    })),
  }
}

// node_modules/@trystero-p2p/core/dist/data-limits.mjs
let maxActionFrameBytes = 16384
let maxBulkFrameBytes = 65536
let maxRoomFrameBytes = 17408
let pendingDataTimeoutMs = 1e4
let transferTimeoutMs = 120000

// node_modules/@trystero-p2p/core/dist/action-wire.mjs
let inlineKind = 0
let offerKind = 1
let chunkKind = 2
let acceptedKind = 3
let rejectedKind = 4
let cancelledKind = 5
let wideBulkFlag = 64
let inlineHeaderSize = 36
let offerHeaderSize = 48
let controlHeaderSize = 6
let chunkHeaderSize = 14
let minChunkSize = maxActionFrameBytes - chunkHeaderSize
let maxChunkSize = maxBulkFrameBytes - chunkHeaderSize
let defaultMaxReceiveBytes = 256 * 1024 ** 2
let maxControlBufferedBytes = 1024 ** 2
let maxPendingTransfers = 1024
let maxPendingPerPeer = 64
let maxDecisions = 128
let maxDecisionsPerPeer = 8
let maxPreListenerMessages = 32
let sizeLimitMsg = 'payload exceeds receiver size limit'
let invalidPayloadMsg = invalidActionMsg('payload')
let textFormat = 0
let jsonFormat = 1
let binaryFormat = 2
let bulkPhaseClass = {
  pending: {
    waiting: true,
    reserved: false,
    active: false,
    admitted: false,
  },
  deciding: {
    waiting: true,
    reserved: false,
    active: false,
    admitted: false,
  },
  queued: {
    waiting: true,
    reserved: false,
    active: false,
    admitted: true,
  },
  accepted: {
    waiting: false,
    reserved: true,
    active: true,
    admitted: true,
  },
  receiving: {
    waiting: false,
    reserved: true,
    active: true,
    admitted: true,
  },
  buffered: {
    waiting: false,
    reserved: true,
    active: false,
    admitted: true,
  },
  closed: {
    waiting: false,
    reserved: false,
    active: false,
    admitted: false,
  },
}
let isBulkSettled = s => s.phase === 'failed' || s.phase === 'done'
let makeActionError = (kind, message) => {
  const error = Object.assign(mkErr(message), { kind })
  if (kind === 'aborted')
    error.name = 'AbortError'
  return error
}
let throwIfAborted = (signal) => {
  if (signal?.aborted)
    throw makeActionError('aborted', operationAbortedMsg)
}
let viewOf = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
let buildControlPacket = (kind, id, size = controlHeaderSize) => {
  const bytes = new Uint8Array(size)
  bytes[0] = 3
  bytes[1] = kind
  viewOf(bytes).setUint32(2, id)
  return bytes
}
let startIdleTimer = (getLast, onTimeout, onReschedule) => {
  const tick = () => {
    const remaining = transferTimeoutMs - (Date.now() - getLast())
    if (remaining > 0) {
      const next = setTimeout(tick, remaining)
      unrefTimer(next)
      onReschedule(next)
    }
    else {
      onTimeout()
    }
  }
  const initial = setTimeout(tick, transferTimeoutMs)
  unrefTimer(initial)
  return initial
}
let decodeActionType = frame => decodeBytes(frame.subarray(2, 34)).replaceAll('\x00', '')
let decideReceive = (decide, settle) => {
  let result
  try {
    result = decide()
  }
  catch {
    return settle(false)
  }
  return typeof result === 'boolean'
    ? settle(result)
    : Promise.resolve(result).then(value => settle(value === true), () => settle(false))
}
let decodePayload = (bytes, format, copy) => format === binaryFormat
  ? copy
    ? bytes.slice()
    : bytes
  : format === jsonFormat
    ? fromJson(decodeBytes(bytes))
    : decodeBytes(bytes)
let emitRxProgress = (registration, value, peerId, metadata) => {
  try {
    registration.onProgress(value, peerId, metadata)
  }
  catch (error) {
    logErr('progress handler', error)
  }
}
let deliverPayload = (registration, data, peerId, metadata) => {
  emitRxProgress(registration, 1, peerId, metadata)
  try {
    registration.receiver?.(data, peerId, metadata)
  }
  catch (error) {
    logActionHandlerErr(error)
  }
}
let createActionWireManager = ({ resolveTransport, getPeerIds, canReceiveFromPeer, onPeerError, broadcastInline, checkAborted = throwIfAborted, onUnknownType, maxReceiveBytes = defaultMaxReceiveBytes }) => {
  if (!Number.isSafeInteger(maxReceiveBytes) || maxReceiveBytes <= 0)
    throw posSafeIntErr('maxReceiveBytes')
  const actions = /* @__PURE__ */ new Map()
  const rxActions = /* @__PURE__ */ new Map()
  const outgoing = /* @__PURE__ */ new Map()
  const outgoingInlineQueues = /* @__PURE__ */ new Map()
  const peers = /* @__PURE__ */ new Map()
  const preListenerQueues = /* @__PURE__ */ new Map()
  const waitingBulk = /* @__PURE__ */ new Set()
  const decisions = /* @__PURE__ */ new Map()
  const failedTransports = /* @__PURE__ */ new WeakSet()
  let preListenerSweepTimer = null
  let nextTransferId = 0
  let pendingCount = 0
  let decisionCount = 0
  let reservedBytes = 0
  let draining = false
  let drainDirty = false
  const disconnectedTransferErr = () => makeActionError('disconnected', peerDisconnectedMsg)
  const invalidFrameMsg = invalidActionMsg('frame')
  const isCurrent = transfer => transfer.state.phase !== 'closed'
  const payloadLimit = registration => Math.min(maxReceiveBytes, registration?.maxPayloadBytes ?? maxReceiveBytes)
  const markDrainDirty = () => {
    if (draining)
      drainDirty = true
  }
  const failPeer = (peerId, reason, protocolViolation = true) => {
    const target = resolveTransport(peerId, true)
    if (target && !failedTransports.has(target)) {
      failedTransports.add(target)
      warn(`${reason}; disconnecting peer ${peerId}`)
      onPeerError(peerId, protocolViolation
        ? mkViolationErr(reason)
        : mkErr(reason))
    }
  }
  const sendControlFrame = (peerId, target, id, kind, reason = '') => {
    if (!target || !target.isOpen)
      return
    const text = encodeBytes(reason).subarray(0, 200)
    const bytes = buildControlPacket(kind, id, controlHeaderSize + text.length)
    bytes.set(text, controlHeaderSize)
    try {
      if (target.bufferedAmount > maxControlBufferedBytes)
        throw mkErr('control send buffer is full')
      target.sendFrame(bytes, id)
    }
    catch {
      failPeer(peerId, 'unable to send action control', false)
    }
  }
  const sendControl = (peerId, id, kind, reason = '') => {
    sendControlFrame(peerId, resolveTransport(peerId, true), id, kind, reason)
  }
  const notifyRejected = (message, reason, scope, bulkId) => {
    scope?.[3](reason)
    rxActions.get(message.type)?.onReject?.(message.peerId, message.metadata, reason)
    if (bulkId !== undefined)
      sendControl(message.peerId, bulkId, rejectedKind, reason)
  }
  const rotateWaitingForPeer = (peerId) => {
    for (const queued of Array.from(waitingBulk)) {
      if (queued.message.peerId === peerId) {
        waitingBulk.delete(queued)
        waitingBulk.add(queued)
      }
    }
  }
  const releaseDecisionSlot = (peerId) => {
    decisionCount--
    const count = (decisions.get(peerId) ?? 1) - 1
    if (count > 0)
      decisions.set(peerId, count)
    else
      decisions.delete(peerId)
  }
  const transitionBulk = (transfer, next) => {
    const from = bulkPhaseClass[transfer.state.phase]
    const to = bulkPhaseClass[next.phase]
    const { peerId, size } = transfer.message
    const peer = peers.get(peerId)
    if (from.reserved !== to.reserved) {
      reservedBytes += to.reserved
        ? size
        : -size
      if (!to.reserved)
        markDrainDirty()
    }
    if (from.waiting !== to.waiting) {
      if (to.waiting)
        waitingBulk.add(transfer)
      else
        waitingBulk.delete(transfer)
    }
    if (from.active !== to.active && peer) {
      if (to.active) {
        peer.activeBulk = transfer
      }
      else if (peer.activeBulk === transfer) {
        peer.activeBulk = null
        rotateWaitingForPeer(peerId)
      }
    }
    transfer.state = next
    if (next.phase === 'buffered')
      markDrainDirty()
  }
  const releaseTransfer = (transfer) => {
    if (transfer.state.phase === 'closed')
      return false
    const { peerId } = transfer.message
    const peer = peers.get(peerId)
    transfer.unbindScopeAbort?.()
    transfer.unbindScopeAbort = null
    transfer.timer = resetTimer(transfer.timer)
    const admissionController = transfer.controller
    transfer.controller = null
    if (transfer.kind === 'inline') {
      transfer.state = { phase: 'closed' }
      const queue = peer?.inlineQueues.get(transfer.queueKey)
      if (queue) {
        const idx = queue.indexOf(transfer)
        if (idx >= 0)
          queue.splice(idx, 1)
        if (!queue.length)
          peer.inlineQueues.delete(transfer.queueKey)
      }
    }
    else {
      peer?.bulkTransfers.delete(transfer.transferId)
      transitionBulk(transfer, { phase: 'closed' })
    }
    if (peer) {
      peer.pendingCount--
      pendingCount--
      if (!peer.pendingCount)
        peers.delete(peerId)
    }
    admissionController?.abort()
    return true
  }
  const rejectRx = (transfer, reason) => {
    if (!releaseTransfer(transfer))
      return
    notifyRejected(transfer.message, reason, transfer.scope, transfer.kind === 'bulk'
      ? transfer.transferId
      : undefined)
  }
  const enterDeciding = (transfer) => {
    if (transfer.state.phase !== 'pending')
      return null
    const { peerId } = transfer.message
    if (decisionCount >= maxDecisions || (decisions.get(peerId) ?? 0) >= maxDecisionsPerPeer) {
      rejectRx(transfer, 'too many pending receive decisions')
      return null
    }
    const controller = new AbortController()
    transfer.controller = controller
    decisionCount++
    decisions.set(peerId, (decisions.get(peerId) ?? 0) + 1)
    if (transfer.kind === 'inline') {
      transfer.state = {
        phase: 'deciding',
        data: transfer.state.data,
      }
    }
    else {
      transitionBulk(transfer, { phase: 'deciding' })
    }
    return controller
  }
  const enterReady = (transfer) => {
    if (transfer.kind === 'inline') {
      switch (transfer.state.phase) {
        case 'pending':
        case 'deciding':
          transfer.state = {
            phase: 'ready',
            data: transfer.state.data,
          }
          return true
        case 'ready':
          return true
        case 'closed':
          return false
        default:
          return unreachable(transfer.state)
      }
    }
    switch (transfer.state.phase) {
      case 'pending':
      case 'deciding':
        transitionBulk(transfer, { phase: 'queued' })
        return true
      case 'queued':
      case 'accepted':
      case 'receiving':
      case 'buffered':
        return true
      case 'closed':
        return false
      default:
        return unreachable(transfer.state)
    }
  }
  const acceptBulk = (transfer) => {
    if (transfer.state.phase !== 'queued')
      return
    const peer = peers.get(transfer.message.peerId)
    if (!peer || peer.activeBulk !== null || reservedBytes + transfer.message.size > maxReceiveBytes)
      return
    transfer.lastSeenAt = Date.now()
    transitionBulk(transfer, { phase: 'accepted' })
    sendControl(transfer.message.peerId, transfer.transferId, acceptedKind)
  }
  const beginReceivingChunks = (transfer) => {
    switch (transfer.state.phase) {
      case 'receiving':
        return transfer.state
      case 'accepted': {
        const totalSize = transfer.message.size
        try {
          const nextState = {
            phase: 'receiving',
            data: new Uint8Array(totalSize),
            seenChunks: new Uint8Array(Math.ceil(Math.ceil(totalSize / transfer.chunkSize) / 8)),
            offset: 0,
          }
          transitionBulk(transfer, nextState)
          return nextState
        }
        catch {
          rejectRx(transfer, 'unable to allocate receive buffer')
          drain()
          return null
        }
      }
      case 'pending':
      case 'deciding':
      case 'queued':
      case 'buffered':
      case 'closed':
        return null
      default:
        return unreachable(transfer.state)
    }
  }
  const parkCompletedBulk = (transfer) => {
    if (transfer.state.phase !== 'receiving')
      return
    const { data } = transfer.state
    transitionBulk(transfer, {
      phase: 'buffered',
      data,
    })
  }
  const isAdmittedTransfer = transfer => transfer.kind === 'inline'
    ? transfer.state.phase === 'ready'
    : bulkPhaseClass[transfer.state.phase].admitted
  const admit = (transfer, registration) => {
    if (transfer.state.phase !== 'pending')
      return isAdmittedTransfer(transfer)
    if (transfer.message.size > payloadLimit(registration)) {
      rejectRx(transfer, sizeLimitMsg)
      return false
    }
    const receive = transfer.scope ? transfer.scope[2] : registration.receiveGate
    if (!receive) {
      if (!registration.receiver)
        return false
      return enterReady(transfer)
    }
    const controller = enterDeciding(transfer)
    if (!controller)
      return false
    const { peerId } = transfer.message
    let settled = false
    const result = decideReceive(() => receive({
      byteLength: transfer.message.size,
      peerId,
      signal: controller.signal,
      ...transfer.message.metadata === undefined
        ? {}
        : { metadata: transfer.message.metadata },
    }), (allow) => {
      if (!settled) {
        settled = true
        releaseDecisionSlot(peerId)
      }
      if (transfer.state.phase !== 'deciding')
        return false
      if (allow)
        return enterReady(transfer)
      rejectRx(transfer, 'payload rejected by receiver')
      return false
    })
    if (typeof result === 'boolean')
      return result
    result.then(() => drain())
    return false
  }
  const complete = (transfer, registration, bytes, copyBinary) => {
    let payload
    try {
      payload = decodePayload(bytes, transfer.message.format, copyBinary)
    }
    catch {
      releaseTransfer(transfer)
      failPeer(transfer.message.peerId, invalidPayloadMsg)
      return
    }
    releaseTransfer(transfer)
    deliverPayload(registration, payload, transfer.message.peerId, transfer.message.metadata)
  }
  const tryInline = (transfer) => {
    const registration = rxActions.get(transfer.message.type)
    if (!registration)
      return
    if (transfer.state.phase === 'pending' && !admit(transfer, registration))
      return
    if (transfer.state.phase !== 'ready')
      return
    if (registration.receiver) {
      complete(transfer, registration, transfer.state.data, true)
    }
    else if (!transfer.scope) {
      const { data } = transfer.state
      const { lastSeenAt, message } = transfer
      releaseTransfer(transfer)
      bufferPreListenerInline(message, data, true, true, lastSeenAt)
    }
  }
  const tryBulk = (transfer) => {
    const registration = rxActions.get(transfer.message.type)
    if (!registration)
      return
    switch (transfer.state.phase) {
      case 'pending':
        if (admit(transfer, registration) && registration.receiver)
          acceptBulk(transfer)
        return
      case 'queued':
        if (registration.receiver)
          acceptBulk(transfer)
        return
      case 'buffered':
        if (registration.receiver)
          complete(transfer, registration, transfer.state.data, false)
        return
      case 'deciding':
      case 'accepted':
      case 'receiving':
      case 'closed':
        return
      default:
        unreachable(transfer.state)
    }
  }
  const drainInline = (peerId, queueKey) => {
    const queue = peers.get(peerId)?.inlineQueues.get(queueKey)
    while (queue?.[0]) {
      const head = queue[0]
      tryInline(head)
      if (isCurrent(head))
        break
    }
  }
  const drain = () => {
    if (draining) {
      drainDirty = true
      return
    }
    draining = true
    try {
      do {
        drainDirty = false
        for (const transfer of waitingBulk)
          tryBulk(transfer)
        for (const [id, peer] of peers) {
          for (const transfer of peer.bulkTransfers.values()) {
            if (transfer.state.phase === 'buffered')
              tryBulk(transfer)
          }
          for (const key of peer.inlineQueues.keys())
            drainInline(id, key)
        }
      } while (drainDirty)
    }
    finally {
      draining = false
      drainDirty = false
    }
  }
  const ensurePreListenerSweepTimer = () => {
    if (!preListenerSweepTimer) {
      preListenerSweepTimer = setTimeout(sweepPreListenerQueues, pendingDataTimeoutMs)
      unrefTimer(preListenerSweepTimer)
    }
  }
  const sweepPreListenerQueues = () => {
    preListenerSweepTimer = resetTimer(preListenerSweepTimer)
    const now = Date.now()
    let hasRemaining = false
    for (const [peerId, byType] of preListenerQueues) {
      for (const [type, ring] of byType) {
        while (ring.length > 0 && now - ring[0].receivedAt > 1e4)
          ring.shift()
        if (ring.length === 0)
          byType.delete(type)
        else
          hasRemaining = true
      }
      if (byType.size === 0)
        preListenerQueues.delete(peerId)
    }
    if (hasRemaining)
      ensurePreListenerSweepTimer()
  }
  const bufferPreListenerInline = (message, dataSlice, admitted = false, alreadyOwned = false, receivedAt = Date.now()) => {
    const now = Date.now()
    let byType = preListenerQueues.get(message.peerId)
    if (!byType) {
      byType = /* @__PURE__ */ new Map()
      preListenerQueues.set(message.peerId, byType)
    }
    let ring = byType.get(message.type)
    if (!ring) {
      ring = []
      byType.set(message.type, ring)
    }
    while (ring.length > 0 && now - ring[0].receivedAt > 1e4)
      ring.shift()
    if (ring.length >= maxPreListenerMessages)
      ring.shift()
    ring.push({
      admitted,
      message,
      data: alreadyOwned
        ? dataSlice
        : dataSlice.slice(),
      receivedAt,
    })
    ensurePreListenerSweepTimer()
  }
  const createTransferBase = (message, scope) => ({
    message,
    scope,
    unbindScopeAbort: null,
    controller: null,
    lastSeenAt: Date.now(),
    timer: null,
  })
  const ensureIdleTimer = (transfer) => {
    if (!isCurrent(transfer) || transfer.timer)
      return
    transfer.timer = startIdleTimer(() => transfer.lastSeenAt, () => {
      rejectRx(transfer, 'action transfer timed out')
      drain()
    }, (nextTimer) => {
      if (isCurrent(transfer))
        transfer.timer = nextTimer
      else
        clearTimeout(nextTimer)
    })
  }
  const enqueueTransfer = (transfer, deferTimer = false) => {
    const { peerId } = transfer.message
    let peer = peers.get(peerId)
    if (pendingCount >= maxPendingTransfers || (peer?.pendingCount ?? 0) >= maxPendingPerPeer) {
      notifyRejected(transfer.message, 'too many pending transfers', transfer.scope, transfer.kind === 'bulk'
        ? transfer.transferId
        : undefined)
      return false
    }
    if (!peer) {
      peer = {
        bulkTransfers: /* @__PURE__ */ new Map(),
        inlineQueues: /* @__PURE__ */ new Map(),
        activeBulk: null,
        pendingCount: 0,
      }
      peers.set(peerId, peer)
    }
    peer.pendingCount++
    pendingCount++
    if (transfer.kind === 'inline') {
      const queue = peer.inlineQueues.get(transfer.queueKey) ?? []
      queue.push(transfer)
      peer.inlineQueues.set(transfer.queueKey, queue)
    }
    else {
      peer.bulkTransfers.set(transfer.transferId, transfer)
      transitionBulk(transfer, { phase: 'pending' })
    }
    if (!deferTimer)
      ensureIdleTimer(transfer)
    if (transfer.scope) {
      const sig = transfer.scope[1]
      const cancel = () => {
        rejectRx(transfer, 'receive cancelled')
        drain()
      }
      if (sig.aborted) {
        cancel()
        return false
      }
      const ac2 = new AbortController()
      sig.addEventListener('abort', cancel, {
        once: true,
        signal: ac2.signal,
      })
      transfer.unbindScopeAbort = () => ac2.abort()
    }
    return true
  }
  const flushPreListenerType = (type, registration) => {
    const isFlushable = () => Boolean(registration.receiver || registration.receiveGate)
    if (!isFlushable())
      return
    const now = Date.now()
    for (const peerId of Array.from(preListenerQueues.keys())) {
      if (!isFlushable())
        break
      while (isFlushable()) {
        const byType = preListenerQueues.get(peerId)
        const ring = byType?.get(type)
        if (!ring || ring.length === 0) {
          if (byType) {
            byType.delete(type)
            if (byType.size === 0)
              preListenerQueues.delete(peerId)
          }
          break
        }
        if (now - ring[0].receivedAt > 1e4) {
          ring.shift()
          continue
        }
        if (ring[0].admitted && !registration.receiver)
          break
        const entry = ring.shift()
        if (ring.length === 0) {
          byType.delete(type)
          if (byType.size === 0)
            preListenerQueues.delete(peerId)
        }
        if (entry.message.size > payloadLimit(registration)) {
          notifyRejected(entry.message, sizeLimitMsg)
          continue
        }
        if (entry.admitted || registration.receiver && !registration.receiveGate && !peers.get(peerId)?.inlineQueues.has(type)) {
          let payload
          try {
            payload = decodePayload(entry.data, entry.message.format, false)
          }
          catch {
            if (byType) {
              byType.delete(type)
              if (byType.size === 0)
                preListenerQueues.delete(peerId)
            }
            failPeer(peerId, invalidPayloadMsg)
            break
          }
          deliverPayload(registration, payload, peerId, entry.message.metadata)
        }
        else {
          const transfer = {
            ...createTransferBase(entry.message),
            kind: 'inline',
            queueKey: type,
            state: {
              phase: 'pending',
              data: entry.data,
            },
          }
          if (enqueueTransfer(transfer, true)) {
            drainInline(peerId, type)
            ensureIdleTimer(transfer)
          }
        }
      }
    }
  }
  const resolveAdmission = (message, bulkId) => {
    const registration = rxActions.get(message.type)
    if (!registration) {
      if (bulkId !== undefined)
        sendControl(message.peerId, bulkId, rejectedKind, 'unregistered action')
      return null
    }
    const scope = registration.receiveScope?.(message.peerId, message.metadata)
    if (scope === null || scope?.[1].aborted) {
      if (bulkId !== undefined)
        sendControl(message.peerId, bulkId, rejectedKind, 'unexpected response')
      return null
    }
    if (message.size > payloadLimit(registration)) {
      notifyRejected(message, sizeLimitMsg, scope, bulkId)
      return null
    }
    return [registration, scope]
  }
  const clearPeer = (peerId) => {
    for (const transfer of outgoing.get(peerId)?.values() ?? [])
      transfer.fail(disconnectedTransferErr())
    outgoing.delete(peerId)
    outgoingInlineQueues.delete(peerId)
    preListenerQueues.delete(peerId)
    const peer = peers.get(peerId)
    if (peer) {
      for (const transfer of Array.from(peer.bulkTransfers.values()))
        releaseTransfer(transfer)
      for (const queue of Array.from(peer.inlineQueues.values())) {
        queue.slice().forEach((transfer) => {
          releaseTransfer(transfer)
        })
      }
    }
    drain()
  }
  const raceAbort = (p, signal) => new Promise((resolve, reject) => {
    const onAbort = () => {
      try {
        checkAborted(signal)
      }
      catch (err) {
        reject(err)
      }
    }
    if (signal.aborted) {
      onAbort()
      return
    }
    const ac2 = new AbortController()
    signal.addEventListener('abort', onAbort, {
      once: true,
      signal: ac2.signal,
    })
    p.then(resolve, reject).finally(() => {
      ac2.abort()
    })
  })
  const sendFrameToTransport = async (transport, bytes, check, signal, transferId, isOffer, initialDrain, onBeforeSend, onSendFailed) => {
    check()
    const drainRes = initialDrain ?? transport.waitForDrain(signal)
    if (drainRes !== true) {
      if (!await drainRes) {
        checkAborted(signal)
        throw makeActionError('disconnected', 'data channel stopped draining')
      }
      check()
    }
    onBeforeSend?.()
    try {
      transport.sendFrame(bytes, transferId, isOffer)
    }
    catch {
      const err = disconnectedTransferErr()
      onSendFailed?.(err)
      throw err
    }
  }
  const sendBulkToPeer = async (peerId, transport, offerFrame, transferId, source, size, metadata, progressCb, signal) => {
    const { promise: permission, resolve: acceptOffer, reject: rejectOffer } = Promise.withResolvers()
    permission.catch(noOp2)
    const transfers = outgoing.get(peerId) ?? /* @__PURE__ */ new Map()
    if (transfers.has(transferId))
      throw mkErr('action transfer id in use')
    outgoing.set(peerId, transfers)
    const failTransfer = (error, fromReceiver = false, didSendOfferOverride) => {
      if (isBulkSettled(bulkState))
        return
      let didSendOffer = true
      if (bulkState.phase === 'offering') {
        didSendOffer = bulkState.sent
        clearTimeout(bulkState.timer)
        bulkState = {
          phase: 'failed',
          error,
          fromReceiver,
          didSendOffer: didSendOfferOverride ?? didSendOffer,
        }
        rejectOffer(error)
        return
      }
      bulkState = {
        phase: 'failed',
        error,
        fromReceiver,
        didSendOffer: didSendOfferOverride ?? didSendOffer,
      }
    }
    let bulkState = {
      phase: 'offering',
      sent: false,
      timer: startIdleTimer(() => bulkState.phase === 'offering'
        ? bulkState.lastSeen
        : 0, () => failTransfer(makeActionError('timeout', 'action offer timed out')), (nextTimer) => {
        if (bulkState.phase === 'offering')
          bulkState.timer = nextTimer
        else
          clearTimeout(nextTimer)
      }),
      lastSeen: Date.now(),
    }
    const currentBulkState = () => bulkState
    const check = () => {
      if (bulkState.phase === 'failed')
        throw bulkState.error
      try {
        checkAborted(signal)
        if (!transport.isOpen)
          throw disconnectedTransferErr()
      }
      catch (err) {
        failTransfer(err)
        throw err
      }
    }
    transfers.set(transferId, {
      accept: () => {
        if (bulkState.phase === 'offering' && bulkState.sent) {
          clearTimeout(bulkState.timer)
          bulkState = { phase: 'streaming' }
          acceptOffer()
          return true
        }
        return false
      },
      fail: (error, fromReceiver = false) => {
        failTransfer(error, fromReceiver)
      },
      touch: () => {
        if (bulkState.phase === 'offering')
          bulkState.lastSeen = Date.now()
      },
    })
    const abortCleanup = signal
      ? new AbortController()
      : null
    if (abortCleanup && signal) {
      signal.addEventListener('abort', () => {
        try {
          checkAborted(signal)
        }
        catch (error) {
          failTransfer(error)
        }
      }, {
        once: true,
        signal: abortCleanup.signal,
      })
    }
    try {
      const useWideChunks = (transport.maxBulkFrameBytes ?? 16384) >= maxBulkFrameBytes
      const txChunkSize = useWideChunks ? maxChunkSize : minChunkSize
      let peerOfferFrame = offerFrame
      if (useWideChunks) {
        peerOfferFrame = offerFrame.slice()
        peerOfferFrame[1] = peerOfferFrame[1] | wideBulkFlag
      }
      await sendFrameToTransport(transport, peerOfferFrame, check, signal, transferId, true, undefined, () => {
        if (bulkState.phase === 'offering')
          bulkState.sent = true
      }, (err) => {
        failTransfer(err, false, false)
      })
      await permission
      for (let offset = 0; offset < size; offset += txChunkSize) {
        check()
        const length = Math.min(txChunkSize, size - offset)
        const bytes = buildControlPacket(chunkKind, transferId, chunkHeaderSize + length)
        viewOf(bytes).setFloat64(controlHeaderSize, offset)
        bytes.set(source instanceof Uint8Array
          ? source.subarray(offset, offset + length)
          : new Uint8Array(await source.slice(offset, offset + length).arrayBuffer()), chunkHeaderSize)
        await sendFrameToTransport(transport, bytes, check, signal, transferId)
        transfers.forEach(t => t.touch())
        progressCb?.((offset + length) / size, peerId, metadata)
      }
      check()
      if (currentBulkState().phase === 'streaming')
        bulkState = { phase: 'done' }
    }
    catch (error) {
      failTransfer(error)
      const failedState = currentBulkState()
      if (failedState.phase === 'failed' && failedState.didSendOffer && !failedState.fromReceiver && transport.isOpen && transport.bufferedAmount <= maxControlBufferedBytes)
        sendControlFrame(peerId, transport, transferId, cancelledKind)
      throw failedState.phase === 'failed'
        ? failedState.error
        : error
    }
    finally {
      const finalState = currentBulkState()
      if (finalState.phase === 'offering')
        clearTimeout(finalState.timer)
      abortCleanup?.abort()
      transfers.delete(transferId)
      if (!transfers.size && outgoing.get(peerId) === transfers)
        outgoing.delete(peerId)
    }
  }
  const handleControlOrChunk = (peerId, bytes, kind, view) => {
    if (bytes.length < controlHeaderSize || (kind === acceptedKind || kind === cancelledKind) && bytes.length !== controlHeaderSize || kind === rejectedKind && bytes.length > 206) {
      failPeer(peerId, invalidActionMsg('control'))
      return
    }
    const id = view.getUint32(2)
    if (kind === acceptedKind) {
      const transfers = outgoing.get(peerId)
      if (transfers?.get(id)?.accept())
        transfers.forEach(t => t.touch())
      return
    }
    if (kind === rejectedKind) {
      outgoing.get(peerId)?.get(id)?.fail(makeActionError('rejected', decodeBytes(bytes.subarray(controlHeaderSize))), true)
      return
    }
    if (kind === cancelledKind) {
      const transfer2 = peers.get(peerId)?.bulkTransfers.get(id)
      if (transfer2) {
        releaseTransfer(transfer2)
        transfer2.scope?.[3]('response cancelled by sender')
      }
      drain()
      return
    }
    const offset = bytes.length >= chunkHeaderSize
      ? view.getFloat64(controlHeaderSize)
      : NaN
    const chunkData = bytes.subarray(chunkHeaderSize)
    const transfer = peers.get(peerId)?.bulkTransfers.get(id)
    if (!transfer)
      return
    const totalSize = transfer.message.size
    const rxChunkSize = transfer.chunkSize
    if (!bulkPhaseClass[transfer.state.phase].active || !Number.isSafeInteger(offset) || offset < 0 || offset >= totalSize || offset % rxChunkSize !== 0 || !chunkData.length || chunkData.length !== Math.min(rxChunkSize, totalSize - offset)) {
      failPeer(peerId, invalidActionMsg('chunk'))
      return
    }
    const rxState = beginReceivingChunks(transfer)
    if (!rxState)
      return
    const chunkIdx = offset / rxChunkSize
    const byteIdx = chunkIdx >>> 3
    const bitMask = 1 << (chunkIdx & 7)
    if ((rxState.seenChunks[byteIdx] & bitMask) !== 0) {
      failPeer(peerId, invalidActionMsg('chunk'))
      return
    }
    rxState.seenChunks[byteIdx] |= bitMask
    rxState.data.set(chunkData, offset)
    rxState.offset += chunkData.length
    const now = Date.now()
    transfer.lastSeenAt = now
    for (const queued of waitingBulk) {
      if (queued.state.phase === 'queued' && rxActions.get(queued.message.type)?.receiver)
        queued.lastSeenAt = now
    }
    if (rxState.offset === totalSize) {
      const registration = rxActions.get(transfer.message.type)
      if (registration?.receiver)
        complete(transfer, registration, rxState.data, false)
      else
        parkCompletedBulk(transfer)
      drain()
    }
    else {
      const registration = rxActions.get(transfer.message.type)
      if (registration)
        emitRxProgress(registration, rxState.offset / totalSize, peerId, transfer.message.metadata)
    }
  }
  const makeWireAction = (type, options = {}) => {
    const sendToPending = Boolean(options.sendToPending)
    const receiveWhilePending = Boolean(options.receiveWhilePending)
    const { maxPayloadBytes, receiveScope } = options
    const cached = actions.get(type)
    if (cached) {
      if (cached.sendToPending !== sendToPending || cached.receiveWhilePending !== receiveWhilePending || cached.maxPayloadBytes !== maxPayloadBytes || cached.receiveScope !== receiveScope)
        throw actionRedefinedErr(type)
      return cached.action
    }
    const typeBytes = encodeBytes(type)
    if (!type || type.includes('\x00') || typeBytes.length > 32)
      throw mkErr('action type must be 1–32 non-null UTF-8 bytes')
    const registration = {
      ...maxPayloadBytes === undefined
        ? {}
        : { maxPayloadBytes },
      ...receiveScope
        ? { receiveScope }
        : {},
      receiver: null,
      receiveGate: null,
      onReject: null,
      onProgress: noOp2,
    }
    rxActions.set(type, registration)
    const actionObj = {
      onMessage: (handler) => {
        registration.receiver = handler
        flushPreListenerType(type, registration)
        drain()
      },
      onReceive: (handler) => {
        registration.receiveGate = handler
        if (handler)
          flushPreListenerType(type, registration)
        drain()
      },
      onReject: (handler) => {
        registration.onReject = handler
      },
      onProgress: (handler) => {
        registration.onProgress = handler
      },
      send: async (data, targets, metadata, progressCb, signal) => {
        checkAborted(signal)
        if (data === undefined)
          throw mkErr('action data cannot be undefined')
        const [format, source] = toPayloadSource(data)
        const size = source instanceof Uint8Array
          ? source.byteLength
          : source.size
        const metaJson = metadata === undefined
          ? ''
          : toJson(metadata)
        const metaByteLen = metadata === undefined
          ? 0
          : utf8ByteLength(metaJson)
        if (metaByteLen > 16384 - offerHeaderSize)
          throw mkErr('action metadata is too large')
        const isSmall = inlineHeaderSize + metaByteLen + size <= maxActionFrameBytes
        const transferId = isSmall
          ? 0
          : nextTransferId++ >>> 0
        const headerSize = isSmall ? inlineHeaderSize : offerHeaderSize
        const startFrame = new Uint8Array(headerSize + metaByteLen + (isSmall ? size : 0))
        startFrame[0] = 3
        startFrame[1] = (isSmall ? inlineKind : offerKind) | format << 4
        startFrame.set(typeBytes, 2)
        const view = viewOf(startFrame)
        view.setUint16(34, metaByteLen)
        if (!isSmall) {
          view.setUint32(36, transferId)
          view.setFloat64(40, size)
        }
        if (metaByteLen > 0)
          encodeBytesInto(metaJson, startFrame.subarray(headerSize, headerSize + metaByteLen))
        if (isSmall) {
          startFrame.set(source instanceof Uint8Array
            ? source
            : new Uint8Array(await source.arrayBuffer()), headerSize + metaByteLen)
        }
        const isExplicitTarget = targets !== undefined && targets !== null
        if (!isExplicitTarget && isSmall && !sendToPending && broadcastInline) {
          const bcastResult = broadcastInline(startFrame, peerId => progressCb?.(1, peerId, metadata), signal)
          if (typeof bcastResult === 'boolean'
            ? bcastResult
            : await bcastResult) {
            return
          }
        }
        const rawIds = isExplicitTarget
          ? [targets].flat()
          : getPeerIds(sendToPending)
        const uniqueIds = [
          ...new Set(rawIds),
        ]
        if (isExplicitTarget && uniqueIds.length === 0)
          throw makeActionError('disconnected', 'target peer list must not be empty')
        const resolvedTargets = []
        for (const peerId of uniqueIds) {
          const transport = resolveTransport(peerId, sendToPending)
          if (!transport || !transport.isOpen) {
            if (isExplicitTarget)
              throw makeActionError('disconnected', noActivePeerMsg(peerId))
            continue
          }
          resolvedTargets.push([peerId, transport])
        }
        const pendingPromises = []
        const pushPending = (p) => {
          p.catch(noOp2)
          pendingPromises.push(p)
        }
        for (const [peerId, transport] of resolvedTargets) {
          if (isSmall) {
            checkAborted(signal)
            const prevQueue = outgoingInlineQueues.get(peerId)
            const drainRes = prevQueue
              ? undefined
              : transport.waitForDrain(signal)
            if (drainRes === true) {
              try {
                transport.sendFrame(startFrame)
              }
              catch {
                throw disconnectedTransferErr()
              }
              progressCb?.(1, peerId, metadata)
              continue
            }
            const task = (async () => {
              await prevQueue
              await sendFrameToTransport(transport, startFrame, () => {
                checkAborted(signal)
                if (!transport.isOpen)
                  throw disconnectedTransferErr()
              }, signal, undefined, undefined, drainRes)
              progressCb?.(1, peerId, metadata)
            })()
            const tail = task.catch(noOp2).finally(() => {
              if (outgoingInlineQueues.get(peerId) === tail)
                outgoingInlineQueues.delete(peerId)
            })
            outgoingInlineQueues.set(peerId, tail)
            pushPending(prevQueue && signal
              ? raceAbort(task, signal)
              : task)
          }
          else {
            pushPending(sendBulkToPeer(peerId, transport, startFrame, transferId, source, size, metadata, progressCb, signal))
          }
        }
        if (pendingPromises.length > 0)
          await all(pendingPromises)
      },
    }
    actions.set(type, {
      sendToPending,
      receiveWhilePending,
      maxPayloadBytes,
      receiveScope,
      action: actionObj,
    })
    return actionObj
  }
  const handleData = (peerId, data) => {
    if (data.byteLength < 2 || data.byteLength > 65536) {
      failPeer(peerId, invalidFrameMsg)
      return
    }
    const bytes = new Uint8Array(data)
    if (bytes[0] !== 3) {
      failPeer(peerId, 'incompatible action protocol version')
      return
    }
    const kind = bytes[1] & 15
    const format = bytes[1] >>> 4 & 3
    const flags = bytes[1] >>> 6
    const view = viewOf(bytes)
    if (kind > cancelledKind || format > binaryFormat || flags > (kind === offerKind
      ? 1
      : 0) || kind > offerKind && format !== textFormat || kind !== chunkKind && bytes.length > 16384) {
      failPeer(peerId, invalidFrameMsg)
      return
    }
    if (kind >= chunkKind) {
      handleControlOrChunk(peerId, bytes, kind, view)
      return
    }
    const headerSize = kind === inlineKind
      ? inlineHeaderSize
      : offerHeaderSize
    if (bytes.length < headerSize) {
      failPeer(peerId, invalidActionMsg('header'))
      return
    }
    const type = decodeActionType(bytes)
    let registered = actions.get(type)
    if (!registered && onUnknownType) {
      onUnknownType(type)
      registered = actions.get(type)
    }
    if (!canReceiveFromPeer(peerId, Boolean(registered?.receiveWhilePending)))
      return
    const metaLength = view.getUint16(34)
    const payloadIndex = headerSize + metaLength
    const size = kind === inlineKind
      ? bytes.length - payloadIndex
      : view.getFloat64(40)
    const transferId = kind === offerKind
      ? view.getUint32(36)
      : 0
    if (!type || payloadIndex > bytes.length || !Number.isSafeInteger(size) || size < 0 || kind === offerKind && (size === 0 || payloadIndex !== bytes.length)) {
      failPeer(peerId, invalidActionMsg('proposal'))
      return
    }
    let metadata
    try {
      if (metaLength)
        metadata = fromJson(decodeBytes(bytes.subarray(headerSize, payloadIndex)))
    }
    catch {
      failPeer(peerId, invalidActionMsg('metadata'))
      return
    }
    const message = {
      peerId,
      type,
      format,
      size,
      metadata,
    }
    if (kind === inlineKind) {
      const dataSlice = bytes.subarray(payloadIndex)
      const resolved2 = resolveAdmission(message)
      if (!resolved2)
        return
      const [registration, scope] = resolved2
      const queueKey = scope
        ? `${type}\x00${scope[0]}`
        : type
      const hasGate = Boolean(scope ? scope[2] : registration.receiveGate)
      if (registration.receiver && !hasGate && !peers.get(peerId)?.inlineQueues.has(queueKey)) {
        let payload
        try {
          payload = decodePayload(dataSlice, format, true)
        }
        catch {
          failPeer(peerId, invalidPayloadMsg)
          return
        }
        deliverPayload(registration, payload, peerId, metadata)
        return
      }
      if (!registration.receiver && !hasGate && !peers.get(peerId)?.inlineQueues.has(queueKey)) {
        bufferPreListenerInline(message, dataSlice)
        return
      }
      const transfer2 = {
        ...createTransferBase(message, scope),
        kind: 'inline',
        queueKey,
        state: {
          phase: 'pending',
          data: dataSlice.slice(),
        },
      }
      if (enqueueTransfer(transfer2, true)) {
        drainInline(peerId, queueKey)
        ensureIdleTimer(transfer2)
      }
      return
    }
    if (peers.get(peerId)?.bulkTransfers.has(transferId)) {
      failPeer(peerId, 'duplicate action offer')
      return
    }
    const resolved = resolveAdmission(message, transferId)
    if (!resolved)
      return
    const transfer = {
      ...createTransferBase(message, resolved[1]),
      kind: 'bulk',
      transferId,
      chunkSize: flags === 1
        ? maxChunkSize
        : minChunkSize,
      state: { phase: 'closed' },
    }
    if (enqueueTransfer(transfer))
      drain()
  }
  return {
    makeWireAction,
    handleData,
    clearPeer,
  }
}

// node_modules/@trystero-p2p/core/dist/peer-transport.mjs
let backpressureWaitTimeoutMs = 1e4
let waitForBufferedAmountLow = (channel, signal, timeoutMs = backpressureWaitTimeoutMs) => {
  if (signal?.aborted)
    return false
  if (channel.readyState !== 'open' || channel.bufferedAmount <= (channel.bufferedAmountLowThreshold ?? 0))
    return channel.readyState === 'open'
  return new Promise((res) => {
    let settled = false
    let timeout = null
    const abortCleanup = new AbortController()
    const onBufferLow = () => finish(true)
    const onCloseOrError = () => finish(false)
    const toggleChannel = (op2) => {
      channel[op2]('bufferedamountlow', onBufferLow)
      channel[op2]('close', onCloseOrError)
      channel[op2]('error', onCloseOrError)
    }
    const finish = (didDrain) => {
      if (settled)
        return
      settled = true
      toggleChannel('removeEventListener')
      abortCleanup.abort()
      timeout = resetTimer(timeout)
      res(didDrain)
    }
    timeout = setTimeout(finish, timeoutMs, false)
    unrefTimer(timeout)
    toggleChannel('addEventListener')
    signal?.addEventListener('abort', onCloseOrError, {
      once: true,
      signal: abortCleanup.signal,
    })
    if (channel.readyState !== 'open' || signal?.aborted) {
      finish(false)
      return
    }
    if (channel.bufferedAmount <= (channel.bufferedAmountLowThreshold ?? 0))
      finish(true)
  })
}
let destroyAfterFlush = (peer, graceMs = 40, capMs = 150, onDone) => {
  if (peer.isDead) {
    onDone?.()
    return noOp2
  }
  peer.setHandlers({
    connect: noOp2,
    data: noOp2,
    stream: noOp2,
    close: noOp2,
    error: noOp2,
  })
  const channel = peer.channel
  if (!channel || channel.readyState !== 'open') {
    peer.destroy()
    onDone?.()
    return noOp2
  }
  const hasEventTarget = typeof channel.addEventListener === 'function'
  let state
  const finish = () => {
    switch (state.phase) {
      case 'done':
        return
      case 'grace-hold':
        resetTimer(state.graceTimer)
        resetTimer(state.capTimer)
        break
      case 'draining':
        resetTimer(state.capTimer)
        break
      default:
        unreachable(state)
    }
    state = { phase: 'done' }
    if (hasEventTarget) {
      channel.removeEventListener('bufferedamountlow', maybeFinish)
      channel.removeEventListener('close', finish)
      channel.removeEventListener('error', finish)
    }
    peer.destroy()
    onDone?.()
  }
  const isBufferDrained = () => channel.readyState !== 'open' || typeof channel.bufferedAmount !== 'number' || channel.bufferedAmount <= 0
  const maybeFinish = () => {
    if (state.phase === 'draining' && isBufferDrained())
      finish()
  }
  const capTimer = setTimeout(finish, Math.max(graceMs, capMs))
  unrefTimer(capTimer)
  if (graceMs > 0) {
    const graceTimer = setTimeout(() => {
      if (state.phase === 'grace-hold') {
        state = {
          phase: 'draining',
          capTimer: state.capTimer,
        }
        maybeFinish()
      }
    }, graceMs)
    unrefTimer(graceTimer)
    state = {
      phase: 'grace-hold',
      graceTimer,
      capTimer,
    }
  }
  else {
    state = {
      phase: 'draining',
      capTimer,
    }
  }
  if (hasEventTarget) {
    try {
      channel.bufferedAmountLowThreshold = 0
    }
    catch {}
    channel.addEventListener('bufferedamountlow', maybeFinish)
    channel.addEventListener('close', finish)
    channel.addEventListener('error', finish)
  }
  if (graceMs <= 0)
    maybeFinish()
  return finish
}
let createDirectPeerTransport = (peer, isCurrent) => ({
  get isOpen() {
    const channelState = peer.channel?.readyState
    return (!isCurrent || isCurrent()) && !peer.isDead && channelState !== 'closing' && channelState !== 'closed'
  },
  get bufferedAmount() {
    return typeof peer.channel?.bufferedAmount === 'number'
      ? peer.channel.bufferedAmount
      : 0
  },
  get maxBulkFrameBytes() {
    const sctpMax = peer.connection?.sctp?.maxMessageSize
    return typeof sctpMax === 'number' && Number.isFinite(sctpMax) && sctpMax >= 65536
      ? maxBulkFrameBytes
      : maxActionFrameBytes
  },
  sendFrame: (bytes) => {
    peer.sendData(bytes)
  },
  waitForDrain: (signal) => {
    if (signal?.aborted || isCurrent && !isCurrent() || peer.isDead)
      return false
    if (!peer.channel)
      return true
    return waitForBufferedAmountLow(peer.channel, signal)
  },
  close: () => peer.destroy(),
})

// node_modules/@trystero-p2p/core/dist/signal-handler.mjs
let signalKeys = [
  'offer',
  'answer',
  'candidate',
]
let maxSignalMessageChars = 131072
let maxSignalOfferIdChars = 64
let maxSignalSdpChars = 65536
let maxSignalCandidateChars = 4096
let maxTrackedSignalPeers = 256
let decryptErrDedupeTtlMs = 60000
let signalPeerIdPattern = /^[0-9A-Z]{20}$/i
let signalIdPattern = /^[\w.~:!-]{1,64}$/
let buildSignalAad = (type, peerId, offerId) => `${type}|${peerId}|${offerId}`
let isValidSignalId = (value, maxLen) => typeof value === 'string' && value.length > 0 && value.length <= maxLen && signalIdPattern.test(value)
let isValidSignalPeerId = value => typeof value === 'string' && signalPeerIdPattern.test(value)
let isValidSignalOfferId = value => isValidSignalId(value, maxSignalOfferIdChars)
let toPayload = (msg) => {
  if (typeof msg === 'string') {
    if (msg.length > maxSignalMessageChars)
      return null
    try {
      const parsed = fromJson(msg)
      return isObj(parsed)
        ? parsed
        : null
    }
    catch {
      return null
    }
  }
  return isObj(msg)
    ? msg
    : null
}
let getString = (payload, key) => typeof payload[key] === 'string' && payload[key]
  ? payload[key]
  : undefined
let isPeerHandle = value => Boolean(value && typeof value === 'object' && typeof value.signal === 'function' && typeof value.destroy === 'function' && typeof value.setHandlers === 'function')
let parseSignalEnvelope = (msg) => {
  const payload = toPayload(msg)
  if (!payload)
    return null
  const isRawString = typeof msg === 'string'
  const hasSignalContent = signalKeys.some(k => (k in payload))
  if ('peerId' in payload && !isValidSignalPeerId(payload.peerId) || (hasSignalContent || payload.offerId !== undefined) && !isValidSignalOfferId(payload.offerId) || signalKeys.some((k) => {
    if (!(k in payload))
      return false
    const val = payload[k]
    return typeof val !== 'string' || val === '' || val.length > (k === 'candidate'
      ? maxSignalCandidateChars
      : maxSignalSdpChars)
  }) || 'peer' in payload && (isRawString || payload.peer !== undefined && !isPeerHandle(payload.peer))) {
    return null
  }
  return [
    getString(payload, 'peerId') ?? '',
    getString(payload, 'offer'),
    getString(payload, 'answer'),
    getString(payload, 'candidate'),
    getString(payload, 'offerId'),
    isPeerHandle(payload.peer)
      ? payload.peer
      : undefined,
  ]
}
let hasTurnServer = config => hasIceUrl([
  ...config.turnConfig ?? [],
  ...config.rtcConfig?.iceServers ?? [],
], /^turns?:/i)
let isDeadConnState = s => s === 'closed' || s === 'failed'
let getConnectedPeerHealth = (peer) => {
  const { connection: pc2, channel: ch } = peer
  return peer.isDead || isDeadConnState(pc2.connectionState) || isDeadConnState(pc2.iceConnectionState) || ch?.readyState === 'closing' || ch?.readyState === 'closed'
    ? 'stale'
    : !ch || ch.readyState !== 'open'
        ? 'transient'
        : 'live'
}
let offerPostAnswerTtlMs = 23333
let offerTtl = 57333
let offerIdSize = 12
let disconnectedPeerGraceMs = 7533
let answeringTtlMs = 23333
let isSlotAnnounceable = slot => !slot || slot.phase === 'exhausted'
let hasCandidateSender = slot => slot?.phase === 'retrying' || slot?.phase === 'exhausted'
let clearRelaySlots = (slots) => {
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i]
    if (slot?.phase === 'retrying')
      resetTimer(slot.retryTimer)
    slots[i] = undefined
  }
  slots.length = 0
}
let freezeRelayRetriesKeepSenders = (slots) => {
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i]
    if (!slot)
      continue
    switch (slot.phase) {
      case 'reserved':
        slots[i] = undefined
        break
      case 'retrying':
        resetTimer(slot.retryTimer)
        slots[i] = {
          phase: 'exhausted',
          sendCandidate: slot.sendCandidate,
        }
        break
      case 'exhausted':
        break
      default:
        unreachable(slot)
    }
  }
}
let clearOfferRelaySlot = (state, relayId) => {
  const current = state.relaySlots[relayId]
  if (!current)
    return
  if (current.phase === 'retrying')
    resetTimer(current.retryTimer)
  state.relaySlots[relayId] = undefined
}
let clearOfferRelayIfReserved = (state, relayId) => {
  if (state?.relaySlots[relayId]?.phase === 'reserved')
    state.relaySlots[relayId] = undefined
}
let hasLiveOutboundOffer = (state, peer, offerId) => (state.outbound.phase === 'advertising' || state.outbound.phase === 'answered') && (!peer || state.outbound.peer === peer) && (offerId === undefined || state.outbound.offerId === offerId)
let hasOutboundActivity = (state) => {
  switch (state.outbound.phase) {
    case 'idle':
      return state.relaySlots.some(Boolean)
    case 'allocating':
    case 'advertising':
    case 'answered':
      return true
    default:
      return unreachable(state.outbound)
  }
}
let countPendingPeerConnections = (peerStates, excludePeerId) => {
  let count = 0
  for (const [id, s] of peerStates) {
    if (id === excludePeerId || s.connection.phase === 'connected')
      continue
    if (s.outbound.phase === 'allocating' || hasLiveOutboundOffer(s) && !s.outbound.peer.isDead)
      count++
    if (s.inbound.phase === 'answering' && !s.inbound.peer.isDead)
      count++
  }
  return count
}
let isPeerStateIdle = s => s.connection.phase === 'disconnected' && s.inbound.phase === 'idle' && !hasOutboundActivity(s)
let prunePeerStates = (peerStates) => {
  for (const [peerId, s] of peerStates) {
    if (isPeerStateIdle(s))
      peerStates.delete(peerId)
  }
}
let counterAnnounceTimestamps = /* @__PURE__ */ new WeakMap()
let destroyAlive = (peer) => {
  if (peer && !peer.isDead)
    peer.destroy()
}
let resetAnsweringState = (state) => {
  counterAnnounceTimestamps.delete(state)
  if (state.inbound.phase === 'answering')
    resetTimer(state.inbound.expiryTimer)
  state.inbound = { phase: 'idle' }
}
let clearAnswering = (state, peer) => {
  if (state.inbound.phase === 'answering' && state.inbound.peer === peer) {
    resetAnsweringState(state)
    if (state.connectedPeer !== peer)
      destroyAlive(peer)
  }
}
let markPeerConnected = (state, physical) => {
  if (state.inbound.phase === 'answering' && state.inbound.peer !== physical)
    destroyAlive(state.inbound.peer)
  resetAnsweringState(state)
  state.connection = {
    phase: 'connected',
    peer: physical,
    unhealthySince: null,
  }
}
let detachConnectedPeer = (state, physical) => {
  if (state?.connection.phase === 'connected' && state.connection.peer === physical)
    state.connection = { phase: 'disconnected' }
}
let clearConnectedPeer = (state) => {
  if (state.connection.phase !== 'connected')
    return
  const { peer } = state.connection
  state.connection = { phase: 'disconnected' }
  destroyAlive(peer)
}
let resetOfferState = (state) => {
  counterAnnounceTimestamps.delete(state)
  clearRelaySlots(state.relaySlots)
  switch (state.outbound.phase) {
    case 'idle':
    case 'allocating':
      break
    case 'advertising':
    case 'answered':
      resetTimer(state.outbound.expiryTimer)
      if (state.outbound.peer !== state.connectedPeer)
        destroyAlive(state.outbound.peer)
      break
    default:
      unreachable(state.outbound)
  }
  state.outbound = { phase: 'idle' }
  state.didReportFailure = false
}
let createPeerState = () => ({
  outbound: { phase: 'idle' },
  inbound: { phase: 'idle' },
  connection: { phase: 'disconnected' },
  relaySlots: [],
  didReportFailure: false,
  get offerPeer() {
    return hasLiveOutboundOffer(this)
      ? this.outbound.peer
      : null
  },
  get answeringPeer() {
    return this.inbound.phase === 'answering'
      ? this.inbound.peer
      : null
  },
  get connectedPeer() {
    return this.connection.phase === 'connected'
      ? this.connection.peer
      : null
  },
})
let getState = (peerStates, peerId) => {
  const existing = peerStates.get(peerId)
  if (existing)
    return existing
  if (peerStates.size >= maxTrackedSignalPeers) {
    let evictKey
    let fallbackKey
    for (const [k, s] of peerStates) {
      if (isPeerStateIdle(s)) {
        evictKey = k
        break
      }
      if (fallbackKey === undefined && s.connection.phase === 'disconnected')
        fallbackKey = k
    }
    const targetKey = evictKey ?? fallbackKey
    if (targetKey !== undefined) {
      const evicted = peerStates.get(targetKey)
      if (evicted) {
        destroyAlive(evicted.answeringPeer)
        resetOfferState(evicted)
        resetAnsweringState(evicted)
      }
      peerStates.delete(targetKey)
    }
  }
  const created = createPeerState()
  peerStates.set(peerId, created)
  return created
}
let createSignalHandler = (ctx) => {
  const { appId, getRoomId, config, peerStates, getRootTopicPlaintext, rootTopicP, selfTopicP, toPlain, toCipher, isLeaving, onError, checkoutOffers, claimLeasedOffer, reclaimLeasedOffer, encryptOffer, initPeer: initPeerFn, connectPeer, disconnectPeer, announceIntervals, announceIntervalMs, getSelfIdNow, selfIdP, onPeerDiscovered, shouldConnectPeer } = ctx
  const relaySignalPeers = []
  const recentDecryptErrors = createBoundedCache(512)
  const dialBackoffs = createBoundedCache(512)
  const inFlightOfferDecrypts = /* @__PURE__ */ new Map()
  const getSelfId = () => selfIdP
  const peerTopicOf = peerId => hashTopic(topicPath(getRootTopicPlaintext(), peerId))
  const atPendingCap = peerId => countPendingPeerConnections(peerStates, peerId) >= 64
  const reportSdpFailure = (state, peerId) => {
    if (isLeaving() || state.connection.phase === 'connected' || state.didReportFailure)
      return
    state.didReportFailure = true
    const turnConfigured = hasTurnServer(config)
    onError?.({
      code: 'peer-connect-failed',
      peerId,
      turnConfigured,
      message: `could not connect to peer ${peerId} after exchanging SDP; ${turnConfigured ? 'verify TURN server URLs and credentials' : 'configure TURN via turnConfig or rtcConfig.iceServers'}`,
      appId,
      roomId: getRoomId(),
    })
  }
  const reportDecryptErr = (peerId, stage, cause) => {
    const key = `${peerId}:${stage}`
    const now = Date.now()
    const prev = recentDecryptErrors.get(key)
    if (prev !== undefined && now - prev < decryptErrDedupeTtlMs)
      return
    recentDecryptErrors.set(key, now)
    onError?.({
      code: 'decrypt-failed',
      peerId,
      stage,
      message: `failed to decrypt ${stage} (incorrect password or corrupted signal)`,
      appId,
      roomId: getRoomId(),
      cause,
    })
  }
  const createAnsweringExpiryTimer = (peerId, peer) => {
    const timer = setTimeout(() => {
      const current = peerStates.get(peerId)
      if (!current || current.connection.phase === 'connected' || current.inbound.phase !== 'answering' || current.inbound.peer !== peer)
        return
      if (current.inbound.didSendAnswer)
        reportSdpFailure(current, peerId)
      clearAnswering(current, peer)
      prunePeerStates(peerStates)
    }, answeringTtlMs)
    unrefTimer(timer)
    return timer
  }
  const createOfferExpiryTimer = (peerId, offerId, ttlMs = offerTtl) => {
    const timer = setTimeout(() => {
      const current = peerStates.get(peerId)
      if (!current || current.connection.phase === 'connected' || !hasLiveOutboundOffer(current, undefined, offerId))
        return
      if (current.outbound.phase === 'answered')
        reportSdpFailure(current, peerId)
      resetOfferState(current)
      prunePeerStates(peerStates)
    }, ttlMs)
    unrefTimer(timer)
    return timer
  }
  const bindOfferPeerHandlers = (state, peerId, peer, onSignal) => {
    const onClosedOrError = () => {
      if (state.offerPeer === peer && state.connection.phase !== 'connected') {
        if (state.outbound.phase === 'answered')
          reportSdpFailure(state, peerId)
        resetOfferState(state)
      }
      disconnectPeer(peer, peerId)
      prunePeerStates(peerStates)
    }
    peer.setHandlers({
      connect: () => {
        dialBackoffs.delete(peerId)
        connectPeer(peer, peerId)
      },
      ...onSignal
        ? { signal: onSignal }
        : {},
      close: onClosedOrError,
      error: onClosedOrError,
    })
  }
  const ensureOffer = (state, peerId) => {
    switch (state.outbound.phase) {
      case 'advertising':
        return Promise.resolve([
          state.outbound.peer,
          state.outbound.offerSdp,
          state.outbound.offerId,
        ])
      case 'allocating':
        return state.outbound.promise
      case 'answered':
        return Promise.resolve(null)
      case 'idle':
        break
      default:
        return unreachable(state.outbound)
    }
    if (atPendingCap(peerId))
      return Promise.resolve(null)
    const isAllocCanceled = () => isLeaving() || state.outbound.phase !== 'allocating' || state.outbound.promise !== pending
    const allocateOffer = async () => {
      const localSelfId = getSelfIdNow() ?? await getSelfId()
      let firstOffer
      try {
        firstOffer = (await checkoutOffers(1, false, (peer2, oid) => encryptOffer(peer2, localSelfId, oid), offerIdSize))[0]
      }
      catch (error) {
        if (isAllocCanceled())
          return null
        throw error
      }
      if (!firstOffer) {
        if (isAllocCanceled())
          return null
        throw mkErr('failed to allocate offer peer')
      }
      const { peer, offer } = firstOffer
      const offerId = firstOffer.offerId || genId(offerIdSize)
      if (isAllocCanceled()) {
        peer.destroy()
        return null
      }
      const bufferedCandidates = []
      const expiryTimer = createOfferExpiryTimer(peerId, offerId)
      state.didReportFailure = false
      state.outbound = {
        phase: 'advertising',
        peer,
        offerId,
        offerSdp: offer,
        expiryTimer,
        bufferedCandidates,
      }
      bindOfferPeerHandlers(state, peerId, peer, (signal) => {
        if (state.connection.phase !== 'connected' && hasLiveOutboundOffer(state, peer, offerId)) {
          state.outbound.bufferedCandidates.push(signal)
          for (const slot of state.relaySlots) {
            if (hasCandidateSender(slot))
              slot.sendCandidate(signal)
          }
        }
      })
      return [
        peer,
        offer,
        offerId,
      ]
    }
    const pending = allocateOffer().finally(() => {
      if (state.outbound.phase === 'allocating' && state.outbound.promise === pending)
        state.outbound = { phase: 'idle' }
    })
    state.outbound = {
      phase: 'allocating',
      promise: pending,
    }
    return pending
  }
  const transitionOutboundToAnswered = (state, peerId, peer, offerId) => {
    let bufferedCandidates = []
    if (hasLiveOutboundOffer(state)) {
      resetTimer(state.outbound.expiryTimer)
      if (state.outbound.peer === peer && state.outbound.offerId === offerId) {
        bufferedCandidates = state.outbound.bufferedCandidates
        freezeRelayRetriesKeepSenders(state.relaySlots)
      }
      else {
        clearRelaySlots(state.relaySlots)
        if (state.connectedPeer !== state.outbound.peer)
          destroyAlive(state.outbound.peer)
      }
    }
    else {
      clearRelaySlots(state.relaySlots)
    }
    state.outbound = {
      phase: 'answered',
      peer,
      offerId,
      expiryTimer: createOfferExpiryTimer(peerId, offerId, offerPostAnswerTtlMs),
      bufferedCandidates,
    }
  }
  const handleAnnouncement = async (relayId, peerId, signalPeer, retryAttempt = 0) => {
    const state = peerStates.get(peerId)
    if (!state || state.connection.phase === 'connected' || state.inbound.phase !== 'idle' || state.outbound.phase === 'answered') {
      clearOfferRelayIfReserved(state, relayId)
      return
    }
    if (state.relaySlots[relayId]?.phase !== 'reserved')
      return
    let peerTopic
    let offerInfo
    let localSelfId
    try {
      [peerTopic, offerInfo, localSelfId] = await all([
        peerTopicOf(peerId),
        ensureOffer(state, peerId),
        getSelfId(),
      ])
    }
    catch (err) {
      clearOfferRelayIfReserved(state, relayId)
      prunePeerStates(peerStates)
      throw err
    }
    if (!offerInfo) {
      clearOfferRelayIfReserved(state, relayId)
      return
    }
    if (isLeaving()) {
      resetOfferState(state)
      return
    }
    const isStateConnected = s => s.connection.phase === 'connected'
    if (isStateConnected(state) || state.inbound.phase !== 'idle' || state.outbound.phase !== 'advertising' || state.relaySlots[relayId]?.phase !== 'reserved') {
      clearOfferRelayIfReserved(state, relayId)
      return
    }
    const [offerPeer, offerSdp, offerId] = offerInfo
    const sendCandidate = (signal) => {
      if (isLeaving() || state.connection.phase === 'connected' || !hasLiveOutboundOffer(state, offerPeer, offerId) || signal.type !== 'candidate')
        return
      toCipher(signal, localSelfId, offerId).then((enc) => {
        if (!isLeaving() && state.connection.phase !== 'connected' && hasLiveOutboundOffer(state, offerPeer, offerId)) {
          signalPeer(peerTopic, toJson({
            peerId: localSelfId,
            offerId,
            candidate: enc.sdp,
          }))
        }
      }).catch(noOp2)
    }
    const retryTimer = setTimeout(() => {
      if (retryAttempt >= 2 || isLeaving() || state.connection.phase === 'connected' || state.inbound.phase !== 'idle' || state.outbound.phase !== 'advertising' || state.outbound.peer !== offerPeer || state.outbound.offerId !== offerId) {
        const cur = peerStates.get(peerId)
        if (cur && cur.connection.phase !== 'connected') {
          if (retryAttempt >= 2 && hasLiveOutboundOffer(cur, offerPeer, offerId)) {
            cur.relaySlots[relayId] = {
              phase: 'exhausted',
              sendCandidate,
            }
          }
          else {
            clearOfferRelaySlot(cur, relayId)
          }
          prunePeerStates(peerStates)
        }
        return
      }
      state.relaySlots[relayId] = { phase: 'reserved' }
      handleAnnouncement(relayId, peerId, signalPeer, retryAttempt + 1).catch((err) => {
        if (!isLeaving())
          logErr('signal', err)
      })
    }, retryAttempt === 0 && announceIntervals[relayId] === undefined
      ? 2000
      : (announceIntervals[relayId] ?? announceIntervalMs) * 0.9)
    unrefTimer(retryTimer)
    signalPeer(peerTopic, toJson({
      peerId: localSelfId,
      offerId,
      offer: offerSdp,
    }))
    state.relaySlots[relayId] = {
      phase: 'retrying',
      retryTimer,
      sendCandidate,
    }
    state.outbound.bufferedCandidates.forEach(sendCandidate)
  }
  const replayExistingAnswerIfMatch = async (state, relayId, peerId, offer, offerId, signalPeer) => {
    if (state.inbound.phase !== 'answering' || state.inbound.peer.isDead || state.inbound.replay.offer !== offer || state.inbound.replay.offerId !== offerId)
      return
    const { replay } = state.inbound
    const lastSentAt = replay.lastSentAt[relayId]
    if (lastSentAt !== undefined && Date.now() - lastSentAt < 1000)
      return
    replay.lastSentAt[relayId] = Date.now()
    const peerTopic = await peerTopicOf(peerId)
    if (!isLeaving() && state.connection.phase !== 'connected' && state.inbound.phase === 'answering' && state.inbound.replay === replay) {
      const send = (message) => {
        signalPeer(peerTopic, message)
      }
      replay.relays[relayId] = send
      replay.messages.forEach(send)
    }
  }
  const decryptOfferDeduped = (peerId, offer, offerId) => {
    const key = `${peerId}|${offerId}|${offer}`
    const existing = inFlightOfferDecrypts.get(key)
    if (existing)
      return existing
    const task = toPlain({
      type: 'offer',
      sdp: offer,
    }, peerId, offerId).catch((err) => {
      reportDecryptErr(peerId, 'offer', err)
      return null
    }).finally(() => {
      inFlightOfferDecrypts.delete(key)
    })
    inFlightOfferDecrypts.set(key, task)
    return task
  }
  const handleOffer = async (relayId, peerId, offer, offerId, signalPeer) => {
    if (!offerId)
      return
    const localSelfId = getSelfIdNow() ?? await getSelfId()
    if (shouldConnectPeer && !shouldConnectPeer(peerId, 'inbound'))
      return
    const existingState = peerStates.get(peerId)
    if (existingState && (existingState.inbound.phase === 'answering' || existingState.outbound.phase === 'answered'))
      return replayExistingAnswerIfMatch(existingState, relayId, peerId, offer, offerId, signalPeer)
    if (existingState && hasOutboundActivity(existingState) && localSelfId < peerId)
      return
    if (atPendingCap(peerId))
      return
    const plainOffer = await decryptOfferDeduped(peerId, offer, offerId)
    if (!plainOffer || isLeaving())
      return
    const state = getState(peerStates, peerId)
    if (state.connection.phase === 'connected')
      return
    if (state.inbound.phase === 'answering' || state.outbound.phase === 'answered')
      return replayExistingAnswerIfMatch(state, relayId, peerId, offer, offerId, signalPeer)
    if (hasOutboundActivity(state)) {
      if (localSelfId < peerId)
        return
      resetOfferState(state)
    }
    if (atPendingCap(peerId)) {
      prunePeerStates(peerStates)
      return
    }
    const answerPeer = initPeerFn(false, config)
    const replay = {
      offer,
      offerId,
      messages: [],
      lastSentAt: [],
      relays: [],
    }
    replay.lastSentAt[relayId] = Date.now()
    const expiryTimer = createAnsweringExpiryTimer(peerId, answerPeer)
    let preAnswerCandidates = []
    state.didReportFailure = false
    state.inbound = {
      phase: 'answering',
      peer: answerPeer,
      offerId,
      expiryTimer,
      didSendAnswer: false,
      replay,
    }
    const isActiveAnswering = s => !isLeaving() && s.inbound.phase === 'answering' && s.inbound.peer === answerPeer && !answerPeer.isDead
    const onClosedOrError = () => {
      if (state.inbound.phase === 'answering' && state.inbound.peer === answerPeer && state.connection.phase !== 'connected' && state.inbound.didSendAnswer)
        reportSdpFailure(state, peerId)
      clearAnswering(state, answerPeer)
      disconnectPeer(answerPeer, peerId)
      prunePeerStates(peerStates)
    }
    answerPeer.setHandlers({
      connect: () => {
        dialBackoffs.delete(peerId)
        connectPeer(answerPeer, peerId)
      },
      close: onClosedOrError,
      error: onClosedOrError,
    })
    if (answerPeer.isDead) {
      clearAnswering(state, answerPeer)
      prunePeerStates(peerStates)
      return
    }
    const peerTopic = await peerTopicOf(peerId)
    if (!isActiveAnswering(state) || state.inbound.replay !== replay)
      return
    replay.relays[relayId] = (message) => {
      signalPeer(peerTopic, message)
    }
    let publishQueue = Promise.resolve()
    const enqueueEncryptedPublish = (signal) => {
      publishQueue = publishQueue.then(async () => {
        const enc = await toCipher(signal, localSelfId, offerId)
        if (!isActiveAnswering(state))
          return
        const isAnswer = signal.type === 'answer'
        const message = toJson({
          peerId: localSelfId,
          offerId,
          ...isAnswer
            ? { answer: enc.sdp }
            : { candidate: enc.sdp },
        })
        const now = Date.now()
        replay.messages.push(message)
        replay.relays.forEach((send, id) => {
          if (send) {
            replay.lastSentAt[id] = now
            send(message)
          }
        })
        if (isAnswer && preAnswerCandidates) {
          state.inbound.didSendAnswer = true
          const queued = preAnswerCandidates
          preAnswerCandidates = null
          queued.forEach(enqueueEncryptedPublish)
        }
      }).catch(noOp2)
    }
    answerPeer.setHandlers({
      signal: (signal) => {
        if (!isActiveAnswering(state) || signal.type !== 'answer' && signal.type !== 'candidate')
          return
        if (signal.type === 'candidate' && preAnswerCandidates)
          preAnswerCandidates.push(signal)
        else
          enqueueEncryptedPublish(signal)
      },
    })
    await answerPeer.signal(plainOffer)
  }
  const handleCandidate = async (peerId, candidate, offerId, peer) => {
    if (!offerId)
      return
    const state = peerStates.get(peerId)
    if (!peer && !state?.offerPeer && !state?.answeringPeer)
      return
    let plainCandidate
    try {
      plainCandidate = await toPlain({
        type: candidateType,
        sdp: candidate,
      }, peerId, offerId)
    }
    catch {
      return
    }
    const currentState = peerStates.get(peerId)
    const targetPeer = peer && !peer.isDead
      ? peer
      : currentState && hasLiveOutboundOffer(currentState, undefined, offerId)
        ? currentState.outbound.peer
        : currentState?.inbound.phase === 'answering' && currentState.inbound.offerId === offerId
          ? currentState.inbound.peer
          : null
    if (targetPeer && !targetPeer.isDead)
      targetPeer.signal(plainCandidate)
  }
  const handleAnswer = async (peerId, answer, offerId, peer) => {
    if (!offerId)
      return
    if (shouldConnectPeer && !shouldConnectPeer(peerId, peer ? 'outbound' : 'inbound')) {
      if (peer) {
        reclaimLeasedOffer(peer)
        destroyAlive(peer)
      }
      else {
        const currentState = peerStates.get(peerId)
        if (currentState && hasLiveOutboundOffer(currentState, undefined, offerId))
          resetOfferState(currentState)
      }
      return
    }
    const localSelfId = getSelfIdNow() ?? await getSelfId()
    let plainAnswer
    try {
      plainAnswer = await toPlain({
        type: 'answer',
        sdp: answer,
      }, peerId, offerId)
    }
    catch (err) {
      if (peer) {
        reclaimLeasedOffer(peer)
        destroyAlive(peer)
      }
      reportDecryptErr(peerId, 'answer', err)
      return
    }
    if (peer) {
      if (!claimLeasedOffer(peer) || peer.isDead) {
        destroyAlive(peer)
        return
      }
      const state2 = getState(peerStates, peerId)
      if (state2.connection.phase === 'connected' || state2.outbound.phase === 'answered' || state2.inbound.phase === 'answering' && !state2.inbound.peer.isDead && localSelfId > peerId) {
        peer.destroy()
        return
      }
      if (state2.inbound.phase === 'answering')
        clearAnswering(state2, state2.inbound.peer)
      resetOfferState(state2)
      transitionOutboundToAnswered(state2, peerId, peer, offerId)
      bindOfferPeerHandlers(state2, peerId, peer)
      peer.signal(plainAnswer)
      return
    }
    const state = peerStates.get(peerId)
    if (!state || state.outbound.phase !== 'advertising' || state.outbound.offerId !== offerId || state.outbound.peer.isDead)
      return
    const offerPeer = state.outbound.peer
    transitionOutboundToAnswered(state, peerId, offerPeer, offerId)
    offerPeer.signal(plainAnswer)
  }
  const sendDirectPing = (peerId, localSelfId, state, signalPeer) => peerTopicOf(peerId).then((peerSelfTopic) => {
    if (!isLeaving() && state.connection.phase !== 'connected' && state.inbound.phase === 'idle' && state.outbound.phase !== 'answered')
      signalPeer(peerSelfTopic, toJson({ peerId: localSelfId }))
  })
  return {
    handleMessage: relayId => async (topic, msg, signalPeer) => {
      try {
        if (isLeaving())
          return
        relaySignalPeers[relayId] = signalPeer
        const parsed = parseSignalEnvelope(msg)
        if (!parsed)
          return
        const [peerId, offer, answer, candidate, offerId, peer] = parsed
        const knownSelfId = getSelfIdNow()
        if (!peerId || knownSelfId && peerId === knownSelfId)
          return
        const [rootTopic, selfTopic, localSelfId] = await all([
          rootTopicP,
          selfTopicP,
          getSelfId(),
        ])
        if (peerId === localSelfId || isLeaving() || topic !== rootTopic && topic !== selfTopic)
          return
        onPeerDiscovered?.(peerId, relayId, signalPeer)
        const state = peerStates.get(peerId)
        if (state?.connection.phase === 'connected') {
          const health = getConnectedPeerHealth(state.connection.peer)
          if (health === 'live') {
            state.connection.unhealthySince = null
            return
          }
          if (health === 'stale') {
            clearConnectedPeer(state)
          }
          else {
            const nowMs = Date.now()
            if (nowMs - (state.connection.unhealthySince ??= nowMs) < disconnectedPeerGraceMs)
              return
            clearConnectedPeer(state)
          }
        }
        if (!offer && !answer && !candidate) {
          if (shouldConnectPeer && !shouldConnectPeer(peerId, 'outbound') || !peerStates.has(peerId) && atPendingCap(peerId))
            return
          const announceState = getState(peerStates, peerId)
          if (announceState.inbound.phase !== 'idle' || announceState.connection.phase === 'connected' || announceState.outbound.phase === 'answered')
            return
          if (localSelfId >= peerId && !announceState.offerPeer) {
            let lastSentByRelay = counterAnnounceTimestamps.get(announceState)
            if (!lastSentByRelay) {
              lastSentByRelay = []
              counterAnnounceTimestamps.set(announceState, lastSentByRelay)
            }
            const lastSentAt = lastSentByRelay[relayId]
            if (lastSentAt !== undefined && Date.now() - lastSentAt < 1000)
              return
            lastSentByRelay[relayId] = Date.now()
            await sendDirectPing(peerId, localSelfId, announceState, signalPeer)
            return
          }
          if (isSlotAnnounceable(announceState.relaySlots[relayId])) {
            announceState.relaySlots[relayId] = { phase: 'reserved' }
            await handleAnnouncement(relayId, peerId, signalPeer)
          }
          return
        }
        if (offer) {
          await handleOffer(relayId, peerId, offer, offerId, signalPeer)
          return
        }
        if (candidate) {
          await handleCandidate(peerId, candidate, offerId, peer)
          return
        }
        if (answer)
          await handleAnswer(peerId, answer, offerId, peer)
      }
      catch (err) {
        if (!isLeaving())
          logErr('signal', err)
      }
    },
    dialPeer: (peerId) => {
      if (!isValidSignalPeerId(peerId))
        return
      getSelfId().then((localSelfId) => {
        if (isLeaving() || !peerId || peerId === localSelfId || shouldConnectPeer && !shouldConnectPeer(peerId, 'outbound') || !peerStates.has(peerId) && atPendingCap(peerId))
          return
        const state = getState(peerStates, peerId)
        if (state.connection.phase === 'connected' || state.inbound.phase !== 'idle' || state.outbound.phase !== 'idle' || !relaySignalPeers.some(Boolean))
          return
        const now = Date.now()
        const backoff = dialBackoffs.get(peerId)
        if (backoff && now < backoff[1])
          return
        const attempts = (backoff?.[0] ?? 0) + 1
        dialBackoffs.set(peerId, [attempts, now + Math.min(60000, 2000 * 2 ** (attempts - 1))])
        relaySignalPeers.forEach((signalPeer, relayId) => {
          if (!signalPeer)
            return
          if (localSelfId < peerId) {
            if (state.outbound.phase !== 'answered' && isSlotAnnounceable(state.relaySlots[relayId])) {
              state.relaySlots[relayId] = { phase: 'reserved' }
              handleAnnouncement(relayId, peerId, signalPeer).catch((err) => {
                if (!isLeaving())
                  logErr('signal', err)
              })
            }
          }
          else {
            sendDirectPing(peerId, localSelfId, state, signalPeer).catch(noOp2)
          }
        })
      }).catch((err) => {
        if (!isLeaving())
          logErr('signal', err)
      })
    },
  }
}
// node_modules/@trystero-p2p/core/dist/offer-manager.mjs
let offerLeaseTtlMs = 180000
let defaultOfferIdSize = 20
let offerRoomLeftErr = /* @__PURE__ */ mkErr('room left while preparing offer')
let createOfferManager = (makeOffer) => {
  const leaseStates = /* @__PURE__ */ new WeakMap()
  const activeLeases = /* @__PURE__ */ new Set()
  let destroyed = false
  const closeLease = (peer) => {
    const entry = leaseStates.get(peer)
    if (entry?.phase === 'leased')
      resetTimer(entry.timer)
    activeLeases.delete(peer)
    leaseStates.set(peer, { phase: 'closed' })
    peer.destroy()
  }
  const claimLeased = (peer) => {
    if (destroyed || peer.isDead)
      return false
    const entry = leaseStates.get(peer)
    if (!entry)
      return true
    switch (entry.phase) {
      case 'leased':
        resetTimer(entry.timer)
        activeLeases.delete(peer)
        leaseStates.set(peer, { phase: 'claimed' })
        return true
      case 'claimed':
        return true
      case 'closed':
        return false
      default:
        return unreachable(entry)
    }
  }
  const reclaimLeased = (peer) => {
    if (leaseStates.get(peer)?.phase === 'leased')
      closeLease(peer)
  }
  const checkout = (n, leaseOffers, encryptOffer, offerIdSize2 = defaultOfferIdSize) => {
    const toRecord = async (didRetry = false) => {
      if (destroyed)
        throw offerRoomLeftErr
      const peer = makeOffer()
      const offerId = genId(offerIdSize2)
      try {
        const offer = await encryptOffer(peer, offerId)
        if (destroyed)
          throw offerRoomLeftErr
        if (leaseOffers) {
          const timer = setTimeout(() => {
            if (leaseStates.get(peer)?.phase === 'leased')
              closeLease(peer)
          }, offerLeaseTtlMs)
          unrefTimer(timer)
          leaseStates.set(peer, {
            phase: 'leased',
            timer,
          })
          activeLeases.add(peer)
          return {
            peer,
            offer,
            offerId,
            claim: () => {
              claimLeased(peer)
            },
            reclaim: () => reclaimLeased(peer),
          }
        }
        return {
          peer,
          offer,
          offerId,
        }
      }
      catch (error) {
        peer.destroy()
        if (!didRetry && !destroyed)
          return toRecord(true)
        throw error
      }
    }
    return all(alloc(n, () => toRecord()))
  }
  return {
    checkout,
    getOffers: (n, encryptOffer) => checkout(n, true, encryptOffer),
    claimLeased,
    reclaimLeased,
    destroy: () => {
      if (destroyed)
        return
      destroyed = true
      for (const peer of Array.from(activeLeases))
        closeLease(peer)
    },
  }
}

// node_modules/@trystero-p2p/core/dist/peer.mjs
let iceTimeout = 15000
let iceCandidateSettleMs = 150
let disconnectedCloseDelayMs = 5000
let iceCandidateEvent = 'icecandidate'
let iceStateEvent = 'icegatheringstatechange'
let iceConnectionStateEvent = 'iceconnectionstatechange'
let offerType = 'offer'
let answerType = 'answer'
let outOfRangePattern = /out of range/i
let maxPendingRemoteCandidates = 128
let maxRemoteCandidateSdpLength = 8192
let peer_default = (initiator, config) => {
  const { trickleIce, rtcConfig, rtcPolyfill, turnConfig } = config
  const iceServers = [
    ...rtcConfig?.iceServers ?? defaultIceServers,
    ...turnConfig ?? [],
  ]
  const pc2 = new (rtcPolyfill ?? RTCPeerConnection)({
    ...rtcConfig,
    iceServers,
  })
  let connectHandler
  let closeHandler
  let errorHandler
  const pendingIceGathering = /* @__PURE__ */ new Set()
  const shouldTrickleIce = trickleIce !== false
  const pendingRemoteCandidates = []
  let activeCandidateFlush = null
  const streamSenders = /* @__PURE__ */ new WeakMap()
  const trackSender = (stream, sender) => {
    let senders = streamSenders.get(stream)
    if (!senders) {
      senders = /* @__PURE__ */ new Set()
      streamSenders.set(stream, senders)
    }
    senders.add(sender)
  }
  let lifecycle = { phase: 'open' }
  let negotiation = { phase: 'idle' }
  let offerGeneration = 0
  let dataState = { phase: 'unbound-idle' }
  let signalHandler
  const pendingSignals = []
  let streamHandler
  const pendingStreams = []
  let dataChannel = null
  let settledOffer
  let resolveInitialOffer = null
  const initialOfferP = initiator
    ? new Promise((resolve) => {
        resolveInitialOffer = resolve
      })
    : undefined
  const settleInitialOffer = (signal) => {
    if (resolveInitialOffer) {
      const resolve = resolveInitialOffer
      resolveInitialOffer = null
      settledOffer = signal
      resolve(signal)
    }
  }
  const clearDisconnectedGrace = () => {
    if (lifecycle.phase === 'disconnected-grace') {
      resetTimer(lifecycle.timer)
      lifecycle = { phase: 'open' }
    }
  }
  const emitClose = () => {
    if (lifecycle.phase === 'closed')
      return
    if (lifecycle.phase === 'disconnected-grace')
      resetTimer(lifecycle.timer)
    lifecycle = { phase: 'closed' }
    offerGeneration += 1
    negotiation = { phase: 'idle' }
    settleInitialOffer()
    if (dataState.phase === 'unbound-buffering') {
      resetTimer(dataState.deadlineTimer)
      dataState.queue.length = 0
    }
    dataState = { phase: 'closed' }
    signalHandler = undefined
    pendingSignals.length = 0
    streamHandler = undefined
    pendingStreams.length = 0
    pendingRemoteCandidates.length = 0
    pendingIceGathering.forEach(finish => finish())
    closeHandler?.()
  }
  const isClosed = () => {
    if (lifecycle.phase !== 'closed' && pc2.connectionState === 'closed')
      emitClose()
    return lifecycle.phase === 'closed'
  }
  const emitSignal = (signal) => {
    if (isClosed())
      return
    if (signal.type === offerType) {
      const wasInitialOfferPending = resolveInitialOffer !== null
      settleInitialOffer(signal)
      if (wasInitialOfferPending && !signalHandler && !pc2.remoteDescription)
        return
    }
    if (signalHandler)
      signalHandler(signal)
    else
      pendingSignals.push(signal)
  }
  const appendSignalHandler = (handler) => {
    if (isClosed())
      return
    if (signalHandler) {
      const prev = signalHandler
      signalHandler = (sig) => {
        prev(sig)
        handler(sig)
      }
      return
    }
    signalHandler = handler
    for (const queued of pendingSignals.splice(0)) {
      if (isClosed() || !signalHandler)
        break
      signalHandler(queued)
    }
  }
  const localDescriptionSignal = peerConnection => ({
    type: peerConnection.localDescription?.type ?? offerType,
    sdp: peerConnection.localDescription?.sdp ?? '',
  })
  const getRemoteUfrag = () => pc2.remoteDescription?.sdp?.match(/a=ice-ufrag:(\S+)/)?.[1] ?? null
  const canApplyRemoteCandidate = (candidate) => {
    if (!pc2.remoteDescription)
      return false
    const remoteMLineCount = (pc2.remoteDescription.sdp?.match(/^m=/gm) ?? []).length
    if (typeof candidate.sdpMLineIndex === 'number' && remoteMLineCount > 0 && candidate.sdpMLineIndex >= remoteMLineCount)
      return false
    const remoteUfrag = getRemoteUfrag()
    return !(remoteUfrag && candidate.usernameFragment && candidate.usernameFragment !== remoteUfrag)
  }
  const addIceCandidateSafe = async (candidate) => {
    try {
      await pc2.addIceCandidate(candidate)
      return true
    }
    catch (err) {
      if (err instanceof Error && outOfRangePattern.test(err.message) && typeof candidate.sdpMLineIndex === 'number')
        return false
      throw err
    }
  }
  const queueRemoteCandidate = (candidate) => {
    if (isClosed())
      return
    if (pendingRemoteCandidates.length >= maxPendingRemoteCandidates)
      pendingRemoteCandidates.shift()
    pendingRemoteCandidates.push(candidate)
  }
  const flushPendingRemoteCandidates = async () => {
    if (isClosed() || !pc2.remoteDescription)
      return
    if (activeCandidateFlush) {
      await activeCandidateFlush
      if (isClosed() || !pc2.remoteDescription)
        return
    }
    if (!pendingRemoteCandidates.length)
      return
    const runFlush = (async () => {
      const stillPending = []
      try {
        while (!isClosed() && pc2.remoteDescription && pendingRemoteCandidates.length > 0) {
          const remoteUfrag = getRemoteUfrag()
          for (const candidate of pendingRemoteCandidates.splice(0)) {
            if (isClosed())
              return
            if (remoteUfrag && candidate.usernameFragment && candidate.usernameFragment !== remoteUfrag)
              continue
            if (!canApplyRemoteCandidate(candidate) || !await addIceCandidateSafe(candidate))
              stillPending.push(candidate)
          }
        }
      }
      finally {
        if (!isClosed() && stillPending.length > 0) {
          const tail = pendingRemoteCandidates.splice(0)
          for (const item of [
            ...stillPending,
            ...tail,
          ])
            queueRemoteCandidate(item)
        }
        activeCandidateFlush = null
      }
    })()
    activeCandidateFlush = runFlush
    await runFlush
  }
  const addRemoteCandidate = async (candidate) => {
    if (activeCandidateFlush || !canApplyRemoteCandidate(candidate)) {
      queueRemoteCandidate(candidate)
      return
    }
    if (!await addIceCandidateSafe(candidate))
      queueRemoteCandidate(candidate)
  }
  const setupDataChannel = (channel) => {
    channel.binaryType = 'arraybuffer'
    channel.bufferedAmountLowThreshold = 65535
    const failData = () => {
      warn('excessive pre-handler data; disconnecting peer')
      channel.close()
      pc2.close()
      emitClose()
    }
    channel.onmessage = (e) => {
      if (dataChannel !== channel || dataState.phase === 'closed')
        return
      const data = e.data
      const maxFrameBytes = dataState.phase === 'bound'
        ? maxBulkFrameBytes
        : maxRoomFrameBytes
      if (!(data instanceof ArrayBuffer) && !ArrayBuffer.isView(data) || data.byteLength > maxFrameBytes) {
        failData()
        return
      }
      switch (dataState.phase) {
        case 'bound':
          dataState.handler(data)
          break
        case 'unbound-idle': {
          const deadlineTimer = setTimeout(failData, pendingDataTimeoutMs)
          unrefTimer(deadlineTimer)
          dataState = {
            phase: 'unbound-buffering',
            queue: [data],
            deadlineTimer,
          }
          break
        }
        case 'unbound-buffering':
          if (dataState.queue.length >= 64) {
            failData()
            return
          }
          dataState.queue.push(data)
          break
        default:
          unreachable(dataState)
      }
    }
    channel.onopen = () => {
      if (dataChannel === channel && !isClosed())
        connectHandler?.()
    }
    channel.onclose = () => {
      if (dataChannel === channel)
        emitClose()
    }
    channel.onerror = ({ error }) => {
      if (dataChannel !== channel || isClosed() || error?.errorDetail === 'sctp-failure' && (error.sctpCauseCode === 12 || /^User-Initiated Abort\b/.test(error.message)))
        return
      errorHandler?.(toError(error, 'data channel error'))
    }
  }
  const expectsTurnCandidate = hasIceUrl(iceServers, /^turns?:/i)
  const expectsStunCandidate = !expectsTurnCandidate && hasIceUrl(iceServers, /^stuns?:/i)
  const targetCandidatePattern = expectsTurnCandidate
    ? /\btyp relay\b/
    : expectsStunCandidate ? /\btyp (?:srflx|relay|prflx)\b/ : /\btyp (?:host|srflx|relay|prflx)\b/
  const waitForIceGathering = async (peerConnection) => {
    await new Promise((resolve) => {
      let done = false
      let settleTimeout = null
      const finish = () => {
        if (done)
          return
        done = true
        resetTimer(timeout)
        resetTimer(settleTimeout)
        peerConnection.removeEventListener(iceStateEvent, checkState)
        peerConnection.removeEventListener(iceCandidateEvent, onCandidate)
        pendingIceGathering.delete(finish)
        resolve()
      }
      const scheduleSettle = (candidateLine = '') => {
        if (done)
          return
        const sdp = `${peerConnection.localDescription?.sdp ?? ''}
${candidateLine}`
        if (targetCandidatePattern.test(sdp)) {
          resetTimer(settleTimeout)
          settleTimeout = setTimeout(finish, iceCandidateSettleMs)
          unrefTimer(settleTimeout)
        }
      }
      const checkState = () => {
        if (peerConnection.iceGatheringState === 'complete' || isClosed())
          finish()
        else
          scheduleSettle()
      }
      const onCandidate = (event) => {
        const { candidate } = event
        if (candidate)
          scheduleSettle(candidate.candidate)
        else
          finish()
      }
      const timeout = setTimeout(finish, iceTimeout)
      unrefTimer(timeout)
      pendingIceGathering.add(finish)
      peerConnection.addEventListener(iceStateEvent, checkState)
      peerConnection.addEventListener(iceCandidateEvent, onCandidate)
      checkState()
    })
    return localDescriptionSignal(peerConnection)
  }
  const readLocalDescription = () => shouldTrickleIce
    ? localDescriptionSignal(pc2)
    : waitForIceGathering(pc2)
  const emitLocalDescriptionSignal = async (expectedGen) => {
    const signal = await readLocalDescription()
    if (isClosed() || expectedGen !== undefined && offerGeneration !== expectedGen)
      return
    emitSignal(signal)
    return signal
  }
  if (initiator) {
    dataChannel = pc2.createDataChannel('data')
    setupDataChannel(dataChannel)
  }
  else {
    pc2.ondatachannel = ({ channel }) => {
      if (dataChannel && dataChannel !== channel) {
        dataChannel.onopen = dataChannel.onclose = dataChannel.onmessage = dataChannel.onerror = null
        dataChannel.close()
      }
      dataChannel = channel
      setupDataChannel(channel)
    }
  }
  const createOffer = async () => {
    if (isClosed() || negotiation.phase !== 'idle' || pc2.signalingState !== 'stable') {
      if (isClosed())
        settleInitialOffer()
      return
    }
    const gen = ++offerGeneration
    negotiation = {
      phase: 'making-offer',
      gen,
    }
    try {
      await pc2.setLocalDescription()
      if (isClosed() || offerGeneration !== gen)
        return
      return await emitLocalDescriptionSignal(gen)
    }
    catch (err) {
      if (offerGeneration !== gen)
        return
      settleInitialOffer()
      errorHandler?.(toError(err, 'failed to create local offer'))
    }
    finally {
      if (negotiation.phase === 'making-offer' && negotiation.gen === gen)
        negotiation = { phase: 'idle' }
    }
  }
  pc2.onnegotiationneeded = () => {
    createOffer()
  }
  pc2.onicecandidate = ({ candidate }) => {
    if (!shouldTrickleIce || !candidate || isClosed())
      return
    const candidatePayload = typeof candidate.toJSON === 'function'
      ? candidate.toJSON()
      : {
          candidate: candidate.candidate,
          sdpMid: candidate.sdpMid,
          sdpMLineIndex: candidate.sdpMLineIndex,
          usernameFragment: candidate.usernameFragment,
        }
    emitSignal({
      type: candidateType,
      sdp: JSON.stringify(candidatePayload),
    })
  }
  const isDisconnectedState = () => pc2.connectionState === 'disconnected' || pc2.iceConnectionState === 'disconnected'
  const handleConnectionStateChange = () => {
    if (lifecycle.phase === 'closed')
      return
    const cs = pc2.connectionState
    const is = pc2.iceConnectionState
    if (cs === 'failed' || cs === 'closed' || is === 'failed' || is === 'closed') {
      emitClose()
      return
    }
    if (cs === 'connected' || cs === 'connecting' || is === 'connected' || is === 'completed' || is === 'checking') {
      clearDisconnectedGrace()
      return
    }
    if (isDisconnectedState() && lifecycle.phase === 'open') {
      const timer = setTimeout(() => {
        if (lifecycle.phase !== 'disconnected-grace')
          return
        lifecycle = { phase: 'open' }
        if (isDisconnectedState())
          emitClose()
      }, disconnectedCloseDelayMs)
      unrefTimer(timer)
      lifecycle = {
        phase: 'disconnected-grace',
        timer,
      }
    }
  }
  pc2.onconnectionstatechange = handleConnectionStateChange
  pc2.addEventListener(iceConnectionStateEvent, handleConnectionStateChange)
  pc2.ontrack = (e) => {
    const stream = e.streams[0]
    if (stream && !isClosed()) {
      if (streamHandler)
        streamHandler(stream)
      else
        pendingStreams.push(stream)
    }
  }
  if (initiator) {
    queueMicrotask(() => {
      if (!isClosed() && negotiation.phase === 'idle' && pc2.signalingState === 'stable' && !pc2.localDescription)
        pc2.onnegotiationneeded?.(new Event('negotiationneeded'))
    })
  }
  return {
    connection: pc2,
    get channel() {
      return dataChannel
    },
    get isDead() {
      return isClosed()
    },
    getOffer: async () => {
      if (!initiator)
        return
      if (resolveInitialOffer !== null)
        return initialOfferP
      if (settledOffer && !pc2.remoteDescription)
        return settledOffer
      return pc2.localDescription?.type === offerType
        ? readLocalDescription()
        : settledOffer
    },
    async signal(sdp) {
      if (isClosed())
        return
      if (sdp.type === 'candidate') {
        if (sdp.sdp.length > maxRemoteCandidateSdpLength)
          return
        try {
          const candidate = JSON.parse(sdp.sdp)
          if (candidate && typeof candidate === 'object')
            await addRemoteCandidate(candidate)
        }
        catch (err) {
          errorHandler?.(toError(err, 'failed to parse remote candidate'))
        }
        return
      }
      if (dataChannel?.readyState === 'open' && !sdp.sdp?.includes('a=rtpmap'))
        return
      try {
        const rtcSdp = { ...sdp }
        if (sdp.type === offerType) {
          const isCollision = negotiation.phase === 'making-offer' || pc2.signalingState !== 'stable' && negotiation.phase !== 'applying-remote-answer'
          if (isCollision && initiator)
            return
          offerGeneration += 1
          if (negotiation.phase === 'making-offer')
            negotiation = { phase: 'idle' }
          if (isCollision && pc2.signalingState !== 'stable') {
            await all([
              pc2.setLocalDescription({ type: 'rollback' }),
              pc2.setRemoteDescription(rtcSdp),
            ])
          }
          else {
            await pc2.setRemoteDescription(rtcSdp)
          }
          await flushPendingRemoteCandidates()
          await pc2.setLocalDescription()
          return await emitLocalDescriptionSignal()
        }
        if (sdp.type === answerType) {
          negotiation = { phase: 'applying-remote-answer' }
          try {
            await pc2.setRemoteDescription(rtcSdp)
            await flushPendingRemoteCandidates()
          }
          finally {
            if (negotiation.phase === 'applying-remote-answer')
              negotiation = { phase: 'idle' }
          }
        }
      }
      catch (err) {
        if (!isClosed())
          errorHandler?.(toError(err, 'failed to apply remote signal'))
      }
    },
    sendData: (data) => {
      if (isClosed() || !dataChannel || dataChannel.readyState === 'closing' || dataChannel.readyState === 'closed')
        throw mkErr(peerDisconnectedMsg)
      dataChannel.send(data)
    },
    destroy: () => {
      clearDisconnectedGrace()
      settleInitialOffer()
      dataChannel?.close()
      if (pc2.connectionState !== 'closed')
        pc2.close()
      emitClose()
    },
    setHandlers: (newHandlers) => {
      if ('connect' in newHandlers)
        connectHandler = newHandlers.connect
      if ('close' in newHandlers)
        closeHandler = newHandlers.close
      if ('error' in newHandlers)
        errorHandler = newHandlers.error
      if ('data' in newHandlers && dataState.phase !== 'closed') {
        const nextDataHandler = newHandlers.data
        if (nextDataHandler) {
          let queuedData = []
          if (dataState.phase === 'unbound-buffering') {
            resetTimer(dataState.deadlineTimer)
            queuedData = dataState.queue.splice(0)
          }
          dataState = {
            phase: 'bound',
            handler: nextDataHandler,
          }
          for (const frame of queuedData) {
            if (dataState.phase !== 'bound')
              break
            dataState.handler(frame)
          }
        }
        else {
          if (dataState.phase === 'unbound-buffering')
            resetTimer(dataState.deadlineTimer)
          dataState = { phase: 'unbound-idle' }
        }
      }
      if (newHandlers.signal)
        appendSignalHandler(newHandlers.signal)
      if ('stream' in newHandlers && !isClosed()) {
        streamHandler = newHandlers.stream
        if (streamHandler) {
          for (const stream of pendingStreams.splice(0)) {
            if (isClosed() || !streamHandler)
              break
            streamHandler(stream)
          }
        }
      }
    },
    addStream: (stream) => {
      stream.getTracks().forEach((track) => {
        const sender = pc2.addTrack(track, stream)
        if (sender)
          trackSender(stream, sender)
      })
    },
    removeStream: (stream) => {
      const senders = streamSenders.get(stream)
      if (senders) {
        streamSenders.delete(stream)
        senders.forEach(sender => pc2.removeTrack(sender))
        return
      }
      const tracks = stream.getTracks()
      pc2.getSenders().forEach((sender) => {
        if (sender.track && tracks.includes(sender.track))
          pc2.removeTrack(sender)
      })
    },
    addTrack: (track, stream) => {
      const sender = pc2.addTrack(track, stream)
      if (sender && stream)
        trackSender(stream, sender)
    },
    removeTrack: (track, stream) => {
      const sender = pc2.getSenders().find(s => s.track === track)
      if (sender) {
        if (stream)
          streamSenders.get(stream)?.delete(sender)
        pc2.removeTrack(sender)
      }
    },
    replaceTrack: (oldTrack, newTrack) => {
      const sender = pc2.getSenders().find(s => s.track === oldTrack)
      if (sender)
        return sender.replaceTrack(newTrack)
    },
  }
}
var defaultIceServers = [
  ...alloc(3, (_, i) => `stun:stun${i || ''}.l.google.com:19302`),
  'stun:stun.cloudflare.com:3478',
].map(url => ({ urls: url }))

// node_modules/@trystero-p2p/core/dist/actions.mjs
let maxConcurrentRequestsPerPeer = 64
let requestFailedMsg = 'request failed'
let getEnvelopeRecord = metadata => isObj(metadata) && typeof metadata.r === 'string'
  ? metadata
  : null
let getRequestMetadata = (metadata) => {
  const record = getEnvelopeRecord(metadata)
  return record
    ? [
        record.r,
        Object.hasOwn(record, 'm')
          ? record.m
          : undefined,
      ]
    : null
}
let getResponseMetadata = (metadata) => {
  const record = getEnvelopeRecord(metadata)
  return record
    ? [
        record.r,
        typeof record.e === 'string'
          ? record.e
          : undefined,
      ]
    : null
}
let withMetadata = (context, metadata) => metadata === undefined
  ? context
  : {
      ...context,
      metadata,
    }
let wrapAuthMetadata = (cert, userMetadata) => cert
  ? {
      [authMetaKey]: cert,
      ...userMetadata === undefined
        ? {}
        : { m: userMetadata },
    }
  : userMetadata
let extractAuthMetadata = (wireMeta) => {
  if (isObj(wireMeta) && authMetaKey in wireMeta) {
    const rawCert = wireMeta[authMetaKey]
    return [
      validateRoleCertificateShape(rawCert)
        ? rawCert
        : undefined,
      Object.hasOwn(wireMeta, 'm')
        ? wireMeta.m
        : undefined,
    ]
  }
  return [undefined, wireMeta]
}
let normalizeRequiredRoles = (roles) => {
  if (roles === undefined)
    return []
  const list = [roles].flat().filter(Boolean)
  if (list.length === 0)
    throw mkErr('action roles must contain at least one non-empty role name')
  return [
    ...new Set(list),
  ].sort()
}
let sameSortedRoles = (a, b) => a.length === b.length && a.every((role, idx) => role === b[idx])
let createActionManager = (deps) => {
  const resolveTransport = deps.getTransport
  const userIdOf = peerId => deps.getPeerUserId
    ? deps.getPeerUserId(peerId)
    : peerId
  const rolesOf = peerId => deps.getPeerRoles
    ? [
        ...deps.getPeerRoles(peerId),
      ]
    : []
  const hasActivePeer = peerId => Boolean(resolveTransport(peerId, false)?.isOpen)
  const publicActions = Object.create(null)
  const internalActions = /* @__PURE__ */ new Map()
  const requestWaiters = /* @__PURE__ */ new Map()
  const activeRequestControllers = /* @__PURE__ */ new Map()
  const { makeWireAction, handleData, clearPeer: clearWirePeer } = createActionWireManager({
    resolveTransport,
    getPeerIds: deps.getPeerIds,
    canReceiveFromPeer: deps.canReceiveFromPeer,
    onPeerError: deps.onPeerError,
    ...deps.broadcastInline
      ? { broadcastInline: deps.broadcastInline }
      : {},
    ...deps.onUnknownType
      ? { onUnknownType: deps.onUnknownType }
      : {},
    ...deps.maxReceiveBytes === undefined
      ? {}
      : { maxReceiveBytes: deps.maxReceiveBytes },
  })
  const toProgressBridge = (handler, metadata) => handler
    ? (progress, peerId) => {
        const res = handler(progress, withMetadata({
          peerId,
          userId: userIdOf(peerId),
        }, metadata))
        if (res && typeof res.then === 'function')
          Promise.resolve(res).catch(err => logErr('progress handler', err))
      }
    : undefined
  const makeInternalAction = (type, options = {}) => {
    const wireType = type.startsWith('@_')
      ? type
      : `${'@_'}${type}`
    const sendToPending = Boolean(options.sendToPending)
    const wireAction = makeWireAction(wireType, options)
    const existing = internalActions.get(wireType)
    if (existing)
      return existing
    const [subProgress, emitProgress, , hasProgressListeners] = createEventEmitter('progress handler')
    const [subMessage, emitMessage] = createEventEmitter('internal action handler', (active) => {
      wireAction.onMessage(active
        ? (payload, peerId, metadata) => {
            emitMessage(payload, withMetadata({
              peerId,
              userId: userIdOf(peerId),
            }, metadata))
          }
        : null)
    })
    const [setReceiveGate, getReceiveGate] = initSingleHandler('onReceive', (handler) => {
      wireAction.onReceive(handler
        ? ctx => handler(withMetadata({
          peerId: ctx.peerId,
          userId: userIdOf(ctx.peerId),
          byteLength: ctx.byteLength,
          signal: ctx.signal,
        }, ctx.metadata))
        : null)
    })
    wireAction.onProgress((progress, peerId, metadata) => {
      if (hasProgressListeners()) {
        emitProgress(progress, withMetadata({
          peerId,
          userId: userIdOf(peerId),
        }, metadata))
      }
    })
    const action = lockMethods({
      send: (data, sendOpts = {}) => wireAction.send(data, deps.resolveSendTarget
        ? deps.resolveSendTarget(sendOpts.target, sendToPending)
        : sendOpts.target, sendOpts.metadata, toProgressBridge(sendOpts.onProgress, sendOpts.metadata), sendOpts.signal),
      onMessage: (handler, listenerOpts) => subMessage(handler, listenerOpts),
      onReceiveProgress: (handler, listenerOpts) => subProgress(handler, listenerOpts),
      onReceive: (handler, listenerOpts) => setReceiveGate(handler ?? getReceiveGate(), listenerOpts),
    }, [
      'onMessage',
      'onReceive',
      'onReceiveProgress',
    ])
    internalActions.set(wireType, action)
    return action
  }
  const closeWaiter = (waiter) => {
    const prev = waiter.state
    switch (prev.phase) {
      case 'done':
        return false
      case 'preparing':
        waiter.state = { phase: 'done' }
        requestWaiters.delete(waiter.requestId)
        prev.controller.abort()
        return true
      case 'active':
        waiter.state = { phase: 'done' }
        resetTimer(prev.timer)
        requestWaiters.delete(waiter.requestId)
        prev.controller.abort()
        return true
      default:
        return unreachable(prev)
    }
  }
  const isWaiterSettled = waiter => waiter.state.phase === 'done'
  const activateWaiter = (waiter, timeoutMs) => {
    if (waiter.state.phase !== 'preparing')
      return false
    let timer = null
    if (timeoutMs !== undefined) {
      timer = setTimeout(() => {
        if (waiter.state.phase === 'active')
          waiter.reject(makeActionError('timeout', 'request timed out'))
      }, timeoutMs)
      unrefTimer(timer)
    }
    waiter.state = {
      phase: 'active',
      controller: waiter.state.controller,
      timer,
    }
    return true
  }
  const clearPeer = (id, error) => {
    clearWirePeer(id)
    const controllers = activeRequestControllers.get(id)
    if (controllers) {
      activeRequestControllers.delete(id)
      controllers.forEach(controller => controller.abort())
    }
    const disconnectedErr = makeActionError('disconnected', toErrorMessage(error, peerDisconnectedMsg))
    for (const waiter of Array.from(requestWaiters.values())) {
      if (waiter.peerId !== id)
        continue
      switch (waiter.state.phase) {
        case 'preparing':
        case 'active':
          waiter.reject(disconnectedErr)
          break
        case 'done':
          break
        default:
          unreachable(waiter.state)
      }
    }
  }
  const matchResponseWaiter = (peerId, metadata) => {
    const parsed = getResponseMetadata(metadata)
    const waiter = parsed
      ? requestWaiters.get(parsed[0])
      : undefined
    return parsed && waiter && waiter.state.phase === 'active' && waiter.peerId === peerId
      ? [parsed, waiter]
      : null
  }
  const responseAction = makeWireAction(`${'@_'}response`, {
    receiveScope: (peerId, metadata) => {
      const matched = matchResponseWaiter(peerId, metadata)
      if (!matched)
        return null
      const [parsed, waiter] = matched
      if (waiter.state.phase !== 'active')
        return null
      const receive = parsed[1] === undefined
        ? waiter.getReceive()
        : null
      return [
        parsed[0],
        waiter.state.controller.signal,
        receive
          ? context => receive({
            byteLength: context.byteLength,
            peerId: context.peerId,
            userId: userIdOf(context.peerId),
            kind: 'response',
            signal: context.signal,
            roles: rolesOf(context.peerId),
          })
          : null,
        (reason) => {
          waiter.reject(makeActionError('rejected', reason))
        },
      ]
    },
  })
  responseAction.onProgress((progress, id, metadata) => {
    const matched = matchResponseWaiter(id, metadata)
    if (matched && matched[0][1] === undefined) {
      matched[1].emitReceiveProgress(progress, {
        peerId: id,
        userId: userIdOf(id),
      })
    }
  })
  responseAction.onMessage((payload, id, metadata) => {
    const matched = matchResponseWaiter(id, metadata)
    if (!matched)
      return
    const [parsed, waiter] = matched
    if (parsed[1] !== undefined)
      waiter.reject(makeActionError('rejected', parsed[1]))
    else
      waiter.resolve(payload)
  })
  const makeActionCore = (type, config, internal) => {
    if (!internal && type.startsWith('@_'))
      throw mkErr(`action namespace "${type}" is reserved for internal protocol use`)
    if (config && (('onMessage' in config) || ('onRequest' in config) || ('onReceive' in config) || ('onReceiveProgress' in config)))
      throw mkErr('makeAction config does not accept event handlers; subscribe via action.on*(fn)')
    const kind = config?.kind ?? 'message'
    const requiredRoles = normalizeRequiredRoles(config?.roles)
    const hasRoleGuard = requiredRoles.length > 0
    const existing = publicActions[type]
    if (existing) {
      if (existing.kind !== kind || existing.internal !== internal || !sameSortedRoles(existing.requiredRoles, requiredRoles))
        throw actionRedefinedErr(type)
      return existing.action
    }
    if (hasRoleGuard)
      deps.registerActionAuthority?.(type, requiredRoles)
    const rawAction = makeWireAction(type)
    const [subProgress, emitProgress, clearProgress, hasProgressListeners] = createEventEmitter('progress handler')
    const extractWireMeta = metadata => extractAuthMetadata(kind === 'request'
      ? getRequestMetadata(metadata)?.[1]
      : metadata)
    const resolveReqPeer = target => (deps.resolveRequestTarget
      ? deps.resolveRequestTarget(target, false)
      : target) ?? target
    const buildPeerContext = (peerId, userMeta) => withMetadata({
      peerId,
      userId: userIdOf(peerId),
      roles: rolesOf(peerId),
    }, userMeta)
    const buildGateContext = (context, userMeta) => ({
      ...buildPeerContext(context.peerId, userMeta),
      byteLength: context.byteLength,
      signal: context.signal,
      kind,
    })
    const syncReceiveGate = () => {
      if (!getReceiveGate() && !hasRoleGuard) {
        rawAction.onReceive(null)
        return
      }
      rawAction.onReceive((context) => {
        const [inlineCert, userMeta] = extractWireMeta(context.metadata)
        if (!hasRoleGuard) {
          const gate = getReceiveGate()
          return gate
            ? gate(buildGateContext(context, userMeta))
            : true
        }
        if (!deps.authorizePeerAction)
          return false
        const authRes = deps.authorizePeerAction(context.peerId, requiredRoles, inlineCert)
        const afterAuth = (allowed) => {
          if (!allowed)
            return false
          const gate = getReceiveGate()
          return gate
            ? gate(buildGateContext(context, userMeta))
            : true
        }
        return typeof authRes === 'boolean'
          ? afterAuth(authRes)
          : authRes.then(afterAuth, () => false)
      })
    }
    const [setReceiveGate, getReceiveGate, clearReceiveGate] = initSingleHandler('onReceive', () => syncReceiveGate())
    syncReceiveGate()
    rawAction.onProgress((progress, peerId, metadata) => {
      if (hasProgressListeners()) {
        const [, userMeta] = extractWireMeta(metadata)
        emitProgress(progress, withMetadata({
          peerId,
          userId: userIdOf(peerId),
        }, userMeta))
      }
    })
    const prepareSendMeta = async (userMeta) => {
      if (!hasRoleGuard)
        return userMeta
      if (!deps.getLocalActionCert)
        throw mkErr(`${insufficientAuthPrefix} for action "${type}": requires [${requiredRoles.join(', ')}]`)
      const cert = await deps.getLocalActionCert(requiredRoles, type)
      return wrapAuthMetadata(cert, userMeta)
    }
    if (kind === 'message') {
      const receiveMessage = (payload, peerId, metadata) => {
        if (hasRoleGuard && (!deps.authorizePeerAction || deps.authorizePeerAction(peerId, requiredRoles) !== true))
          return
        const [, userMeta] = extractAuthMetadata(metadata)
        emitMessage(payload, buildPeerContext(peerId, userMeta))
      }
      const [subMessage, emitMessage, clearMessage] = createEventEmitter('action handler', active => rawAction.onMessage(active ? receiveMessage : null))
      const action = lockMethods({
        send: async (data, options = {}) => {
          throwIfAborted(options.signal)
          const wireMetadata = hasRoleGuard
            ? await prepareSendMeta(options.metadata)
            : options.metadata
          await rawAction.send(data, deps.resolveSendTarget
            ? deps.resolveSendTarget(options.target, false)
            : options.target, wireMetadata, toProgressBridge(options.onProgress, options.metadata), options.signal)
        },
        onMessage: (handler, options) => subMessage(handler, options),
        onReceive: (handler, options) => setReceiveGate(handler, options),
        onReceiveProgress: (handler, options) => subProgress(handler, options),
      }, [
        'onMessage',
        'onReceive',
        'onReceiveProgress',
      ])
      publicActions[type] = {
        kind,
        requiredRoles,
        action,
        internal,
        clear: () => {
          clearMessage()
          clearReceiveGate()
          clearProgress()
        },
      }
      return action
    }
    rawAction.onReject((peerId, metadata, reason) => {
      const parsed = getRequestMetadata(metadata)
      if (parsed) {
        responseAction.send(null, peerId, {
          r: parsed[0],
          e: reason,
        }).catch(noOp2)
      }
    })
    const receiveRequest = (payload, peerId, metadata) => {
      const parsed = getRequestMetadata(metadata)
      if (!parsed)
        return
      const requestId = parsed[0]
      let peerControllers = activeRequestControllers.get(peerId)
      if ((peerControllers?.size ?? 0) >= maxConcurrentRequestsPerPeer) {
        responseAction.send(null, peerId, {
          r: requestId,
          e: 'too many concurrent requests',
        }).catch(noOp2)
        return
      }
      const controller = new AbortController()
      if (!peerControllers) {
        peerControllers = /* @__PURE__ */ new Set()
        activeRequestControllers.set(peerId, peerControllers)
      }
      peerControllers.add(controller)
      const runHandler = async () => {
        if (hasRoleGuard && (!deps.authorizePeerAction || await deps.authorizePeerAction(peerId, requiredRoles) !== true))
          throw mkErr(`${insufficientAuthPrefix} for request`)
        const handler = getRequestGate()
        if (!handler)
          throw mkErr('no active request handler')
        const [, userMeta] = extractAuthMetadata(parsed[1])
        const response = await handler(payload, {
          ...buildPeerContext(peerId, userMeta),
          signal: controller.signal,
        })
        if (response === undefined)
          throw mkErr('request handler returned undefined')
        return response
      }
      runHandler().then(response => controller.signal.aborted
        ? undefined
        : responseAction.send(response, peerId, { r: requestId }, undefined, controller.signal), error => controller.signal.aborted
        ? undefined
        : responseAction.send(null, peerId, {
            r: requestId,
            e: toErrorMessage(error, requestFailedMsg).slice(0, 512),
          }, undefined, controller.signal)).catch(noOp2).finally(() => {
        const set = activeRequestControllers.get(peerId)
        set?.delete(controller)
        if (set && !set.size)
          activeRequestControllers.delete(peerId)
        controller.abort()
      })
    }
    const [setRequestGate, getRequestGate, clearRequestGate] = initSingleHandler('onRequest', handler => rawAction.onMessage(handler ? receiveRequest : null))
    const requestToResolvedPeer = async (data, resolvedTarget, displayTarget, options) => {
      const { metadata, onProgress, signal, timeoutMs } = options
      throwIfAborted(signal)
      if (!hasActivePeer(resolvedTarget))
        throw makeActionError('disconnected', noActivePeerMsg(displayTarget))
      const requestId = crypto.randomUUID()
      const controller = new AbortController()
      const { promise: responsePromise, resolve, reject } = Promise.withResolvers()
      responsePromise.catch(noOp2)
      const waiter = {
        requestId,
        peerId: resolvedTarget,
        state: {
          phase: 'preparing',
          controller,
        },
        getReceive: getReceiveGate,
        emitReceiveProgress: emitProgress,
        resolve: (payload) => {
          if (closeWaiter(waiter))
            resolve(payload)
        },
        reject: (err) => {
          if (closeWaiter(waiter))
            reject(err)
        },
      }
      requestWaiters.set(requestId, waiter)
      if (signal) {
        const rejectAsAborted = () => {
          waiter.reject(makeActionError('aborted', operationAbortedMsg))
        }
        if (signal.aborted) {
          rejectAsAborted()
        }
        else {
          signal.addEventListener('abort', rejectAsAborted, {
            once: true,
            signal: controller.signal,
          })
        }
      }
      if (isWaiterSettled(waiter))
        return await responsePromise
      let innerMeta = metadata
      if (hasRoleGuard) {
        try {
          innerMeta = await prepareSendMeta(metadata)
        }
        catch (err) {
          waiter.reject(toError(err, requestFailedMsg))
          return await responsePromise
        }
        if (isWaiterSettled(waiter))
          return await responsePromise
        if (!hasActivePeer(resolvedTarget)) {
          waiter.reject(makeActionError('disconnected', noActivePeerMsg(displayTarget)))
          return await responsePromise
        }
      }
      if (!activateWaiter(waiter, timeoutMs))
        return await responsePromise
      try {
        const sendSignal = signal
          ? AbortSignal.any([controller.signal, signal])
          : controller.signal
        rawAction.send(data, resolvedTarget, innerMeta === undefined
          ? { r: requestId }
          : {
              r: requestId,
              m: innerMeta,
            }, toProgressBridge(onProgress, metadata), sendSignal).catch((err) => {
          waiter.reject(toError(err, requestFailedMsg))
        })
        return await responsePromise
      }
      finally {
        waiter.reject(makeActionError('aborted', operationAbortedMsg))
      }
    }
    const requestOne = (data, options) => {
      const { target, ...rest } = options
      return requestToResolvedPeer(data, resolveReqPeer(target), target, rest)
    }
    const lockedAction = lockMethods({
      request: requestOne,
      requestMany: async (data, options) => {
        const { targets, onResult, ...requestOptions } = options
        throwIfAborted(requestOptions.signal)
        return all(targets.map(async (target) => {
          const resolvedTarget = resolveReqPeer(target)
          const base = {
            peerId: resolvedTarget,
            userId: userIdOf(resolvedTarget) || target,
          }
          let result
          try {
            result = {
              ...base,
              status: 'fulfilled',
              value: await requestToResolvedPeer(data, resolvedTarget, target, requestOptions),
            }
          }
          catch (err) {
            const error = toError(err, requestFailedMsg)
            if (error.kind === 'aborted' || !error.kind)
              throw error
            result = error.kind === 'timeout' || error.kind === 'disconnected'
              ? {
                  ...base,
                  status: error.kind,
                }
              : {
                  ...base,
                  status: 'rejected',
                  error,
                }
          }
          onResult?.(result)
          return result
        }))
      },
      onRequest: (handler, options) => setRequestGate(handler, options),
      onReceive: (handler, options) => setReceiveGate(handler, options),
      onReceiveProgress: (handler, options) => subProgress(handler, options),
    }, [
      'onRequest',
      'onReceive',
      'onReceiveProgress',
    ])
    publicActions[type] = {
      kind,
      requiredRoles,
      action: lockedAction,
      internal,
      clear: () => {
        clearRequestGate()
        clearReceiveGate()
        clearProgress()
      },
    }
    return lockedAction
  }
  return {
    makeAction: (type, config) => makeActionCore(type, config, false),
    makeInternalAction,
    makeInternalRequestAction: (type) => {
      const wireType = type.startsWith('@_')
        ? type
        : `${'@_'}${type}`
      return makeActionCore(wireType, { kind: 'request' }, true)
    },
    handleData,
    clearPeer,
    clearListeners: () => {
      values(publicActions).forEach((entry) => {
        if (!entry.internal)
          entry.clear()
      })
    },
  }
}

// node_modules/@trystero-p2p/core/dist/handshake.mjs
let peerIdentityErr = /* @__PURE__ */ mkErr('peer identity verification failed')
let handshakeDisconnectErr = /* @__PURE__ */ mkErr('peer disconnected during handshake')
let defaultHandshakeTimeoutMs = 1e4
let maxBufferedHandshakeMessages = 16
let hsStepKey = `__${libId}_id`
let hsDomain = /* @__PURE__ */ domainTag('id-hs', 2)
let extractDtlsFingerprints = (sdp) => {
  if (!sdp || typeof sdp !== 'string')
    return []
  const matches = sdp.matchAll(/^a=fingerprint:([^\r\n]+)$/gm)
  const set = /* @__PURE__ */ new Set()
  for (const m of matches) {
    const val = m[1]?.trim().toLowerCase()
    if (val)
      set.add(val)
  }
  return [...set].sort()
}
let parseAndVerifyPeerIdentityClaims = async (raw, expectedStep, remotePeerId, expectedRemoteDtls, localDtls = []) => {
  if (!raw || typeof raw !== 'object')
    throw peerIdentityErr
  const msg = raw
  if (msg[hsStepKey] !== expectedStep || typeof msg.n !== 'string' || msg.n.length < 16 || !Array.isArray(msg.dtls) || !isStr(msg.uid) || typeof msg.pk !== 'string' || typeof msg.uk !== 'string' || expectedStep === 2 && (typeof msg.ps !== 'string' || typeof msg.us !== 'string'))
    throw peerIdentityErr
  const dtls = msg.dtls.filter(x2 => typeof x2 === 'string')
  if (expectedRemoteDtls.length > 0 && expectedRemoteDtls.join(',') !== dtls.join(',') || localDtls.length > 0 && dtls.length === 0)
    throw mkErr('DTLS fingerprint mismatch')
  const peerPubJwk = compactPubToJwk(msg.pk)
  const userPubJwk = compactPubToJwk(msg.uk)
  if (!peerPubJwk || !userPubJwk)
    throw peerIdentityErr
  const [peerOk, userOk] = await all([
    verifyPeerIdKey(remotePeerId, peerPubJwk),
    verifyUserIdKey(msg.uid, userPubJwk),
  ])
  if (!peerOk || !userOk)
    throw peerIdentityErr
  return [
    msg.n,
    dtls,
    msg.uid,
    peerPubJwk,
    userPubJwk,
    typeof msg.ps === 'string'
      ? msg.ps
      : undefined,
    typeof msg.us === 'string'
      ? msg.us
      : undefined,
  ]
}
let verifyTranscriptDualSignatures = async (transcriptBytes, peerSigB64, userSigB64, peerPubJwk, userPubJwk) => {
  const [peerOk, userOk] = await all([
    verifyWithP256(fromBase64Url(peerSigB64), transcriptBytes, peerPubJwk),
    verifyWithP256(fromBase64Url(userSigB64), transcriptBytes, userPubJwk),
  ])
  if (!peerOk || !userOk)
    throw peerIdentityErr
}
let createIdentityHandshake = (deps) => {
  const { endpointIdentityP, appId, roomId, getUserIdentity, onVerified } = deps
  const signTranscript = async (transcriptBytes, localUser) => {
    const localEndpoint = await endpointIdentityP
    const [psBytes, usBytes] = await all([
      localEndpoint.sign(transcriptBytes),
      localUser.sign(transcriptBytes),
    ])
    return {
      ps: toBase64Url(psBytes),
      us: toBase64Url(new Uint8Array(usBytes)),
    }
  }
  const encodeTranscript = (resolvedRoomId, initPeerId, respPeerId, initNonce, respNonce, initDtls, respDtls, initUid, respUid) => encodeBytes(toJson([
    hsDomain,
    appId,
    resolvedRoomId,
    initPeerId,
    respPeerId,
    initNonce,
    respNonce,
    initDtls,
    respDtls,
    initUid,
    respUid,
  ]))
  const run = async (remotePeerId, send, receive, isInitiator, peerHandle) => {
    const [resolvedRoomId, localUser, localEndpoint] = await all([
      roomId,
      getUserIdentity(),
      endpointIdentityP,
    ])
    const effectiveSelfId = localEndpoint.peerId
    const peer = peerHandle ?? deps.getPeerHandle?.(remotePeerId)
    const localDtls = extractDtlsFingerprints(peer?.connection?.localDescription?.sdp)
    const remoteDtls = extractDtlsFingerprints(peer?.connection?.remoteDescription?.sdp)
    if (peer?.connection && (!localDtls.length || !remoteDtls.length))
      throw mkErr('DTLS fingerprint missing')
    const sendClaims = (step, n, extra) => send({
      [hsStepKey]: step,
      n,
      dtls: localDtls,
      uid: localUser.userId,
      pk: jwkToCompactPub(localEndpoint.signPubJwk),
      uk: jwkToCompactPub(localUser.signPubJwk),
      ...extra,
    })
    const verifyStep = (raw, step) => parseAndVerifyPeerIdentityClaims(raw, step, remotePeerId, remoteDtls, localDtls)
    const resolveRemoteDtls = claimed => remoteDtls.length > 0
      ? remoteDtls
      : claimed
    const toVerified = (userId, peerPubKey, userPubKey) => ({
      userId,
      peerPubKey,
      userPubKey,
    })
    if (isInitiator) {
      const initNonce = crypto.randomUUID()
      await sendClaims(1, initNonce)
      const { data: step2 } = await receive()
      const [rNonce, rDtls, rUid, rPeerPub, rUserPub, rPs, rUs] = await verifyStep(step2, 2)
      const transcriptBytes2 = encodeTranscript(resolvedRoomId, effectiveSelfId, remotePeerId, initNonce, rNonce, localDtls, resolveRemoteDtls(rDtls), localUser.userId, rUid)
      await verifyTranscriptDualSignatures(transcriptBytes2, rPs, rUs, rPeerPub, rUserPub)
      const sigs = await signTranscript(transcriptBytes2, localUser)
      const sendStep3 = () => send({
        [hsStepKey]: 3,
        ...sigs,
      })
      const verified2 = toVerified(rUid, rPeerPub, rUserPub)
      try {
        onVerified?.(remotePeerId, verified2, peer)
      }
      catch (err) {
        if (err === peerBannedErr)
          await sendStep3()
        throw err
      }
      await sendStep3()
      return verified2
    }
    const { data: step1 } = await receive()
    const [iNonce, iDtls, iUid, iPeerPub, iUserPub] = await verifyStep(step1, 1)
    const respNonce = crypto.randomUUID()
    const transcriptBytes = encodeTranscript(resolvedRoomId, remotePeerId, effectiveSelfId, iNonce, respNonce, resolveRemoteDtls(iDtls), localDtls, iUid, localUser.userId)
    await sendClaims(2, respNonce, await signTranscript(transcriptBytes, localUser))
    const { data: step3 } = await receive()
    if (!step3 || typeof step3 !== 'object')
      throw peerIdentityErr
    const msg3 = step3
    if (msg3[hsStepKey] !== 3 || typeof msg3.ps !== 'string' || typeof msg3.us !== 'string')
      throw peerIdentityErr
    await verifyTranscriptDualSignatures(transcriptBytes, msg3.ps, msg3.us, iPeerPub, iUserPub)
    const verified = toVerified(iUid, iPeerPub, iUserPub)
    onVerified?.(remotePeerId, verified, peer)
    return verified
  }
  return { run }
}
let clearQueue = (queue, error) => {
  queue.messages.length = 0
  for (const [, reject] of queue.waiters.splice(0))
    reject(error)
}
let clearEntryTimer = (entry) => {
  if ('timer' in entry)
    resetTimer(entry.timer)
}
let createHandshakeManager = (deps) => {
  const { selfIdP, onPeerHandshake, onHandshakeError, deferResponderReady, sendHandshakeData, sendHandshakeReady, onLocalHandshakePassed, acquireAdmissionSlot, beforeSendHandshakeReady, onActivate, onFailure } = deps
  const peerStates = /* @__PURE__ */ new Map()
  const getCurrentPending = (id, peer) => {
    const entry = peerStates.get(id)
    if (!entry || entry.phase === 'active' || peer && entry.peer !== peer)
      return
    return entry
  }
  const activatePeer = (id, entry) => {
    clearEntryTimer(entry)
    peerStates.set(id, {
      phase: 'active',
      peer: entry.peer,
    })
    onActivate(id, entry.peer)
  }
  const failPeerHandshake = (id, peer, reason) => {
    const entry = peerStates.get(id)
    if (!entry || entry.peer !== peer)
      return
    clearEntryTimer(entry)
    onHandshakeError?.(id, reason)
    onFailure(id, peer, reason)
  }
  const beginPreparingReady = (id, peer, timer, remoteReady) => {
    if (!acquireAdmissionSlot(id, peer))
      return
    const current = getCurrentPending(id, peer)
    if (!current)
      return
    const nextRemoteReady = remoteReady || current.phase === 'awaiting-remote-ready' || 'remoteReady' in current && current.remoteReady
    peerStates.set(id, {
      phase: 'preparing-ready',
      peer,
      timer,
      remoteReady: nextRemoteReady,
    })
    const finishReady = (payload) => {
      const preparing = peerStates.get(id)
      if (!preparing || preparing.phase !== 'preparing-ready' || preparing.peer !== peer)
        return
      const isRemoteReady = preparing.remoteReady
      if (isRemoteReady) {
        clearEntryTimer(preparing)
        peerStates.set(id, {
          phase: 'active',
          peer,
        })
      }
      else {
        peerStates.set(id, {
          phase: 'awaiting-peer-ready',
          peer,
          timer: preparing.timer,
        })
      }
      sendHandshakeReady(payload || '', id).catch(err => failPeerHandshake(id, peer, mkErr(`handshake ready send failed: ${toErrorMessage(err, 'send failed')}`)))
      if (isRemoteReady)
        onActivate(id, peer)
    }
    let prep
    try {
      prep = beforeSendHandshakeReady(id, peer)
    }
    catch {
      prep = undefined
    }
    if (prep) {
      prep.then(finishReady, () => finishReady())
      return
    }
    finishReady()
  }
  const clearPeerInternal = (id, error) => {
    const entry = peerStates.get(id)
    if (!entry)
      return
    clearEntryTimer(entry)
    if ('queue' in entry)
      clearQueue(entry.queue, error)
    peerStates.delete(id)
  }
  return {
    addPeer: (id, peer) => {
      if (peerStates.has(id))
        clearPeerInternal(id, handshakeDisconnectErr)
      peerStates.set(id, {
        phase: 'added',
        peer,
        queue: {
          messages: [],
          waiters: [],
        },
        remoteReady: false,
      })
    },
    clearPeer: clearPeerInternal,
    canReceiveFromPeer: (id, receiveWhilePending) => {
      const entry = peerStates.get(id)
      return Boolean(entry && (entry.phase === 'active' || receiveWhilePending))
    },
    start: (id, peer) => {
      const existing = peerStates.get(id)
      if (!existing || existing.phase !== 'added' || existing.peer !== peer)
        return
      const timer = setTimeout(() => failPeerHandshake(id, peer, mkErr(`handshake timed out after ${defaultHandshakeTimeoutMs}ms`)), defaultHandshakeTimeoutMs)
      unrefTimer(timer)
      peerStates.set(id, {
        phase: 'running-steps',
        peer,
        timer,
        role: 'resolving',
        queue: existing.queue,
        remoteReady: existing.remoteReady,
      })
      const sendHandshake = async (data, metadata) => {
        if (peerStates.get(id)?.peer !== peer)
          throw handshakeDisconnectErr
        await sendHandshakeData(data, id, metadata)
      }
      const receiveHandshake = () => new Promise((resolve, reject) => {
        const current = peerStates.get(id)
        if (!current || current.peer !== peer || current.phase !== 'running-steps') {
          reject(handshakeDisconnectErr)
          return
        }
        const buffered = current.queue.messages.shift()
        if (buffered) {
          resolve(buffered)
          return
        }
        current.queue.waiters.push([resolve, reject])
      })
      selfIdP.then((effectiveSelfId) => {
        const isInitiator = effectiveSelfId < id
        const current = peerStates.get(id)
        if (current?.phase === 'running-steps' && current.peer === peer) {
          peerStates.set(id, {
            ...current,
            role: isInitiator ? 'initiator' : 'responder',
          })
        }
        return onPeerHandshake(id, sendHandshake, receiveHandshake, isInitiator, peer)
      }).then(() => {
        const current = peerStates.get(id)
        if (!current || current.phase !== 'running-steps' || current.peer !== peer)
          return
        clearQueue(current.queue, handshakeDisconnectErr)
        if (!onLocalHandshakePassed(id, peer))
          return
        const latest = peerStates.get(id)
        if (!latest || latest.phase !== 'running-steps' || latest.peer !== peer)
          return
        if (deferResponderReady && latest.role === 'responder' && !latest.remoteReady) {
          peerStates.set(id, {
            phase: 'awaiting-remote-ready',
            peer,
            timer: latest.timer,
          })
          return
        }
        beginPreparingReady(id, peer, latest.timer, latest.remoteReady)
      }).catch(err => failPeerHandshake(id, peer, toError(err, 'handshake failed')))
    },
    receiveData: (data, id, metadata) => {
      const entry = peerStates.get(id)
      if (!entry || !('queue' in entry))
        return
      const payload = metadata === undefined
        ? { data }
        : {
            data,
            metadata,
          }
      const waiter = entry.queue.waiters.shift()
      if (waiter) {
        waiter[0](payload)
        return
      }
      if (entry.queue.messages.length >= maxBufferedHandshakeMessages) {
        failPeerHandshake(id, entry.peer, mkErr('too many pending handshake messages'))
        return
      }
      entry.queue.messages.push(payload)
    },
    receiveReady: (id) => {
      const entry = peerStates.get(id)
      if (!entry || entry.phase === 'active')
        return
      switch (entry.phase) {
        case 'added':
        case 'running-steps':
        case 'preparing-ready':
          peerStates.set(id, {
            ...entry,
            remoteReady: true,
          })
          return
        case 'awaiting-remote-ready':
          beginPreparingReady(id, entry.peer, entry.timer, true)
          return
        case 'awaiting-peer-ready':
          activatePeer(id, entry)
          return
        default:
          unreachable(entry)
      }
    },
    getPeer: id => peerStates.get(id)?.peer,
  }
}

// node_modules/@trystero-p2p/core/dist/media.mjs
let isStreamTracked = entry => entry?.phase === 'waiting' || entry?.phase === 'active'
let toParsedMediaMeta = (value) => {
  if (!isObj(value) || typeof value.k !== 'string')
    return null
  const rawTrackCount = value.t
  const hasMetadata = Object.hasOwn(value, 'm')
  return {
    key: value.k,
    streamId: typeof value.s === 'string'
      ? value.s
      : undefined,
    expectedTrackCount: typeof rawTrackCount === 'number' && Number.isInteger(rawTrackCount) && rawTrackCount >= 0
      ? rawTrackCount
      : undefined,
    hasMetadata,
    metadata: hasMetadata ? value.m : undefined,
  }
}
let tracksOf = stream => stream?.getTracks?.() ?? []
let streamIdOf = stream => typeof stream.id === 'string'
  ? stream.id
  : undefined
let waitingForTracks = (expectedCount, currentTracks) => expectedCount !== undefined && expectedCount > 0 && currentTracks.length < expectedCount
let bindTargetEvent = (target, event, listener, cleanups) => {
  if (typeof target.addEventListener === 'function' && typeof target.removeEventListener === 'function') {
    target.addEventListener(event, listener)
    cleanups.push(() => {
      target.removeEventListener?.(event, listener)
    })
  }
}
let makeStreamKeyGetter = () => {
  const localStreamKeys = /* @__PURE__ */ new WeakMap()
  return (stream) => {
    let key = localStreamKeys.get(stream)
    if (!key) {
      key = crypto.randomUUID()
      localStreamKeys.set(stream, key)
    }
    return key
  }
}
let createMediaIdentityCache = () => {
  const remoteStreamsByKey = /* @__PURE__ */ new Map()
  const remoteStreamsById = /* @__PURE__ */ new Map()
  const remoteStreamKeys = /* @__PURE__ */ new WeakMap()
  return {
    getStreamKey: makeStreamKeyGetter(),
    rememberRemoteStream: (key, stream, streamId) => {
      const previous = remoteStreamKeys.get(stream)
      if (previous !== undefined && remoteStreamsByKey.get(previous) === stream)
        remoteStreamsByKey.delete(previous)
      remoteStreamKeys.set(stream, key)
      remoteStreamsByKey.set(key, stream)
      if (streamId)
        remoteStreamsById.set(streamId, stream)
    },
    getRemoteStream: (key, streamId) => remoteStreamsByKey.get(key) ?? (streamId
      ? remoteStreamsById.get(streamId)
      : undefined),
    hasRemoteMedia: () => remoteStreamsByKey.size > 0,
    clearRemote: () => {
      remoteStreamsByKey.clear()
      remoteStreamsById.clear()
    },
  }
}
let findWaitingStream = (peerState, streamId) => {
  for (const [stream, record] of peerState.streams) {
    if (record.phase === 'waiting' && (!streamId || stream.id === streamId))
      return stream
  }
}
let countWaitingStreams = (peerState) => {
  let count = 0
  for (const record of peerState.streams.values()) {
    if (record.phase === 'waiting')
      count++
  }
  return count
}
let createMediaManager = ({ iterate, isActive, preparePeer, getPeerUserId, onPeerError, onPeerMediaPinChange }) => {
  const peerRemoteMedia = /* @__PURE__ */ new Map()
  const peerLocalMedia = /* @__PURE__ */ new Map()
  const [subStream, emitStreamEvt, clearStreamEvt] = createEventEmitter('peer stream handler')
  const getLocalStreamKey = makeStreamKeyGetter()
  const localStreamMetas = /* @__PURE__ */ new WeakMap()
  const localStreamRawTracks = /* @__PURE__ */ new WeakMap()
  const globalReplacedTracks = /* @__PURE__ */ new WeakMap()
  let nextLocalSyncGen = 0
  const ensurePeerRemoteMedia = (id) => {
    let state = peerRemoteMedia.get(id)
    if (!state) {
      state = {
        identityCache: createMediaIdentityCache(),
        metaQueue: [],
        streams: /* @__PURE__ */ new Map(),
      }
      peerRemoteMedia.set(id, state)
    }
    return state
  }
  const ensurePeerLocalMedia = (id) => {
    let state = peerLocalMedia.get(id)
    if (!state) {
      state = {
        streams: /* @__PURE__ */ new Map(),
      }
      peerLocalMedia.set(id, state)
    }
    return state
  }
  const hasActiveRemoteMediaForPeer = (id) => {
    const remote = peerRemoteMedia.get(id)
    if (!remote)
      return false
    for (const record of remote.streams.values()) {
      if (record.phase === 'active')
        return true
    }
    return false
  }
  const hasSyncedLocalMediaForPeer = id => Boolean(peerLocalMedia.get(id)?.streams.size)
  const updatePeerPin = (id) => {
    onPeerMediaPinChange?.(id, hasActiveRemoteMediaForPeer(id) || hasSyncedLocalMediaForPeer(id))
  }
  const getMediaPeer = async (id, directPeer) => {
    const mediaPeer = directPeer ?? (preparePeer
      ? await preparePeer(id)
      : undefined)
    if (!mediaPeer)
      throw peerDisconnectedErr
    return mediaPeer
  }
  const resolveTrack = (track) => {
    let current = track
    const seen = /* @__PURE__ */ new Set()
    while (!seen.has(current)) {
      const next = globalReplacedTracks.get(current)
      if (!next)
        break
      seen.add(current)
      current = next
    }
    return current
  }
  const resolveStreamTracks = (stream) => {
    const rawTracks = tracksOf(stream)
    const prevRaw = localStreamRawTracks.get(stream)
    if (prevRaw) {
      for (const track of rawTracks) {
        if (!prevRaw.has(track))
          globalReplacedTracks.delete(track)
      }
    }
    localStreamRawTracks.set(stream, new Set(rawTracks))
    return rawTracks.map(resolveTrack)
  }
  const isRemoteStreamActive = (stream, hadTracks) => {
    if ('active' in stream && stream.active === false)
      return false
    const tracks = stream.getTracks?.()
    if (!tracks)
      return true
    if (hadTracks && tracks.length === 0)
      return false
    return tracks.length === 0 || !tracks.every(t => t?.readyState === 'ended')
  }
  const deactivateRemoteStream = (id, peerState, stream, entry) => {
    if (peerState.streams.get(stream) !== entry)
      return
    entry.cleanup()
    peerState.streams.set(stream, {
      phase: 'inactive',
      key: entry.key,
    })
    updatePeerPin(id)
  }
  const deactivateAllPeerRemoteStreams = (peerState) => {
    for (const [stream, record] of Array.from(peerState.streams.entries())) {
      switch (record.phase) {
        case 'waiting':
          record.cleanup()
          peerState.streams.delete(stream)
          break
        case 'active':
          record.cleanup()
          peerState.streams.set(stream, {
            phase: 'inactive',
            key: record.key,
          })
          break
        case 'inactive':
          break
        default:
          unreachable(record)
      }
    }
  }
  const toMediaCtx = (id, hasMetadata, metadata) => {
    const userId = getPeerUserId
      ? getPeerUserId(id)
      : id
    return hasMetadata && metadata !== undefined
      ? {
          peerId: id,
          userId,
          metadata,
        }
      : {
          peerId: id,
          userId,
        }
  }
  const matchQueuedMetaForStream = (peerState, stream) => {
    if (!peerState.metaQueue.length)
      return null
    const streamId = streamIdOf(stream)
    const index = streamId
      ? peerState.metaQueue.findIndex(meta => !meta.streamId || meta.streamId === streamId)
      : 0
    if (index < 0)
      return null
    const candidate = peerState.metaQueue[index]
    if (waitingForTracks(candidate.expectedTrackCount, tracksOf(stream)))
      return null
    peerState.metaQueue.splice(index, 1)
    return candidate
  }
  const tryPromoteStreamFromQueuedMeta = (id, stream) => {
    if (!isActive(id))
      return false
    const peerState = peerRemoteMedia.get(id)
    if (!peerState)
      return false
    const matched = matchQueuedMetaForStream(peerState, stream)
    if (!matched)
      return false
    activateRemoteStream(id, peerState, matched.key, stream, matched.hasMetadata, matched.metadata)
    return true
  }
  const ensureWaitingStream = (id, peerState, stream) => {
    const existing = peerState.streams.get(stream)
    if (isStreamTracked(existing))
      return
    if (countWaitingStreams(peerState) >= 64)
      return
    const cleanups = []
    bindTargetEvent(stream, 'addtrack', () => {
      tryPromoteStreamFromQueuedMeta(id, stream)
    }, cleanups)
    peerState.streams.set(stream, {
      phase: 'waiting',
      cleanup: () => {
        while (cleanups.length > 0)
          cleanups.pop()()
      },
    })
  }
  const activateRemoteStream = (id, peerState, key, stream, hasMetadata, metadata) => {
    if (!isActive(id))
      return
    peerState.identityCache.rememberRemoteStream(key, stream, streamIdOf(stream))
    const prev = peerState.streams.get(stream)
    if (isStreamTracked(prev))
      prev.cleanup()
    const curTracks = tracksOf(stream)
    let hadTracks = Boolean(prev?.phase === 'active' && prev.hadTracks || curTracks.length > 0)
    if (!isRemoteStreamActive(stream, hadTracks)) {
      peerState.streams.set(stream, {
        phase: 'inactive',
        key,
      })
      if (prev?.phase === 'active')
        updatePeerPin(id)
      return
    }
    const metaSig = hasMetadata && metadata !== undefined
      ? `m:${toJson(metadata)}`
      : ''
    const prevEmittedSig = prev?.phase === 'active'
      ? prev.emittedSig
      : undefined
    const cleanups = []
    const observedTracks = /* @__PURE__ */ new Set()
    const cleanup = () => {
      while (cleanups.length > 0)
        cleanups.pop()()
    }
    let currentEntry = {
      phase: 'active',
      key,
      hasMetadata,
      metadata,
      emittedSig: metaSig,
      hadTracks,
      cleanup,
    }
    const pruneIfInactive = () => {
      if (!isRemoteStreamActive(stream, hadTracks))
        deactivateRemoteStream(id, peerState, stream, currentEntry)
    }
    const observeTrack = (track) => {
      if (!track || observedTracks.has(track))
        return
      observedTracks.add(track)
      if (!hadTracks) {
        hadTracks = true
        if (peerState.streams.get(stream) === currentEntry) {
          currentEntry = {
            ...currentEntry,
            hadTracks: true,
          }
          peerState.streams.set(stream, currentEntry)
        }
      }
      bindTargetEvent(track, 'ended', pruneIfInactive, cleanups)
    }
    const onDynamicTrackAdded = () => {
      if (peerState.streams.get(stream) !== currentEntry)
        return
      for (const track of tracksOf(stream))
        observeTrack(track)
      if (!tryPromoteStreamFromQueuedMeta(id, stream))
        pruneIfInactive()
    }
    bindTargetEvent(stream, 'removetrack', pruneIfInactive, cleanups)
    bindTargetEvent(stream, 'inactive', pruneIfInactive, cleanups)
    bindTargetEvent(stream, 'addtrack', onDynamicTrackAdded, cleanups)
    for (const track of curTracks)
      observeTrack(track)
    currentEntry = {
      ...currentEntry,
      hadTracks,
    }
    peerState.streams.set(stream, currentEntry)
    updatePeerPin(id)
    if (prevEmittedSig !== metaSig)
      emitStreamEvt(stream, toMediaCtx(id, hasMetadata, metadata))
  }
  return {
    addStream: async (stream, options, sendMeta) => {
      const key = getLocalStreamKey(stream)
      const metadata = Object.hasOwn(options, 'metadata')
        ? (localStreamMetas.set(stream, options.metadata), options.metadata)
        : localStreamMetas.get(stream)
      const initialEffectiveTracks = resolveStreamTracks(stream)
      await all(iterate(options.target, async (id, directPeer) => {
        const opGen = ++nextLocalSyncGen
        const peerLocal = ensurePeerLocalMedia(id)
        const prevEntry = peerLocal.streams.get(stream)
        peerLocal.streams.set(stream, prevEntry?.phase === 'synced'
          ? {
              phase: 'synced',
              syncGen: opGen,
              appliedTracks: prevEntry.appliedTracks,
            }
          : {
              phase: 'syncing-initial',
              syncGen: opGen,
            })
        updatePeerPin(id)
        const rollbackInitialIfCurrent = () => {
          const curLocal = peerLocalMedia.get(id)
          const cur = curLocal?.streams.get(stream)
          if (cur?.syncGen === opGen && cur.phase === 'syncing-initial') {
            curLocal.streams.delete(stream)
            if (!curLocal.streams.size)
              peerLocalMedia.delete(id)
            updatePeerPin(id)
          }
        }
        let mediaPeer
        try {
          mediaPeer = await getMediaPeer(id, directPeer)
        }
        catch (err) {
          rollbackInitialIfCurrent()
          throw err
        }
        if (peerLocalMedia.get(id)?.streams.get(stream)?.syncGen !== opGen)
          return
        try {
          await sendMeta({
            k: key,
            s: stream.id,
            ...initialEffectiveTracks.length > 0
              ? { t: initialEffectiveTracks.length }
              : {},
            ...metadata === undefined
              ? {}
              : { m: metadata },
          }, { target: id })
        }
        catch (err) {
          rollbackInitialIfCurrent()
          throw err
        }
        const current = peerLocalMedia.get(id)?.streams.get(stream)
        if (!current || current.syncGen !== opGen)
          return
        const latestRawTracks = tracksOf(stream)
        const latestEffectiveTracks = latestRawTracks.map(resolveTrack)
        switch (current.phase) {
          case 'syncing-initial':
            peerLocalMedia.get(id)?.streams.set(stream, {
              phase: 'synced',
              syncGen: opGen,
              appliedTracks: new Set(latestEffectiveTracks),
            })
            if (latestEffectiveTracks.length !== latestRawTracks.length || latestEffectiveTracks.some((track, index) => track !== latestRawTracks[index]))
              latestEffectiveTracks.forEach(track => mediaPeer.addTrack(track, stream))
            else
              mediaPeer.addStream(stream)
            return
          case 'synced': {
            const nextSet = new Set(latestEffectiveTracks)
            for (const prevTrack of current.appliedTracks.difference(nextSet)) {
              mediaPeer.removeTrack(prevTrack, stream)
              current.appliedTracks.delete(prevTrack)
            }
            for (const nextTrack of nextSet.difference(current.appliedTracks)) {
              mediaPeer.addTrack(nextTrack, stream)
              current.appliedTracks.add(nextTrack)
            }
            return
          }
          default:
            unreachable(current)
        }
      }))
    },
    removeStream: (stream, target) => {
      if (!target) {
        localStreamMetas.delete(stream)
        localStreamRawTracks.delete(stream)
      }
      iterate(target, (id, directPeer) => {
        const peerLocal = peerLocalMedia.get(id)
        const prevEntry = peerLocal?.streams.get(stream)
        if (peerLocal) {
          peerLocal.streams.delete(stream)
          if (!peerLocal.streams.size)
            peerLocalMedia.delete(id)
        }
        updatePeerPin(id)
        if (!directPeer || prevEntry?.phase === 'syncing-initial')
          return
        directPeer.removeStream(stream)
        if (prevEntry?.phase === 'synced') {
          for (const track of prevEntry.appliedTracks.difference(new Set(tracksOf(stream))))
            directPeer.removeTrack(track, stream)
        }
      })
    },
    replaceTrack: async (oldTrack, newTrack, target) => {
      globalReplacedTracks.set(oldTrack, newTrack)
      globalReplacedTracks.delete(newTrack)
      await all(iterate(target, async (id, directPeer) => {
        const peerLocal = peerLocalMedia.get(id)
        let hasMatchingStream = false
        if (peerLocal) {
          for (const [stream, streamEntry] of peerLocal.streams.entries()) {
            if (streamEntry.phase === 'synced' && streamEntry.appliedTracks.has(oldTrack)) {
              streamEntry.appliedTracks.delete(oldTrack)
              streamEntry.appliedTracks.add(newTrack)
              hasMatchingStream = true
            }
            else if (streamEntry.phase === 'syncing-initial' && tracksOf(stream).some(raw => raw === oldTrack || resolveTrack(raw) === newTrack)) {
              hasMatchingStream = true
            }
          }
        }
        if (!hasMatchingStream && !directPeer)
          return
        await (await getMediaPeer(id, directPeer)).replaceTrack(oldTrack, newTrack)
      }))
    },
    receiveStreamMeta: (meta, id) => {
      if (!isActive(id))
        return
      const parsed = toParsedMediaMeta(meta)
      if (!parsed)
        return
      const peerState = ensurePeerRemoteMedia(id)
      const waitingStream = findWaitingStream(peerState, parsed.streamId)
      const candidateStream = waitingStream ?? peerState.identityCache.getRemoteStream(parsed.key, parsed.streamId)
      const candidateTracks = tracksOf(candidateStream)
      if (candidateStream && (waitingStream !== undefined || candidateTracks.length > 0) && !waitingForTracks(parsed.expectedTrackCount, candidateTracks)) {
        const staleMetaIdx = peerState.metaQueue.findIndex(item => item.key === parsed.key)
        if (staleMetaIdx >= 0)
          peerState.metaQueue.splice(staleMetaIdx, 1)
        activateRemoteStream(id, peerState, parsed.key, candidateStream, parsed.hasMetadata, parsed.metadata)
        return
      }
      if (candidateStream && waitingForTracks(parsed.expectedTrackCount, candidateTracks))
        ensureWaitingStream(id, peerState, candidateStream)
      const existingIdx = peerState.metaQueue.findIndex(item => item.key === parsed.key)
      if (existingIdx >= 0) {
        peerState.metaQueue[existingIdx] = parsed
        return
      }
      if (peerState.metaQueue.length >= 64) {
        warn('too many pending stream metadata messages')
        onPeerError(id, mkErr('too many pending media metadata messages'))
        return
      }
      peerState.metaQueue.push(parsed)
    },
    receiveRemoteStream: (id, stream) => {
      if (!isActive(id))
        return
      const peerState = ensurePeerRemoteMedia(id)
      const matched = matchQueuedMetaForStream(peerState, stream)
      if (matched) {
        activateRemoteStream(id, peerState, matched.key, stream, matched.hasMetadata, matched.metadata)
        return
      }
      ensureWaitingStream(id, peerState, stream)
    },
    clearPeer: (id) => {
      const remote = peerRemoteMedia.get(id)
      if (remote) {
        deactivateAllPeerRemoteStreams(remote)
        peerRemoteMedia.delete(id)
      }
      peerLocalMedia.delete(id)
      onPeerMediaPinChange?.(id, false)
    },
    clearListeners: () => {
      clearStreamEvt()
      for (const [id, peerState] of peerRemoteMedia) {
        deactivateAllPeerRemoteStreams(peerState)
        updatePeerPin(id)
      }
    },
    onPeerStream: (handler, options) => subStream(handler, options, () => {
      const items = []
      for (const [id, peerState] of peerRemoteMedia) {
        if (!isActive(id)) {
          deactivateAllPeerRemoteStreams(peerState)
          updatePeerPin(id)
          continue
        }
        for (const [stream, record] of Array.from(peerState.streams.entries())) {
          if (record.phase !== 'active')
            continue
          if (!isRemoteStreamActive(stream, record.hadTracks)) {
            deactivateRemoteStream(id, peerState, stream, record)
            continue
          }
          items.push([
            stream,
            toMediaCtx(id, record.hasMetadata, record.metadata),
          ])
        }
      }
      return items
    }),
  }
}

// node_modules/@trystero-p2p/core/dist/state.mjs
let defaultMaxStateBytes = 16384
let maxAllowedStateBytes = 65536
let maxUserStateBytesPerUser = 65536
let minSlotBroadcastIntervalMs = 40
let maxLiveRecordsPerSec = 60
let maxLiveRecordBurst = 120
let maxSyncRecordsPerBatch = 1024
let maxPullPages = 16
let maxSyncChunkBytes = 184320
let maxHandshakeStateBytes = 61440
let handshakeStateDeadlineMs = 400
let offlineStagingTtlMs = 5000
let maxFlushRetries = 8
let tombstoneBytes = 32
let allowedRecordKeys = /* @__PURE__ */ new Set([
  'v',
  'k',
  'appId',
  'roomId',
  'ns',
  'hlc',
  'peerId',
  'userId',
  'pub',
  'val',
  'del',
  'cert',
  'sig',
])
let stateRecordPayload = (record, canonVal) => canonTag('state', [
  record.v,
  record.k,
  record.appId,
  record.roomId,
  record.ns,
  record.hlc,
  record.peerId,
  record.userId,
  record.pub,
  record.del === true
    ? null
    : canonVal ?? canonicalizeJson(record.val),
  record.del === true
    ? 1
    : 0,
  record.cert?.sig ?? '',
])
let validateAndMeasureRecord = (raw, maxBytes = Number.POSITIVE_INFINITY) => {
  if (!isObj(raw) || keys(raw).some(k => !allowedRecordKeys.has(k)))
    return null
  if (raw.v !== 1 || raw.k !== 's' && raw.k !== 'u' || !isStr(raw.appId) || !isStr(raw.roomId) || !isStr(raw.ns) || raw.ns.length > 256 || !isValidHlc(raw.hlc) || !isValidSignalPeerId(raw.peerId) || !isValidUserId(raw.userId) || typeof raw.pub !== 'string' || !compactPubToJwk(raw.pub) || !isValidSig(raw.sig) || raw.cert !== undefined && !validateRoleCertificateShape(raw.cert))
    return null
  if (raw.del !== undefined) {
    return raw.del === true && raw.k === 'u' && raw.val === undefined
      ? {
          rec: raw,
          bytes: tombstoneBytes,
          canonVal: undefined,
        }
      : null
  }
  if (!('val' in raw) || raw.val === undefined)
    return null
  const measured = canonicalizeAndMeasureJson(raw.val, maxBytes)
  return Array.isArray(measured)
    ? {
        rec: raw,
        bytes: measured[1],
        canonVal: measured[0],
      }
    : null
}
let signStateRecord = async (signer, pubJwk, params, canonVal) => {
  const hlc = typeof params.hlc === 'number'
    ? [params.hlc, 0]
    : params.hlc ?? [
      Date.now(),
      0,
    ]
  const base = {
    v: 1,
    appId: params.appId,
    roomId: params.roomId,
    ns: params.ns,
    hlc,
    peerId: params.peerId,
    userId: params.userId,
    pub: jwkToCompactPub(pubJwk),
    ...params.cert
      ? { cert: params.cert }
      : {},
  }
  const unsigned = params.del === true
    ? {
        ...base,
        k: 'u',
        del: true,
      }
    : {
        ...base,
        k: params.kind ?? 's',
        val: params.val,
      }
  const sig = await signWith(signer, stateRecordPayload(unsigned, canonVal))
  return {
    ...unsigned,
    sig,
  }
}
let compareStateRecords = (a, b) => compareHlc(a.hlc, b.hlc) || cmpStr(a.userId, b.userId) || cmpStr(a.peerId, b.peerId) || cmpStr(a.sig, b.sig)
let maxHlc = (a, b) => compareHlc(a, b) >= 0
  ? a
  : b
let toWireRecord = (rec, includePub) => ({
  v: rec.v,
  k: rec.k,
  ns: rec.ns,
  hlc: rec.hlc,
  peerId: rec.peerId,
  userId: rec.userId,
  ...includePub
    ? { pub: rec.pub }
    : {},
  ...rec.del === true
    ? { del: true }
    : { val: rec.val },
  ...rec.cert !== undefined
    ? { cert: rec.cert }
    : {},
  sig: rec.sig,
})
let fromWireRecord = (raw, appId, roomId, pubMap) => {
  if (!isObj(raw) || 'appId' in raw || 'roomId' in raw)
    return null
  const uid = raw.userId
  const pub = raw.pub === undefined && isStr(uid)
    ? pubMap?.[uid]
    : raw.pub
  return {
    ...raw,
    appId,
    roomId,
    pub,
  }
}
let validateSlotArgs = (ns, initialValue, maxBytes, rolesOpt, rolesLoaded, defaultClosed, fnName, roleLabel) => {
  if (!isStr(ns) || ns.length > 256)
    throw mkErr(`${fnName} requires a non-empty namespace string`)
  const measuredInit = canonicalizeAndMeasureJson(initialValue === undefined
    ? null
    : initialValue)
  if (!Array.isArray(measuredInit))
    throw mkErr(`state "${ns}" initialValue must be valid JSON`)
  const initVal = fromJson(measuredInit[0])
  if (maxBytes !== undefined && (!isPosSafeInt(maxBytes) || maxBytes > maxAllowedStateBytes))
    throw mkErr(`state "${ns}" maxBytes must be a positive integer <= ${maxAllowedStateBytes}`)
  if (rolesOpt !== undefined && !rolesLoaded)
    throw requiresRolesErr(roleLabel)
  let reqRoles = null
  if (rolesLoaded) {
    if (rolesOpt === undefined) {
      reqRoles = defaultClosed
        ? ['admin']
        : null
    }
    else {
      const raw = [rolesOpt].flat()
      if (!raw.includes('*')) {
        const list = raw.filter(Boolean)
        if (!list.length)
          throw mkErr(`${roleLabel} roles must not be empty; use "*" for open`)
        reqRoles = list
      }
    }
  }
  return [
    initVal,
    maxBytes ?? defaultMaxStateBytes,
    reqRoles,
  ]
}
let getLiveEntry = (slot, key) => {
  const entry = slot.entries.get(key)
  return entry && !entry.rec.del
    ? entry
    : undefined
}
let estimateWireRecordBytes = wire => encodeBytes(toJson(wire)).byteLength + 120
let sig8 = rec => rec.sig.slice(0, 8)
let quotaErr = ns => mkErr(`state "${ns}" exceeds user quota`)
let createStateManager = ({ appId, getRoomId, getSelfId, getLocalUserId, ensureReady, hasRolesPlugin, getRolesProvider, getScaleProvider, isPeerActive, isPeerPendingHandshake, isDirectPeer, getDirectPeerIds, isUserOnline, getKnownPeerUserId, isPeerBanned, getPeerRoles, makeInternalAction, onInvalidRecord }) => {
  const slots = /* @__PURE__ */ new Map()
  const liveRateLimiter = createTokenBucketLimiter(maxLiveRecordsPerSec, maxLiveRecordBurst, 512)
  const [hitSyncQuota] = createWindowCounter(512, 96)
  const [hitFwdSyncQuota] = createWindowCounter(512, 96)
  const stagedHandshake = /* @__PURE__ */ new Map()
  const sentHandshakeSigs = /* @__PURE__ */ new Map()
  const pendingOfflineUserRecs = createBoundedCache(128)
  const onlineEpoch = /* @__PURE__ */ new Map()
  const activeOnlineUsers = /* @__PURE__ */ new Set()
  const pendingJoinWaiters = /* @__PURE__ */ new Map()
  const clock = createMonotonicClock()
  let destroyed = false
  const isDestroyed = () => destroyed
  const isPeerLiveOrPending = peerId => isPeerActive(peerId) || Boolean(isPeerPendingHandshake?.(peerId))
  const getOnlineEpoch = uid => onlineEpoch.get(uid) ?? 0
  const bumpOnlineEpoch = (uid) => {
    if (!uid)
      return
    const next = getOnlineEpoch(uid) + 1
    if (!onlineEpoch.has(uid) && onlineEpoch.size >= 4096) {
      for (const k of onlineEpoch.keys()) {
        if (!activeOnlineUsers.has(k) && !isUserOnline(k)) {
          onlineEpoch.delete(k)
          break
        }
      }
    }
    onlineEpoch.set(uid, next)
  }
  const setUserPresence = (userId, online) => {
    if (isDestroyed() || !userId)
      return
    if (online) {
      if (!activeOnlineUsers.has(userId)) {
        activeOnlineUsers.add(userId)
        bumpOnlineEpoch(userId)
      }
    }
    else if (activeOnlineUsers.delete(userId)) {
      bumpOnlineEpoch(userId)
    }
  }
  const setSlotOptimistic = (slot, next) => {
    slot.optimistic = next
    slot.snapshot = null
  }
  const clearSlotOptimistic = (slot) => {
    if (slot.optimistic !== null) {
      slot.optimistic = null
      slot.snapshot = null
    }
  }
  const enqueuePendingOp = (slot, fields) => {
    const { promise, resolve, reject } = Promise.withResolvers()
    slot.ops.push({
      ...fields,
      promise,
      resolve,
      reject,
    })
    flushSlot(slot)
    return promise
  }
  const isScaleActive = () => Boolean(getScaleProvider?.())
  const resolvePendingJoin = (peerId, ok) => {
    const waiter = pendingJoinWaiters.get(peerId)
    if (waiter) {
      pendingJoinWaiters.delete(peerId)
      waiter.resolve(ok)
    }
  }
  const waitPeerReady = (peerId) => {
    if (!isPeerPendingHandshake?.(peerId)) {
      return isPeerActive(peerId)
        ? null
        : false
    }
    let waiter = pendingJoinWaiters.get(peerId)
    if (!waiter) {
      const { promise, resolve } = Promise.withResolvers()
      waiter = {
        promise,
        resolve,
        count: 0,
      }
      pendingJoinWaiters.set(peerId, waiter)
    }
    if (waiter.count >= 8)
      return false
    waiter.count++
    return waiter.promise
  }
  const readyRoomForPeer = async (peerId, waitP) => {
    if (waitP && !await waitP)
      return null
    let roomId
    try {
      ({ roomId } = await ensureReady())
    }
    catch {
      return null
    }
    return isDestroyed() || !isPeerActive(peerId) || isPeerBanned(peerId)
      ? null
      : roomId
  }
  const withinUserQuota = (uid, target, nextBytes) => {
    let count = 0
    let bytes = nextBytes
    for (const slot of slots.values()) {
      if (slot.kind !== 'u' || slot === target)
        continue
      if (slot.optimistic && uid === getLocalUserId()) {
        count++
        bytes += slot.optimistic.bytes
        continue
      }
      const entry = uid
        ? slot.entries.get(uid)
        : undefined
      if (entry) {
        count++
        bytes += entry.bytes
      }
    }
    return count < 32 && bytes <= maxUserStateBytesPerUser
  }
  const mkCtxBase = (prev, peerId, userId, roles, timestamp) => ({
    prev,
    peerId,
    userId,
    roles: [...roles],
    timestamp,
  })
  const toSharedCtx = (rec, prev, roles) => mkCtxBase(prev, rec.peerId, rec.userId, roles, rec.hlc[0])
  const toUserCtx = (rec, prev, roles, removed, ts = rec.hlc[0], online = isUserOnline(rec.userId)) => {
    const localUid = getLocalUserId()
    return {
      ...mkCtxBase(prev, rec.peerId, rec.userId, roles, ts),
      self: Boolean(localUid && rec.userId === localUid),
      online,
      removed,
    }
  }
  const isRecordAuthorizedNow = (rec, reqRoles) => {
    if (isPeerBanned(rec.userId))
      return false
    if (!reqRoles)
      return true
    const rp2 = getRolesProvider()
    if (!rp2)
      return false
    const active = rp2.getPeerRoles(rec.userId)
    if (rec.cert)
      return reqRoles.some(r => rec.cert.roles.includes(r) && active.includes(r))
    return reqRoles.some(r => active.includes(r))
  }
  const evictEntry = (slot, key, entry, now, roles) => {
    slot.entries.delete(key)
    slot.snapshot = null
    if (slot.kind === 's')
      slot.emit(slot.initialValue, mkCtxBase(entry.value, getSelfId(), entry.rec.userId, roles, now))
    else if (!entry.rec.del)
      slot.emit(undefined, toUserCtx(entry.rec, entry.value, roles, true, now, false))
  }
  const stateAction = makeInternalAction
    ? makeInternalAction('state', {
        receiveWhilePending: true,
        maxPayloadBytes: 262144,
      })
    : null
  const sendState = (msg, targets) => {
    if (stateAction) {
      stateAction.send(msg, targets === undefined
        ? undefined
        : { target: targets }).catch(noOp2)
    }
  }
  const broadcastLiveRecord = (rec) => {
    sendState({
      t: 'rec',
      r: toWireRecord(rec, true),
    })
  }
  const verifyParsedRecord = async ({ rec, bytes, canonVal }, reqRoles, fromPeerId) => {
    const roomId = getRoomId()
    if (rec.appId !== appId || rec.roomId !== roomId || rec.cert && rec.cert.subUserId !== rec.userId)
      return 'invalid'
    const signer = await getVerifiedPubKeyRecord(rec.pub)
    if (!signer || signer.userId !== rec.userId)
      return 'invalid'
    if (!await verifySig(rec.pub, stateRecordPayload(rec, canonVal), rec.sig))
      return 'invalid'
    const now = Date.now()
    const existingWall = slots.get(`${rec.k}:${rec.ns}`)?.entries.get(rec.k === 's'
      ? ''
      : rec.userId)?.rec.hlc[0] ?? 0
    const maxFutureWall = Math.min(now + defaultMaxClockSkewMs, Math.max(now + stateMaxFutureSkewMs, rec.cert
      ? rec.cert.iat + stateMaxFutureSkewMs
      : 0, existingWall))
    if (rec.hlc[0] > maxFutureWall || rec.cert && rec.hlc[0] < rec.cert.iat)
      return 'drop'
    if (isPeerBanned(rec.userId))
      return 'drop'
    const rp2 = getRolesProvider()
    if (rp2) {
      const roleRes = await rp2.verifyStateRecordRoles(rec, reqRoles, fromPeerId)
      if (!roleRes.valid)
        return 'drop'
      clock.observe(rec.hlc[0])
      return {
        rec,
        roles: roleRes.roles,
        bytes,
      }
    }
    if (reqRoles && reqRoles.length > 0)
      return 'drop'
    clock.observe(rec.hlc[0])
    return {
      rec,
      roles: [],
      bytes,
    }
  }
  const stageOfflineUserRecord = (slot, rec, roles, bytes) => {
    if (bytes > slot.maxBytes)
      return
    const now = Date.now()
    let byNs = pendingOfflineUserRecs.get(rec.userId)
    if (!byNs) {
      byNs = /* @__PURE__ */ new Map()
      pendingOfflineUserRecs.set(rec.userId, byNs)
    }
    else if (!byNs.has(slot.namespace) && byNs.size >= 32) {
      return
    }
    const prev = byNs.get(slot.namespace)
    if (prev && now - prev.seenAt < offlineStagingTtlMs && compareStateRecords(rec, prev.rec) <= 0)
      return
    let totalBytes = bytes
    for (const [ns, entry] of byNs) {
      if (ns !== slot.namespace)
        totalBytes += entry.bytes
    }
    if (totalBytes > maxUserStateBytesPerUser)
      return
    byNs.set(slot.namespace, {
      slot,
      rec,
      roles: [...roles],
      bytes,
      seenAt: now,
    })
  }
  const commitEntry = (slot, rec, roles, bytes, skipValidate = false, allowStageOffline = false, silentCommit = false) => {
    if (isDestroyed())
      return null
    const key = slot.kind === 's'
      ? ''
      : rec.userId
    if (slot.kind === 'u' && !isUserOnline(key)) {
      if (allowStageOffline)
        stageOfflineUserRecord(slot, rec, roles, bytes)
      return null
    }
    const curRaw = slot.entries.get(key)
    if (curRaw && compareStateRecords(rec, curRaw.rec) <= 0)
      return null
    const curLive = curRaw && !curRaw.rec.del
      ? curRaw
      : undefined
    const prevVal = curLive ? curLive.value : slot.initialValue
    const isLocalTarget = slot.kind === 's' || getLocalUserId() !== '' && rec.userId === getLocalUserId()
    const suppressForPendingOptimistic = !skipValidate && isLocalTarget && slot.optimistic !== null && (slot.ops.length > 0 || slot.flushState.phase === 'stepping' && compareHlc(rec.hlc, slot.flushState.signingHlc ?? [slot.optimistic.timestamp, 0]) <= 0) && rec.hlc[0] <= Date.now() + 1e4
    if (rec.del) {
      if (slot.kind !== 'u' || !withinUserQuota(key, slot, bytes))
        return null
      const next2 = {
        rec,
        value: slot.initialValue,
        prev: prevVal,
        roles: [...roles],
        bytes,
      }
      slot.entries.set(key, next2)
      if (suppressForPendingOptimistic) {
        slot.optimistic.prev = slot.initialValue
        return next2
      }
      if (!skipValidate && isLocalTarget)
        clearSlotOptimistic(slot)
      slot.snapshot = null
      if (!silentCommit && curLive)
        slot.emit(undefined, toUserCtx(rec, prevVal, roles, true))
      return next2
    }
    if (bytes > slot.maxBytes || slot.kind === 'u' && !withinUserQuota(key, slot, bytes))
      return null
    const nextVal = rec.val
    const next = {
      rec,
      value: nextVal,
      prev: prevVal,
      roles: [...roles],
      bytes,
    }
    if (slot.kind === 's') {
      const emitPrev2 = !skipValidate && slot.optimistic !== null && !suppressForPendingOptimistic
        ? slot.optimistic.value
        : prevVal
      const ctx2 = toSharedCtx(rec, prevVal, roles)
      if (!skipValidate && slot.validate) {
        let valid = false
        try {
          valid = slot.validate(nextVal, ctx2)
        }
        catch {
          valid = false
        }
        if (!valid)
          return null
      }
      slot.entries.set(key, next)
      if (suppressForPendingOptimistic) {
        slot.optimistic.prev = nextVal
        return next
      }
      if (!skipValidate)
        clearSlotOptimistic(slot)
      slot.snapshot = null
      if (!silentCommit) {
        slot.emit(nextVal, emitPrev2 === prevVal
          ? ctx2
          : toSharedCtx(rec, emitPrev2, roles))
      }
      return next
    }
    const emitPrev = !skipValidate && isLocalTarget && slot.optimistic !== null && !suppressForPendingOptimistic
      ? slot.optimistic.value
      : prevVal
    const ctx = toUserCtx(rec, prevVal, roles, false)
    if (!skipValidate && slot.validate) {
      let valid = false
      try {
        valid = slot.validate(nextVal, ctx)
      }
      catch {
        valid = false
      }
      if (!valid)
        return null
    }
    slot.entries.set(key, next)
    if (suppressForPendingOptimistic) {
      slot.optimistic.prev = nextVal
      return next
    }
    if (!skipValidate && isLocalTarget)
      clearSlotOptimistic(slot)
    slot.snapshot = null
    if (!silentCommit) {
      slot.emit(nextVal, emitPrev === prevVal
        ? ctx
        : toUserCtx(rec, emitPrev, roles, false))
    }
    return next
  }
  const captureUserIngress = uid => ({
    startedOnline: isUserOnline(uid),
    startEpoch: getOnlineEpoch(uid),
  })
  const applyIncoming = async (rawRec, fromPeerId, allowStageOffline = false, ingressSnapshot) => {
    if (isDestroyed())
      return null
    const parsed = validateAndMeasureRecord(rawRec, maxAllowedStateBytes)
    if (!parsed) {
      onInvalidRecord?.(fromPeerId)
      return null
    }
    if (isPeerBanned(parsed.rec.userId))
      return null
    const slot = slots.get(`${parsed.rec.k}:${parsed.rec.ns}`)
    if (!slot)
      return null
    if (!parsed.rec.del && parsed.bytes > slot.maxBytes)
      return null
    const entryKey = slot.kind === 's'
      ? ''
      : parsed.rec.userId
    const { startedOnline, startEpoch } = slot.kind === 'u'
      ? ingressSnapshot ?? captureUserIngress(entryKey)
      : {
          startedOnline: true,
          startEpoch: 0,
        }
    if (slot.kind === 's' || startedOnline) {
      const curRaw = slot.entries.get(entryKey)
      if (curRaw && compareStateRecords(parsed.rec, curRaw.rec) <= 0)
        return null
      if (!withinUserQuota(entryKey, slot, parsed.bytes) && slot.kind === 'u')
        return null
    }
    const verified = await verifyParsedRecord(parsed, slot.requiredRoles, fromPeerId)
    if (isDestroyed())
      return null
    if (verified === 'invalid') {
      onInvalidRecord?.(fromPeerId)
      return null
    }
    if (verified === 'drop' || isPeerBanned(verified.rec.userId))
      return null
    if (slot.kind === 'u') {
      const curEpoch = getOnlineEpoch(entryKey)
      if (startedOnline) {
        if (curEpoch !== startEpoch)
          return null
      }
      else {
        const joinedOnceWithoutLeaving = isUserOnline(entryKey) && curEpoch === startEpoch + 1
        if (curEpoch !== startEpoch && !joinedOnceWithoutLeaving)
          return null
      }
    }
    return commitEntry(slot, verified.rec, verified.roles, verified.bytes, false, allowStageOffline && !startedOnline && getOnlineEpoch(entryKey) === startEpoch)
  }
  const getAuthorizedEntriesSorted = () => {
    const list = []
    for (const slot of slots.values()) {
      for (const [entryKey, entry] of slot.entries) {
        if (slot.kind === 'u' && !isUserOnline(entryKey))
          continue
        if (isRecordAuthorizedNow(entry.rec, slot.requiredRoles)) {
          list.push([
            slot.kind === 's'
              ? `s:${slot.namespace}`
              : `u:${slot.namespace}\x00${entryKey}`,
            entry,
          ])
        }
      }
    }
    list.sort((a, b) => cmpStr(a[0], b[0]))
    return list
  }
  const buildDigestMap = (cursor) => {
    const digest = {}
    let count = 0
    for (const [dKey, entry] of getAuthorizedEntriesSorted()) {
      if (cursor !== undefined && cmpStr(dKey, cursor) <= 0)
        continue
      if (count >= maxSyncRecordsPerBatch)
        break
      digest[dKey] = [
        entry.rec.hlc,
        sig8(entry.rec),
      ]
      count++
    }
    return digest
  }
  const sendSyncBatches = (peerId, records, nextCursor, forwarded = false) => {
    if (!stateAction || isDestroyed() || !isPeerActive(peerId))
      return
    const sendSyncMsg = (p, r, includeCursor) => sendState({
      t: 'sync',
      p,
      r,
      ...includeCursor && nextCursor
        ? { n: nextCursor }
        : {},
      ...forwarded
        ? { f: 1 }
        : {},
    }, peerId)
    if (!records.length) {
      if (!forwarded)
        sendSyncMsg({}, [], true)
      return
    }
    const chunks = []
    let curP = {}
    let curR = []
    let curBytes = 0
    for (const rec of records) {
      const wire = toWireRecord(rec, false)
      const est = estimateWireRecordBytes(wire)
      if (curR.length > 0 && curBytes + est > maxSyncChunkBytes) {
        chunks.push([curP, curR])
        curP = {}
        curR = []
        curBytes = 0
      }
      curP[rec.userId] = rec.pub
      curR.push(wire)
      curBytes += est
    }
    if (curR.length > 0)
      chunks.push([curP, curR])
    chunks.forEach(([p, r], i) => {
      sendSyncMsg(p, r, i === chunks.length - 1)
    })
  }
  const forwardAppliedToDirectOthers = (records, excludePeerId) => {
    if (!stateAction || !records.length || !isScaleActive())
      return
    for (const pid of getDirectPeerIds()) {
      if (pid !== excludePeerId && !isPeerBanned(pid))
        sendSyncBatches(pid, records, undefined, true)
    }
  }
  const isDirectSendable = peerId => isDirectPeer(peerId) && !isPeerBanned(peerId)
  const antiEntropy = createAntiEntropySync({
    maxPages: maxPullPages,
    canSync: () => Boolean(stateAction) && slots.size > 0,
    getDirectPeers: getDirectPeerIds,
    isPeerSendable: isDirectSendable,
    sendPull: async (peerId, cursor) => {
      if (!stateAction || isDestroyed() || !isDirectSendable(peerId))
        return
      const msg = {
        t: 'pull',
        d: buildDigestMap(cursor),
        ...cursor !== undefined
          ? { c: cursor }
          : {},
      }
      await stateAction.send(msg, { target: peerId })
    },
  })
  if (stateAction) {
    const runWhenReady = (peerId, fn) => {
      const waitP = waitPeerReady(peerId)
      if (waitP === false)
        return
      readyRoomForPeer(peerId, waitP).then(rid => rid !== null
        ? fn(rid)
        : undefined).catch(noOp2)
    }
    stateAction.onMessage((raw, { peerId: fromPeerId }) => {
      if (isDestroyed() || isPeerBanned(fromPeerId) || !isObj(raw))
        return
      const msg = raw
      if (msg.t === 'rec') {
        if (!liveRateLimiter.consume(fromPeerId))
          return
        const rawUid = isObj(msg.r) && isStr(msg.r.userId)
          ? msg.r.userId
          : undefined
        const ingress = rawUid
          ? captureUserIngress(rawUid)
          : undefined
        runWhenReady(fromPeerId, async (roomId) => {
          const rec = fromWireRecord(msg.r, appId, roomId)
          if (!rec) {
            onInvalidRecord?.(fromPeerId)
            return
          }
          if (isDirectPeer(fromPeerId) && rec.peerId === fromPeerId) {
            const knownUid = getKnownPeerUserId(fromPeerId)
            if (knownUid && knownUid !== rec.userId) {
              onInvalidRecord?.(fromPeerId)
              return
            }
          }
          await applyIncoming(rec, fromPeerId, true, ingress)
        })
        return
      }
      if (msg.t === 'pull') {
        if (hitSyncQuota(fromPeerId) || !isObj(msg.d))
          return
        if (!isValidSyncCursor(msg.c)) {
          onInvalidRecord?.(fromPeerId)
          return
        }
        const dEntries = entries(msg.d)
        if (dEntries.length > maxSyncRecordsPerBatch) {
          onInvalidRecord?.(fromPeerId)
          return
        }
        const remoteDigest = /* @__PURE__ */ new Map()
        for (const [k, v] of dEntries) {
          if (!Array.isArray(v) || v.length !== 2 || !isValidHlc(v[0]) || typeof v[1] !== 'string' || v[1].length > 16) {
            onInvalidRecord?.(fromPeerId)
            return
          }
          remoteDigest.set(k, [v[0], v[1]])
        }
        const cursor = msg.c
        runWhenReady(fromPeerId, () => {
          const afterCursor = getAuthorizedEntriesSorted().filter(([k]) => cursor === undefined || cmpStr(k, cursor) > 0)
          const page = afterCursor.slice(0, maxSyncRecordsPerBatch)
          const nextCursor = afterCursor.length > maxSyncRecordsPerBatch
            ? page[page.length - 1][0]
            : undefined
          const isNewerDigest = (hA2, sA2, hB, sB) => {
            const cmp = compareHlc(hA2, hB)
            return cmp > 0 || cmp === 0 && sA2 !== sB
          }
          const toSend = []
          for (const [k, entry] of page) {
            const localRec = entry.rec
            const rem = remoteDigest.get(k)
            if (!rem || isNewerDigest(localRec.hlc, sig8(localRec), rem[0], rem[1]))
              toSend.push(localRec)
          }
          sendSyncBatches(fromPeerId, toSend, nextCursor)
          if (cursor === undefined && !antiEntropy.isPullInFlight(fromPeerId)) {
            for (const [k, rem] of remoteDigest) {
              let slot
              let entryKey = ''
              if (k.startsWith('s:')) {
                const candidate = slots.get(k)
                if (candidate?.kind === 's')
                  slot = candidate
              }
              else if (k.startsWith('u:')) {
                const sep = k.indexOf('\x00')
                if (sep > 2) {
                  const uid = k.slice(sep + 1)
                  const candidate = slots.get(k.slice(0, sep))
                  if (candidate?.kind === 'u' && isUserOnline(uid)) {
                    slot = candidate
                    entryKey = uid
                  }
                }
              }
              if (!slot)
                continue
              const localEntry = slot.entries.get(entryKey)
              const validLocal = localEntry && isRecordAuthorizedNow(localEntry.rec, slot.requiredRoles)
                ? localEntry.rec
                : undefined
              if (!validLocal || isNewerDigest(rem[0], rem[1], validLocal.hlc, sig8(validLocal))) {
                antiEntropy.pullPeer(fromPeerId, true)
                break
              }
            }
          }
        })
        return
      }
      if (msg.t === 'sync') {
        if (msg.f && !isScaleActive() || (msg.f ? hitFwdSyncQuota : hitSyncQuota)(fromPeerId) || !isObj(msg.p) || !Array.isArray(msg.r))
          return
        if (msg.r.length > maxSyncRecordsPerBatch || !isValidSyncCursor(msg.n)) {
          onInvalidRecord?.(fromPeerId)
          return
        }
        if (!msg.f)
          antiEntropy.onSyncPage(fromPeerId, msg.n)
        const pubMap = msg.p
        const ingressByUid = /* @__PURE__ */ new Map()
        for (const wireRec of msg.r) {
          if (isObj(wireRec) && wireRec.k === 'u' && isStr(wireRec.userId)) {
            const uid = wireRec.userId
            if (!ingressByUid.has(uid))
              ingressByUid.set(uid, captureUserIngress(uid))
          }
        }
        runWhenReady(fromPeerId, async (roomId) => {
          const newlyApplied = []
          for (const wireRec of msg.r) {
            if (isDestroyed() || isPeerBanned(fromPeerId))
              return
            const fullRec = fromWireRecord(wireRec, appId, roomId, pubMap)
            if (!fullRec) {
              onInvalidRecord?.(fromPeerId)
              return
            }
            const applied = await applyIncoming(fullRec, fromPeerId, true, fullRec.k === 'u'
              ? ingressByUid.get(fullRec.userId)
              : undefined)
            if (applied)
              newlyApplied.push(applied.rec)
          }
          forwardAppliedToDirectOthers(newlyApplied, fromPeerId)
        })
      }
    })
  }
  const obtainWriteAuth = async (reqRoles, ns, uid) => {
    const rp2 = getRolesProvider()
    if (rp2) {
      const res = await rp2.getStateWriteCert(reqRoles, ns)
      return [res.cert, res.roles]
    }
    if (reqRoles && reqRoles.length > 0)
      throw mkErr(`${insufficientAuthPrefix} to update state "${ns}": requires [${reqRoles.join(', ')}]`)
    return [
      null,
      [
        ...getPeerRoles(uid),
      ],
    ]
  }
  const resolveOps = (ops) => {
    for (const op2 of ops)
      op2.resolve()
  }
  const rejectOps = (ops, err) => {
    for (const op2 of ops)
      op2.reject(err)
  }
  const rollbackOptimisticIfIdle = (slot, uid) => {
    if (!slot.optimistic || slot.ops.length > 0)
      return
    const prevOpt = slot.optimistic
    clearSlotOptimistic(slot)
    const now = Date.now()
    const selfId = getSelfId()
    const roles = uid
      ? [
          ...getPeerRoles(uid),
        ]
      : []
    if (slot.kind === 's') {
      const curVal = slot.entries.get('')?.value ?? slot.initialValue
      if (curVal !== prevOpt.value)
        slot.emit(curVal, mkCtxBase(prevOpt.value, selfId, uid, roles, now))
    }
    else {
      const curLive = uid
        ? getLiveEntry(slot, uid)
        : undefined
      if (curLive) {
        if (prevOpt.del || curLive.value !== prevOpt.value) {
          slot.emit(curLive.value, {
            ...mkCtxBase(prevOpt.del ? slot.initialValue : prevOpt.value, selfId, uid, roles, now),
            self: true,
            online: true,
            removed: false,
          })
        }
      }
      else if (!prevOpt.del) {
        slot.emit(undefined, {
          ...mkCtxBase(prevOpt.value, selfId, uid, roles, now),
          self: true,
          online: true,
          removed: true,
        })
      }
    }
  }
  const settleAbortedOrFailedBatch = (slot, ops, err, uid) => {
    if (isDestroyed()) {
      resolveOps(ops)
      return
    }
    rollbackOptimisticIfIdle(slot, uid)
    rejectOps(ops, err)
  }
  const measureErr = (slot, cand, code) => code === 1 && Array.isArray(canonicalizeAndMeasureJson(cand))
    ? mkErr(`state "${slot.namespace}" exceeds maxBytes (${slot.maxBytes})`)
    : mkErr(`state "${slot.namespace}" value must contain only finite JSON numbers`)
  const flushSlot = (slot) => {
    switch (slot.flushState.phase) {
      case 'pacing':
      case 'stepping':
        return slot.flushState.flushPromise
      case 'idle':
        break
      default:
        return unreachable(slot.flushState)
    }
    const { promise: flushPromise, resolve: doneFlush } = Promise.withResolvers();
    (async () => {
      try {
        while (!isDestroyed() && slot.ops.length > 0) {
          if (!(slot.ops.some(op2 => Boolean(op2.urgent)) || !Number.isFinite(slot.lastBroadcastAt) || isDestroyed())) {
            const waitMs = Math.min(minSlotBroadcastIntervalMs, minSlotBroadcastIntervalMs - (performance.now() - slot.lastBroadcastAt))
            if (waitMs > 0) {
              await new Promise((resolve) => {
                let finished = false
                const finish = () => {
                  if (finished)
                    return
                  finished = true
                  clearTimeout(timer)
                  resolve()
                }
                const timer = setTimeout(finish, waitMs)
                unrefTimer(timer)
                slot.flushState = {
                  phase: 'pacing',
                  flushPromise,
                  wake: finish,
                }
              })
            }
          }
          if (isDestroyed() || slot.ops.length === 0)
            break
          const { promise: stepPromise, resolve: doneStep } = Promise.withResolvers()
          const stepState = {
            phase: 'stepping',
            flushPromise,
            stepPromise,
            signingHlc: null,
            activeOps: [],
          }
          slot.flushState = stepState
          try {
            let readySelfId
            let readyUser
            let readyRoomId
            let authCert
            let authRoles
            try {
              ({ selfId: readySelfId, user: readyUser, roomId: readyRoomId } = await ensureReady())
              if (isDestroyed()) {
                resolveOps(slot.ops.splice(0))
                break
              }
              [authCert, authRoles] = await obtainWriteAuth(slot.requiredRoles, slot.namespace, readyUser.userId)
            }
            catch (err) {
              settleAbortedOrFailedBatch(slot, slot.ops.splice(0), err, getLocalUserId())
              continue
            }
            if (isDestroyed()) {
              resolveOps(slot.ops.splice(0))
              break
            }
            if (authCert)
              clock.observe(authCert.iat)
            let remainingOps = slot.ops.splice(0)
            if (!remainingOps.length)
              continue
            stepState.activeOps.push(...remainingOps)
            const uid = readyUser.userId
            const entryKey = slot.kind === 's'
              ? ''
              : uid
            for (let attempt = 0; attempt < maxFlushRetries && remainingOps.length > 0; attempt++) {
              if (isDestroyed()) {
                resolveOps(remainingOps)
                remainingOps = []
                break
              }
              const curRaw = slot.entries.get(entryKey)
              const curLive = curRaw && !curRaw.rec.del
                ? curRaw
                : undefined
              let simVal = curLive ? curLive.value : slot.initialValue
              let finalMode = null
              let finalBytes = 0
              let finalCanonJson
              const accepted = []
              const minHlcVal = maxHlc(curRaw?.rec.hlc ?? zeroHlc, [authCert?.iat ?? 0, 0])
              const tentativeTs = Math.max(Date.now(), clock.peek(), minHlcVal[0])
              for (const op2 of remainingOps) {
                const baseUnchanged = curRaw?.rec.sig === op2.baseSig
                if (op2.optimisticGen !== undefined && (baseUnchanged || !op2.updater)) {
                  if (op2.del) {
                    simVal = slot.initialValue
                    finalMode = 'del'
                    finalBytes = op2.prevalidatedBytes ?? tombstoneBytes
                    finalCanonJson = undefined
                  }
                  else {
                    simVal = op2.next
                    finalMode = 'set'
                    finalBytes = op2.prevalidatedBytes ?? 0
                    finalCanonJson = op2.prevalidatedJson
                  }
                  accepted.push(op2)
                  continue
                }
                if (op2.del) {
                  if (!withinUserQuota(uid, slot, tombstoneBytes)) {
                    op2.reject(quotaErr(slot.namespace))
                    continue
                  }
                  simVal = slot.initialValue
                  finalMode = 'del'
                  finalBytes = tombstoneBytes
                  finalCanonJson = undefined
                  accepted.push(op2)
                  continue
                }
                const fnOrVal = op2.updater ?? op2.next
                let cand
                try {
                  cand = typeof fnOrVal === 'function'
                    ? fnOrVal(simVal)
                    : fnOrVal
                }
                catch (err) {
                  op2.reject(err)
                  continue
                }
                const measured = canonicalizeAndMeasureJson(cand, slot.maxBytes)
                if (typeof measured === 'number') {
                  op2.reject(measureErr(slot, cand, measured))
                  continue
                }
                const [json, bytes] = measured
                cand = fromJson(json)
                if (slot.kind === 'u' && !withinUserQuota(uid, slot, bytes)) {
                  op2.reject(quotaErr(slot.namespace))
                  continue
                }
                if (slot.validate) {
                  const baseCtx = mkCtxBase(simVal, readySelfId, uid, authRoles, tentativeTs)
                  let isValid = false
                  try {
                    isValid = slot.kind === 's'
                      ? slot.validate(cand, baseCtx)
                      : slot.validate(cand, {
                          ...baseCtx,
                          self: true,
                          online: true,
                          removed: false,
                        })
                  }
                  catch (err) {
                    op2.reject(err)
                    continue
                  }
                  if (!isValid) {
                    op2.reject(mkErr(`state validation failed for "${slot.namespace}"`))
                    continue
                  }
                }
                simVal = cand
                finalMode = 'set'
                finalBytes = bytes
                finalCanonJson = json
                accepted.push(op2)
              }
              if (!accepted.length || !finalMode) {
                remainingOps = []
                break
              }
              const allowedSkewMs = Math.min(defaultMaxClockSkewMs, Math.max(stateMaxFutureSkewMs, authCert
                ? authCert.iat - Date.now() + 1000
                : 0, curRaw
                ? curRaw.rec.hlc[0] - Date.now() + 1000
                : 0))
              let rec
              try {
                const nextHlcVal = clock.nextHlc(slot.namespace, minHlcVal, allowedSkewMs)
                stepState.signingHlc = nextHlcVal
                rec = await signStateRecord(readyUser.sign, readyUser.signPubJwk, {
                  kind: slot.kind,
                  appId,
                  roomId: readyRoomId,
                  ns: slot.namespace,
                  hlc: nextHlcVal,
                  peerId: readySelfId,
                  userId: uid,
                  ...finalMode === 'del'
                    ? { del: true }
                    : { val: simVal },
                  cert: authCert,
                }, finalCanonJson)
              }
              catch (err) {
                settleAbortedOrFailedBatch(slot, accepted, err, uid)
                remainingOps = []
                break
              }
              finally {
                stepState.signingHlc = null
              }
              if (isDestroyed()) {
                clearSlotOptimistic(slot)
                resolveOps(accepted)
                remainingOps = []
                break
              }
              if (!isRecordAuthorizedNow(rec, slot.requiredRoles)) {
                rollbackOptimisticIfIdle(slot, uid)
                rejectOps(accepted, mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}"`))
                remainingOps = []
                break
              }
              const latestRaw = slot.entries.get(entryKey)
              if (latestRaw && compareStateRecords(rec, latestRaw.rec) <= 0) {
                clock.observe(latestRaw.rec.hlc[0])
                if (accepted.some(op2 => Boolean(op2.updater))) {
                  remainingOps = accepted
                  continue
                }
                rollbackOptimisticIfIdle(slot, uid)
                resolveOps(accepted)
                remainingOps = []
                break
              }
              const lastGen = accepted[accepted.length - 1]?.optimisticGen
              const wasCurrentOptimistic = lastGen !== undefined && slot.optimistic?.gen === lastGen
              const wasStaleOptimistic = lastGen !== undefined && slot.optimistic !== null && slot.optimistic.gen > lastGen
              if (wasCurrentOptimistic)
                clearSlotOptimistic(slot)
              if (commitEntry(slot, rec, authRoles, finalBytes, true, false, wasCurrentOptimistic || wasStaleOptimistic)) {
                slot.lastBroadcastAt = performance.now()
                broadcastLiveRecord(rec)
              }
              resolveOps(accepted)
              remainingOps = []
              break
            }
            if (remainingOps.length > 0)
              settleAbortedOrFailedBatch(slot, remainingOps, mkErr(`concurrent state contention exceeded for "${slot.namespace}"`), uid)
          }
          finally {
            stepState.activeOps.length = 0
            doneStep()
          }
        }
      }
      finally {
        slot.flushState = { phase: 'idle' }
        doneFlush()
      }
    })()
    return flushPromise
  }
  const getEffectiveLocalValue = (slot) => {
    if (slot.optimistic)
      return slot.optimistic.del ? slot.initialValue : slot.optimistic.value
    if (slot.kind === 's')
      return slot.entries.get('')?.value ?? slot.initialValue
    const uid = getLocalUserId()
    return uid
      ? getLiveEntry(slot, uid)?.value ?? slot.initialValue
      : slot.initialValue
  }
  const resolveOptimisticMode = (slot) => {
    if (isDestroyed())
      return 'noop'
    const localUid = getLocalUserId()
    if (!localUid)
      return 'defer'
    if (isPeerBanned(localUid))
      return mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}"`)
    if (slot.requiredRoles === null || slot.requiredRoles.length === 0)
      return 'sync'
    const rp2 = getRolesProvider()
    if (!rp2) {
      return hasRolesPlugin()
        ? 'defer'
        : mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}": requires [${slot.requiredRoles.join(', ')}]`)
    }
    if (!rp2.isAuthorityResolved())
      return 'defer'
    const held = rp2.getPeerRoles(localUid)
    if (!slot.requiredRoles.some(r => held.includes(r)))
      return mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}": requires [${slot.requiredRoles.join(', ')}]`)
    return 'sync'
  }
  const enqueueSlotOp = (slot, del, next) => {
    const mode = resolveOptimisticMode(slot)
    if (mode === 'noop')
      return Promise.resolve()
    if (mode instanceof Error)
      return Promise.reject(mode)
    if (mode === 'defer') {
      return enqueuePendingOp(slot, {
        del,
        next,
      })
    }
    const localUid = getLocalUserId()
    const selfId = getSelfId()
    const roles = localUid
      ? [
          ...getPeerRoles(localUid),
        ]
      : []
    const prevVal = getEffectiveLocalValue(slot)
    const now = Math.max(Date.now(), clock.peek())
    if (del) {
      if (!withinUserQuota(localUid, slot, tombstoneBytes))
        return Promise.reject(quotaErr(slot.namespace))
      const wasLive = slot.optimistic
        ? !slot.optimistic.del
        : Boolean(localUid && getLiveEntry(slot, localUid))
      const gen2 = ++slot.optGen
      setSlotOptimistic(slot, {
        gen: gen2,
        del: true,
        value: slot.initialValue,
        prev: prevVal,
        bytes: tombstoneBytes,
        timestamp: now,
      })
      if (wasLive && slot.kind === 'u') {
        slot.emit(undefined, {
          ...mkCtxBase(prevVal, selfId, localUid, roles, now),
          self: true,
          online: true,
          removed: true,
        })
      }
      return enqueuePendingOp(slot, {
        del: true,
        next: undefined,
        optimisticGen: gen2,
        prevalidatedBytes: tombstoneBytes,
      })
    }
    let cand
    try {
      cand = typeof next === 'function'
        ? next(prevVal)
        : next
    }
    catch (err) {
      return Promise.reject(err)
    }
    const measured = canonicalizeAndMeasureJson(cand, slot.maxBytes)
    if (typeof measured === 'number')
      return Promise.reject(measureErr(slot, cand, measured))
    const [json, bytes] = measured
    cand = fromJson(json)
    if (slot.kind === 'u' && !withinUserQuota(localUid, slot, bytes))
      return Promise.reject(quotaErr(slot.namespace))
    const baseCtx = mkCtxBase(prevVal, selfId, localUid, roles, now)
    if (slot.validate) {
      let isValid = false
      try {
        isValid = slot.kind === 's'
          ? slot.validate(cand, baseCtx)
          : slot.validate(cand, {
              ...baseCtx,
              self: true,
              online: true,
              removed: false,
            })
      }
      catch (err) {
        return Promise.reject(err)
      }
      if (!isValid)
        return Promise.reject(mkErr(`state validation failed for "${slot.namespace}"`))
    }
    const gen = ++slot.optGen
    setSlotOptimistic(slot, {
      gen,
      del: false,
      value: cand,
      prev: prevVal,
      bytes,
      timestamp: now,
    })
    if (slot.kind === 's') {
      slot.emit(cand, baseCtx)
    }
    else {
      slot.emit(cand, {
        ...baseCtx,
        self: true,
        online: true,
        removed: false,
      })
    }
    const curEntryKey = slot.kind === 's'
      ? ''
      : localUid
    const baseSig = slot.entries.get(curEntryKey)?.rec.sig
    return enqueuePendingOp(slot, {
      del: false,
      next: cand,
      ...typeof next === 'function'
        ? { updater: next }
        : {},
      ...baseSig !== undefined
        ? { baseSig }
        : {},
      optimisticGen: gen,
      prevalidatedJson: json,
      prevalidatedBytes: bytes,
    })
  }
  const createSlotBase = (namespace, initialValue, requiredRoles, maxBytes, clearListeners) => ({
    namespace,
    initialValue,
    requiredRoles,
    maxBytes,
    entries: /* @__PURE__ */ new Map(),
    optimistic: null,
    optGen: 0,
    snapshot: null,
    clearListeners,
    api: null,
    ops: [],
    flushState: { phase: 'idle' },
    lastBroadcastAt: -Infinity,
  })
  const registerSlot = (mapKey, slot, api) => {
    slot.api = api
    if (!isDestroyed()) {
      slots.set(mapKey, slot)
      antiEntropy.scheduleRepull()
    }
    return api
  }
  const makeState = (namespace, initialValue, config) => {
    const mapKey = `s:${namespace}`
    const existing = slots.get(mapKey)
    if (existing)
      return existing.api
    const [initVal, maxBytes, reqRoles] = validateSlotArgs(namespace, initialValue, config?.maxBytes, config?.roles, hasRolesPlugin() || Boolean(getRolesProvider()), true, 'makeState', 'state role gating')
    const [subEmitter, emitEmitter, clearEmitter] = createEventEmitter('state handler')
    const validate = config?.validate
    const slot = {
      ...createSlotBase(namespace, initVal, reqRoles, maxBytes, clearEmitter),
      kind: 's',
      ...validate
        ? { validate }
        : {},
      emit: emitEmitter,
    }
    const currentMeta = () => {
      if (slot.optimistic) {
        const uid = getLocalUserId()
        return mkCtxBase(slot.optimistic.prev, getSelfId(), uid, uid
          ? [
              ...getPeerRoles(uid),
            ]
          : [], slot.optimistic.timestamp)
      }
      const entry = slot.entries.get('')
      return entry
        ? toSharedCtx(entry.rec, entry.prev, entry.roles)
        : null
    }
    return registerSlot(mapKey, slot, lockMethods({
      get: () => getEffectiveLocalValue(slot),
      set: next => enqueueSlotOp(slot, false, next),
      getMeta: currentMeta,
      onChange: (handler, options) => subEmitter(handler, options, () => {
        const meta = currentMeta()
        return meta
          ? [
              [
                getEffectiveLocalValue(slot),
                meta,
              ],
            ]
          : []
      }),
    }, ['onChange']))
  }
  const makeUserState = (namespace, initialValue, config) => {
    const mapKey = `u:${namespace}`
    const existing = slots.get(mapKey)
    if (existing)
      return existing.api
    const [initVal, maxBytes, reqRoles] = validateSlotArgs(namespace, initialValue, config?.maxBytes, config?.roles, hasRolesPlugin() || Boolean(getRolesProvider()), false, 'makeUserState', 'user state role gating')
    const [subEmitter, emitEmitter, clearEmitter] = createEventEmitter('user state handler')
    const validate = config?.validate
    const slot = {
      ...createSlotBase(namespace, initVal, reqRoles, maxBytes, clearEmitter),
      kind: 'u',
      ...validate
        ? { validate }
        : {},
      emit: emitEmitter,
    }
    const resolveTarget = (args) => {
      const localUid = getLocalUserId()
      if (args.length === 0)
        return [true, localUid || undefined]
      const id = args[0]
      if (!id)
        return [false, undefined]
      const selfId = getSelfId()
      if (selfId !== '' && id === selfId || localUid !== '' && id === localUid)
        return [true, localUid || undefined]
      const mapped = getLiveEntry(slot, id)
        ? id
        : getKnownPeerUserId(id) ?? id
      return [localUid !== '' && mapped === localUid, mapped]
    }
    const localOptMeta = () => {
      if (!slot.optimistic || slot.optimistic.del)
        return null
      const uid = getLocalUserId()
      return {
        ...mkCtxBase(slot.optimistic.prev, getSelfId(), uid, uid
          ? [
              ...getPeerRoles(uid),
            ]
          : [], slot.optimistic.timestamp),
        self: true,
        online: true,
        removed: false,
      }
    }
    return registerSlot(mapKey, slot, lockMethods({
      get: (...args) => {
        const [isSelf, uid] = resolveTarget(args)
        if (isSelf && slot.optimistic)
          return slot.optimistic.del ? slot.initialValue : slot.optimistic.value
        return uid !== undefined
          ? getLiveEntry(slot, uid)?.value ?? slot.initialValue
          : slot.initialValue
      },
      getAll: () => {
        if (!slot.snapshot) {
          const out = {}
          for (const [uid, entry] of slot.entries) {
            if (!entry.rec.del)
              out[uid] = entry.value
          }
          const localUid = getLocalUserId()
          if (slot.optimistic && localUid) {
            if (slot.optimistic.del)
              delete out[localUid]
            else
              out[localUid] = slot.optimistic.value
          }
          slot.snapshot = Object.freeze(out)
        }
        return slot.snapshot
      },
      has: (...args) => {
        const [isSelf, uid] = resolveTarget(args)
        if (isSelf && slot.optimistic)
          return !slot.optimistic.del
        return Boolean(uid !== undefined && getLiveEntry(slot, uid))
      },
      set: next => enqueueSlotOp(slot, false, next),
      clear: () => enqueueSlotOp(slot, true),
      getMeta: (...args) => {
        const [isSelf, uid] = resolveTarget(args)
        if (isSelf && slot.optimistic)
          return localOptMeta()
        const entry = uid
          ? getLiveEntry(slot, uid)
          : undefined
        return entry
          ? toUserCtx(entry.rec, entry.prev, entry.roles, false)
          : null
      },
      onChange: (handler, options) => subEmitter(handler, options, () => {
        const items = []
        const localUid = getLocalUserId()
        let includedLocalOpt = false
        for (const [uid, entry] of slot.entries) {
          if (slot.optimistic && localUid && uid === localUid) {
            includedLocalOpt = true
            const optMeta = localOptMeta()
            if (optMeta)
              items.push([slot.optimistic.value, optMeta])
            continue
          }
          if (!entry.rec.del) {
            items.push([
              entry.value,
              toUserCtx(entry.rec, entry.prev, entry.roles, false),
            ])
          }
        }
        if (slot.optimistic && !includedLocalOpt) {
          const optMeta = localOptMeta()
          if (optMeta)
            items.push([slot.optimistic.value, optMeta])
        }
        return items
      }),
    }, ['onChange']))
  }
  const prepareHandshakeReady = (peerId) => {
    if (isDestroyed() || !isPeerLiveOrPending(peerId) || isPeerBanned(peerId))
      return
    const localUid = getLocalUserId()
    let hasUserWork = false
    for (const slot of slots.values()) {
      if (slot.kind === 'u' && (slot.flushState.phase !== 'idle' || slot.ops.length > 0 || Boolean(localUid && getLiveEntry(slot, localUid)))) {
        hasUserWork = true
        break
      }
    }
    if (!hasUserWork)
      return
    return (async () => {
      try {
        const steps = []
        for (const slot of slots.values()) {
          if (slot.kind !== 'u')
            continue
          const hasQueuedOps = slot.ops.length > 0
          if (hasQueuedOps) {
            for (const op2 of slot.ops) {
              op2.urgent = true
              steps.push(op2.promise.then(noOp2, noOp2))
            }
          }
          switch (slot.flushState.phase) {
            case 'pacing':
              if (hasQueuedOps)
                slot.flushState.wake()
              break
            case 'idle':
              if (hasQueuedOps)
                flushSlot(slot)
              break
            case 'stepping':
              if (!hasQueuedOps)
                steps.push(slot.flushState.stepPromise)
              break
            default:
              unreachable(slot.flushState)
          }
        }
        if (steps.length > 0) {
          let timer
          await Promise.race([
            Promise.allSettled(steps),
            new Promise((r2) => {
              timer = setTimeout(r2, handshakeStateDeadlineMs)
              unrefTimer(timer)
            }),
          ])
          if (timer !== undefined)
            clearTimeout(timer)
        }
        const uid = getLocalUserId()
        if (!uid || isDestroyed() || !isPeerLiveOrPending(peerId) || isPeerBanned(peerId))
          return
        const p = {}
        const r = []
        const sentSigs = /* @__PURE__ */ new Set()
        let usedBytes = 0
        for (const slot of slots.values()) {
          if (slot.kind !== 'u')
            continue
          const entry = getLiveEntry(slot, uid)
          if (!entry)
            continue
          const wire = toWireRecord(entry.rec, false)
          const est = estimateWireRecordBytes(wire)
          if (usedBytes + est > maxHandshakeStateBytes)
            continue
          p[entry.rec.userId] = entry.rec.pub
          r.push(wire)
          sentSigs.add(entry.rec.sig)
          usedBytes += est
        }
        if (sentSigs.size > 0)
          sentHandshakeSigs.set(peerId, sentSigs)
        return r.length > 0
          ? {
              ok: true,
              p,
              r,
            }
          : undefined
      }
      catch {

      }
    })()
  }
  const shouldAbortStaging = peerId => isDestroyed() || !isPeerLiveOrPending(peerId) || isPeerBanned(peerId)
  const stageHandshakeUserState = async (fromPeerId, payload, onReady) => {
    try {
      const badShape = !isObj(payload.p) || !Array.isArray(payload.r) || payload.r.length > 32
      if (shouldAbortStaging(fromPeerId) || badShape) {
        if (!isDestroyed() && badShape)
          onInvalidRecord?.(fromPeerId)
        return
      }
      let roomId
      try {
        ({ roomId } = await ensureReady())
      }
      catch {
        return
      }
      if (shouldAbortStaging(fromPeerId))
        return
      const pubMap = payload.p
      const knownUid = getKnownPeerUserId(fromPeerId)
      const staged = []
      let totalBytes = 0
      const now = Date.now()
      for (const wireRec of payload.r) {
        if (shouldAbortStaging(fromPeerId))
          return
        const rec = fromWireRecord(wireRec, appId, roomId, pubMap)
        const parsed = rec && rec.k === 'u'
          ? validateAndMeasureRecord(rec, maxAllowedStateBytes)
          : null
        if (!parsed || knownUid && parsed.rec.userId !== knownUid) {
          onInvalidRecord?.(fromPeerId)
          return
        }
        const slot = slots.get(`u:${parsed.rec.ns}`)
        if (!slot || slot.kind !== 'u')
          continue
        if (parsed.bytes > slot.maxBytes)
          continue
        const res = await verifyParsedRecord(parsed, slot.requiredRoles, fromPeerId)
        if (shouldAbortStaging(fromPeerId))
          return
        if (res === 'invalid') {
          onInvalidRecord?.(fromPeerId)
          return
        }
        if (res === 'drop')
          continue
        totalBytes += res.bytes
        if (totalBytes > maxUserStateBytesPerUser)
          return
        staged.push({
          slot,
          rec: res.rec,
          roles: res.roles,
          bytes: res.bytes,
          seenAt: now,
        })
      }
      if (!shouldAbortStaging(fromPeerId) && staged.length > 0)
        stagedHandshake.set(fromPeerId, staged)
    }
    finally {
      onReady?.()
    }
  }
  const sendLocalRecordsToPeer = (peerId, alreadySent) => {
    const localUid = getLocalUserId()
    if (!localUid || !stateAction || isDestroyed())
      return
    const localRecords = []
    for (const slot of slots.values()) {
      const entry = slot.entries.get(slot.kind === 's'
        ? ''
        : localUid)
      if (entry && entry.rec.userId === localUid && !alreadySent?.has(entry.rec.sig) && isRecordAuthorizedNow(entry.rec, slot.requiredRoles))
        localRecords.push(entry.rec)
    }
    if (localRecords.length === 0)
      return
    if (isScaleActive()) {
      sendSyncBatches(peerId, localRecords, undefined, true)
    }
    else {
      for (const rec of localRecords) {
        sendState({
          t: 'rec',
          r: toWireRecord(rec, true),
        }, peerId)
      }
    }
  }
  const onPeerJoined = (peerId, userId, isDirect) => {
    if (isDestroyed())
      return
    const alreadySent = sentHandshakeSigs.get(peerId)
    sentHandshakeSigs.delete(peerId)
    const staged = stagedHandshake.get(peerId)
    if (staged) {
      stagedHandshake.delete(peerId)
      const appliedHandshake = []
      for (const item of staged) {
        if (item.rec.userId === userId) {
          const entry = commitEntry(item.slot, item.rec, item.roles, item.bytes)
          if (entry)
            appliedHandshake.push(entry.rec)
        }
        else {
          onInvalidRecord?.(peerId)
        }
      }
      forwardAppliedToDirectOthers(appliedHandshake, peerId)
    }
    const stagedOffline = pendingOfflineUserRecs.get(userId)
    if (stagedOffline) {
      pendingOfflineUserRecs.delete(userId)
      const now = Date.now()
      const appliedOffline = []
      for (const item of stagedOffline.values()) {
        if (now - item.seenAt < offlineStagingTtlMs && slots.get(`u:${item.slot.namespace}`) === item.slot && isRecordAuthorizedNow(item.rec, item.slot.requiredRoles)) {
          const entry = commitEntry(item.slot, item.rec, item.roles, item.bytes)
          if (entry)
            appliedOffline.push(entry.rec)
        }
      }
      forwardAppliedToDirectOthers(appliedOffline, peerId)
    }
    resolvePendingJoin(peerId, true)
    if (isDirect && stateAction && slots.size > 0) {
      sendLocalRecordsToPeer(peerId, alreadySent)
      antiEntropy.onPeerJoined(peerId, isScaleActive())
    }
  }
  const clearPeer = (peerId) => {
    stagedHandshake.delete(peerId)
    sentHandshakeSigs.delete(peerId)
    liveRateLimiter.delete(peerId)
    resolvePendingJoin(peerId, false)
    antiEntropy.onPeerDisconnected(peerId)
  }
  const onPeerDisconnected = (peerId) => {
    clearPeer(peerId)
  }
  const onUserLeft = (userId) => {
    if (isDestroyed() || isUserOnline(userId))
      return
    pendingOfflineUserRecs.delete(userId)
    const now = Date.now()
    for (const slot of slots.values()) {
      if (slot.kind === 'u') {
        const entry = slot.entries.get(userId)
        if (entry)
          evictEntry(slot, userId, entry, now, [...entry.roles])
      }
    }
  }
  const purgeBannedUser = (bannedUid) => {
    if (isDestroyed())
      return
    setUserPresence(bannedUid, false)
    pendingOfflineUserRecs.delete(bannedUid)
    const localUid = getLocalUserId()
    const now = Date.now()
    let evictedShared = false
    for (const slot of slots.values()) {
      if (localUid && bannedUid === localUid)
        clearSlotOptimistic(slot)
      const key = slot.kind === 's'
        ? ''
        : bannedUid
      const entry = slot.entries.get(key)
      if (entry && (slot.kind === 'u' || entry.rec.userId === bannedUid)) {
        evictEntry(slot, key, entry, now, [])
        if (slot.kind === 's')
          evictedShared = true
      }
    }
    if (evictedShared)
      antiEntropy.scheduleRepull()
  }
  const destroy = () => {
    if (destroyed)
      return
    destroyed = true
    antiEntropy.destroy()
    stagedHandshake.clear()
    sentHandshakeSigs.clear()
    pendingOfflineUserRecs.clear()
    activeOnlineUsers.clear()
    onlineEpoch.clear()
    liveRateLimiter.clear()
    pendingJoinWaiters.forEach(waiter => waiter.resolve(false))
    pendingJoinWaiters.clear()
    slots.forEach((slot) => {
      clearSlotOptimistic(slot)
      const queuedOps = slot.ops.splice(0)
      let inFlightOps = []
      switch (slot.flushState.phase) {
        case 'pacing':
          slot.flushState.wake()
          slot.flushState = { phase: 'idle' }
          break
        case 'stepping':
          inFlightOps = slot.flushState.activeOps.splice(0)
          break
        case 'idle':
          break
        default:
          unreachable(slot.flushState)
      }
      resolveOps(inFlightOps)
      resolveOps(queuedOps)
      slot.clearListeners()
    })
  }
  return {
    makeState,
    makeUserState,
    verifyAndApplyStateRecord: async (rec, fromPeerId) => Boolean(await applyIncoming(rec, fromPeerId)),
    prepareHandshakeReady,
    stageHandshakeUserState,
    setUserPresence,
    onPeerJoined,
    onPeerDisconnected,
    onUserLeft,
    purgeBannedUser,
    clearPeer,
    destroy,
  }
}

// node_modules/@trystero-p2p/core/dist/room.mjs
let leaveFlushGraceMs = 50
let unloadEvent = 'beforeunload'
let beforeUnloadRoomCleanups = /* @__PURE__ */ new Set()
let frozenEmptyRoles = Object.freeze([])
let cleanupActiveRoomsOnBeforeUnload = () => beforeUnloadRoomCleanups.forEach(cleanup => cleanup())
let registerBeforeUnloadCleanup = (cleanup) => {
  beforeUnloadRoomCleanups.add(cleanup)
  if (beforeUnloadRoomCleanups.size === 1)
    addEventListener(unloadEvent, cleanupActiveRoomsOnBeforeUnload)
  return () => {
    beforeUnloadRoomCleanups.delete(cleanup)
    if (!beforeUnloadRoomCleanups.size)
      removeEventListener(unloadEvent, cleanupActiveRoomsOnBeforeUnload)
  }
}
let isPromiseLike = val => Boolean(val && typeof val === 'object' && typeof val.then === 'function')
let extractPluginSlots = (use, initialRoomId, identity) => {
  if (use !== undefined && !Array.isArray(use))
    throw mkErr('use must be an array of room plugins')
  let rolesSlot = null
  let scaleSlot = null
  for (const item of use ?? []) {
    const slot = item && typeof item === 'object'
      ? item[pluginSlotSymbol]
      : undefined
    if (!slot)
      throw mkErr('invalid plugin in use[]; expected roles() or scale()')
    if (slot.kind === 'roles') {
      if (rolesSlot)
        throw mkErr('duplicate plugin "roles" in use[]')
      rolesSlot = slot
    }
    else {
      if (scaleSlot)
        throw mkErr('duplicate plugin "scale" in use[]')
      scaleSlot = slot
    }
  }
  if (!rolesSlot && selfCertifyingRoomRegex.test(initialRoomId))
    throw selfCertRoomRolesErr
  if (rolesSlot?.selfAsAdmin && isEphemeralIdentityConfig(identity))
    warnEphemeralAdmin()
  return [rolesSlot, scaleSlot]
}
let isRoomLeavingOrLeft = state => state.phase === 'leaving' || state.phase === 'left'
let isPendingDirectSession = session => session.phase === 'direct-pending' || session.phase === 'virtual-upgrading'
let hasVirtualSession = session => session.phase === 'virtual-only' || session.phase === 'virtual-upgrading'
let createRoomWithBridge = (onPeer, onPeerLeave, onSelfLeave, roomOptions = {}) => {
  const { endpointIdentity, clientId, appId = '', roomId: initialRoomId = '', password = '', maxUsers, identity, maxReceiveBytes, onBeforeLeave } = roomOptions
  if (maxUsers !== undefined && !isPosSafeInt(maxUsers))
    throw posSafeIntErr('maxUsers')
  if (identity !== undefined)
    validateIdentityConfig({ identity })
  const [rolesSlot, scaleSlot] = extractPluginSlots(roomOptions.use, initialRoomId, identity)
  const hasRolesPlugin = Boolean(rolesSlot)
  const syncEndpoint = endpointIdentity && !isPromiseLike(endpointIdentity)
    ? endpointIdentity
    : undefined
  const effectiveClientId = clientId ?? (syncEndpoint
    ? syncEndpoint.peerId
    : createIdentityClientId())
  let localSelfId = syncEndpoint ? syncEndpoint.peerId : ''
  let localUserId = ''
  let roomLifecycle = { phase: 'active' }
  let didReportSetupError = false
  let effectiveRoomId = initialRoomId
  let rolesProvider = null
  let scaleProvider = null
  let cachedUsersSnapshot = null
  const getLocalSelfId = () => localSelfId
  const getLocalUserId = () => localUserId
  const isLeavingOrLeft = () => isRoomLeavingOrLeft(roomLifecycle)
  const canAcceptPeers = () => roomLifecycle.phase === 'active'
  const invalidateUsersSnapshot = () => {
    cachedUsersSnapshot = null
  }
  const pendingFlushDestroys = /* @__PURE__ */ new Set()
  const cleanups = []
  const mkEv = (name2) => {
    const [sub, emit, clear] = createEventEmitter(name2)
    cleanups.push(clear)
    return [sub, emit]
  }
  const [subPeerActivated, emitPeerActivated] = mkEv('onPeerActivated')
  const [subPeerDeactivated, emitPeerDeactivated] = mkEv('onPeerDeactivated')
  const [subRoomIdChanged, emitRoomIdChanged] = mkEv('onRoomIdChanged')
  const [subLeave, emitLeave] = mkEv('onLeave')
  const [subPeerJoin, emitPeerJoin] = mkEv('onPeerJoin')
  const [subPeerLeave, emitPeerLeave] = mkEv('onPeerLeave')
  const [subUserJoin, emitUserJoin] = mkEv('onUserJoin')
  const [subUserLeave, emitUserLeave] = mkEv('onUserLeave')
  const [subError, emitError] = mkEv('onError')
  const emitRoomError = (error) => {
    if (!isLeavingOrLeft()) {
      emitError({
        ...error,
        appId,
        roomId: effectiveRoomId,
      })
    }
  }
  const failSetup = (error) => {
    if (didReportSetupError || roomLifecycle.phase !== 'active')
      return
    didReportSetupError = true
    roomLifecycle = { phase: 'setup-failed' }
    queueMicrotask(() => {
      emitRoomError(error)
      leave()
    })
  }
  const localEndpointP = (endpointIdentity
    ? Promise.resolve(endpointIdentity)
    : getDefaultEndpointIdentity(appId, effectiveClientId)).then((ep2) => {
    localSelfId = ep2.peerId
    return ep2
  }, (err) => {
    failSetup({
      code: 'identity-failed',
      message: toErrorMessage(err, 'endpoint identity resolution failed'),
      cause: err,
    })
    throw err
  })
  localEndpointP.catch(noOp2)
  const localSelfIdP = localSelfId
    ? Promise.resolve(localSelfId)
    : localEndpointP.then(ep2 => ep2.peerId)
  localSelfIdP.catch(noOp2)
  const setEffectiveRoomId = (rid) => {
    if (rid && rid !== effectiveRoomId) {
      effectiveRoomId = rid
      emitRoomIdChanged(rid)
    }
  }
  const peerEntries = /* @__PURE__ */ new Map()
  const resolvedUserIdentityP = resolveUserIdentity(appId, initialRoomId, identity === undefined
    ? undefined
    : { identity }, effectiveClientId).then((resolvedId) => {
    localUserId = resolvedId.userId
    if (!isLeavingOrLeft())
      stateMgr?.setUserPresence(localUserId, true)
    invalidateUsersSnapshot()
    return resolvedId
  }, (err) => {
    failSetup({
      code: 'identity-failed',
      message: toErrorMessage(err, 'identity resolution failed'),
      cause: err,
    })
    throw err
  })
  resolvedUserIdentityP.catch(noOp2)
  const effectiveRoomIdP = rolesSlot?.selfAsAdmin && !selfCertifyingRoomRegex.test(initialRoomId)
    ? resolvedUserIdentityP.then((u) => {
        const rid = formatSelfCertifyingRoomId(initialRoomId, u.userId)
        if (!isLeavingOrLeft())
          setEffectiveRoomId(rid)
        return rid
      })
    : undefined
  effectiveRoomIdP?.catch(noOp2)
  const isActiveEntry = entry => Boolean(entry && entry.session.phase !== 'direct-pending')
  const hasSessionEntry = (entry, includePending) => includePending
    ? Boolean(entry)
    : isActiveEntry(entry)
  const isEntryVerified = entry => entry.session.phase === 'direct-active' || isPendingDirectSession(entry.session) && entry.session.verified
  const getPeerUserId = (id) => {
    const selfId = getLocalSelfId()
    return selfId && id === selfId
      ? getLocalUserId()
      : peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id) ?? id
  }
  const getKnownPeerUserId = (id) => {
    const selfId = getLocalSelfId()
    return selfId && id === selfId
      ? getLocalUserId() || undefined
      : peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id)
  }
  const countActivePeersForUser = (uid, excludePeerId) => {
    let count = 0
    for (const [pid, entry] of peerEntries) {
      if (pid !== excludePeerId && isActiveEntry(entry) && getPeerUserId(pid) === uid)
        count++
    }
    return count
  }
  const reconcileUserChangeOnActiveEntry = (peerId, entry, nextUid) => {
    const prevEmitted = entry.emittedUserId
    if (!prevEmitted || prevEmitted === nextUid) {
      entry.emittedUserId = nextUid
      if (!prevEmitted && !isLeavingOrLeft())
        stateMgr?.setUserPresence(nextUid, true)
      return
    }
    const localUid = getLocalUserId()
    const wasLastForPrev = countActivePeersForUser(prevEmitted, peerId) === 0
    const isFirstForNext = countActivePeersForUser(nextUid, peerId) === 0
    entry.emittedUserId = nextUid
    if (!isLeavingOrLeft()) {
      if (wasLastForPrev && (!localUid || prevEmitted !== localUid)) {
        emitUserLeave({
          userId: prevEmitted,
          peerId,
        })
        stateMgr?.setUserPresence(prevEmitted, false)
        stateMgr?.onUserLeft(prevEmitted)
      }
      if (isFirstForNext && (!localUid || nextUid !== localUid)) {
        stateMgr?.setUserPresence(nextUid, true)
        stateMgr?.onPeerJoined(peerId, nextUid, isDirectPeer(peerId))
        emitUserJoin({
          userId: nextUid,
          peerId,
          roles: getPeerRoles(peerId),
        })
      }
    }
  }
  const setPeerUserId = (id, uid) => {
    if (!uid)
      return
    const entry = peerEntries.get(id)
    if (!entry || isEntryVerified(entry))
      return
    if (entry.userId !== uid) {
      entry.userId = uid
      invalidateUsersSnapshot()
      if (isActiveEntry(entry))
        reconcileUserChangeOnActiveEntry(id, entry, uid)
    }
  }
  const isDirectPeer = id => peerEntries.get(id)?.session.phase === 'direct-active'
  const isPeerActive = id => isActiveEntry(peerEntries.get(id))
  const hasAnyPeer = id => peerEntries.has(id)
  const getDirectPeer = (id, includePending = false) => {
    const session = peerEntries.get(id)?.session
    if (!session || session.phase === 'virtual-only')
      return
    if (session.phase === 'direct-active')
      return session.peer
    return includePending ? session.peer : undefined
  }
  const getPeerIds = (includePending = false) => {
    const ids = []
    for (const [id, entry] of peerEntries) {
      if (hasSessionEntry(entry, includePending))
        ids.push(id)
    }
    return ids
  }
  const getDirectPeerEntries = (activeOnly = true) => {
    const list = []
    for (const id of peerEntries.keys()) {
      const peer = getDirectPeer(id, !activeOnly)
      if (peer)
        list.push([id, peer])
    }
    return list
  }
  const getDirectPeerIds = (activeOnly = true) => getDirectPeerEntries(activeOnly).map(pair => pair[0])
  const resetDirectSessionOnEntry = (id, entry) => {
    delete entry.deferredReady
    switch (entry.session.phase) {
      case 'virtual-upgrading':
        entry.session = {
          phase: 'virtual-only',
          virtual: entry.session.virtual,
        }
        invalidateUsersSnapshot()
        return
      case 'direct-pending':
      case 'direct-active':
        peerEntries.delete(id)
        invalidateUsersSnapshot()
        return
      case 'virtual-only':
        return
      default:
        unreachable(entry.session)
    }
  }
  const findPeersForUser = (uid, includePending) => {
    const matching = []
    for (const [pid, entry] of peerEntries) {
      if (hasSessionEntry(entry, includePending) && getPeerUserId(pid) === uid)
        matching.push(pid)
    }
    return matching
  }
  const getUserPeerIds = (uid) => {
    const active = findPeersForUser(uid, false)
    return active.length
      ? active
      : findPeersForUser(uid, true)
  }
  const resolveSendTarget = (targets, includePending = false) => {
    if (!targets)
      return
    const resolved = []
    const seen = /* @__PURE__ */ new Set()
    const addPeer = (pid) => {
      if (!seen.has(pid)) {
        seen.add(pid)
        resolved.push(pid)
      }
    }
    for (const id of Array.isArray(targets)
      ? targets
      : [targets]) {
      if (hasSessionEntry(peerEntries.get(id), includePending)) {
        addPeer(id)
      }
      else {
        const matched = findPeersForUser(id, includePending)
        if (matched.length)
          matched.forEach(addPeer)
        else
          addPeer(id)
      }
    }
    return resolved
  }
  const resolveRequestTarget = (target, includePending = false) => hasSessionEntry(peerEntries.get(target), includePending)
    ? target
    : findPeersForUser(target, includePending).sort((a, b) => {
      const aDirect = isDirectPeer(a)
      return aDirect !== isDirectPeer(b)
        ? aDirect
          ? -1
          : 1
        : cmpStr(a, b)
    })[0]
  const isPeerBanned = id => Boolean(id && rolesProvider?.isPeerBanned(id))
  const getPeerRoles = (id = getLocalSelfId()) => rolesProvider?.getPeerRoles(id) ?? frozenEmptyRoles
  let stateMgr = null
  const emitActivatedEvents = (peerId, uid, isFirstForUser) => {
    if (isLeavingOrLeft())
      return
    const localUid = getLocalUserId()
    if (isFirstForUser && (!localUid || uid !== localUid))
      stateMgr?.setUserPresence(uid, true)
    stateMgr?.onPeerJoined(peerId, uid, isDirectPeer(peerId))
    const roles = getPeerRoles(peerId)
    emitPeerJoin({
      peerId,
      userId: uid,
      roles,
    })
    if (isFirstForUser && (!localUid || uid !== localUid)) {
      emitUserJoin({
        userId: uid,
        peerId,
        roles,
      })
    }
  }
  const emitDeactivatedEvents = (peerId, wasActive, isLastForUser, uid) => {
    if (!wasActive)
      return
    const localUid = getLocalUserId()
    stateMgr?.onPeerDisconnected(peerId)
    emitPeerDeactivated(peerId)
    if (!isLeavingOrLeft()) {
      emitPeerLeave({
        peerId,
        userId: uid,
      })
      if (isLastForUser && (!localUid || uid !== localUid)) {
        emitUserLeave({
          userId: uid,
          peerId,
        })
        stateMgr?.setUserPresence(uid, false)
        stateMgr?.onUserLeft(uid)
      }
    }
  }
  let unregisterBeforeUnloadCleanup = noOp2
  const iterate = (targets, f) => {
    const resolvedTargets = resolveSendTarget(targets)
    return (resolvedTargets
      ? Array.isArray(resolvedTargets)
        ? resolvedTargets
        : [resolvedTargets]
      : getPeerIds(false)).flatMap((id) => {
      if (!isPeerActive(id)) {
        warnNoPeer(id)
        return []
      }
      return [
        Promise.resolve(f(id, getDirectPeer(id, false))),
      ]
    })
  }
  const scheduleFlushDestroy = (peer) => {
    let completed = false
    const finishNow = () => {
      cancel()
    }
    const cancel = destroyAfterFlush(peer, 40, 150, () => {
      completed = true
      pendingFlushDestroys.delete(finishNow)
    })
    if (!completed)
      pendingFlushDestroys.add(finishNow)
  }
  const kickPeer = (id, peer, reason) => {
    const cur = getDirectPeer(id, true)
    if (cur && (!peer || cur === peer || reason === peerBannedErr))
      leaveAction.send('', { target: id }).catch(noOp2)
    exitPeer(id, peer, reason)
  }
  const reportPeerError = (id, error) => {
    if (error !== peerBannedErr) {
      emitRoomError({
        code: 'peer-error',
        peerId: id,
        message: toErrorMessage(error, 'peer error'),
        cause: error,
      })
    }
  }
  const onPeerError = (id, error) => {
    if (hasAnyPeer(id))
      reportPeerError(id, error)
    kickPeer(id, undefined, error)
  }
  const mediaManager = createMediaManager({
    iterate,
    isActive: isPeerActive,
    onPeerError,
    preparePeer: (id) => {
      const direct = getDirectPeer(id, false)
      return direct
        ? Promise.resolve(direct)
        : scaleProvider
          ? scaleProvider.prepareMediaPeer(id)
          : Promise.reject(peerDisconnectedErr)
    },
    getPeerUserId,
    onPeerMediaPinChange: (id, pinned) => {
      scaleProvider?.setPeerMediaPinned(id, pinned)
    },
  })
  const getEntryTransport = (id, includePending) => {
    const session = peerEntries.get(id)?.session
    if (!session)
      return
    switch (session.phase) {
      case 'direct-active':
        return session.transport
      case 'direct-pending':
        return includePending ? session.transport : undefined
      case 'virtual-upgrading':
        return includePending ? session.transport : session.virtual
      case 'virtual-only':
        return session.virtual
      default:
        return unreachable(session)
    }
  }
  const { makeAction, makeInternalAction, makeInternalRequestAction, handleData, clearPeer: clearActionPeer, clearListeners: clearActionListeners } = createActionManager({
    getPeerIds,
    canReceiveFromPeer: (id, receiveWhilePending) => !isPeerBanned(id) && (isPeerActive(id) || hs.canReceiveFromPeer(id, receiveWhilePending)),
    onPeerError,
    getTransport: getEntryTransport,
    broadcastInline: (frame, onProgress, signal) => scaleProvider
      ? scaleProvider.broadcastInline(frame, onProgress, signal)
      : false,
    registerActionAuthority: (namespace, roles) => {
      if (!rolesProvider)
        throw requiresRolesErr('action role gating')
      scaleProvider?.registerActionAuthority(namespace, roles)
    },
    getLocalActionCert: (requiredRoles, namespace) => rolesProvider
      ? rolesProvider.getLocalActionCert(requiredRoles, namespace)
      : Promise.resolve(null),
    authorizePeerAction: (peerId, requiredRoles, inlineCert) => rolesProvider
      ? rolesProvider.authorizePeerAction(peerId, requiredRoles, inlineCert)
      : false,
    getPeerRoles: peerId => getPeerRoles(peerId),
    getPeerUserId,
    resolveSendTarget,
    resolveRequestTarget,
    onUnknownType: (type) => {
      if (type === '@_state' && !isLeavingOrLeft())
        ensureStateManager()
    },
    ...maxReceiveBytes === undefined
      ? {}
      : { maxReceiveBytes },
  })
  const awaitSelfState = async () => {
    await roomReadyP
    return [await resolvedUserIdentityP, await rolesProvider?.getAuthorityInfo()]
  }
  const [hitStatePenalty, resetStatePenalty] = createWindowCounter(512, 8)
  const ensureStateManager = () => {
    if (!stateMgr) {
      const created = createStateManager({
        appId,
        getRoomId: () => effectiveRoomId,
        getSelfId: getLocalSelfId,
        getLocalUserId,
        ensureReady: async () => {
          const [user, info] = await awaitSelfState()
          return {
            selfId: getLocalSelfId(),
            user,
            roomId: info?.roomId ?? effectiveRoomId,
          }
        },
        hasRolesPlugin: () => hasRolesPlugin,
        getRolesProvider: () => rolesProvider,
        getScaleProvider: () => scaleProvider,
        isPeerActive,
        isPeerPendingHandshake: peerId => Boolean(hs.getPeer(peerId) && !isDirectPeer(peerId)),
        isDirectPeer,
        getDirectPeerIds: () => getDirectPeerIds(true),
        isUserOnline: (uid) => {
          const localUid = getLocalUserId()
          return Boolean(localUid && uid === localUid || countActivePeersForUser(uid) > 0)
        },
        getKnownPeerUserId,
        isPeerBanned: peerOrUserId => Boolean(peerOrUserId && isPeerBanned(peerOrUserId)),
        getPeerRoles: peerOrUserId => getPeerRoles(peerOrUserId),
        makeInternalAction,
        onInvalidRecord: (fromPeerId) => {
          const selfId = getLocalSelfId()
          if (!fromPeerId || fromPeerId === selfId)
            return
          if (hitStatePenalty(fromPeerId)) {
            resetStatePenalty(fromPeerId)
            onPeerError(fromPeerId, mkViolationErr('excessive invalid state records'))
          }
        },
      })
      if (isLeavingOrLeft()) {
        created.destroy()
      }
      else {
        if (localUserId)
          created.setUserPresence(localUserId, true)
        for (const [pid, entry] of peerEntries) {
          if (isActiveEntry(entry))
            created.setUserPresence(getPeerUserId(pid), true)
        }
      }
      stateMgr = created
    }
    return stateMgr
  }
  const removePeerEntry = (id) => {
    const entry = peerEntries.get(id)
    if (!entry) {
      return [
        false,
        false,
        getPeerUserId(id),
        undefined,
      ]
    }
    const wasActive = isActiveEntry(entry)
    const uid = entry.emittedUserId ?? entry.userId ?? scaleProvider?.getPeerUserId(id) ?? id
    const directPeer = entry.session.phase === 'virtual-only'
      ? undefined
      : entry.session.peer
    const virtualTransport = hasVirtualSession(entry.session)
      ? entry.session.virtual
      : null
    peerEntries.delete(id)
    virtualTransport?.close?.()
    const isLast = wasActive && countActivePeersForUser(uid, id) === 0
    if (wasActive)
      invalidateUsersSnapshot()
    return [
      wasActive,
      isLast,
      uid,
      directPeer,
    ]
  }
  const clearSubsystems = (id, err) => {
    stateMgr?.clearPeer(id)
    clearActionPeer(id, err)
    mediaManager.clearPeer(id)
  }
  const exitPeer = (id, peer, reason) => {
    const err = reason === undefined
      ? peerDisconnectedErr
      : toError(reason, peerDisconnectedMsg)
    const banned = err === peerBannedErr
    const currentDirect = getDirectPeer(id, true)
    if (peer) {
      if (currentDirect !== peer) {
        if (banned) {
          scaleProvider?.markPeerBanned(id)
          if (!hasAnyPeer(id))
            return
        }
        else {
          return
        }
      }
    }
    else if (!hasAnyPeer(id)) {
      if (banned)
        scaleProvider?.markPeerBanned(id)
      return
    }
    const existingEntry = peerEntries.get(id)
    if (!banned && currentDirect && existingEntry?.session.phase === 'virtual-upgrading') {
      clearPendingPeer(id, err)
      stateMgr?.clearPeer(id)
      resetDirectSessionOnEntry(id, existingEntry)
      currentDirect.destroy()
      scaleProvider?.removeDirectPeer(id, currentDirect, err)
      onPeerLeave(id, false)
      return
    }
    if (banned)
      scaleProvider?.markPeerBanned(id)
    clearPendingPeer(id, err)
    clearSubsystems(id, err)
    const [wasActive, isLast, uid, directPeer] = removePeerEntry(id)
    emitDeactivatedEvents(id, wasActive, isLast, uid)
    if (directPeer) {
      if ((banned || reason === roomFullErr) && !isLeavingOrLeft())
        scheduleFlushDestroy(directPeer)
      else
        directPeer.destroy()
      scaleProvider?.removeDirectPeer(id, directPeer, err)
      onPeerLeave(id, !banned && reason !== roomFullErr)
    }
    else if (wasActive) {
      scaleProvider?.removeDirectPeer(id, undefined, err)
    }
  }
  const leave = () => {
    if (isRoomLeavingOrLeft(roomLifecycle))
      return roomLifecycle.promise
    const { promise, resolve, reject } = Promise.withResolvers()
    roomLifecycle = {
      phase: 'leaving',
      promise,
    };
    (async () => {
      onBeforeLeave?.()
      reservedAdmissionUsers.clear()
      for (const id of getPeerIds(true))
        hs.clearPeer(id, roomLeftErr)
      emitLeave()
      const leaveTargets = scaleProvider
        ? getDirectPeerIds(false).filter((id) => {
            const session = peerEntries.get(id)?.session
            return session && session.phase !== 'virtual-only' && session.transport.isOpen
          })
        : undefined
      const hasOpenPeers = peerEntries.size > 0 && (!leaveTargets || leaveTargets.length > 0)
      const controller = new AbortController()
      if (hasOpenPeers) {
        leaveAction.send('', {
          ...leaveTargets
            ? { target: leaveTargets }
            : {},
          signal: controller.signal,
        }).catch(noOp2)
      }
      if (scaleProvider)
        await scaleProvider.announceLeave()
      if (hasOpenPeers) {
        await new Promise((res) => {
          setTimeout(res, leaveFlushGraceMs)
        })
      }
      controller.abort()
      try {
        scaleProvider?.destroy()
        for (const flushNow of pendingFlushDestroys)
          flushNow()
        pendingFlushDestroys.clear()
        const allPeerIds = getPeerIds(true)
        for (const id of allPeerIds) {
          const cur = peerEntries.get(id)
          if (!cur)
            continue
          const direct = cur.session.phase === 'virtual-only'
            ? null
            : cur.session.peer
          const virtual = hasVirtualSession(cur.session)
            ? cur.session.virtual
            : null
          peerEntries.delete(id)
          direct?.destroy()
          virtual?.close?.()
        }
        peerEntries.clear()
        invalidateUsersSnapshot()
        for (const id of allPeerIds)
          clearSubsystems(id, roomLeftErr)
      }
      finally {
        roomLifecycle = {
          phase: 'left',
          promise,
        }
        for (const fn of [
          ...cleanups,
          mediaManager.clearListeners,
          clearActionListeners,
          () => stateMgr?.destroy(),
        ])
          fn()
        try {
          unregisterBeforeUnloadCleanup()
        }
        finally {
          onSelfLeave()
        }
      }
    })().then(resolve, reject)
    return promise
  }
  const pingAction = makeInternalRequestAction('ping')
  pingAction.onRequest(() => '')
  const signalAction = makeInternalAction('signal')
  const streamMetaAction = makeInternalAction('stream', { maxPayloadBytes: 65536 })
  const leaveAction = makeInternalAction('leave', {
    sendToPending: true,
    receiveWhilePending: true,
  })
  const handshakeDataAction = makeInternalAction('hsdata', {
    sendToPending: true,
    receiveWhilePending: true,
    maxPayloadBytes: 65536,
  })
  const handshakeReadyAction = makeInternalAction('hsready', {
    sendToPending: true,
    receiveWhilePending: true,
    maxPayloadBytes: 131072,
  })
  const reservedAdmissionUsers = /* @__PURE__ */ new Map()
  const rejectedFullPeerUsers = createBoundedCache(256)
  const getUsersSet = (includeReserved = false, excludePeerId) => {
    const users = /* @__PURE__ */ new Set([
      getLocalUserId(),
    ])
    for (const [pid, entry] of peerEntries) {
      if (isActiveEntry(entry))
        users.add(getPeerUserId(pid))
    }
    if (includeReserved) {
      for (const [pid, uid] of reservedAdmissionUsers) {
        if (pid !== excludePeerId)
          users.add(uid)
      }
    }
    return users
  }
  const isFullForPeer = (id, includeReserved = false) => {
    if (maxUsers === undefined || isPeerActive(id))
      return false
    const users = getUsersSet(includeReserved, id)
    const candidateUid = peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id) ?? rejectedFullPeerUsers.get(id) ?? id
    return !users.has(candidateUid) && users.size >= maxUsers
  }
  const canConnectPeer = (peerId) => {
    const knownUid = peerEntries.get(peerId)?.userId ?? scaleProvider?.getPeerUserId(peerId) ?? rejectedFullPeerUsers.get(peerId)
    return !isPeerBanned(getLocalSelfId()) && !isPeerBanned(peerId) && !(knownUid !== undefined && isFullForPeer(peerId, true))
  }
  const rejectPeer = (id, peer, err) => {
    if (getDirectPeer(id, true) !== peer)
      return
    const isBan = err === peerBannedMsg
    const errObj = isBan ? peerBannedErr : roomFullErr
    if (isBan) {
      scaleProvider?.markPeerBanned(id)
    }
    else {
      const knownUid = peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id)
      if (knownUid)
        rejectedFullPeerUsers.set(id, knownUid)
    }
    const banReason = isBan
      ? rolesProvider?.getBanReason(getPeerUserId(id)) ?? rolesProvider?.getBanReason(id)
      : undefined
    hs.clearPeer(id, errObj)
    stateMgr?.clearPeer(id)
    reservedAdmissionUsers.delete(id)
    handshakeReadyAction.send({
      ok: false,
      err,
      ...banReason !== undefined
        ? { reason: banReason }
        : {},
    }, { target: id }).catch(noOp2).finally(() => {
      if (getDirectPeer(id, true) !== peer)
        return
      exitPeer(id, peer, errObj)
    })
  }
  const tryAdmitPeer = (id, peer) => {
    if (isPeerBanned(id)) {
      rejectPeer(id, peer, peerBannedMsg)
      return false
    }
    if (maxUsers === undefined || isPeerActive(id))
      return true
    if (isFullForPeer(id, true)) {
      rejectPeer(id, peer, roomFullMsg)
      return false
    }
    reservedAdmissionUsers.set(id, getPeerUserId(id))
    return true
  }
  const clearPendingPeer = (id, reason) => {
    hs.clearPeer(id, reason)
    reservedAdmissionUsers.delete(id)
  }
  const deliverHandshakeReady = (data, id) => {
    if (data && typeof data === 'object' && data.ok === true) {
      if (hs.getPeer(id) && !isDirectPeer(id) && !isPeerBanned(id) && !isFullForPeer(id)) {
        ensureStateManager().stageHandshakeUserState(id, data, () => {
          if (!isLeavingOrLeft() && hs.getPeer(id))
            processHandshakeReady('', id)
        })
        return
      }
      processHandshakeReady('', id)
      return
    }
    processHandshakeReady(data, id)
  }
  const onPeerIdentityVerified = (peerId, verified, peer) => {
    if (peer && getDirectPeer(peerId, true) !== peer)
      return
    const entry = peerEntries.get(peerId)
    if (!entry || !isPendingDirectSession(entry.session))
      return
    entry.userId = verified.userId
    invalidateUsersSnapshot()
    if (isPeerBanned(peerId) || isPeerBanned(verified.userId)) {
      scaleProvider?.markPeerBanned(peerId)
      throw peerBannedErr
    }
    const deferredReady = entry.deferredReady
    delete entry.deferredReady
    entry.session = {
      ...entry.session,
      verified: true,
    }
    scaleProvider?.setPeerSignPublicKey(peerId, verified.peerPubKey)
    if (deferredReady !== undefined) {
      queueMicrotask(() => {
        const cur = peerEntries.get(peerId)
        if (cur && isEntryVerified(cur) && (!peer || getDirectPeer(peerId, true) === peer))
          deliverHandshakeReady(deferredReady, peerId)
      })
    }
  }
  const internalKernel = {
    get selfId() {
      return getLocalSelfId()
    },
    appId,
    initialRoomId,
    password,
    ...maxUsers === undefined
      ? {}
      : { maxUsers },
    getRoomId: () => effectiveRoomId,
    setEffectiveRoomId,
    getLocalEndpointIdentity: () => localEndpointP,
    getLocalUserIdentity: () => resolvedUserIdentityP,
    getPeerUserId,
    getKnownPeerUserId,
    getUserPeerIds,
    setPeerUserId,
    getActivePeerIds: () => getPeerIds(false),
    getDirectActivePeerIds: () => getDirectPeerIds(true),
    getAllPeerIds: () => getPeerIds(true),
    isPeerActive,
    getPeerHandle: getDirectPeer,
    kickPeer: (peerId, reason) => kickPeer(peerId, undefined, reason),
    emitError: emitRoomError,
    makeInternalAction,
    deliverRawData: (originPeerId, data) => {
      if (isPeerBanned(originPeerId))
        return
      handleData(originPeerId, data)
    },
    getRolesProvider: () => rolesProvider,
    getScaleProvider: () => scaleProvider,
    activateVirtualPeer: (peerId, transport) => {
      if (!canAcceptPeers() || isPeerBanned(peerId) || isFullForPeer(peerId, true)) {
        transport.close?.()
        return false
      }
      if (isDirectPeer(peerId)) {
        transport.close?.()
        return true
      }
      const existing = peerEntries.get(peerId)
      const wasActive = isActiveEntry(existing)
      const uid = existing?.userId ?? scaleProvider?.getPeerUserId(peerId) ?? peerId
      const isFirst = !wasActive && countActivePeersForUser(uid, peerId) === 0
      if (!existing) {
        peerEntries.set(peerId, {
          session: {
            phase: 'virtual-only',
            virtual: transport,
          },
          userId: uid,
          emittedUserId: uid,
        })
      }
      else {
        existing.userId = uid
        switch (existing.session.phase) {
          case 'virtual-only':
            if (existing.session.virtual !== transport)
              existing.session.virtual.close?.()
            existing.session = {
              phase: 'virtual-only',
              virtual: transport,
            }
            break
          case 'virtual-upgrading':
            if (existing.session.virtual !== transport)
              existing.session.virtual.close?.()
            existing.session = {
              ...existing.session,
              virtual: transport,
            }
            break
          case 'direct-pending':
            existing.session = {
              phase: 'virtual-upgrading',
              virtual: transport,
              peer: existing.session.peer,
              transport: existing.session.transport,
              verified: existing.session.verified,
            }
            existing.emittedUserId = uid
            break
          case 'direct-active':
            break
          default:
            unreachable(existing.session)
        }
      }
      invalidateUsersSnapshot()
      if (!wasActive)
        emitActivatedEvents(peerId, uid, isFirst)
      return true
    },
    deactivateVirtualPeer: (peerId, reason) => {
      if (isDirectPeer(peerId))
        return
      const entry = peerEntries.get(peerId)
      if (!entry || !hasVirtualSession(entry.session))
        return
      const err = toError(reason, peerDisconnectedMsg)
      const uid = entry.emittedUserId ?? entry.userId ?? scaleProvider?.getPeerUserId(peerId) ?? peerId
      const vt2 = entry.session.virtual
      if (entry.session.phase === 'virtual-upgrading') {
        entry.session = {
          phase: 'direct-pending',
          peer: entry.session.peer,
          transport: entry.session.transport,
          verified: entry.session.verified,
        }
        delete entry.emittedUserId
      }
      else {
        peerEntries.delete(peerId)
      }
      vt2.close?.()
      const isLast = countActivePeersForUser(uid, peerId) === 0
      invalidateUsersSnapshot()
      if (!hasAnyPeer(peerId))
        clearSubsystems(peerId, err)
      emitDeactivatedEvents(peerId, true, isLast, uid)
    },
    purgeBannedUserState: (userId) => {
      stateMgr?.purgeBannedUser(userId)
    },
    onRolesChanged: invalidateUsersSnapshot,
    onPeerActivated: (cb, options) => subPeerActivated(cb, options, () => getDirectPeerEntries(true)),
    onPeerDeactivated: subPeerDeactivated,
    onRoomIdChanged: subRoomIdChanged,
    onLeave: subLeave,
  }
  const identityHandshake = createIdentityHandshake({
    endpointIdentityP: localEndpointP,
    appId,
    roomId: effectiveRoomIdP ?? initialRoomId,
    getUserIdentity: () => resolvedUserIdentityP,
    onVerified: onPeerIdentityVerified,
  })
  const hs = createHandshakeManager({
    selfIdP: localSelfIdP,
    onPeerHandshake: identityHandshake.run,
    onHandshakeError: (peerId, reason) => {
      if (reason === peerBannedErr || isPeerBanned(peerId))
        return
      emitRoomError({
        code: 'handshake-failed',
        peerId,
        message: toErrorMessage(reason, 'handshake failed'),
        cause: reason,
      })
    },
    deferResponderReady: maxUsers !== undefined,
    sendHandshakeData: (data, peerId, metadata) => handshakeDataAction.send(data, {
      target: peerId,
      ...metadata === undefined
        ? {}
        : { metadata },
    }),
    sendHandshakeReady: (data, peerId) => handshakeReadyAction.send(data, { target: peerId }),
    onLocalHandshakePassed: (id, peer) => {
      if (isPeerBanned(id)) {
        rejectPeer(id, peer, peerBannedMsg)
        return false
      }
      if (isFullForPeer(id)) {
        rejectPeer(id, peer, roomFullMsg)
        return false
      }
      return true
    },
    acquireAdmissionSlot: (id, peer) => {
      if (getDirectPeer(id, true) !== peer || isLeavingOrLeft())
        return false
      return tryAdmitPeer(id, peer)
    },
    beforeSendHandshakeReady: (id, peer) => getDirectPeer(id, true) === peer && !isPeerBanned(id) && stateMgr
      ? stateMgr.prepareHandshakeReady(id)
      : undefined,
    onActivate: (id, peer) => {
      if (isPeerBanned(id)) {
        reservedAdmissionUsers.delete(id)
        kickPeer(id, peer, peerBannedErr)
        return
      }
      if (isFullForPeer(id)) {
        rejectPeer(id, peer, roomFullMsg)
        return
      }
      const entry = peerEntries.get(id)
      reservedAdmissionUsers.delete(id)
      if (!entry || !isPendingDirectSession(entry.session) || entry.session.peer !== peer)
        return
      const wasActive = entry.session.phase === 'virtual-upgrading'
      const prevVirtual = entry.session.phase === 'virtual-upgrading'
        ? entry.session.virtual
        : null
      const uid = entry.userId ?? id
      entry.userId = uid
      delete entry.deferredReady
      const isFirst = !wasActive && countActivePeersForUser(uid, id) === 0
      entry.session = {
        phase: 'direct-active',
        peer,
        transport: entry.session.transport,
      }
      prevVirtual?.close?.()
      invalidateUsersSnapshot()
      scaleProvider?.addDirectPeer(id, peer)
      emitPeerActivated(id, peer)
      peer.setHandlers({
        signal: (sdp) => {
          if (getDirectPeer(id, false) === peer)
            signalAction.send(sdp, { target: id }).catch(noOp2)
        },
      })
      if (!wasActive) {
        entry.emittedUserId = uid
        emitActivatedEvents(id, uid, isFirst)
      }
      else {
        reconcileUserChangeOnActiveEntry(id, entry, uid)
        stateMgr?.onPeerJoined(id, uid, true)
      }
    },
    onFailure: (id, peer, reason) => {
      reservedAdmissionUsers.delete(id)
      if (reason === peerBannedErr) {
        rejectPeer(id, peer, peerBannedMsg)
        return
      }
      kickPeer(id, peer, reason)
    },
  })
  let rolesApi
  let scaleApi
  let pluginSetupFailure = null
  if (rolesSlot) {
    try {
      const res = rolesSlot.setup(internalKernel, effectiveRoomIdP)
      rolesProvider = res.provider
      rolesApi = res.api
    }
    catch (err) {
      pluginSetupFailure = { error: err }
      failSetup({
        code: 'plugin-failed',
        plugin: 'roles',
        message: toErrorMessage(err, 'roles setup failed'),
        cause: err,
      })
    }
  }
  if (scaleSlot && !pluginSetupFailure) {
    try {
      const res = scaleSlot.setup(internalKernel)
      scaleProvider = res.provider
      scaleApi = res.api
    }
    catch (err) {
      pluginSetupFailure = { error: err }
      failSetup({
        code: 'plugin-failed',
        plugin: 'scale',
        message: toErrorMessage(err, 'scale setup failed'),
        cause: err,
      })
    }
  }
  const roomReadyP = pluginSetupFailure
    ? Promise.reject(pluginSetupFailure.error)
    : all([
        localEndpointP,
        resolvedUserIdentityP,
        ...effectiveRoomIdP
          ? [effectiveRoomIdP]
          : [],
      ]).then(noOp2)
  roomReadyP.catch(noOp2)
  if (scaleProvider && !pluginSetupFailure)
    ensureStateManager()
  const processHandshakeReady = (data, id) => {
    if (isLeavingOrLeft())
      return
    if (data && typeof data === 'object' && data.ok === false) {
      if (!hs.getPeer(id) || isDirectPeer(id))
        return
      if (data.err === 'room full') {
        hs.clearPeer(id, roomFullErr)
        emitRoomError({
          code: 'room-full',
          peerId: id,
          message: roomFullMsg,
        })
        exitPeer(id, getDirectPeer(id, true), roomFullErr)
        return
      }
      if (data.err === 'peer banned') {
        const reason = typeof data.reason === 'string' && data.reason.length <= 512
          ? data.reason
          : undefined
        hs.clearPeer(id, peerBannedErr)
        emitRoomError(mkBannedErr(reason, id))
        kickPeer(id, getDirectPeer(id, true), peerBannedErr)
        return
      }
    }
    hs.receiveReady(id)
  }
  signalAction.onMessage((sdp, { peerId: id }) => {
    getDirectPeer(id, false)?.signal(sdp)
  })
  streamMetaAction.onMessage((meta, { peerId: id }) => {
    mediaManager.receiveStreamMeta(meta, id)
  })
  leaveAction.onMessage((_, { peerId: id }) => exitPeer(id, undefined, peerLeftRoomErr))
  handshakeDataAction.onMessage((data, { peerId: id, metadata }) => {
    if (!isLeavingOrLeft())
      hs.receiveData(data, id, metadata)
  })
  handshakeReadyAction.onMessage((data, { peerId: id }) => {
    if (isLeavingOrLeft())
      return
    const entry = peerEntries.get(id)
    if (!entry || !isEntryVerified(entry)) {
      if (entry && isPendingDirectSession(entry.session) && !entry.session.verified && hs.getPeer(id))
        entry.deferredReady = data
      return
    }
    deliverHandshakeReady(data, id)
  })
  onPeer((peer, id) => {
    if (!canAcceptPeers()) {
      peer.destroy()
      return
    }
    if (!canConnectPeer(id)) {
      peer.destroy()
      return
    }
    const existing = peerEntries.get(id)
    if (existing) {
      switch (existing.session.phase) {
        case 'virtual-only':
          stateMgr?.clearPeer(id)
          break
        case 'direct-pending':
        case 'virtual-upgrading': {
          const existingDirect = existing.session.peer
          if (existingDirect === peer)
            return
          const replacedErr = mkErr('peer replaced')
          existingDirect.destroy()
          clearPendingPeer(id, replacedErr)
          stateMgr?.clearPeer(id)
          const ex = peerEntries.get(id)
          if (ex && getDirectPeer(id, true) === existingDirect)
            resetDirectSessionOnEntry(id, ex)
          break
        }
        case 'direct-active': {
          const existingDirect = existing.session.peer
          if (existingDirect === peer)
            return
          const replacedErr = mkErr('peer replaced')
          existingDirect.destroy()
          clearPendingPeer(id, replacedErr)
          const [wasActive, isLast, uid] = removePeerEntry(id)
          clearSubsystems(id, replacedErr)
          emitDeactivatedEvents(id, wasActive, isLast, uid)
          scaleProvider?.removeDirectPeer(id, existingDirect, replacedErr)
          break
        }
        default:
          unreachable(existing.session)
      }
    }
    const transport = createDirectPeerTransport(peer, () => {
      const curSession = peerEntries.get(id)?.session
      return Boolean(curSession && curSession.phase !== 'virtual-only' && curSession.transport === transport)
    })
    const existingEntry = peerEntries.get(id)
    if (existingEntry?.session.phase === 'virtual-only') {
      delete existingEntry.deferredReady
      existingEntry.session = {
        phase: 'virtual-upgrading',
        virtual: existingEntry.session.virtual,
        peer,
        transport,
        verified: false,
      }
    }
    else {
      peerEntries.set(id, {
        session: {
          phase: 'direct-pending',
          peer,
          transport,
          verified: false,
        },
      })
    }
    hs.addPeer(id, peer)
    peer.setHandlers({
      data: (d) => {
        if (getDirectPeer(id, true) === peer && !isPeerBanned(id)) {
          if (!scaleProvider?.handleFrame(id, d))
            handleData(id, d)
        }
      },
      stream: (stream) => {
        if (!isPeerBanned(id))
          mediaManager.receiveRemoteStream(id, stream)
      },
      close: () => exitPeer(id, peer, peerDisconnectedErr),
      error: (err) => {
        logErr('peer', err)
        if (getDirectPeer(id, true) === peer)
          reportPeerError(id, err)
        exitPeer(id, peer, err)
      },
    })
    hs.start(id, peer)
  })
  if (isBrowser) {
    unregisterBeforeUnloadCleanup = registerBeforeUnloadCleanup(() => {
      leave().catch(noOp2)
    })
  }
  const roomInstance = {
    ready: roomReadyP,
    makeAction,
    makeState: (namespace, initialValue, config) => ensureStateManager().makeState(namespace, initialValue, config),
    makeUserState: (namespace, initialValue, config) => ensureStateManager().makeUserState(namespace, initialValue, config),
    leave,
    ping: async (target) => {
      const start = Date.now()
      await pingAction.request('', { target })
      return Date.now() - start
    },
    getSelf: async () => {
      const [user, info] = await awaitSelfState()
      return {
        peerId: getLocalSelfId(),
        userId: user.userId,
        identityPersistence: user.persistence ?? 'none',
        roomId: info?.roomId ?? effectiveRoomId,
        baseRoomId: info?.baseRoomId ?? initialRoomId,
        isAdmin: info?.isAdmin ?? false,
        roles: info?.roles ?? [],
      }
    },
    getPeers: () => fromEntries(getPeerIds(false).map((id) => {
      const directPeer = getDirectPeer(id, false)
      const direct = Boolean(directPeer)
      return [
        id,
        {
          userId: getPeerUserId(id),
          connection: directPeer ? directPeer.connection : null,
          direct,
          hops: direct
            ? 1
            : scaleProvider?.getRoute(id)?.hops ?? 2,
          roles: [
            ...getPeerRoles(id),
          ],
        },
      ]
    })),
    getUsers: () => {
      if (cachedUsersSnapshot)
        return cachedUsersSnapshot
      const localUid = getLocalUserId()
      const raw = {}
      for (const peerId of getPeerIds(false)) {
        const userId = getPeerUserId(peerId)
        if (localUid && userId === localUid)
          continue;
        (raw[userId] ??= {
          peerIds: [],
          roles: getPeerRoles(userId),
        }).peerIds.push(peerId)
      }
      const frozen = {}
      for (const [uid, info] of entries(raw)) {
        frozen[uid] = Object.freeze({
          peerIds: Object.freeze(info.peerIds),
          roles: Object.isFrozen(info.roles)
            ? info.roles
            : Object.freeze([...info.roles]),
        })
      }
      cachedUsersSnapshot = Object.freeze(frozen)
      return cachedUsersSnapshot
    },
    addStream: (stream, options = {}) => mediaManager.addStream(stream, options, streamMetaAction.send),
    removeStream: (stream, options = {}) => {
      mediaManager.removeStream(stream, options.target)
    },
    replaceTrack: (oldTrack, newTrack, options = {}) => mediaManager.replaceTrack(oldTrack, newTrack, options.target),
    ...rolesApi,
    ...scaleApi,
    onPeerJoin: (handler, options) => subPeerJoin(handler, options, () => getPeerIds(false).map(peerId => [
      {
        peerId,
        userId: getPeerUserId(peerId),
        roles: [
          ...getPeerRoles(peerId),
        ],
      },
    ])),
    onPeerLeave: subPeerLeave,
    onUserJoin: (handler, options) => subUserJoin(handler, options, () => {
      const localUid = getLocalUserId()
      const items = []
      const seenUsers = /* @__PURE__ */ new Set()
      for (const peerId of getPeerIds(false)) {
        const userId = getPeerUserId(peerId)
        if ((!localUid || userId !== localUid) && !seenUsers.has(userId)) {
          seenUsers.add(userId)
          items.push([
            {
              userId,
              peerId,
              roles: [
                ...getPeerRoles(peerId),
              ],
            },
          ])
        }
      }
      return items
    }),
    onUserLeave: subUserLeave,
    onPeerStream: mediaManager.onPeerStream,
    onError: subError,
  }
  lockMethods(roomInstance, [
    'onPeerJoin',
    'onPeerLeave',
    'onUserJoin',
    'onUserLeave',
    'onPeerStream',
    'onError',
    ...rolesApi
      ? ['onRoleChange']
      : [],
  ])
  return [
    roomInstance,
    {
      localEndpointP,
      effectiveRoomIdP,
      hasSetupFailed: () => didReportSetupError,
      getScaleProvider: () => scaleProvider,
      setOnScaleTargetsChanged: (cb) => {
        scaleProvider?.setOnTargetsChanged(cb)
      },
      canConnectPeer,
      emitError: (err) => {
        if (!isLeavingOrLeft())
          emitError(err)
      },
    },
  ]
}

// node_modules/@trystero-p2p/core/dist/strategy.mjs
let announceIntervalMs = 5333
let announceWarmupIntervalsMs = [
  233,
  533,
  1333,
]
let mergeDefaultConfig = (defaults, overrides) => {
  const merged = { ...defaults }
  for (const [k, v] of entries(overrides)) {
    if (v !== undefined)
      merged[k] = v
  }
  return merged
}
let getOrCreateAppMap = (map, appId) => {
  let appMap = map.get(appId)
  if (!appMap) {
    appMap = /* @__PURE__ */ new Map()
    map.set(appId, appMap)
  }
  return appMap
}
let strategy_default = ({ defaultConfig, init, subscribe, announce }) => {
  const clientId = createIdentityClientId()
  const roomRegistry = /* @__PURE__ */ new Map()
  return (config, roomId, ...extra) => {
    if (!config)
      throw mkErr('config map required')
    if (extra.length > 0 && extra[0] !== undefined)
      throw mkErr('joinRoom takes 2 arguments; register error listeners via room.onError(fn)')
    const effectiveConfig = defaultConfig
      ? mergeDefaultConfig(defaultConfig, config)
      : config
    const { appId } = effectiveConfig
    if (!appId)
      throw requiredErr('appId')
    if (!roomId)
      throw requiredErr('roomId')
    if (effectiveConfig.maxReceiveBytes !== undefined && !isPosSafeInt(effectiveConfig.maxReceiveBytes))
      throw posSafeIntErr('maxReceiveBytes')
    if (effectiveConfig.maxUsers !== undefined && !isPosSafeInt(effectiveConfig.maxUsers))
      throw posSafeIntErr('maxUsers')
    validateIdentityConfig(effectiveConfig)
    const existingSlot = roomRegistry.get(appId)?.get(roomId)
    if (existingSlot?.phase === 'occupied')
      throw mkErr(`already joined room "${roomId}" for appId "${appId}"`)
    if (existingSlot?.phase === 'leaving')
      existingSlot.finalizeCleanup()
    let roomState = { phase: 'active' }
    let relayHealthState = 'unconfirmed'
    let effectiveRoomId = roomId
    let resolvedSelfId
    let onPeerConnect = noOp2
    let reannounceAfterDisconnect = noOp2
    let stopRelays = noOp2
    const isRoomInactive = () => roomState.phase !== 'active'
    const peerStates = /* @__PURE__ */ new Map()
    const announceIntervals = []
    const topicFor = rid => topicPath(libName, appId, rid)
    const deleteRegistrySlotMatching = (predicate) => {
      const appMap = roomRegistry.get(appId)
      if (!appMap)
        return
      const initialSlot = appMap.get(roomId)
      if (initialSlot && predicate(initialSlot))
        appMap.delete(roomId)
      if (effectiveRoomId !== roomId) {
        const effectiveSlot = appMap.get(effectiveRoomId)
        if (effectiveSlot && predicate(effectiveSlot))
          appMap.delete(effectiveRoomId)
      }
      if (appMap.size === 0)
        roomRegistry.delete(appId)
    }
    const cleanupRoom = () => {
      if (roomState.phase === 'left')
        return
      roomState = {
        phase: 'left',
        relaysStopped: false,
      }
      onPeerConnect = noOp2
      deleteRegistrySlotMatching(slot => slot.phase === 'occupied' && slot.room === joinedRoom || slot.phase === 'leaving' && slot.finalizeCleanup === cleanupRoom)
      for (const state of peerStates.values()) {
        if (state.connectedPeer && !state.connectedPeer.isDead)
          state.connectedPeer.destroy()
        if (state.answeringPeer && !state.answeringPeer.isDead)
          state.answeringPeer.destroy()
        resetOfferState(state)
        resetAnsweringState(state)
        state.connection = { phase: 'disconnected' }
      }
      peerStates.clear()
      stopRelays()
    }
    const cancelAllAnnounceTimers = (slots) => {
      for (const slot of slots) {
        if (slot.announce.phase === 'active')
          slot.announce.timer = resetTimer(slot.announce.timer)
      }
    }
    let relaySlots = []
    const [joinedRoom, bridge] = createRoomWithBridge((f) => {
      onPeerConnect = f
    }, (id, shouldReannounce = true) => {
      if (roomState.phase === 'left')
        return
      const state = peerStates.get(id)
      if (state?.connectedPeer)
        detachConnectedPeer(state, state.connectedPeer)
      prunePeerStates(peerStates)
      if (shouldReannounce)
        reannounceAfterDisconnect()
    }, cleanupRoom, {
      clientId,
      appId,
      roomId,
      ...effectiveConfig.password === undefined
        ? {}
        : { password: effectiveConfig.password },
      ...effectiveConfig.maxUsers === undefined
        ? {}
        : { maxUsers: effectiveConfig.maxUsers },
      ...effectiveConfig.use === undefined
        ? {}
        : { use: effectiveConfig.use },
      ...effectiveConfig.identity === undefined
        ? {}
        : { identity: effectiveConfig.identity },
      ...effectiveConfig.maxReceiveBytes === undefined
        ? {}
        : { maxReceiveBytes: effectiveConfig.maxReceiveBytes },
      onBeforeLeave: () => {
        if (roomState.phase === 'active')
          roomState = { phase: 'leaving-flush' }
        cancelAllAnnounceTimers(relaySlots)
        const appSlots = getOrCreateAppMap(roomRegistry, appId)
        const leavingSlot = {
          phase: 'leaving',
          finalizeCleanup: cleanupRoom,
        }
        const curInitial = appSlots.get(roomId)
        if (!curInitial || curInitial.phase !== 'occupied' || curInitial.room === joinedRoom)
          appSlots.set(roomId, leavingSlot)
        if (effectiveRoomId !== roomId) {
          const curEffective = appSlots.get(effectiveRoomId)
          if (!curEffective || curEffective.phase !== 'occupied' || curEffective.room === joinedRoom)
            appSlots.set(effectiveRoomId, leavingSlot)
        }
      },
    })
    try {
      const selfIdP = bridge.localEndpointP.then(ep2 => ep2.peerId)
      selfIdP.catch(noOp2)
      const emitError = (error) => {
        if (roomState.phase !== 'left')
          bridge.emitError(error)
      }
      const strategyContext = {
        config: effectiveConfig,
        appId,
        roomId,
        peerId: '',
      }
      const effectiveRoomIdP = bridge.effectiveRoomIdP?.then((rid) => {
        effectiveRoomId = rid
        strategyContext.roomId = rid
        if (rid !== roomId && roomState.phase === 'active') {
          const appSlots = getOrCreateAppMap(roomRegistry, appId)
          const existingEffective = appSlots.get(rid)
          if (existingEffective?.phase === 'leaving')
            existingEffective.finalizeCleanup()
          if (!appSlots.has(rid)) {
            appSlots.set(rid, {
              phase: 'occupied',
              room: joinedRoom,
            })
          }
        }
        return rid
      })
      effectiveRoomIdP?.catch(noOp2)
      const whenRoomId = (fn) => {
        const p = effectiveRoomIdP
          ? effectiveRoomIdP.then(fn)
          : fn(roomId)
        p.catch(noOp2)
        return p
      }
      const rootTopicP = whenRoomId(rid => hashTopic(topicFor(rid)))
      const selfTopicP = all([effectiveRoomIdP ?? Promise.resolve(roomId), selfIdP]).then(([rid, peerId]) => {
        resolvedSelfId = peerId
        strategyContext.peerId = peerId
        return hashTopic(topicPath(topicFor(rid), peerId))
      })
      selfTopicP.catch(noOp2)
      const key = whenRoomId(rid => genKey(effectiveConfig.password ?? '', appId, rid))
      const withKey = f => async (signal, peerId, offerId) => ({
        type: signal.type,
        sdp: await f(key, signal.sdp, buildSignalAad(signal.type, peerId, offerId)),
      })
      const toPlain = withKey(decrypt)
      const toCipher = withKey(encrypt)
      let disconnectReannounceEnabled = false
      let disconnectReannounceQueued = false
      const { checkout: checkoutOffers, getOffers, claimLeased: claimLeasedOffer, reclaimLeased: reclaimLeasedOffer, destroy: destroyOffers } = createOfferManager(() => peer_default(true, effectiveConfig))
      const encryptOffer = async (peer, peerId, offerId) => {
        const plainOffer = await peer.getOffer()
        if (!plainOffer || plainOffer.type !== 'offer')
          throw mkErr('failed to get offer for peer')
        return (await toCipher(plainOffer, peerId, offerId)).sdp
      }
      const connectPeer = (peer, peerId) => {
        if (isRoomInactive()) {
          peer.destroy()
          return
        }
        const state = getState(peerStates, peerId)
        if (state.connectedPeer && state.connectedPeer !== peer) {
          if (getConnectedPeerHealth(state.connectedPeer) !== 'stale') {
            peer.destroy()
            return
          }
          clearConnectedPeer(state)
        }
        markPeerConnected(state, peer)
        onPeerConnect(peer, peerId)
        resetOfferState(state)
        if (peer.isDead && state.connectedPeer === peer) {
          detachConnectedPeer(state, peer)
          prunePeerStates(peerStates)
        }
      }
      const isPassive = Boolean(effectiveConfig.passive)
      let syncOverlayNeighbors = noOp2
      let requeueAnnounce = noOp2
      reannounceAfterDisconnect = () => {
        syncOverlayNeighbors()
        if (isPassive || !disconnectReannounceEnabled || disconnectReannounceQueued)
          return
        disconnectReannounceQueued = true
        queueMicrotask(() => {
          disconnectReannounceQueued = false
          if (roomState.phase === 'active')
            requeueAnnounce()
        })
      }
      const disconnectPeer = (peer, peerId) => {
        if (roomState.phase === 'left')
          return
        const state = peerStates.get(peerId)
        if (state?.connectedPeer === peer) {
          clearConnectedPeer(state)
          prunePeerStates(peerStates)
          reannounceAfterDisconnect()
        }
      }
      const { handleMessage, dialPeer } = createSignalHandler({
        appId,
        getRoomId: () => effectiveRoomId,
        config: effectiveConfig,
        peerStates,
        getRootTopicPlaintext: () => topicFor(effectiveRoomId),
        rootTopicP,
        selfTopicP,
        toPlain,
        toCipher,
        isLeaving: isRoomInactive,
        onError: emitError,
        checkoutOffers,
        claimLeasedOffer,
        reclaimLeasedOffer,
        encryptOffer,
        initPeer: peer_default,
        connectPeer,
        disconnectPeer,
        announceIntervals,
        announceIntervalMs,
        getSelfIdNow: () => resolvedSelfId,
        selfIdP,
        onPeerDiscovered: (peerId) => {
          if (bridge.canConnectPeer(peerId) && bridge.getScaleProvider()?.notePeerDiscovered(peerId))
            syncOverlayNeighbors()
        },
        shouldConnectPeer: (peerId, direction) => bridge.canConnectPeer(peerId) && (bridge.getScaleProvider()?.shouldConnectPeer(peerId, direction) ?? true),
      })
      syncOverlayNeighbors = () => {
        const scaleProvider = bridge.getScaleProvider()
        if (isRoomInactive() || isPassive || !scaleProvider)
          return
        for (const targetId of scaleProvider.getTargetNeighbors())
          dialPeer(targetId)
      }
      const initRes = init(effectiveConfig)
      relaySlots = (Array.isArray(initRes)
        ? initRes
        : [initRes]).map((rawItem) => {
        const relayP = Promise.resolve(rawItem)
        relayP.catch(noOp2)
        return {
          rawItem,
          relayP,
          leaseReleased: false,
          subscription: { phase: 'booting' },
          announce: { phase: 'waiting' },
          gen: 0,
          intervalMs: announceIntervalMs,
          attempts: 0,
          errors: 0,
          initial: 'pending',
        }
      })
      const releaseSlotLease = (slot) => {
        if (!slot.leaseReleased) {
          slot.leaseReleased = true
          releaseRelayLease(slot.rawItem)
        }
      }
      stopRelays = () => {
        if (roomState.phase === 'left' && roomState.relaysStopped)
          return
        roomState = {
          phase: 'left',
          relaysStopped: true,
        }
        cancelAllAnnounceTimers(relaySlots)
        for (const slot of relaySlots) {
          const prevSub = slot.subscription
          slot.subscription = { phase: 'closed' }
          slot.gen += 1
          slot.announce = { phase: 'closed' }
          if (prevSub.phase === 'subscribed')
            prevSub.unsub()
          if (prevSub.phase !== 'subscribing')
            releaseSlotLease(slot)
        }
        destroyOffers()
      }
      const totalRelays = relaySlots.length
      const reportAllRelaysFailed = (cause) => {
        if (relayHealthState === 'error-reported' || bridge.hasSetupFailed() || isRoomInactive())
          return
        relayHealthState = 'error-reported'
        queueMicrotask(() => {
          if (!isRoomInactive() && !bridge.hasSetupFailed()) {
            emitError({
              code: 'relay-failed',
              message: toErrorMessage(cause, 'all signaling relays failed'),
              appId,
              roomId: effectiveRoomId,
              ...cause !== undefined
                ? { cause }
                : {},
            })
          }
        })
      }
      const maybeReportAllBootFailed = (err) => {
        if (relayHealthState === 'unconfirmed' && totalRelays > 0 && relaySlots.every(s => s.subscription.phase === 'boot-failed'))
          reportAllRelaysFailed(err)
      }
      const markRelayBootFailed = (slot, err) => {
        switch (slot.subscription.phase) {
          case 'booting':
          case 'subscribing':
            slot.subscription = { phase: 'boot-failed' }
            maybeReportAllBootFailed(err)
            return
          case 'subscribed':
          case 'closed':
          case 'boot-failed':
            return
          default:
            unreachable(slot.subscription)
        }
      }
      relaySlots.forEach((slot) => {
        const getInitialFailure = slot.relayP[socketInitialFailureSymbol]
        if (typeof getInitialFailure === 'function') {
          getInitialFailure().then((err) => {
            if (err)
              markRelayBootFailed(slot, err)
          })
        }
      })
      const unsubFns = relaySlots.map(async (slot, i) => {
        let rootTopic
        let selfTopic
        try {
          [rootTopic, selfTopic] = await all([rootTopicP, selfTopicP])
        }
        catch {
          slot.subscription = { phase: 'closed' }
          releaseSlotLease(slot)
          return noOp2
        }
        if (isRoomInactive()) {
          slot.subscription = { phase: 'closed' }
          releaseSlotLease(slot)
          return noOp2
        }
        let relay
        try {
          relay = await slot.relayP
        }
        catch (err) {
          markRelayBootFailed(slot, err)
          releaseSlotLease(slot)
          return noOp2
        }
        if (isRoomInactive()) {
          slot.subscription = { phase: 'closed' }
          releaseSlotLease(slot)
          return noOp2
        }
        slot.subscription = { phase: 'subscribing' }
        try {
          const unsub = await subscribe(relay, rootTopic, selfTopic, handleMessage(i), n => selfIdP.then(sid => getOffers(n, (peer, offerId) => encryptOffer(peer, sid, offerId))), strategyContext)
          const isClosedAfterAwait = s => s.subscription.phase === 'closed'
          if (isRoomInactive() || isClosedAfterAwait(slot)) {
            unsub()
            slot.subscription = { phase: 'closed' }
            releaseSlotLease(slot)
            return noOp2
          }
          slot.subscription = {
            phase: 'subscribed',
            unsub,
          }
          if (relayHealthState === 'unconfirmed')
            relayHealthState = 'healthy'
          return unsub
        }
        catch (err) {
          slot.subscription = { phase: 'boot-failed' }
          releaseSlotLease(slot)
          maybeReportAllBootFailed(err)
          return noOp2
        }
      })
      if (!isPassive) {
        all([rootTopicP, selfTopicP]).then(([rootTopic, selfTopic]) => {
          if (isRoomInactive())
            return
          const isSlotActive = (slot, gen) => !isRoomInactive() && slot.announce.phase === 'active' && slot.gen === gen
          const queueAnnounce = async (relay, slot, i, gen) => {
            if (!isSlotActive(slot, gen))
              return
            let announceResult
            const isInitial = slot.initial === 'pending'
            try {
              announceResult = await announce(relay, rootTopic, selfTopic, strategyContext)
              slot.errors = 0
              if (isInitial)
                slot.initial = 'succeeded'
            }
            catch (error) {
              if (isRoomInactive() || slot.announce.phase === 'closed')
                return
              if (slot.errors === 0 && effectiveConfig.relayConfig?.warnOnRelayFailure !== false)
                warn(`announce failed - ${toErrorMessage(error, '')}`)
              slot.errors += 1
              if (isInitial) {
                slot.initial = 'failed'
                const anyInitialSucceeded = relaySlots.some(s => s.initial === 'succeeded')
                const allSettledOrBootFailed = totalRelays > 0 && relaySlots.every(s => s.subscription.phase === 'boot-failed' || s.announce.phase !== 'waiting' && s.initial !== 'pending')
                if (!anyInitialSucceeded && allSettledOrBootFailed)
                  reportAllRelaysFailed(error)
              }
            }
            if (!isSlotActive(slot, gen))
              return
            if (typeof announceResult === 'number') {
              announceIntervals[i] = announceResult
              slot.intervalMs = announceResult
            }
            else if (typeof announceResult === 'object' && announceResult !== null) {
              if ('stopAnnouncing' in announceResult) {
                slot.announce = { phase: 'closed' }
                return
              }
              slot.intervalMs = announceResult.nextAnnounceMs
              disconnectReannounceEnabled ||= announceResult.reannounceOnDisconnect === true
            }
            const attempt = slot.attempts++
            const warmupDelay = announceWarmupIntervalsMs[attempt] ?? (attempt === 3 && typeof announceResult === 'object'
              ? announceIntervalMs
              : undefined)
            const delayMs = typeof warmupDelay === 'number'
              ? Math.min(slot.intervalMs, warmupDelay)
              : slot.intervalMs
            const timer = setTimeout(() => {
              if (slot.announce.phase === 'active' && slot.announce.timer === timer)
                slot.announce.timer = null
              queueAnnounce(relay, slot, i, gen)
            }, delayMs)
            unrefTimer(timer)
            if (slot.announce.phase === 'active')
              slot.announce.timer = timer
            else
              clearTimeout(timer)
          }
          requeueAnnounce = () => {
            cancelAllAnnounceTimers(relaySlots)
            relaySlots.forEach((slot, i) => {
              if (slot.subscription.phase !== 'subscribed' || slot.announce.phase === 'closed')
                return
              const nextGen = ++slot.gen
              slot.attempts = 0
              slot.announce = {
                phase: 'active',
                timer: null,
              }
              slot.relayP.then((relay) => {
                if (relay && isSlotActive(slot, nextGen))
                  queueAnnounce(relay, slot, i, nextGen)
              }, noOp2)
            })
          }
          unsubFns.forEach((didSub, i) => {
            const slot = relaySlots[i]
            if (!slot)
              return
            didSub.then((cleanup) => {
              if (isRoomInactive() || cleanup === noOp2 || slot.announce.phase !== 'waiting')
                return
              const { gen } = slot
              slot.announce = {
                phase: 'active',
                timer: null,
              }
              slot.relayP.then((relay) => {
                if (relay && isSlotActive(slot, gen))
                  queueAnnounce(relay, slot, i, gen)
              }, noOp2)
            }, noOp2)
          })
        }, noOp2)
      }
      bridge.setOnScaleTargetsChanged((targetIds) => {
        if (!isRoomInactive() && !isPassive) {
          for (const targetId of targetIds)
            dialPeer(targetId)
        }
      })
      getOrCreateAppMap(roomRegistry, appId).set(roomId, {
        phase: 'occupied',
        room: joinedRoom,
      })
      return joinedRoom
    }
    catch (err) {
      roomState = {
        phase: 'left',
        relaysStopped: false,
      }
      stopRelays()
      joinedRoom.leave().catch(noOp2)
      throw err
    }
  }
}

// node_modules/@trystero-p2p/core/dist/topic-strategy.mjs
let defaultSteadyAnnounceIntervalMs = 60000
let makeTopicContext = (context, kind, rootTopic, selfTopic) => ({
  kind,
  appId: context.appId,
  roomId: context.roomId,
  rootTopic,
  selfTopic,
  peerId: context.peerId,
})
let topic_strategy_default = ({ defaultConfig, steadyAnnounceIntervalMs = defaultSteadyAnnounceIntervalMs, reannounceOnDisconnect = true, init, subscribeTopic, publishTopic }) => strategy_default({
  ...defaultConfig === undefined
    ? {}
    : { defaultConfig },
  init,
  subscribe: async (relay, rootTopic, selfTopic, onMessage, _getOffers, context) => {
    let closed = false
    const signalPeer = (peerTopic, signal) => {
      if (closed)
        return
      try {
        Promise.resolve(publishTopic(relay, peerTopic, signal, makeTopicContext(context, 'signal', rootTopic, selfTopic))).catch(noOp2)
      }
      catch {}
    }
    const forwardMessage = (topic, msg) => {
      if (!closed)
        return onMessage(topic, msg, signalPeer)
    }
    const selfCleanup = await subscribeTopic(relay, selfTopic, forwardMessage, makeTopicContext(context, 'self', rootTopic, selfTopic))
    let rootCleanup
    try {
      rootCleanup = await subscribeTopic(relay, rootTopic, forwardMessage, makeTopicContext(context, 'root', rootTopic, selfTopic))
    }
    catch (err) {
      closed = true
      selfCleanup()
      throw err
    }
    return () => {
      if (closed)
        return
      closed = true
      selfCleanup()
      rootCleanup()
    }
  },
  announce: async (relay, rootTopic, selfTopic, context) => {
    const result = await publishTopic(relay, rootTopic, { peerId: context.peerId }, makeTopicContext(context, 'announce', rootTopic, selfTopic))
    if (typeof result === 'number')
      return result
    if (typeof result === 'object' && result !== null) {
      if ('stopAnnouncing' in result)
        return result
      return {
        nextAnnounceMs: result.nextAnnounceMs ?? steadyAnnounceIntervalMs,
        reannounceOnDisconnect: result.reannounceOnDisconnect ?? reannounceOnDisconnect,
      }
    }
    return {
      nextAnnounceMs: steadyAnnounceIntervalMs,
      reannounceOnDisconnect,
    }
  },
})
// node_modules/@trystero-p2p/mqtt/dist/index.mjs
let unreachable2 = (x2) => {
  throw mkErr(`unreachable: ${String(x2)}`)
}
let defaultRedundancy = 4
let clientSessions = /* @__PURE__ */ new WeakMap()
let getClientSession = (client) => {
  let session = clientSessions.get(client)
  if (!session) {
    session = {
      ended: false,
      warnOnFailure: true,
      listenersAttached: false,
      pendingBatch: null,
      onEndCleanups: /* @__PURE__ */ new Set(),
      topics: Object.create(null),
    }
    clientSessions.set(client, session)
  }
  return session
}
let relayManager = /* @__PURE__ */ createRelayManager(client => client.stream?.socket, (client) => {
  const session = getClientSession(client)
  session.ended = true
  session.onEndCleanups.forEach(fn => fn())
  session.onEndCleanups.clear()
  client.end(true)
}, client => Boolean(clientSessions.get(client)?.ended || client.disconnecting || client.disconnected))
let logClientError = (session, err) => {
  if (session.warnOnFailure)
    console.error(err)
}
let runSubscribeBatch = (client, session, topicsToSubscribe, replayAnnouncementsOnSuccess) => {
  if (topicsToSubscribe.length === 0)
    return Promise.resolve()
  if (!client.connected || client.disconnecting || session.ended) {
    topicsToSubscribe.forEach((topic) => {
      const entry = session.topics[topic]
      if (!entry)
        return
      if (entry.refs === 0) {
        delete session.topics[topic]
        return
      }
      entry.subscription = { phase: 'failed' }
    })
    return Promise.resolve()
  }
  const { promise: subPromise, resolve: resolveSub } = Promise.withResolvers()
  topicsToSubscribe.forEach((topic) => {
    const entry = session.topics[topic]
    if (entry) {
      entry.subscription = {
        phase: 'subscribing',
        promise: subPromise,
      }
    }
  })
  client.subscribeAsync(topicsToSubscribe).then(() => {
    topicsToSubscribe.forEach((topic) => {
      const entry = session.topics[topic]
      if (!entry)
        return
      if (entry.refs === 0) {
        delete session.topics[topic]
        if (!client.disconnecting && !session.ended)
          client.unsubscribe(topic)
        return
      }
      if (entry.subscription.phase === 'subscribing' && entry.subscription.promise === subPromise)
        entry.subscription = { phase: 'subscribed' }
      if (replayAnnouncementsOnSuccess && entry.announcement !== null && client.connected)
        client.publish(topic, entry.announcement)
    })
    resolveSub()
  }, (err) => {
    logClientError(session, err)
    topicsToSubscribe.forEach((topic) => {
      const entry = session.topics[topic]
      if (!entry)
        return
      if (entry.refs === 0) {
        delete session.topics[topic]
        return
      }
      if (entry.subscription.phase === 'subscribing' && entry.subscription.promise === subPromise)
        entry.subscription = { phase: 'failed' }
    })
    resolveSub()
  })
  return subPromise
}
let ensureSubscribed = (client, session, topic) => {
  const entry = session.topics[topic]
  if (!entry || entry.refs <= 0)
    return Promise.resolve()
  switch (entry.subscription.phase) {
    case 'subscribed':
      return Promise.resolve()
    case 'batch-queued':
    case 'subscribing':
      return entry.subscription.promise
    case 'local-only':
    case 'failed':
      break
    default:
      return unreachable2(entry.subscription)
  }
  let batch = session.pendingBatch
  if (!batch) {
    const topics = /* @__PURE__ */ new Set()
    const { promise, resolve } = Promise.withResolvers()
    batch = {
      topics,
      promise,
    }
    session.pendingBatch = batch
    queueMicrotask(() => {
      if (session.pendingBatch?.promise === promise)
        session.pendingBatch = null
      const activeTopics = []
      const concurrentPromises = []
      topics.forEach((queuedTopic) => {
        const current = session.topics[queuedTopic]
        if (!current || current.refs <= 0) {
          if (current && current.subscription.phase !== 'subscribing')
            delete session.topics[queuedTopic]
          return
        }
        switch (current.subscription.phase) {
          case 'batch-queued':
            if (current.subscription.promise === promise)
              activeTopics.push(queuedTopic)
            else
              concurrentPromises.push(current.subscription.promise)
            return
          case 'subscribing':
            concurrentPromises.push(current.subscription.promise)
            return
          case 'local-only':
          case 'failed':
            activeTopics.push(queuedTopic)
            return
          case 'subscribed':
            return
          default:
            unreachable2(current.subscription)
        }
      })
      const subP = runSubscribeBatch(client, session, activeTopics, false)
      if (concurrentPromises.length === 0) {
        resolve(subP)
        return
      }
      resolve(Promise.all([subP, ...concurrentPromises]).then(() => {}))
    })
  }
  batch.topics.add(topic)
  entry.subscription = {
    phase: 'batch-queued',
    promise: batch.promise,
  }
  return batch.promise
}
let joinRoom = /* @__PURE__ */ topic_strategy_default({
  init: config => getRelays(config, defaultRelayUrls, defaultRedundancy).map((url) => {
    const client = relayManager.register(url, () => C$.connect(url, {
      queueQoSZero: false,
      resubscribe: false,
    }))
    const session = getClientSession(client)
    session.warnOnFailure = config.relayConfig?.warnOnRelayFailure !== false
    if (!session.listenersAttached) {
      session.listenersAttached = true
      client.on('message', (topic, buffer) => {
        const payload = buffer.toString()
        session.topics[topic]?.handlers.forEach(handler => void handler(topic, payload))
      }).on('connect', () => {
        const topics = Object.keys(session.topics).filter(topic => (session.topics[topic]?.refs ?? 0) > 0)
        runSubscribeBatch(client, session, topics, true)
      }).on('error', err => logClientError(session, err))
    }
    if (client.connected)
      return relayManager.lease(client, Promise.resolve(client))
    let initialSettled = false
    const { promise: initialFailureP, resolve: resolveInitialFailure } = Promise.withResolvers()
    const settleInitial = (err) => {
      if (initialSettled)
        return
      initialSettled = true
      client.off('error', onInitialError)
      client.off('close', onInitialClose)
      resolveInitialFailure(err)
    }
    const onInitialError = err => settleInitial(err)
    const onInitialClose = () => settleInitial(mkErr(`MQTT connection failed: ${url}`))
    client.once('error', onInitialError)
    client.once('close', onInitialClose)
    const readyP = new Promise((resolve) => {
      const onConnect = () => {
        session.onEndCleanups.delete(detachConnect)
        settleInitial(null)
        resolve(client)
      }
      const detachConnect = () => {
        client.off('connect', onConnect)
        settleInitial(mkErr(`MQTT connection closed: ${url}`))
      }
      session.onEndCleanups.add(detachConnect)
      client.once('connect', onConnect)
    })
    readyP[socketInitialFailureSymbol] = () => initialFailureP
    return relayManager.lease(client, readyP)
  }),
  subscribeTopic: (client, topic, onMessage, context) => {
    const session = getClientSession(client)
    const entry = session.topics[topic] ??= {
      handlers: /* @__PURE__ */ new Set(),
      refs: 0,
      announcement: null,
      subscription: { phase: 'local-only' },
    }
    const topicHandler = (receivedTopic, data) => onMessage(receivedTopic, data)
    entry.handlers.add(topicHandler)
    entry.refs += 1
    const cleanup = () => {
      if (!entry.handlers.delete(topicHandler))
        return
      entry.refs = Math.max(0, entry.refs - 1)
      if (entry.refs > 0)
        return
      entry.announcement = null
      switch (entry.subscription.phase) {
        case 'local-only':
        case 'batch-queued':
        case 'failed':
          if (session.topics[topic] === entry)
            delete session.topics[topic]
          return
        case 'subscribed':
          if (session.topics[topic] === entry)
            delete session.topics[topic]
          if (!client.disconnecting && !session.ended)
            client.unsubscribe(topic)
          return
        case 'subscribing':
          return
        default:
          unreachable2(entry.subscription)
      }
    }
    return context.kind === 'root'
      ? Promise.all([
          ensureSubscribed(client, session, context.selfTopic),
          ensureSubscribed(client, session, topic),
        ]).then(() => cleanup)
      : cleanup
  },
  publishTopic: (client, topic, msg, { kind }) => {
    const payload = typeof msg === 'string'
      ? msg
      : toJson(msg)
    if (kind === 'announce') {
      const entry = getClientSession(client).topics[topic]
      if (entry && entry.refs > 0)
        entry.announcement = payload
    }
    if (client.connected)
      client.publish(topic, payload)
  },
})
var defaultRelayUrls = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://public:public@public.cloud.shiftr.io',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
]
export {
  joinRoom,
}
