import type { AirportInfo, Region, VatsimEvent } from "../types";

type CountrySeed = {
  country: string;
  code: string;
  flag: string;
};

const COUNTRIES: Record<string, CountrySeed> = {
  LR: { country: "Romania", code: "RO", flag: "🇷🇴" },
  LU: { country: "Moldova", code: "MD", flag: "🇲🇩" },
  LZ: { country: "Slovakia", code: "SK", flag: "🇸🇰" },
  LK: { country: "Czechia", code: "CZ", flag: "🇨🇿" },
  LO: { country: "Austria", code: "AT", flag: "🇦🇹" },
  EP: { country: "Poland", code: "PL", flag: "🇵🇱" },
  LB: { country: "Bulgaria", code: "BG", flag: "🇧🇬" },
  LH: { country: "Hungary", code: "HU", flag: "🇭🇺" },
  ED: { country: "Germany", code: "DE", flag: "🇩🇪" },
  EG: { country: "United Kingdom", code: "GB", flag: "🇬🇧" },
  EH: { country: "Netherlands", code: "NL", flag: "🇳🇱" },
  EB: { country: "Belgium", code: "BE", flag: "🇧🇪" },
  LF: { country: "France", code: "FR", flag: "🇫🇷" },
  LI: { country: "Italy", code: "IT", flag: "🇮🇹" },
  LE: { country: "Spain", code: "ES", flag: "🇪🇸" },
  LP: { country: "Portugal", code: "PT", flag: "🇵🇹" },
  LS: { country: "Switzerland", code: "CH", flag: "🇨🇭" },
  EK: { country: "Denmark", code: "DK", flag: "🇩🇰" },
  EN: { country: "Norway", code: "NO", flag: "🇳🇴" },
  ES: { country: "Sweden", code: "SE", flag: "🇸🇪" },
  EF: { country: "Finland", code: "FI", flag: "🇫🇮" },
  EE: { country: "Estonia", code: "EE", flag: "🇪🇪" },
  EV: { country: "Latvia", code: "LV", flag: "🇱🇻" },
  EY: { country: "Lithuania", code: "LT", flag: "🇱🇹" },
  LA: { country: "Albania", code: "AL", flag: "🇦🇱" },
  LY: { country: "Serbia", code: "RS", flag: "🇷🇸" },
  LQ: { country: "Bosnia and Herzegovina", code: "BA", flag: "🇧🇦" },
  LD: { country: "Croatia", code: "HR", flag: "🇭🇷" },
  LJ: { country: "Slovenia", code: "SI", flag: "🇸🇮" },
  LG: { country: "Greece", code: "GR", flag: "🇬🇷" },
  LT: { country: "Türkiye", code: "TR", flag: "🇹🇷" },
  UK: { country: "Ukraine", code: "UA", flag: "🇺🇦" },
};

type AirportSeed = {
  name: string;
  city: string;
  fir?: string;
  firName?: string;
};

const LRBB = { fir: "LRBB", firName: "Bucharest FIR" };
const LUUU = { fir: "LUUU", firName: "Chișinău FIR" };

const AIRPORTS: Record<string, AirportSeed> = {
  LROP: { name: "Henri Coandă International", city: "Bucharest", ...LRBB },
  LRBS: { name: "Băneasa", city: "Bucharest", ...LRBB },
  LRCL: { name: "Avram Iancu International", city: "Cluj-Napoca", ...LRBB },
  LRTR: { name: "Traian Vuia International", city: "Timișoara", ...LRBB },
  LRIA: { name: "Iași International", city: "Iași", ...LRBB },
  LRSB: { name: "Sibiu International", city: "Sibiu", ...LRBB },
  LRCK: { name: "Mihail Kogălniceanu International", city: "Constanța", ...LRBB },
  LRBV: { name: "Brașov-Ghimbav International", city: "Brașov", ...LRBB },
  LROD: { name: "Oradea International", city: "Oradea", ...LRBB },
  LRBC: { name: "George Enescu International", city: "Bacău", ...LRBB },
  LRSV: { name: "Ștefan cel Mare International", city: "Suceava", ...LRBB },
  LRCV: { name: "Craiova International", city: "Craiova", ...LRBB },
  LRTM: { name: "Transilvania", city: "Târgu Mureș", ...LRBB },
  LRAR: { name: "Arad International", city: "Arad", ...LRBB },
  LRBM: { name: "Maramureș", city: "Baia Mare", ...LRBB },
  LRSM: { name: "Satu Mare International", city: "Satu Mare", ...LRBB },
  LRTC: { name: "Tulcea Danube Delta", city: "Tulcea", ...LRBB },
  LUKK: { name: "Chișinău International", city: "Chișinău", ...LUUU },

  // Frequent partner airports in Romanian / regional events.
  LZIB: { name: "M. R. Štefánik", city: "Bratislava", fir: "LZBB", firName: "Bratislava FIR" },
  LZTT: { name: "Poprad-Tatry", city: "Poprad", fir: "LZBB", firName: "Bratislava FIR" },
  LZKZ: { name: "Košice International", city: "Košice", fir: "LZBB", firName: "Bratislava FIR" },
  LKPR: { name: "Václav Havel Prague", city: "Prague", fir: "LKAA", firName: "Prague FIR" },
  LOWW: { name: "Vienna International", city: "Vienna", fir: "LOVV", firName: "Vienna FIR" },
  EPWA: { name: "Warsaw Chopin", city: "Warsaw", fir: "EPWW", firName: "Warsaw FIR" },
  LBSF: { name: "Sofia International", city: "Sofia", fir: "LBSR", firName: "Sofia FIR" },
  LHBP: { name: "Budapest Ferenc Liszt", city: "Budapest", fir: "LHCC", firName: "Budapest FIR" },
};

export function getAirport(icaoRaw: string): AirportInfo {
  const icao = icaoRaw.trim().toUpperCase();
  const prefix = icao.slice(0, 2);
  const country = COUNTRIES[prefix] ?? { country: "Europe", code: "EU", flag: "🌍" };
  const known = AIRPORTS[icao];
  const fir = known?.fir ?? (prefix === "LR" ? "LRBB" : prefix === "LU" ? "LUUU" : "");
  const firName =
    known?.firName ??
    (fir === "LRBB" ? "Bucharest FIR" : fir === "LUUU" ? "Chișinău FIR" : "");

  return {
    icao,
    name:
      known?.name ??
      (prefix === "LR" ? "Romanian airport" : prefix === "LU" ? "Moldovan airport" : `${country.country} airport`),
    city: known?.city ?? country.country,
    country: country.country,
    countryCode: country.code,
    flag: country.flag,
    fir,
    firName,
  };
}

export function isRomanianAirport(icao: string) {
  return /^LR[A-Z]{2}$/i.test(icao);
}

export function isChisinauAirport(icao: string) {
  return icao.toUpperCase() === "LUKK";
}

export function isTrackedAirport(icao: string) {
  return isRomanianAirport(icao) || isChisinauAirport(icao);
}

/** A VATSIM event is relevant when it touches a Romanian or Chișinău airport. */
export function isRelevantEvent(event: VatsimEvent) {
  return (event.airports ?? []).some((a) => isTrackedAirport(a.icao));
}

export function eventRegion(icaos: string[]): Region {
  const ro = icaos.some(isRomanianAirport);
  const md = icaos.some(isChisinauAirport);
  return ro && md ? "MIX" : md ? "MD" : "RO";
}

/**
 * Positions that belong to an event: the event airports themselves plus the
 * FIRs that cover them. A LROP event should list LRBB_CTR bookings too.
 */
export function eventPrefixes(icaos: string[]): string[] {
  const prefixes = new Set<string>();
  for (const raw of icaos) {
    const airport = getAirport(raw);
    prefixes.add(airport.icao);
    if (airport.fir) prefixes.add(airport.fir);
  }
  return [...prefixes];
}

export function matchesEventPosition(callsign: string, icaos: string[]) {
  const cs = callsign.trim().toUpperCase();
  return eventPrefixes(icaos).some((prefix) => cs.startsWith(prefix));
}

/** Filter for the central booking API: only Romanian + Chișinău positions. */
export function isTrackedCallsign(callsign: string) {
  const cs = callsign.trim().toUpperCase();
  return cs.startsWith("LR") || cs.startsWith("LUKK") || cs.startsWith("LUUU");
}
