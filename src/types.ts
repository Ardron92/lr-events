export type Organiser = {
  region: string;
  division: string;
  subdivision: string | null;
  organised_by_vatsim: boolean;
};

export type VatsimEvent = {
  id: number;
  type: string;
  name: string;
  link: string;
  organisers: Organiser[];
  airports: { icao: string }[];
  routes: unknown[];
  start_time: string;
  end_time: string;
  short_description: string;
  description: string;
  banner: string | null;
};

export type Booking = {
  id: number;
  cid: number;
  type: string;
  callsign: string;
  /** UTC, `YYYY-MM-DD HH:mm:ss` */
  start: string;
  /** UTC, `YYYY-MM-DD HH:mm:ss` */
  end: string;
  division: string | null;
  subdivision: string | null;
};

export type MemberInfo = {
  rating: number;
  subdivision: string | null;
};

export type LiveController = {
  cid: number;
  name: string;
  callsign: string;
  frequency: string;
  facility: number;
  rating: number;
  logon_time: string;
};

export type Region = "RO" | "MD" | "MIX";

export type AirportInfo = {
  icao: string;
  name: string;
  city: string;
  country: string;
  countryCode: string;
  flag: string;
  fir: string;
  firName: string;
};

export type FeedEvent = VatsimEvent & {
  startsAt: Date;
  endsAt: Date;
  airportsInfo: AirportInfo[];
  region: Region;
  bookings: Booking[];
};

export type VatsimDataFeed = {
  general?: { update_timestamp?: string };
  controllers: LiveController[];
};
