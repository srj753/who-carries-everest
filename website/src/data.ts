// Every number on the site comes from site_data.json, which the analysis notebook writes.
import raw from "./data/site_data.json";

export interface SiteData {
  source: string;
  totals: { roster_entries: number; expeditions: number; everest_roster: number; first_year: number; last_year: number };
  q1: { first_year: number; share_since_1990: number; before_1990: number; since_1990: number; agency_1970s: number; agency_1990s: number; countries_1970s: number; countries_2010s: number };
  q2: { r_raw: number; r_detrended: number; per_summit_1980s: number; per_summit_2010s: number; busy_day_rate: number; quiet_day_rate: number };
  q3: {
    first_look_staff: number; first_look_members: number; fair_staff: number; fair_members: number;
    summit_staff: number; summit_members: number; height_staff: number; height_members: number;
    staff_2014: number; members_2014: number; avalanche_staff: number; avalanche_members: number; nepal_share: number;
  };
  boom: [number, number, number][];                 // year, members, staff
  agency_share: [number, number][];                 // decade, %
  countries: [number, number][];                    // decade, countries
  staff_per_member: [number, number][];             // 5-year period, ratio
  crowd: [number, number, number][];                // year, people, deaths per 100
  per_summit: [number, number][];                   // decade, deaths per 100 summits
  summit_day: [string, number, number][];           // crowd group, summiters, deaths per 100
  undercount: [number, number, number][];           // decade, listed, counted
  fair_rates: [number, number, number][];           // decade, members, staff (deaths per 100)
  deaths_by_year: [number, number, number][];       // year, member deaths, staff deaths
  death_heights: { Members: number[]; "Hired staff": number[] };
  year_stats: [number, number, number, number, number][];   // year, members, staff, summits, deaths
  crowd_detrended: [number, number, number][];              // year, people above trend, deaths per 100 above trend
  first_look_decade: [number, number, number][];            // decade, members, staff (members table only)
  peaks: [string, number, number, number, number, number, number][]; // name, height, people, summits, deaths, per 100 people, per 100 summits
  causes: [string, number, number][];               // cause, members %, staff %
  role_rates?: { mode: "first" | "full"; role: "Hired staff" | "Members"; deaths: number; trips: number; rate: number; source: string }[];
  elevation_n?: Record<"Members" | "Hired staff", { with_height: number; missing: number }>;
  crowd_meta?: { n: number; start: number; end: number; trend: string };
  peaks_meta?: { rule: string; start: number; end: number };
  avalanche_def?: string;
  everest_deaths?: number;
  everest_summits?: number;
}

export const D = raw as unknown as SiteData;

export const fmt = (n: number) => n.toLocaleString("en-US");
/** A signed number with a real minus sign. */
export const signed = (n: number) => n.toFixed(2).replace("-", "−");
export const row = <T extends unknown[]>(rows: T[], key: unknown) => rows.find((r) => r[0] === key)!;
