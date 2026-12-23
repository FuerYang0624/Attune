/**
 * Lyra Universal Sandboxed Plugin Runtime v2.0.0
 * ==============================================
 * Pure-JavaScript, zero-Node.js plugin engine shared across macOS, Windows, Linux & Android.
 * Compatible with community MusicFree `.js` plugins and `.json` subscription feeds.
 *
 * Lyra ships with ZERO built-in commercial music scrapers. All external media plugins are
 * explicitly imported and controlled by the end user.
 *
 * License: MIT
 */
(function (global) {
  'use strict';

  /* =========================================================================
   * 1. Minimal UTF-8 / Base64 / Hex / Buffer Polyfill
   * ========================================================================= */
  const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const textDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;

  function utf8ToBytes(str) {
    str = String(str || '');
    if (textEncoder) return textEncoder.encode(str);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function bytesToUtf8(bytes) {
    if (textDecoder) return textDecoder.decode(bytes);
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(out)); } catch (_) { return out; }
  }

  function bytesToHex(bytes) {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) hex += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    return hex;
  }

  function hexToBytes(hex) {
    hex = String(hex || '').replace(/[^0-9a-fA-F]/g, '');
    const out = new Uint8Array(Math.floor(hex.length / 2));
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }

  const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function bytesToBase64(bytes) {
    let out = '';
    let i = 0;
    const len = bytes.length;
    while (i < len) {
      const a = bytes[i++];
      const hasB = i < len;
      const b = hasB ? bytes[i++] : 0;
      const hasC = i < len;
      const c = hasC ? bytes[i++] : 0;
      const tri = (a << 16) | (b << 8) | c;
      out += B64_CHARS[(tri >> 18) & 63];
      out += B64_CHARS[(tri >> 12) & 63];
      out += hasB ? B64_CHARS[(tri >> 6) & 63] : '=';
      out += hasC ? B64_CHARS[tri & 63] : '=';
    }
    return out;
  }

  function base64ToBytes(b64) {
    const clean = String(b64 || '').replace(/[^A-Za-z0-9+/=]/g, '');
    const lut = new Int16Array(128).fill(-1);
    for (let i = 0; i < B64_CHARS.length; i++) lut[B64_CHARS.charCodeAt(i)] = i;
    const out = [];
    for (let i = 0; i < clean.length; i += 4) {
      const c1 = lut[clean.charCodeAt(i)] || 0;
      const c2 = lut[clean.charCodeAt(i + 1)] || 0;
      const c3 = clean[i + 2] === '=' ? -1 : lut[clean.charCodeAt(i + 2)];
      const c4 = clean[i + 3] === '=' ? -1 : lut[clean.charCodeAt(i + 3)];
      out.push((c1 << 2) | (c2 >> 4));
      if (c3 >= 0) out.push(((c2 & 15) << 4) | (c3 >> 2));
      if (c4 >= 0) out.push(((c3 & 3) << 6) | c4);
    }
    return new Uint8Array(out);
  }

  function makeBuffer(u8) {
    const buf = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8 || 0);
    buf.toString = function (enc) {
      const e = String(enc || 'utf8').toLowerCase();
      if (e === 'hex') return bytesToHex(buf);
      if (e === 'base64' || e === 'base64url') {
        const s = bytesToBase64(buf);
        return e === 'base64url' ? s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : s;
      }
      if (e === 'latin1' || e === 'binary') {
        let s = '';
        for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
        return s;
      }
      return bytesToUtf8(buf);
    };
    return buf;
  }

  const LyraBuffer = {
    isBuffer(v) { return v instanceof Uint8Array; },
    alloc(size, fill) {
      const b = new Uint8Array(size || 0);
      if (typeof fill === 'number') b.fill(fill & 0xff);
      return makeBuffer(b);
    },
    allocUnsafe(size) { return makeBuffer(new Uint8Array(size || 0)); },
    concat(list) {
      const total = (list || []).reduce((acc, x) => acc + (x ? x.length : 0), 0);
      const out = new Uint8Array(total);
      let off = 0;
      for (const item of (list || [])) {
        if (!item) continue;
        out.set(item, off);
        off += item.length;
      }
      return makeBuffer(out);
    },
    from(input, enc) {
      if (input instanceof Uint8Array) return makeBuffer(new Uint8Array(input));
      if (Array.isArray(input)) return makeBuffer(new Uint8Array(input));
      if (input instanceof ArrayBuffer) return makeBuffer(new Uint8Array(input));
      const str = String(input == null ? '' : input);
      const e = String(enc || 'utf8').toLowerCase();
      if (e === 'hex') return makeBuffer(hexToBytes(str));
      if (e === 'base64' || e === 'base64url') {
        return makeBuffer(base64ToBytes(str.replace(/-/g, '+').replace(/_/g, '/')));
      }
      if (e === 'latin1' || e === 'binary') {
        const b = new Uint8Array(str.length);
        for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i) & 0xff;
        return makeBuffer(b);
      }
      return makeBuffer(utf8ToBytes(str));
    },
  };

  /* =========================================================================
   * 2. Pure-JS CryptoJS Shim (MD5, SHA1, SHA256, HMAC, AES-CBC/ECB, Encoders)
   * ========================================================================= */
  function WordArray(words, sigBytes) {
    this.words = words || [];
    this.sigBytes = sigBytes != null ? sigBytes : this.words.length * 4;
  }
  WordArray.prototype.toBytes = function () {
    const out = new Uint8Array(this.sigBytes);
    for (let i = 0; i < this.sigBytes; i++) {
      out[i] = (this.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
    }
    return out;
  };
  WordArray.prototype.toString = function (encoder) {
    return (encoder || CryptoJS.enc.Hex).stringify(this);
  };
  WordArray.prototype.clone = function () {
    return new WordArray(this.words.slice(), this.sigBytes);
  };
  WordArray.prototype.concat = function (other) {
    const a = this.toBytes();
    const b = other.toBytes();
    const merged = new Uint8Array(a.length + b.length);
    merged.set(a, 0);
    merged.set(b, a.length);
    return bytesToWordArray(merged);
  };

  function bytesToWordArray(bytes) {
    const words = [];
    for (let i = 0; i < bytes.length; i++) {
      words[i >>> 2] = (words[i >>> 2] || 0) | (bytes[i] << (24 - (i % 4) * 8));
    }
    return new WordArray(words, bytes.length);
  }

  function toBytes(input) {
    if (input instanceof WordArray) return input.toBytes();
    if (input instanceof Uint8Array) return input;
    return utf8ToBytes(String(input == null ? '' : input));
  }

  // --- MD5 ---
  const MD5_S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const MD5_K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;

  function md5Bytes(msgBytes) {
    const len = msgBytes.length;
    const bitLen = len * 8;
    const padLen = ((len + 8) >>> 6) * 64 + 64;
    const buf = new Uint8Array(padLen);
    buf.set(msgBytes, 0);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, bitLen >>> 0, true);
    dv.setUint32(padLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    const M = new Uint32Array(16);
    for (let off = 0; off < padLen; off += 64) {
      for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + MD5_K[i] + M[g]) >>> 0;
        A = D; D = C; C = B;
        const s = MD5_S[i];
        B = (B + (((F << s) | (F >>> (32 - s))) >>> 0)) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new Uint8Array(16);
    const odv = new DataView(out.buffer);
    odv.setUint32(0, a0, true); odv.setUint32(4, b0, true);
    odv.setUint32(8, c0, true); odv.setUint32(12, d0, true);
    return out;
  }

  // --- SHA-1 ---
  function sha1Bytes(msgBytes) {
    const len = msgBytes.length;
    const bitLen = len * 8;
    const padLen = ((len + 8) >>> 6) * 64 + 64;
    const buf = new Uint8Array(padLen);
    buf.set(msgBytes, 0);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000) >>> 0, false);
    dv.setUint32(padLen - 4, bitLen >>> 0, false);

    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const W = new Uint32Array(80);
    const rol = (v, s) => ((v << s) | (v >>> (32 - s))) >>> 0;
    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 80; i++) W[i] = rol(W[i - 3] ^ W[i - 8] ^ W[i - 14] ^ W[i - 16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        let f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        const t = (rol(a, 5) + f + e + k + W[i]) >>> 0;
        e = d; d = c; c = rol(b, 30); b = a; a = t;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20);
    const odv = new DataView(out.buffer);
    odv.setUint32(0, h0, false); odv.setUint32(4, h1, false); odv.setUint32(8, h2, false);
    odv.setUint32(12, h3, false); odv.setUint32(16, h4, false);
    return out;
  }

  // --- SHA-256 ---
  const SHA256_K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
  ]);

  function sha256Bytes(msgBytes) {
    const len = msgBytes.length;
    const bitLen = len * 8;
    const padLen = ((len + 8) >>> 6) * 64 + 64;
    const buf = new Uint8Array(padLen);
    buf.set(msgBytes, 0);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000) >>> 0, false);
    dv.setUint32(padLen - 4, bitLen >>> 0, false);

    const H = new Uint32Array([
      0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19,
    ]);
    const W = new Uint32Array(64);
    const ror = (v, s) => ((v >>> s) | (v << (32 - s))) >>> 0;
    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ror(W[i - 15], 7) ^ ror(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = ror(W[i - 2], 17) ^ ror(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
        const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    const out = new Uint8Array(32);
    const odv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i], false);
    return out;
  }

  function hmacBytes(hashFn, msgBytes, keyBytes, blockSize = 64) {
    let k = keyBytes;
    if (k.length > blockSize) k = hashFn(k);
    const keyPad = new Uint8Array(blockSize);
    keyPad.set(k, 0);
    const iPad = new Uint8Array(blockSize + msgBytes.length);
    const oPad = new Uint8Array(blockSize);
    for (let i = 0; i < blockSize; i++) {
      iPad[i] = keyPad[i] ^ 0x36;
      oPad[i] = keyPad[i] ^ 0x5c;
    }
    iPad.set(msgBytes, blockSize);
    const inner = hashFn(iPad);
    const outer = new Uint8Array(blockSize + inner.length);
    outer.set(oPad, 0);
    outer.set(inner, blockSize);
    return hashFn(outer);
  }

  // --- AES-128/192/256 (CBC & ECB + PKCS7/Zero/NoPadding) ---
  const AES_SBOX = new Uint8Array([
    0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
    0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
    0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
    0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
    0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
    0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
    0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
    0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
    0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
    0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
    0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
    0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
    0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
    0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
    0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
    0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
  ]);
  const AES_INV_SBOX = new Uint8Array(256);
  for (let i = 0; i < 256; i++) AES_INV_SBOX[AES_SBOX[i]] = i;
  const AES_RCON = [0x00,0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36];

  function gfMul(a, b) {
    let p = 0;
    for (let i = 0; i < 8; i++) {
      if (b & 1) p ^= a;
      const hi = a & 0x80;
      a = (a << 1) & 0xff;
      if (hi) a ^= 0x1b;
      b >>>= 1;
    }
    return p;
  }

  function aesKeyExpansion(keyBytes) {
    let k = keyBytes;
    if (k.length !== 16 && k.length !== 24 && k.length !== 32) {
      const padded = new Uint8Array(k.length <= 16 ? 16 : (k.length <= 24 ? 24 : 32));
      padded.set(k.subarray(0, padded.length));
      k = padded;
    }
    const Nk = k.length / 4;
    const Nr = Nk + 6;
    const w = new Uint8Array(16 * (Nr + 1));
    w.set(k, 0);
    const tmp = new Uint8Array(4);
    for (let i = Nk; i < 4 * (Nr + 1); i++) {
      tmp[0] = w[(i - 1) * 4]; tmp[1] = w[(i - 1) * 4 + 1];
      tmp[2] = w[(i - 1) * 4 + 2]; tmp[3] = w[(i - 1) * 4 + 3];
      if (i % Nk === 0) {
        const t = tmp[0];
        tmp[0] = AES_SBOX[tmp[1]] ^ AES_RCON[i / Nk];
        tmp[1] = AES_SBOX[tmp[2]];
        tmp[2] = AES_SBOX[tmp[3]];
        tmp[3] = AES_SBOX[t];
      } else if (Nk > 6 && i % Nk === 4) {
        for (let j = 0; j < 4; j++) tmp[j] = AES_SBOX[tmp[j]];
      }
      for (let j = 0; j < 4; j++) w[i * 4 + j] = w[(i - Nk) * 4 + j] ^ tmp[j];
    }
    return { w, Nr };
  }

  function aesEncryptBlock(block, w, Nr) {
    const s = new Uint8Array(block);
    const addRK = (r) => { for (let i = 0; i < 16; i++) s[i] ^= w[r * 16 + i]; };
    addRK(0);
    for (let r = 1; r <= Nr; r++) {
      for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
      let t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
      t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
      t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;
      if (r < Nr) {
        for (let c = 0; c < 4; c++) {
          const i = c * 4;
          const a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
          s[i] = gfMul(a0, 2) ^ gfMul(a1, 3) ^ a2 ^ a3;
          s[i + 1] = a0 ^ gfMul(a1, 2) ^ gfMul(a2, 3) ^ a3;
          s[i + 2] = a0 ^ a1 ^ gfMul(a2, 2) ^ gfMul(a3, 3);
          s[i + 3] = gfMul(a0, 3) ^ a1 ^ a2 ^ gfMul(a3, 2);
        }
      }
      addRK(r);
    }
    return s;
  }

  function aesDecryptBlock(block, w, Nr) {
    const s = new Uint8Array(block);
    const addRK = (r) => { for (let i = 0; i < 16; i++) s[i] ^= w[r * 16 + i]; };
    addRK(Nr);
    for (let r = Nr - 1; r >= 0; r--) {
      let t = s[13]; s[13] = s[9]; s[9] = s[5]; s[5] = s[1]; s[1] = t;
      t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
      t = s[3]; s[3] = s[7]; s[7] = s[11]; s[11] = s[15]; s[15] = t;
      for (let i = 0; i < 16; i++) s[i] = AES_INV_SBOX[s[i]];
      addRK(r);
      if (r > 0) {
        for (let c = 0; c < 4; c++) {
          const i = c * 4;
          const a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
          s[i] = gfMul(a0, 14) ^ gfMul(a1, 11) ^ gfMul(a2, 13) ^ gfMul(a3, 9);
          s[i + 1] = gfMul(a0, 9) ^ gfMul(a1, 14) ^ gfMul(a2, 11) ^ gfMul(a3, 13);
          s[i + 2] = gfMul(a0, 13) ^ gfMul(a1, 9) ^ gfMul(a2, 14) ^ gfMul(a3, 11);
          s[i + 3] = gfMul(a0, 11) ^ gfMul(a1, 13) ^ gfMul(a2, 9) ^ gfMul(a3, 14);
        }
      }
    }
    return s;
  }

  const CryptoJS = {
    lib: { WordArray },
    enc: {
      Utf8: {
        parse: (s) => bytesToWordArray(utf8ToBytes(s)),
        stringify: (wa) => bytesToUtf8(wa.toBytes()),
      },
      Hex: {
        parse: (s) => bytesToWordArray(hexToBytes(s)),
        stringify: (wa) => bytesToHex(wa.toBytes()),
      },
      Base64: {
        parse: (s) => bytesToWordArray(base64ToBytes(s)),
        stringify: (wa) => bytesToBase64(wa.toBytes()),
      },
      Latin1: {
        parse: (s) => {
          const b = new Uint8Array(String(s || '').length);
          for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i) & 0xff;
          return bytesToWordArray(b);
        },
        stringify: (wa) => {
          const b = wa.toBytes();
          let s = '';
          for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
          return s;
        },
      },
    },
    mode: { CBC: 'CBC', ECB: 'ECB' },
    pad: { Pkcs7: 'Pkcs7', ZeroPadding: 'ZeroPadding', NoPadding: 'NoPadding' },
    MD5: (msg) => bytesToWordArray(md5Bytes(toBytes(msg))),
    SHA1: (msg) => bytesToWordArray(sha1Bytes(toBytes(msg))),
    SHA256: (msg) => bytesToWordArray(sha256Bytes(toBytes(msg))),
    HmacMD5: (msg, key) => bytesToWordArray(hmacBytes(md5Bytes, toBytes(msg), toBytes(key))),
    HmacSHA1: (msg, key) => bytesToWordArray(hmacBytes(sha1Bytes, toBytes(msg), toBytes(key))),
    HmacSHA256: (msg, key) => bytesToWordArray(hmacBytes(sha256Bytes, toBytes(msg), toBytes(key))),
    AES: {
      encrypt(message, key, cfg = {}) {
        const plain = toBytes(message);
        const keyBytes = toBytes(key);
        const mode = cfg.mode || 'CBC';
        const pad = cfg.padding || 'Pkcs7';
        let padded = plain;
        if (pad === 'Pkcs7') {
          const n = 16 - (plain.length % 16);
          padded = new Uint8Array(plain.length + n);
          padded.set(plain, 0);
          padded.fill(n, plain.length);
        } else if (pad === 'ZeroPadding' && plain.length % 16 !== 0) {
          padded = new Uint8Array(plain.length + (16 - (plain.length % 16)));
          padded.set(plain, 0);
        }
        const { w, Nr } = aesKeyExpansion(keyBytes);
        let prev = cfg.iv ? toBytes(cfg.iv).subarray(0, 16) : new Uint8Array(16);
        const out = new Uint8Array(padded.length);
        for (let off = 0; off < padded.length; off += 16) {
          const blk = new Uint8Array(16);
          blk.set(padded.subarray(off, off + 16));
          if (mode === 'CBC') { for (let i = 0; i < 16; i++) blk[i] ^= prev[i]; }
          const enc = aesEncryptBlock(blk, w, Nr);
          out.set(enc, off);
          prev = enc;
        }
        const ct = bytesToWordArray(out);
        return {
          ciphertext: ct,
          toString(fmt) {
            return fmt ? fmt.stringify(ct) : CryptoJS.enc.Base64.stringify(ct);
          },
        };
      },
      decrypt(cipher, key, cfg = {}) {
        let ctBytes;
        if (cipher && cipher.ciphertext) ctBytes = cipher.ciphertext.toBytes();
        else if (cipher instanceof WordArray) ctBytes = cipher.toBytes();
        else ctBytes = base64ToBytes(String(cipher || ''));
        const keyBytes = toBytes(key);
        const mode = cfg.mode || 'CBC';
        const pad = cfg.padding || 'Pkcs7';
        const { w, Nr } = aesKeyExpansion(keyBytes);
        let prev = cfg.iv ? toBytes(cfg.iv).subarray(0, 16) : new Uint8Array(16);
        const out = new Uint8Array(ctBytes.length);
        for (let off = 0; off + 16 <= ctBytes.length; off += 16) {
          const blk = ctBytes.subarray(off, off + 16);
          const dec = aesDecryptBlock(blk, w, Nr);
          if (mode === 'CBC') { for (let i = 0; i < 16; i++) dec[i] ^= prev[i]; }
          out.set(dec, off);
          prev = blk;
        }
        let end = out.length;
        if (pad === 'Pkcs7' && out.length > 0) {
          const p = out[out.length - 1];
          if (p > 0 && p <= 16) end = out.length - p;
        } else if (pad === 'ZeroPadding') {
          while (end > 0 && out[end - 1] === 0) end--;
        }
        return bytesToWordArray(out.subarray(0, end));
      },
    },
  };

  /* =========================================================================
   * 3. Lightweight Cheerio, he, qs, dayjs, big-integer Shims
   * ========================================================================= */
  function createCheerio(html) {
    const parser = typeof DOMParser !== 'undefined' ? new DOMParser() : null;
    const doc = parser ? parser.parseFromString(String(html || ''), 'text/html') : null;

    function wrap(nodes) {
      const arr = Array.from(nodes || []).filter(Boolean);
      const obj = {
        length: arr.length,
        get(idx) { return idx == null ? arr : arr[idx]; },
        eq(idx) { const i = idx < 0 ? arr.length + idx : idx; return wrap(arr[i] ? [arr[i]] : []); },
        first() { return wrap(arr.length ? [arr[0]] : []); },
        last() { return wrap(arr.length ? [arr[arr.length - 1]] : []); },
        find(sel) {
          const found = [];
          arr.forEach((n) => {
            if (n.querySelectorAll) found.push(...n.querySelectorAll(sel));
          });
          return wrap(found);
        },
        children(sel) {
          const kids = [];
          arr.forEach((n) => {
            Array.from(n.children || []).forEach((c) => {
              if (!sel || (c.matches && c.matches(sel))) kids.push(c);
            });
          });
          return wrap(kids);
        },
        parent() { return wrap(arr.map((n) => n.parentElement).filter(Boolean)); },
        next() { return wrap(arr.map((n) => n.nextElementSibling).filter(Boolean)); },
        prev() { return wrap(arr.map((n) => n.previousElementSibling).filter(Boolean)); },
        each(fn) { arr.forEach((n, i) => fn.call(n, i, n)); return obj; },
        map(fn) { return wrap(arr.map((n, i) => fn.call(n, i, n))); },
        text() { return arr.map((n) => n.textContent || '').join(''); },
        html() { return arr[0] ? (arr[0].innerHTML || '') : ''; },
        attr(name) { return arr[0] && arr[0].getAttribute ? arr[0].getAttribute(name) : undefined; },
        data(name) { return arr[0] && arr[0].getAttribute ? arr[0].getAttribute('data-' + name) : undefined; },
        hasClass(cls) { return !!(arr[0] && arr[0].classList && arr[0].classList.contains(cls)); },
        toArray() { return arr; },
      };
      for (let i = 0; i < arr.length; i++) obj[i] = arr[i];
      return obj;
    }

    function $(sel, ctx) {
      if (!sel) return wrap([]);
      if (typeof sel !== 'string') {
        if (sel.length != null && !sel.nodeType) return wrap(sel);
        return wrap([sel]);
      }
      if (!doc) return wrap([]);
      const root = ctx && ctx.querySelectorAll ? ctx : doc;
      try { return wrap(root.querySelectorAll(sel)); } catch (_) { return wrap([]); }
    }
    $.html = () => (doc && doc.documentElement ? doc.documentElement.outerHTML : String(html || ''));
    $.text = () => (doc && doc.body ? doc.body.textContent : '');
    return $;
  }

  const heShim = {
    decode(str) {
      str = String(str == null ? '' : str);
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.innerHTML = str;
        return ta.value;
      }
      return str
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
    },
    encode(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },
  };

  const qsShim = {
    stringify(obj) {
      if (!obj || typeof obj !== 'object') return '';
      const parts = [];
      for (const [k, v] of Object.entries(obj)) {
        if (v === undefined || v === null) continue;
        if (Array.isArray(v)) {
          v.forEach((item) => parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(item))));
        } else {
          parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)));
        }
      }
      return parts.join('&');
    },
    parse(str) {
      const out = {};
      const clean = String(str || '').replace(/^\?/, '');
      if (!clean) return out;
      clean.split('&').forEach((pair) => {
        const idx = pair.indexOf('=');
        const k = idx >= 0 ? decodeURIComponent(pair.slice(0, idx)) : decodeURIComponent(pair);
        const v = idx >= 0 ? decodeURIComponent(pair.slice(idx + 1).replace(/\+/g, ' ')) : '';
        if (k) out[k] = v;
      });
      return out;
    },
  };

  function dayjsShim(input) {
    const d = input == null ? new Date() : (input instanceof Date ? input : new Date(input));
    const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
    return {
      valueOf: () => d.getTime(),
      unix: () => Math.floor(d.getTime() / 1000),
      format(fmt = 'YYYY-MM-DD HH:mm:ss') {
        return String(fmt)
          .replace(/YYYY/g, String(d.getFullYear()))
          .replace(/MM/g, pad2(d.getMonth() + 1))
          .replace(/DD/g, pad2(d.getDate()))
          .replace(/HH/g, pad2(d.getHours()))
          .replace(/mm/g, pad2(d.getMinutes()))
          .replace(/ss/g, pad2(d.getSeconds()));
      },
    };
  }
  dayjsShim.unix = (sec) => dayjsShim(Number(sec || 0) * 1000);

  function bigIntShim(val, base) {
    let bi;
    if (typeof val === 'bigint') bi = val;
    else if (typeof val === 'number') bi = BigInt(Math.trunc(val));
    else {
      const s = String(val || '0').trim();
      if (base === 16) bi = BigInt('0x' + (s.replace(/^0x/i, '') || '0'));
      else if (!base || base === 10) bi = BigInt(s || '0');
      else {
        bi = 0n;
        const b = BigInt(base);
        for (const ch of s.toLowerCase()) {
          const digit = parseInt(ch, base);
          if (!Number.isNaN(digit)) bi = bi * b + BigInt(digit);
        }
      }
    }
    const wrapBI = (n) => ({
      value: n,
      add: (o) => wrapBI(n + bigIntShim(o).value),
      subtract: (o) => wrapBI(n - bigIntShim(o).value),
      multiply: (o) => wrapBI(n * bigIntShim(o).value),
      divide: (o) => wrapBI(n / bigIntShim(o).value),
      mod: (o) => wrapBI(n % bigIntShim(o).value),
      pow: (o) => wrapBI(n ** bigIntShim(o).value),
      modPow(exp, mod) {
        let e = bigIntShim(exp).value;
        const m = bigIntShim(mod).value;
        if (m === 1n) return wrapBI(0n);
        let res = 1n;
        let baseN = ((n % m) + m) % m;
        while (e > 0n) {
          if (e & 1n) res = (res * baseN) % m;
          e >>= 1n;
          baseN = (baseN * baseN) % m;
        }
        return wrapBI(res);
      },
      toString: (radix = 10) => n.toString(radix),
    });
    return wrapBI(bi);
  }

  /* =========================================================================
   * 4. Cross-Platform Outbound HTTP Relay (Desktop Proxy / CapacitorHttp)
   * ========================================================================= */
  const runtimeCfg = {
    mode: (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
      ? 'mobile'
      : 'desktop',
    apiBase: '',
    storageKey: 'lyra_plugins_v2',
    subStorageKey: 'lyra_plugin_subs_v2',
  };

  function appendParams(url, params) {
    if (!params || typeof params !== 'object') return url;
    const qs = qsShim.stringify(params);
    if (!qs) return url;
    return url + (url.includes('?') ? '&' : '?') + qs;
  }

  async function platformHttpRequest(config) {
    const method = String(config.method || 'GET').toUpperCase();
    const url = appendParams(String(config.url || ''), config.params);
    const headers = Object.assign({}, config.headers || {});
    const timeout = Math.max(2000, Math.min(25000, Number(config.timeout || 12000)));
    const responseType = String(config.responseType || 'json').toLowerCase();
    let body = config.data;

    if (body !== undefined && body !== null && typeof body === 'object' && !(body instanceof Uint8Array)) {
      const ctKey = Object.keys(headers).find((k) => k.toLowerCase() === 'content-type');
      const ct = ctKey ? String(headers[ctKey]).toLowerCase() : '';
      if (ct.includes('application/x-www-form-urlencoded')) {
        body = qsShim.stringify(body);
      } else {
        if (!ctKey) headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
      }
    }

    // Path A: Native Android / iOS via CapacitorHttp (no CORS restriction)
    const capHttp = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
    if (runtimeCfg.mode === 'mobile' && capHttp) {
      const reqOpts = {
        url,
        method,
        headers,
        connectTimeout: timeout,
        readTimeout: timeout,
        responseType: responseType === 'arraybuffer' ? 'arraybuffer' : 'text',
      };
      if (body !== undefined && body !== null && method !== 'GET' && method !== 'HEAD') {
        reqOpts.data = body;
      }
      const res = await capHttp.request(reqOpts);
      let data = res.data;
      if (responseType !== 'text' && responseType !== 'arraybuffer' && typeof data === 'string') {
        try { data = JSON.parse(data); } catch (_) {}
      }
      return {
        data,
        status: res.status || 200,
        statusText: String(res.status || 200),
        headers: res.headers || {},
        config,
      };
    }

    // Path B: Desktop Flask Backend SSRF-Guarded Relay
    if (runtimeCfg.mode === 'desktop') {
      const relayRes = await fetch((runtimeCfg.apiBase || '') + '/api/plugin/http', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          method,
          headers,
          data: body !== undefined && body !== null ? String(body) : null,
          responseType,
          timeout: Math.round(timeout / 1000),
        }),
      });
      const payload = await relayRes.json().catch(() => ({}));
      if (!relayRes.ok || payload.ok === false) {
        const err = new Error(payload.error || ('Plugin HTTP relay error ' + relayRes.status));
        err.response = { status: payload.status || relayRes.status, data: payload.data };
        throw err;
      }
      let data = payload.data;
      if (payload.isBase64 && responseType === 'arraybuffer') {
        data = base64ToBytes(data).buffer;
      } else if (responseType !== 'text' && responseType !== 'arraybuffer' && typeof data === 'string') {
        try { data = JSON.parse(data); } catch (_) {}
      }
      return {
        data,
        status: payload.status || 200,
        statusText: String(payload.status || 200),
        headers: payload.headers || {},
        config,
      };
    }

    // Path C: Direct fetch fallback (CORS-enabled open APIs)
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const r = await fetch(url, {
        method,
        headers,
        body: method !== 'GET' && method !== 'HEAD' ? body : undefined,
        signal: ctrl.signal,
      });
      let data;
      if (responseType === 'arraybuffer') data = await r.arrayBuffer();
      else {
        const txt = await r.text();
        if (responseType === 'text') data = txt;
        else { try { data = JSON.parse(txt); } catch (_) { data = txt; } }
      }
      const resHeaders = {};
      r.headers.forEach((v, k) => { resHeaders[k] = v; });
      return { data, status: r.status, statusText: r.statusText, headers: resHeaders, config };
    } finally {
      clearTimeout(timer);
    }
  }

  function createAxiosInstance(defaults = {}) {
    function axiosFn(arg1, arg2) {
      const cfg = typeof arg1 === 'string'
        ? Object.assign({}, defaults, arg2 || {}, { url: arg1 })
        : Object.assign({}, defaults, arg1 || {});
      if (defaults.baseURL && cfg.url && !/^https?:\/\//i.test(cfg.url)) {
        cfg.url = defaults.baseURL.replace(/\/+$/, '') + '/' + cfg.url.replace(/^\/+/, '');
      }
      cfg.headers = Object.assign({}, defaults.headers || {}, cfg.headers || {});
      return platformHttpRequest(cfg);
    }
    axiosFn.defaults = defaults;
    axiosFn.request = (cfg) => axiosFn(cfg);
    axiosFn.get = (url, cfg) => axiosFn(Object.assign({}, cfg || {}, { url, method: 'GET' }));
    axiosFn.delete = (url, cfg) => axiosFn(Object.assign({}, cfg || {}, { url, method: 'DELETE' }));
    axiosFn.head = (url, cfg) => axiosFn(Object.assign({}, cfg || {}, { url, method: 'HEAD' }));
    axiosFn.post = (url, data, cfg) => axiosFn(Object.assign({}, cfg || {}, { url, data, method: 'POST' }));
    axiosFn.put = (url, data, cfg) => axiosFn(Object.assign({}, cfg || {}, { url, data, method: 'PUT' }));
    axiosFn.patch = (url, data, cfg) => axiosFn(Object.assign({}, cfg || {}, { url, data, method: 'PATCH' }));
    axiosFn.create = (subDefaults) => createAxiosInstance(Object.assign({}, defaults, subDefaults || {}));
    axiosFn.interceptors = {
      request: { use: () => 0, eject: () => {} },
      response: { use: () => 0, eject: () => {} },
    };
    return axiosFn;
  }

  const axiosShim = createAxiosInstance();

  const nodeCryptoShim = {
    createHash(alg) {
      const chunks = [];
      return {
        update(d) { chunks.push(toBytes(d)); return this; },
        digest(enc) {
          const buf = LyraBuffer.concat(chunks);
          const a = String(alg || 'md5').toLowerCase();
          const out = a === 'sha256' ? sha256Bytes(buf) : (a === 'sha1' ? sha1Bytes(buf) : md5Bytes(buf));
          return enc ? makeBuffer(out).toString(enc) : makeBuffer(out);
        },
      };
    },
    createHmac(alg, key) {
      const chunks = [];
      return {
        update(d) { chunks.push(toBytes(d)); return this; },
        digest(enc) {
          const buf = LyraBuffer.concat(chunks);
          const a = String(alg || 'sha256').toLowerCase();
          const fn = a === 'sha256' ? sha256Bytes : (a === 'sha1' ? sha1Bytes : md5Bytes);
          const out = hmacBytes(fn, buf, toBytes(key));
          return enc ? makeBuffer(out).toString(enc) : makeBuffer(out);
        },
      };
    },
    randomBytes(n) {
      const b = new Uint8Array(n || 16);
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b);
      else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
      return makeBuffer(b);
    },
  };

  function pluginRequire(modName) {
    const name = String(modName || '').trim();
    if (name === 'axios') return axiosShim;
    if (name === 'crypto-js') return CryptoJS;
    if (name === 'crypto-js/md5') return CryptoJS.MD5;
    if (name === 'crypto-js/sha1') return CryptoJS.SHA1;
    if (name === 'crypto-js/sha256') return CryptoJS.SHA256;
    if (name === 'crypto-js/hmac-md5') return CryptoJS.HmacMD5;
    if (name === 'crypto-js/hmac-sha1') return CryptoJS.HmacSHA1;
    if (name === 'crypto-js/hmac-sha256') return CryptoJS.HmacSHA256;
    if (name === 'crypto-js/aes') return CryptoJS.AES;
    if (name === 'crypto-js/enc-utf8') return CryptoJS.enc.Utf8;
    if (name === 'crypto-js/enc-hex') return CryptoJS.enc.Hex;
    if (name === 'crypto-js/enc-base64') return CryptoJS.enc.Base64;
    if (name === 'cheerio') return { load: createCheerio };
    if (name === 'he') return heShim;
    if (name === 'qs' || name === 'querystring') return qsShim;
    if (name === 'dayjs') return dayjsShim;
    if (name === 'big-integer') return bigIntShim;
    if (name === 'buffer') return { Buffer: LyraBuffer };
    if (name === 'crypto') return nodeCryptoShim;
    if (name === 'url') {
      return {
        parse: (u) => { try { return new URL(u); } catch (_) { return {}; } },
        URL: typeof URL !== 'undefined' ? URL : undefined,
      };
    }
    throw new Error('Lyra Plugin Runtime: unsupported module "' + name + '"');
  }

  /* =========================================================================
   * 5. Plugin Registry, Compilation & Unified Data Adapters
   * ========================================================================= */
  const registry = new Map(); // id -> { id, platform, version, author, description, srcUrl, enabled, code, instance, error }
  let subscriptions = [];     // [{ url, name, updatedAt, count }]
  const listeners = new Set();

  function emitChange() {
    const snapshot = listPlugins();
    listeners.forEach((fn) => { try { fn(snapshot); } catch (_) {} });
  }

  function slugId(raw) {
    const s = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '_').replace(/^_+|_+$/g, '');
    return s || ('plugin_' + Math.random().toString(36).slice(2, 8));
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    if (!s) return '0:00';
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : r);
  }

  function compilePluginCode(code) {
    const moduleObj = { exports: {} };
    const safeConsole = {
      log: () => {},
      warn: (...a) => console.warn('[LyraPlugin]', ...a),
      error: (...a) => console.error('[LyraPlugin]', ...a),
    };
    const safeProcess = { env: {} };
    const fn = new Function(
      'module', 'exports', 'require', 'Buffer', 'process', 'console',
      '"use strict";\n' + String(code || '')
    );
    fn(moduleObj, moduleObj.exports, pluginRequire, LyraBuffer, safeProcess, safeConsole);
    const exp = moduleObj.exports && moduleObj.exports.default ? moduleObj.exports.default : moduleObj.exports;
    if (!exp || typeof exp !== 'object') {
      throw new Error('插件未导出有效对象 (module.exports)');
    }
    const platform = String(exp.platform || exp.name || '').trim();
    if (!platform) {
      throw new Error('插件缺少 platform 字段');
    }
    const hasCapability = typeof exp.search === 'function'
      || typeof exp.getMediaSource === 'function'
      || typeof exp.getTopLists === 'function'
      || typeof exp.importMusicSheet === 'function'
      || typeof exp.getLyric === 'function';
    if (!hasCapability) {
      throw new Error('插件未实现任何标准方法 (search / getMediaSource / getTopLists / importMusicSheet)');
    }
    return exp;
  }

  function normalizeTrack(entry, item) {
    if (!item || typeof item !== 'object') return null;
    const rawId = String(item.id || item.songmid || item.hash || item.bvid || (item.title + '_' + item.artist)).trim();
    let durSec = Number(item.duration || 0);
    if (durSec > 7200) durSec = Math.round(durSec / 1000); // guard ms vs sec
    const songName = String(item.title || item.name || '未知曲目').trim();
    const singers = String(item.artist || item.singer || '未知歌手').trim();
    const album = String(item.album || '').trim();
    const cover = String(item.artwork || item.cover || item.pic || '').trim();
    const hasLossless = !!(item.qualities && (item.qualities.super || item.qualities.flac));
    return {
      track_id: 'plg:' + entry.id + ':' + rawId,
      song_name: songName,
      singers: singers,
      album: album,
      duration_sec: Math.max(0, Math.round(durSec)),
      duration: durSec > 0 ? fmtDur(durSec) : 'LIVE',
      cover_url: cover,
      source: 'plugin:' + entry.id,
      source_label: entry.platform,
      plugin_id: entry.id,
      plugin_platform: entry.platform,
      lossless: hasLossless,
      direct_url: typeof item.url === 'string' && /^https?:\/\//i.test(item.url) ? item.url : '',
      raw_lrc: typeof item.rawLrc === 'string' ? item.rawLrc : '',
      raw_item: item,
    };
  }

  function listPlugins() {
    return Array.from(registry.values()).map((p) => ({
      id: p.id,
      platform: p.platform,
      version: p.version || '1.0.0',
      author: p.author || '',
      description: p.description || '',
      srcUrl: p.srcUrl || '',
      enabled: p.enabled !== false,
      error: p.error || '',
      capabilities: p.instance ? {
        search: typeof p.instance.search === 'function',
        media: typeof p.instance.getMediaSource === 'function',
        lyric: typeof p.instance.getLyric === 'function',
        topLists: typeof p.instance.getTopLists === 'function',
        importSheet: typeof p.instance.importMusicSheet === 'function',
        comments: typeof p.instance.getComments === 'function',
      } : {},
    }));
  }

  function listSubscriptions() {
    return subscriptions.slice();
  }

  /* =========================================================================
   * 6. Persistence (Desktop Flask API / Mobile localStorage)
   * ========================================================================= */
  async function persistSavePlugin(entry) {
    if (runtimeCfg.mode === 'desktop') {
      await fetch((runtimeCfg.apiBase || '') + '/api/plugins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: entry.id,
          platform: entry.platform,
          version: entry.version,
          author: entry.author,
          description: entry.description,
          srcUrl: entry.srcUrl,
          enabled: entry.enabled,
          code: entry.code,
        }),
      });
    } else if (typeof localStorage !== 'undefined') {
      const saved = Array.from(registry.values()).map((p) => ({
        id: p.id, platform: p.platform, version: p.version, author: p.author,
        description: p.description, srcUrl: p.srcUrl, enabled: p.enabled, code: p.code,
      }));
      localStorage.setItem(runtimeCfg.storageKey, JSON.stringify(saved));
    }
  }

  async function persistDeletePlugin(id) {
    if (runtimeCfg.mode === 'desktop') {
      await fetch((runtimeCfg.apiBase || '') + '/api/plugins/' + encodeURIComponent(id), { method: 'DELETE' });
    } else if (typeof localStorage !== 'undefined') {
      const saved = Array.from(registry.values()).map((p) => ({
        id: p.id, platform: p.platform, version: p.version, author: p.author,
        description: p.description, srcUrl: p.srcUrl, enabled: p.enabled, code: p.code,
      }));
      localStorage.setItem(runtimeCfg.storageKey, JSON.stringify(saved));
    }
  }

  async function persistSubscriptions() {
    if (runtimeCfg.mode === 'desktop') {
      await fetch((runtimeCfg.apiBase || '') + '/api/plugins/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptions }),
      });
    } else if (typeof localStorage !== 'undefined') {
      localStorage.setItem(runtimeCfg.subStorageKey, JSON.stringify(subscriptions));
    }
  }

  async function loadAllFromStorage() {
    registry.clear();
    let storedPlugins = [];
    let storedSubs = [];
    try {
      if (runtimeCfg.mode === 'desktop') {
        const res = await fetch((runtimeCfg.apiBase || '') + '/api/plugins');
        const data = await res.json();
        storedPlugins = Array.isArray(data.plugins) ? data.plugins : [];
        storedSubs = Array.isArray(data.subscriptions) ? data.subscriptions : [];
      } else if (typeof localStorage !== 'undefined') {
        storedPlugins = JSON.parse(localStorage.getItem(runtimeCfg.storageKey) || '[]');
        storedSubs = JSON.parse(localStorage.getItem(runtimeCfg.subStorageKey) || '[]');
      }
    } catch (e) {
      console.warn('[LyraPlugins] load storage error:', e);
    }
    subscriptions = Array.isArray(storedSubs) ? storedSubs : [];
    for (const p of storedPlugins) {
      if (!p || !p.code) continue;
      try {
        const instance = compilePluginCode(p.code);
        const id = p.id || slugId(instance.platform);
        registry.set(id, {
          id,
          platform: instance.platform || p.platform || id,
          version: String(instance.version || p.version || '1.0.0'),
          author: String(instance.author || p.author || ''),
          description: String(instance.description || p.description || ''),
          srcUrl: String(p.srcUrl || instance.srcUrl || ''),
          enabled: p.enabled !== false,
          code: p.code,
          instance,
          error: '',
        });
      } catch (err) {
        const id = p.id || slugId(p.platform || 'broken');
        registry.set(id, {
          id,
          platform: p.platform || id,
          version: p.version || '0.0.0',
          author: p.author || '',
          description: p.description || '',
          srcUrl: p.srcUrl || '',
          enabled: false,
          code: p.code,
          instance: null,
          error: err.message || String(err),
        });
      }
    }
    emitChange();
    return listPlugins();
  }

  async function installFromCode(code, meta = {}) {
    const instance = compilePluginCode(code);
    const id = meta.id || slugId(instance.platform);
    const entry = {
      id,
      platform: String(instance.platform || meta.platform || id),
      version: String(instance.version || meta.version || '1.0.0'),
      author: String(instance.author || meta.author || ''),
      description: String(instance.description || meta.description || ''),
      srcUrl: String(meta.srcUrl || instance.srcUrl || ''),
      enabled: meta.enabled !== false,
      code: String(code),
      instance,
      error: '',
    };
    registry.set(id, entry);
    await persistSavePlugin(entry);
    emitChange();
    return { id: entry.id, platform: entry.platform, version: entry.version };
  }

  async function installFromUrl(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!/^https?:\/\//i.test(url)) throw new Error('请输入有效的 http:// 或 https:// 插件链接');

    const res = await axiosShim.get(url, { responseType: 'text', timeout: 15000 });
    const text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
    const trimmed = text.trim();

    // Case 1: JSON Subscription Feed ({ plugins: [{ name, url, version }] } or Array)
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      let parsed;
      try { parsed = JSON.parse(trimmed); } catch (_) { parsed = null; }
      const list = Array.isArray(parsed)
        ? parsed
        : (parsed && Array.isArray(parsed.plugins) ? parsed.plugins : null);
      if (list) {
        const installed = [];
        const failed = [];
        for (const item of list) {
          const itemUrl = typeof item === 'string' ? item : (item && (item.url || item.srcUrl));
          if (!itemUrl || !/^https?:\/\//i.test(itemUrl)) continue;
          try {
            const pRes = await axiosShim.get(itemUrl, { responseType: 'text', timeout: 12000 });
            const pCode = typeof pRes.data === 'string' ? pRes.data : '';
            const info = await installFromCode(pCode, {
              srcUrl: itemUrl,
              version: item.version,
              author: item.author,
              description: item.desc || item.description,
            });
            installed.push(info);
          } catch (err) {
            failed.push({ name: item.name || itemUrl, error: err.message || String(err) });
          }
        }
        // Record subscription URL cleanly (deduped)
        const existingIdx = subscriptions.findIndex((s) => s.url === url);
        const subRec = {
          url,
          name: (parsed && parsed.name) || (url.split('/').pop() || '插件订阅源'),
          updatedAt: Math.floor(Date.now() / 1000),
          count: installed.length,
        };
        if (existingIdx >= 0) subscriptions[existingIdx] = subRec;
        else subscriptions.unshift(subRec);
        await persistSubscriptions();
        emitChange();
        return { kind: 'subscription', installed, failed, subscription: subRec };
      }
    }

    // Case 2: Single `.js` Plugin Script
    const info = await installFromCode(text, { srcUrl: url });
    return { kind: 'plugin', installed: [info], failed: [] };
  }

  async function installOfficialOpenPack() {
    const installed = [];
    if (runtimeCfg.mode === 'desktop') {
      const res = await fetch((runtimeCfg.apiBase || '') + '/api/plugins/official-pack');
      if (res.ok) {
        const data = await res.json();
        for (const p of (data.plugins || [])) {
          if (p && p.code) {
            installed.push(await installFromCode(p.code, { srcUrl: p.srcUrl || ('builtin://' + p.file) }));
          }
        }
        return installed;
      }
    } else {
      const files = ['audius-open-music.js', 'open-radio-browser.js', 'open-podcasts-rss.js', 'internet-archive-audio.js'];
      for (const fn of files) {
        try {
          const r = await fetch('./plugins/' + fn);
          if (r.ok) {
            const code = await r.text();
            installed.push(await installFromCode(code, { srcUrl: 'builtin://' + fn }));
          }
        } catch (_) {}
      }
      if (installed.length) return installed;
    }
    throw new Error('无法加载官方开放音源插件包');
  }

  async function setEnabled(id, enabled) {
    const entry = registry.get(id);
    if (!entry) return;
    entry.enabled = !!enabled;
    await persistSavePlugin(entry);
    emitChange();
  }

  async function removePlugin(id) {
    registry.delete(id);
    await persistDeletePlugin(id);
    emitChange();
  }

  async function removeSubscription(url) {
    subscriptions = subscriptions.filter((s) => s.url !== url);
    await persistSubscriptions();
    emitChange();
  }

  async function refreshAllSubscriptions() {
    const results = [];
    for (const sub of subscriptions.slice()) {
      try {
        const r = await installFromUrl(sub.url);
        results.push({ url: sub.url, ok: true, count: (r.installed || []).length });
      } catch (err) {
        results.push({ url: sub.url, ok: false, error: err.message || String(err) });
      }
    }
    return results;
  }

  /* =========================================================================
   * 7. Unified Execution Layer (Search, Resolve, Lyrics, TopLists, Sheets)
   * ========================================================================= */
  function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(label + ' 超时')), ms);
      Promise.resolve(promise).then(
        (v) => { clearTimeout(t); resolve(v); },
        (e) => { clearTimeout(t); reject(e); }
      );
    });
  }

  function getEnabledEntries(filterIds) {
    return Array.from(registry.values()).filter((e) => {
      if (!e.enabled || !e.instance) return false;
      if (filterIds && filterIds.length && !filterIds.includes(e.id)) return false;
      return true;
    });
  }

  async function search(keyword, page = 1, type = 'music', opts = {}) {
    const q = String(keyword || '').trim();
    if (!q) return { items: [], byPlugin: {}, errors: [] };
    const entries = getEnabledEntries(opts.pluginIds).filter((e) => typeof e.instance.search === 'function');
    if (!entries.length) return { items: [], byPlugin: {}, errors: [] };

    const byPlugin = {};
    const errors = [];
    const allItems = [];
    const timeoutMs = opts.timeoutMs || 9000;

    await Promise.all(entries.map(async (entry) => {
      try {
        const res = await withTimeout(
          entry.instance.search(q, page, type),
          timeoutMs,
          entry.platform
        );
        const rawList = Array.isArray(res) ? res : (res && Array.isArray(res.data) ? res.data : []);
        const tracks = rawList.map((item) => normalizeTrack(entry, item)).filter(Boolean);
        byPlugin[entry.id] = tracks;
        allItems.push(...tracks);
      } catch (err) {
        errors.push({ plugin: entry.platform, error: err.message || String(err) });
      }
    }));

    return { items: allItems, byPlugin, errors };
  }

  const QUALITY_ORDERS = {
    standard: ['standard', 'low', 'high', 'super'],
    high:     ['high', 'standard', 'low', 'super'],
    lossless: ['super', 'high', 'standard', 'low'],
    hires:    ['super', 'high', 'standard', 'low'],
  };
  const QUALITY_LABELS = {
    low: '标准',
    standard: '标准 128k',
    high: '极高 320k',
    super: '无损 FLAC',
  };

  async function resolveMediaSource(track, preferredQuality = 'high') {
    if (!track) return null;
    if (track.direct_url && !track.plugin_id) {
      return { url: track.direct_url, headers: {}, qualityUsed: 'standard', qualityLabel: '标准', lossless: false, ext: 'mp3' };
    }
    const entry = track.plugin_id ? registry.get(track.plugin_id) : null;
    if (!entry || !entry.instance) {
      if (track.direct_url) return { url: track.direct_url, headers: {}, qualityUsed: 'standard', qualityLabel: '标准', lossless: false, ext: 'mp3' };
      return null;
    }
    if (typeof entry.instance.getMediaSource !== 'function') {
      if (track.direct_url) return { url: track.direct_url, headers: {}, qualityUsed: 'standard', qualityLabel: '标准', lossless: false, ext: 'mp3' };
      return null;
    }

    const qualities = QUALITY_ORDERS[preferredQuality] || QUALITY_ORDERS.high;
    const rawItem = track.raw_item || {
      id: String(track.track_id || '').split(':').slice(2).join(':'),
      title: track.song_name,
      artist: track.singers,
      album: track.album,
      artwork: track.cover_url,
    };

    for (const q of qualities) {
      try {
        const res = await withTimeout(entry.instance.getMediaSource(rawItem, q), 9500, entry.platform);
        if (res && typeof res.url === 'string' && /^https?:\/\//i.test(res.url)) {
          const headers = Object.assign({}, res.headers || {});
          if (res.userAgent && !headers['User-Agent']) headers['User-Agent'] = res.userAgent;
          const lower = res.url.toLowerCase();
          const ext = lower.includes('.flac') ? 'flac' : (lower.includes('.wav') ? 'wav' : (lower.includes('.m4a') ? 'm4a' : 'mp3'));
          const isLossless = q === 'super' || ext === 'flac' || ext === 'wav';
          return {
            url: res.url,
            headers,
            qualityUsed: q,
            qualityLabel: isLossless ? '无损 FLAC' : (QUALITY_LABELS[q] || '高品质'),
            lossless: isLossless,
            ext,
          };
        }
      } catch (_) {
        // try next quality tier
      }
    }
    if (track.direct_url) return { url: track.direct_url, headers: {}, qualityUsed: 'standard', qualityLabel: '标准', lossless: false, ext: 'mp3' };
    return null;
  }

  async function resolveWithAutoFallback(track, preferredQuality = 'high') {
    const primary = await resolveMediaSource(track, preferredQuality);
    if (primary && primary.url) return primary;
    if (!track || !track.song_name) return null;
    const otherIds = getEnabledEntries().map((e) => e.id).filter((id) => id !== track.plugin_id);
    if (!otherIds.length) return null;
    const sr = await search(`${track.song_name} ${track.singers || ''}`.trim(), 1, 'music', { pluginIds: otherIds, timeoutMs: 7000 });
    for (const cand of (sr.items || []).slice(0, 4)) {
      const m = await resolveMediaSource(cand, preferredQuality);
      if (m && m.url) return Object.assign({}, m, { fallbackPlatform: cand.plugin_platform });
    }
    return null;
  }

  async function testPlugin(id) {
    const entry = registry.get(id);
    if (!entry || !entry.instance) return { ok: false, error: '插件未加载' };
    const t0 = Date.now();
    try {
      if (typeof entry.instance.getTopLists === 'function') {
        const tl = await withTimeout(entry.instance.getTopLists(), 8000, entry.platform);
        return { ok: true, ms: Date.now() - t0, detail: `榜单组 ${(tl || []).length} 个` };
      }
      if (typeof entry.instance.search === 'function') {
        const sr = await withTimeout(entry.instance.search('piano', 1, 'music'), 8000, entry.platform);
        const cnt = Array.isArray(sr) ? sr.length : ((sr && Array.isArray(sr.data)) ? sr.data.length : 0);
        return { ok: true, ms: Date.now() - t0, detail: `返回 ${cnt} 条结果` };
      }
      return { ok: true, ms: Date.now() - t0, detail: '插件结构正常' };
    } catch (err) {
      return { ok: false, ms: Date.now() - t0, error: err.message || String(err) };
    }
  }

  async function getLyric(track) {
    if (!track) return { rawLrc: '', translation: '' };
    if (track.raw_lrc) return { rawLrc: track.raw_lrc, translation: '' };
    const entry = track.plugin_id ? registry.get(track.plugin_id) : null;
    if (entry && entry.instance && typeof entry.instance.getLyric === 'function') {
      try {
        const res = await withTimeout(entry.instance.getLyric(track.raw_item || track), 7000, entry.platform);
        if (res && (res.rawLrc || res.lrc)) {
          return { rawLrc: res.rawLrc || res.lrc || '', translation: res.translation || '' };
        }
      } catch (_) {}
    }
    return { rawLrc: '', translation: '' };
  }

  async function getTopLists() {
    const entries = getEnabledEntries().filter((e) => typeof e.instance.getTopLists === 'function');
    const groups = [];
    await Promise.all(entries.map(async (entry) => {
      try {
        const res = await withTimeout(entry.instance.getTopLists(), 9000, entry.platform);
        if (Array.isArray(res)) {
          res.forEach((grp) => {
            groups.push({
              pluginId: entry.id,
              pluginPlatform: entry.platform,
              title: grp.title || entry.platform,
              data: Array.isArray(grp.data) ? grp.data : [],
            });
          });
        }
      } catch (_) {}
    }));
    return groups;
  }

  async function getTopListDetail(pluginId, topListItem, page = 1) {
    const entry = registry.get(pluginId);
    if (!entry || !entry.instance || typeof entry.instance.getTopListDetail !== 'function') {
      return { tracks: [], title: (topListItem && topListItem.title) || '' };
    }
    const res = await withTimeout(entry.instance.getTopListDetail(topListItem, page), 10000, entry.platform);
    const list = res && Array.isArray(res.musicList) ? res.musicList : (Array.isArray(res) ? res : []);
    return {
      title: (res && res.title) || (topListItem && topListItem.title) || entry.platform,
      cover: (res && res.coverImg) || (topListItem && topListItem.coverImg) || '',
      tracks: list.map((it) => normalizeTrack(entry, it)).filter(Boolean),
    };
  }

  async function importMusicSheet(urlOrId) {
    const entries = getEnabledEntries().filter((e) => typeof e.instance.importMusicSheet === 'function');
    for (const entry of entries) {
      try {
        const list = await withTimeout(entry.instance.importMusicSheet(String(urlOrId || '').trim()), 12000, entry.platform);
        if (Array.isArray(list) && list.length) {
          return {
            pluginId: entry.id,
            pluginPlatform: entry.platform,
            tracks: list.map((it) => normalizeTrack(entry, it)).filter(Boolean),
          };
        }
      } catch (_) {}
    }
    return null;
  }

  async function getComments(track) {
    if (!track || !track.plugin_id) return { comments: [], total: 0 };
    const entry = registry.get(track.plugin_id);
    if (!entry || !entry.instance || typeof entry.instance.getComments !== 'function') {
      return { comments: [], total: 0 };
    }
    try {
      const res = await withTimeout(entry.instance.getComments(track.raw_item || track), 7000, entry.platform);
      const list = Array.isArray(res) ? res : (res && Array.isArray(res.comments) ? res.comments : []);
      return { comments: list, total: (res && res.total) || list.length };
    } catch (_) {
      return { comments: [], total: 0 };
    }
  }

  /* =========================================================================
   * 8. Public API
   * ========================================================================= */
  global.LyraPlugins = {
    version: '2.1.0',
    configure(opts = {}) {
      Object.assign(runtimeCfg, opts);
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    init: loadAllFromStorage,
    listPlugins,
    listSubscriptions,
    getEnabledCount: () => getEnabledEntries().length,
    installFromCode,
    installFromUrl,
    installOfficialOpenPack,
    installExampleOpenRadio: installOfficialOpenPack,
    setEnabled,
    removePlugin,
    removeSubscription,
    refreshAllSubscriptions,
    testPlugin,
    search,
    resolveMediaSource,
    resolveWithAutoFallback,
    getLyric,
    getTopLists,
    getTopListDetail,
    importMusicSheet,
    getComments,
    // Exposed for unit diagnostics
    _internal: { axios: axiosShim, CryptoJS, cheerio: { load: createCheerio }, Buffer: LyraBuffer, qs: qsShim, he: heShim },
  };
})(typeof window !== 'undefined' ? window : globalThis);
