// Minimal MaxMind DB (.mmdb) reader for IP -> country / city, no dependencies.
// Used with the free DB-IP "IP to City Lite" database (CC BY 4.0, https://db-ip.com),
// which deploy/setup.sh downloads to data/dbip-city-lite.mmdb. Only the country / region /
// city names are used; the visitor's IP address itself is never stored.
// Format: https://maxmind.github.io/MaxMind-DB/

import { readFileSync, existsSync } from "node:fs";
import net from "node:net";

const MARKER = Buffer.from("\xAB\xCD\xEFMaxMind.com", "latin1");

export function openGeoDb(file) {
  if (!file || !existsSync(file)) return null;
  const buf = readFileSync(file);
  const metaStart = buf.lastIndexOf(MARKER) + MARKER.length;
  if (metaStart < MARKER.length) throw new Error("not an mmdb file: " + file);
  const meta = decode(buf, metaStart, metaStart).value;
  const nodeCount = meta.node_count, recordSize = meta.record_size;
  const nodeBytes = (recordSize * 2) / 8;
  const treeSize = nodeCount * nodeBytes;
  const dataStart = treeSize + 16;

  function record(node, bit) {
    const o = node * nodeBytes;
    if (recordSize === 24) return bit ? buf.readUIntBE(o + 3, 3) : buf.readUIntBE(o, 3);
    if (recordSize === 28) return bit
      ? ((buf[o + 3] & 0x0f) << 24) | buf.readUIntBE(o + 4, 3)
      : ((buf[o + 3] & 0xf0) << 20) | buf.readUIntBE(o, 3);
    if (recordSize === 32) return buf.readUInt32BE(o + bit * 4);
    throw new Error("unsupported record size " + recordSize);
  }

  // IPv4 addresses live under ::/96 in an IPv6 tree.
  let ipv4Start = 0;
  if (meta.ip_version === 6) for (let i = 0; i < 96 && ipv4Start < nodeCount; i++) ipv4Start = record(ipv4Start, 0);

  function bitsOf(ip) {
    if (ip.startsWith("::ffff:") && net.isIPv4(ip.slice(7))) ip = ip.slice(7);
    if (net.isIPv4(ip)) return { start: ipv4Start, bytes: ip.split(".").map(Number) };
    if (!net.isIPv6(ip)) return null;
    // Expand "a:b::c" to 16 bytes.
    const [head, tail = ""] = ip.split("::");
    const h = head ? head.split(":") : [], t = tail ? tail.split(":") : [];
    const groups = ip.includes("::") ? [...h, ...Array(8 - h.length - t.length).fill("0"), ...t] : h;
    return { start: 0, bytes: groups.flatMap((g) => { const v = parseInt(g || "0", 16); return [v >> 8, v & 255]; }) };
  }

  const cache = new Map();
  function lookup(ip) {
    const b = bitsOf(String(ip || ""));
    if (!b) return null;
    if (cache.has(ip)) return cache.get(ip);
    let node = b.start;
    for (let i = 0; i < b.bytes.length * 8 && node < nodeCount; i++) node = record(node, (b.bytes[i >> 3] >> (7 - (i & 7))) & 1);
    let result = null;
    if (node > nodeCount) {
      const r = decode(buf, dataStart + (node - nodeCount - 16), dataStart).value;
      result = {
        country: r.country?.iso_code || "",
        countryName: r.country?.names?.en || "",
        region: r.subdivisions?.[0]?.names?.en || "",
        // DB-IP appends districts: "Berlin (Charlottenburg-Wilmersdorf)" -> "Berlin"
        city: (r.city?.names?.en || "").replace(/\s*\(.*\)$/, ""),
      };
    }
    if (cache.size > 5000) cache.clear();
    cache.set(ip, result);
    return result;
  }

  return { lookup, meta: { type: meta.database_type, built: new Date(Number(meta.build_epoch) * 1000).toISOString().slice(0, 10) } };
}

// Decodes one value at `off`; pointers are relative to `base` (data section start).
function decode(buf, off, base) {
  const ctrl = buf[off++];
  let type = ctrl >> 5;
  if (type === 1) {
    const ss = (ctrl >> 3) & 3, v = ctrl & 7;
    let p;
    if (ss === 0) p = (v << 8) | buf[off++];
    else if (ss === 1) { p = ((v << 16) | buf.readUInt16BE(off)) + 2048; off += 2; }
    else if (ss === 2) { p = ((v << 24) | buf.readUIntBE(off, 3)) + 526336; off += 3; }
    else { p = buf.readUInt32BE(off); off += 4; }
    return { value: decode(buf, base + p, base).value, next: off };
  }
  if (type === 0) type = 7 + buf[off++];
  let size = ctrl & 0x1f;
  if (size === 29) size = 29 + buf[off++];
  else if (size === 30) { size = 285 + buf.readUInt16BE(off); off += 2; }
  else if (size === 31) { size = 65821 + buf.readUIntBE(off, 3); off += 3; }

  switch (type) {
    case 2: return { value: buf.toString("utf8", off, off + size), next: off + size };
    case 3: return { value: buf.readDoubleBE(off), next: off + 8 };
    case 4: return { value: buf.subarray(off, off + size), next: off + size };
    case 5: case 6: case 9: case 10: {
      let v = 0n;
      for (let i = 0; i < size; i++) v = (v << 8n) | BigInt(buf[off + i]);
      return { value: v <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(v) : v, next: off + size };
    }
    case 7: {
      const obj = {};
      for (let i = 0; i < size; i++) {
        const k = decode(buf, off, base); const v = decode(buf, k.next, base);
        obj[k.value] = v.value; off = v.next;
      }
      return { value: obj, next: off };
    }
    case 8: return { value: size ? buf.readIntBE(off, size) : 0, next: off + size };
    case 11: {
      const arr = [];
      for (let i = 0; i < size; i++) { const v = decode(buf, off, base); arr.push(v.value); off = v.next; }
      return { value: arr, next: off };
    }
    case 14: return { value: size !== 0, next: off };
    case 15: return { value: buf.readFloatBE(off), next: off + 4 };
    default: return { value: null, next: off + size };
  }
}
