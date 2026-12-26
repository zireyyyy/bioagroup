const RANGE_URL = "https://developers.google.com/crawling/ipranges/common-crawlers.json";
const SEARCH_AGENT = /\b(?:Googlebot(?:-(?:Image|Video|News))?|Google-InspectionTool)\b/i;
let rangeCache = { until: 0, ranges: [] };

function parseAddress(address) {
  if (!address) return null;
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(address)) {
    const bytes = address.split(".").map(Number);
    if (bytes.some(byte => byte > 255)) return null;
    return { bits: 32, value: bytes.reduce((value, byte) => (value << 8n) | BigInt(byte), 0n) };
  }
  if (!address.includes(":") || !/^[0-9a-f:.]+$/i.test(address)) return null;
  let ipv6;
  try {
    ipv6 = new URL(`http://[${address}]/`).hostname.slice(1, -1);
  } catch {
    return null;
  }
  const [first, last] = ipv6.split("::");
  const groups = first ? first.split(":") : [];
  if (last !== undefined) {
    const tail = last ? last.split(":") : [];
    groups.push(...Array(8 - groups.length - tail.length).fill("0"), ...tail);
  }
  return { bits: 128, value: groups.reduce((value, group) => (value << 16n) | BigInt(`0x${group}`), 0n) };
}

async function commonCrawlerRanges() {
  if (Date.now() < rangeCache.until) return rangeCache.ranges;
  try {
    const response = await fetch(RANGE_URL, {
      redirect: "error",
      signal: AbortSignal.timeout(2500),
      cf: { cacheEverything: true, cacheTtlByStatus: { "200": 900, "400-599": 0 } }
    });
    if (!response.ok) throw new Error("Google crawler ranges unavailable");
    const { prefixes } = await response.json();
    if (!Array.isArray(prefixes) || !prefixes.length) throw new Error("Missing crawler prefixes");
    const ranges = prefixes.map(entry => {
      const [address, prefix, extra] = (entry.ipv4Prefix || entry.ipv6Prefix || "").split("/");
      const network = parseAddress(address);
      if (!network || extra !== undefined || !/^\d+$/.test(prefix) || +prefix < 1 || +prefix > network.bits) {
        throw new Error("Invalid crawler prefix");
      }
      const shift = BigInt(network.bits - Number(prefix));
      return { bits: network.bits, shift, network: network.value >> shift };
    });
    rangeCache = { until: Date.now() + 3600000, ranges };
  } catch {
    rangeCache = { until: Date.now() + 60000, ranges: [] };
  }
  return rangeCache.ranges;
}

export async function isGoogleSearchCrawler(request) {
  if (!request.cf || request.headers.has("CF-Worker") || !SEARCH_AGENT.test(request.headers.get("User-Agent") || "")) {
    return false;
  }
  let ip = parseAddress(request.headers.get("CF-Connecting-IP"));
  // Cloudflare can replace a real IPv6 address with a reserved Class E Pseudo IPv4.
  if (ip?.bits === 32 && (ip.value >> 28n) === 15n) ip = parseAddress(request.headers.get("CF-Connecting-IPv6"));
  if (!ip) return false;
  const ranges = await commonCrawlerRanges();
  return ranges.some(range => ip.bits === range.bits && (ip.value >> range.shift) === range.network);
}
