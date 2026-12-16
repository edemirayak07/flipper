import { HOTELS } from "./seo.mjs";

export const OFFERS_PATH = encodeURI("/fırsatlar");
// 03.12.2026 winter discount workbook, Karşılaştırma and Genel Şartlar.
const SALE_START = "2026-12-04";
const SALE_END = "2027-01-07";
// 2027 summer: 2nd early-booking changes of 27.11.2026, sold 01.12.–31.12.2026.
const SUMMER_SALE_START = "2026-12-01";
const SUMMER_SALE_END = "2026-12-31";
// 2027 Middle East Nowruz discount (letter of 11.12.2026), sold 12.12.2026–07.01.2027. Shown as winter offers;
// Imperial is closed 08.01.–21.03.2027 and Be Grand until 07.01.2027.
const NOWRUZ_SALE_START = "2026-12-12";
const NOWRUZ_SALE_END = "2027-01-07";
const NOWRUZ_RATES = {
  middleEast: [
    ["delphin-be-grand-resort", "2027-03-17", "2027-04-03", 20],
    ["delphin-imperial", "2027-03-22", "2027-04-03", 20],
  ],
};
const turkeyDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Istanbul", dateStyle: "short" });

// Market groupings follow Flipper's booking markets ("Ülke Pazar.xlsx"); Israel has its own rates,
// the rest of the Middle East group is "Ortadoğu".
const markets = {
  uk: { countries: "GB IE", name: ["İngiltere", "UK", "Großbritannien"] },
  europe: { countries: "DE AT BE FR NL LU LI CH MC US IT ES PL CZ SK HU RO MD AL BA BG HR ME XK MK RS SI GR MT EE LV LT SE NO DK FI IS GL FO", name: ["Avrupa, Balkanlar ve Baltık", "Europe, Balkans and Baltics", "Europa, Balkan und Baltikum"] },
  cis: { countries: "AZ AM GE KZ KG BY UZ TJ TM RU UA MN", name: ["BDT", "CIS", "GUS"] },
  israel: { countries: "IL", name: ["İsrail", "Israel", "Israel"] },
  middleEast: { countries: "AF BH AE IR IQ QA KW LB EG OM PK SA SY JO YE LY PS", name: ["Ortadoğu", "Middle East", "Naher Osten"] },
  domestic: { countries: "TR CY", name: ["İç Pazar", "Domestic market", "Inlandsmarkt"] },
  // "Diğer Ülkeler" in the sales office country-market list (23.08.2025): sold at the Middle East rates.
  other: { countries: "AD AG AI AO AR AS AU AW BB BD BF BI BJ BM BN BO BR BS BT BW BZ CA CD CF CG CI CK CL CM CN CO CR CU CV CX DJ DM DO DZ EC EH ER ET FJ FK FM GA GD GF GH GI GM GN GP GQ GS GT GU GW GY HN HT ID IN JM JP KE KH KI KM KN KP KR KY LA LC LK LR LS MA MF MG MH ML MM MO MP MQ MR MS MU MV MW MX MY MZ NA NC NE NG NI NP NR NU NZ PA PE PF PG PH PR PW PY RE RW SB SC SD SG SH SL SM SN SO SR ST SV SZ TC TD TF TG TH TL TN TO TT TV TW TZ UG UM UY VA VC VE VG VI VN VU WF WS YT ZA ZM ZW", name: ["Diğer ülkeler", "Other countries", "Weitere Länder"], rates: "middleEast" },
};
// Current discount per market: [hotel, first night, last night, %], the "Yeni İndirim" column of
// 2026-27_Kis_ve_2027_Yaz_Indirim_Degisikligi.xlsx (Kış / Yaz - Karşılaştırma). Raised, lowered and
// unchanged periods are all listed; neighbouring periods with the same rate are merged.
// Summer: 2nd early booking for the foreign markets, discount for the domestic market.
const OFFER_RATES = {
  winter: {
    uk: [
      ["delphin-imperial", "2026-12-04", "2026-12-28", 45],
      ["delphin-imperial", "2026-12-29", "2027-01-01", 40],
      ["delphin-imperial", "2027-01-02", "2027-01-07", 45],
      ["delphin-imperial", "2027-03-22", "2027-03-31", 45],
      ["delphin-be-grand-resort", "2027-01-08", "2027-03-31", 45],
    ],
    europe: [
      ["delphin-imperial", "2026-12-04", "2026-12-28", 45],
      ["delphin-imperial", "2026-12-29", "2027-01-01", 40],
      ["delphin-imperial", "2027-01-02", "2027-01-07", 45],
      ["delphin-imperial", "2027-03-22", "2027-03-31", 45],
      ["delphin-be-grand-resort", "2027-01-08", "2027-03-31", 45],
    ],
    cis: [
      ["delphin-imperial", "2026-12-04", "2026-12-28", 50],
      ["delphin-imperial", "2026-12-29", "2027-01-01", 45],
      ["delphin-imperial", "2027-01-02", "2027-01-07", 50],
      ["delphin-imperial", "2027-03-22", "2027-03-31", 50],
      ["delphin-be-grand-resort", "2027-01-08", "2027-03-31", 50],
    ],
    israel: [
      ["delphin-imperial", "2026-12-04", "2026-12-28", 48],
      ["delphin-imperial", "2026-12-29", "2027-01-01", 43],
      ["delphin-imperial", "2027-01-02", "2027-01-07", 48],
      ["delphin-be-grand-resort", "2027-01-08", "2027-03-16", 48],
    ],
    middleEast: [
      ["delphin-imperial", "2026-12-04", "2026-12-28", 48],
      ["delphin-imperial", "2026-12-29", "2027-01-01", 43],
      ["delphin-imperial", "2027-01-02", "2027-01-07", 48],
      ["delphin-be-grand-resort", "2027-01-08", "2027-03-16", 48],
    ],
    domestic: [
      ["delphin-imperial", "2026-12-04", "2026-12-28", 46],
      ["delphin-imperial", "2026-12-29", "2027-01-01", 42],
      ["delphin-imperial", "2027-01-02", "2027-01-07", 46],
      ["delphin-be-grand-resort", "2027-01-08", "2027-03-16", 46],
    ],
  },
  summer: {
    uk: [
      ["delphin-imperial", "2027-04-01", "2027-05-12", 30],
      ["delphin-imperial", "2027-05-13", "2027-05-20", 24],
      ["delphin-imperial", "2027-05-21", "2027-05-27", 30],
      ["delphin-imperial", "2027-05-28", "2027-06-03", 24],
      ["delphin-imperial", "2027-06-04", "2027-08-11", 30],
      ["delphin-imperial", "2027-08-12", "2027-08-26", 35],
      ["delphin-imperial", "2027-08-27", "2027-09-13", 30],
      ["delphin-imperial", "2027-09-14", "2027-09-22", 16],
      ["delphin-imperial", "2027-09-23", "2027-09-24", 24],
      ["delphin-imperial", "2027-09-25", "2027-10-03", 30],
      ["delphin-imperial", "2027-10-04", "2027-10-23", 35],
      ["delphin-imperial", "2027-10-24", "2027-10-31", 30],
      ["delphin-be-grand-resort", "2027-04-01", "2027-04-29", 30],
      ["delphin-be-grand-resort", "2027-04-30", "2027-05-05", 24],
      ["delphin-be-grand-resort", "2027-05-06", "2027-05-13", 30],
      ["delphin-be-grand-resort", "2027-05-14", "2027-05-20", 24],
      ["delphin-be-grand-resort", "2027-05-21", "2027-08-17", 30],
      ["delphin-be-grand-resort", "2027-08-18", "2027-08-30", 35],
      ["delphin-be-grand-resort", "2027-08-31", "2027-09-13", 30],
      ["delphin-be-grand-resort", "2027-09-14", "2027-09-22", 16],
      ["delphin-be-grand-resort", "2027-09-23", "2027-09-28", 30],
      ["delphin-be-grand-resort", "2027-09-29", "2027-10-22", 35],
      ["delphin-be-grand-resort", "2027-10-23", "2027-10-31", 30],
      ["delphin-palace", "2027-04-01", "2027-05-02", 30],
      ["delphin-palace", "2027-05-03", "2027-06-05", 24],
      ["delphin-palace", "2027-06-06", "2027-08-15", 30],
      ["delphin-palace", "2027-08-16", "2027-08-28", 35],
      ["delphin-palace", "2027-08-29", "2027-09-13", 30],
      ["delphin-palace", "2027-09-14", "2027-09-22", 11],
      ["delphin-palace", "2027-09-23", "2027-10-01", 24],
      ["delphin-palace", "2027-10-02", "2027-10-31", 30],
      ["delphin-diva", "2027-04-01", "2027-04-13", 30],
      ["delphin-diva", "2027-04-14", "2027-05-14", 24],
      ["delphin-diva", "2027-05-15", "2027-05-20", 14],
      ["delphin-diva", "2027-05-21", "2027-06-06", 24],
      ["delphin-diva", "2027-06-07", "2027-07-19", 30],
      ["delphin-diva", "2027-07-20", "2027-08-30", 35],
      ["delphin-diva", "2027-08-31", "2027-09-13", 30],
      ["delphin-diva", "2027-09-14", "2027-09-22", 10],
      ["delphin-diva", "2027-09-23", "2027-10-10", 24],
      ["delphin-diva", "2027-10-11", "2027-10-31", 30],
      ["botanik-platinum", "2027-04-16", "2027-05-14", 30],
      ["botanik-platinum", "2027-05-15", "2027-05-19", 24],
      ["botanik-platinum", "2027-05-20", "2027-06-17", 30],
      ["botanik-platinum", "2027-06-18", "2027-07-02", 24],
      ["botanik-platinum", "2027-07-03", "2027-08-31", 30],
      ["botanik-platinum", "2027-09-01", "2027-09-07", 24],
      ["botanik-platinum", "2027-09-08", "2027-09-13", 30],
      ["botanik-platinum", "2027-09-14", "2027-09-22", 18],
      ["botanik-platinum", "2027-09-23", "2027-09-25", 24],
      ["botanik-platinum", "2027-09-26", "2027-10-31", 30],
      ["botanik-hotel-resort", "2027-05-01", "2027-09-13", 30],
      ["botanik-hotel-resort", "2027-09-14", "2027-09-22", 18],
      ["botanik-hotel-resort", "2027-09-23", "2027-10-31", 30],
    ],
    europe: [
      ["delphin-imperial", "2027-04-01", "2027-05-12", 30],
      ["delphin-imperial", "2027-05-13", "2027-05-20", 25],
      ["delphin-imperial", "2027-05-21", "2027-05-27", 30],
      ["delphin-imperial", "2027-05-28", "2027-06-03", 25],
      ["delphin-imperial", "2027-06-04", "2027-08-11", 30],
      ["delphin-imperial", "2027-08-12", "2027-08-26", 35],
      ["delphin-imperial", "2027-08-27", "2027-09-13", 30],
      ["delphin-imperial", "2027-09-14", "2027-09-22", 17],
      ["delphin-imperial", "2027-09-23", "2027-09-24", 25],
      ["delphin-imperial", "2027-09-25", "2027-10-03", 30],
      ["delphin-imperial", "2027-10-04", "2027-10-23", 35],
      ["delphin-imperial", "2027-10-24", "2027-10-31", 30],
      ["delphin-be-grand-resort", "2027-04-01", "2027-04-29", 30],
      ["delphin-be-grand-resort", "2027-04-30", "2027-05-05", 25],
      ["delphin-be-grand-resort", "2027-05-06", "2027-05-13", 30],
      ["delphin-be-grand-resort", "2027-05-14", "2027-05-20", 25],
      ["delphin-be-grand-resort", "2027-05-21", "2027-08-17", 30],
      ["delphin-be-grand-resort", "2027-08-18", "2027-08-30", 35],
      ["delphin-be-grand-resort", "2027-08-31", "2027-09-13", 30],
      ["delphin-be-grand-resort", "2027-09-14", "2027-09-22", 17],
      ["delphin-be-grand-resort", "2027-09-23", "2027-09-28", 30],
      ["delphin-be-grand-resort", "2027-09-29", "2027-10-22", 35],
      ["delphin-be-grand-resort", "2027-10-23", "2027-10-31", 30],
      ["delphin-palace", "2027-04-01", "2027-05-02", 30],
      ["delphin-palace", "2027-05-03", "2027-06-05", 25],
      ["delphin-palace", "2027-06-06", "2027-08-15", 30],
      ["delphin-palace", "2027-08-16", "2027-08-28", 35],
      ["delphin-palace", "2027-08-29", "2027-09-13", 30],
      ["delphin-palace", "2027-09-14", "2027-09-22", 12],
      ["delphin-palace", "2027-09-23", "2027-10-01", 25],
      ["delphin-palace", "2027-10-02", "2027-10-31", 30],
      ["delphin-diva", "2027-04-01", "2027-04-13", 30],
      ["delphin-diva", "2027-04-14", "2027-05-14", 25],
      ["delphin-diva", "2027-05-15", "2027-05-20", 15],
      ["delphin-diva", "2027-05-21", "2027-06-06", 25],
      ["delphin-diva", "2027-06-07", "2027-07-19", 30],
      ["delphin-diva", "2027-07-20", "2027-08-30", 35],
      ["delphin-diva", "2027-08-31", "2027-09-13", 30],
      ["delphin-diva", "2027-09-14", "2027-09-22", 11],
      ["delphin-diva", "2027-09-23", "2027-10-10", 25],
      ["delphin-diva", "2027-10-11", "2027-10-31", 30],
      ["botanik-platinum", "2027-04-16", "2027-05-14", 30],
      ["botanik-platinum", "2027-05-15", "2027-05-19", 25],
      ["botanik-platinum", "2027-05-20", "2027-06-17", 30],
      ["botanik-platinum", "2027-06-18", "2027-07-02", 25],
      ["botanik-platinum", "2027-07-03", "2027-08-31", 30],
      ["botanik-platinum", "2027-09-01", "2027-09-07", 25],
      ["botanik-platinum", "2027-09-08", "2027-09-13", 30],
      ["botanik-platinum", "2027-09-14", "2027-09-22", 19],
      ["botanik-platinum", "2027-09-23", "2027-09-25", 25],
      ["botanik-platinum", "2027-09-26", "2027-10-31", 30],
      ["botanik-hotel-resort", "2027-05-01", "2027-09-13", 30],
      ["botanik-hotel-resort", "2027-09-14", "2027-09-22", 19],
      ["botanik-hotel-resort", "2027-09-23", "2027-10-31", 30],
    ],
    cis: [
      ["delphin-imperial", "2027-04-01", "2027-05-12", 33],
      ["delphin-imperial", "2027-05-13", "2027-05-20", 28],
      ["delphin-imperial", "2027-05-21", "2027-05-27", 33],
      ["delphin-imperial", "2027-05-28", "2027-06-03", 28],
      ["delphin-imperial", "2027-06-04", "2027-08-11", 33],
      ["delphin-imperial", "2027-08-12", "2027-08-26", 38],
      ["delphin-imperial", "2027-08-27", "2027-09-13", 33],
      ["delphin-imperial", "2027-09-14", "2027-09-22", 21],
      ["delphin-imperial", "2027-09-23", "2027-09-24", 28],
      ["delphin-imperial", "2027-09-25", "2027-10-03", 33],
      ["delphin-imperial", "2027-10-04", "2027-10-23", 38],
      ["delphin-imperial", "2027-10-24", "2027-10-31", 33],
      ["delphin-be-grand-resort", "2027-04-01", "2027-04-29", 33],
      ["delphin-be-grand-resort", "2027-04-30", "2027-05-05", 28],
      ["delphin-be-grand-resort", "2027-05-06", "2027-05-13", 33],
      ["delphin-be-grand-resort", "2027-05-14", "2027-05-20", 28],
      ["delphin-be-grand-resort", "2027-05-21", "2027-08-17", 33],
      ["delphin-be-grand-resort", "2027-08-18", "2027-08-30", 38],
      ["delphin-be-grand-resort", "2027-08-31", "2027-09-13", 33],
      ["delphin-be-grand-resort", "2027-09-14", "2027-09-22", 21],
      ["delphin-be-grand-resort", "2027-09-23", "2027-09-28", 33],
      ["delphin-be-grand-resort", "2027-09-29", "2027-10-22", 38],
      ["delphin-be-grand-resort", "2027-10-23", "2027-10-31", 33],
      ["delphin-palace", "2027-04-01", "2027-05-02", 34],
      ["delphin-palace", "2027-05-03", "2027-06-05", 29],
      ["delphin-palace", "2027-06-06", "2027-08-15", 34],
      ["delphin-palace", "2027-08-16", "2027-08-28", 38],
      ["delphin-palace", "2027-08-29", "2027-09-13", 34],
      ["delphin-palace", "2027-09-14", "2027-09-22", 16],
      ["delphin-palace", "2027-09-23", "2027-10-01", 29],
      ["delphin-palace", "2027-10-02", "2027-10-31", 34],
      ["delphin-diva", "2027-04-01", "2027-04-13", 34],
      ["delphin-diva", "2027-04-14", "2027-05-14", 29],
      ["delphin-diva", "2027-05-15", "2027-05-20", 20],
      ["delphin-diva", "2027-05-21", "2027-06-06", 29],
      ["delphin-diva", "2027-06-07", "2027-07-19", 34],
      ["delphin-diva", "2027-07-20", "2027-08-30", 38],
      ["delphin-diva", "2027-08-31", "2027-09-13", 34],
      ["delphin-diva", "2027-09-14", "2027-09-22", 15],
      ["delphin-diva", "2027-09-23", "2027-10-10", 29],
      ["delphin-diva", "2027-10-11", "2027-10-31", 34],
      ["botanik-platinum", "2027-04-16", "2027-05-14", 33],
      ["botanik-platinum", "2027-05-15", "2027-05-19", 28],
      ["botanik-platinum", "2027-05-20", "2027-06-17", 33],
      ["botanik-platinum", "2027-06-18", "2027-07-02", 28],
      ["botanik-platinum", "2027-07-03", "2027-08-31", 33],
      ["botanik-platinum", "2027-09-01", "2027-09-07", 28],
      ["botanik-platinum", "2027-09-08", "2027-09-13", 33],
      ["botanik-platinum", "2027-09-14", "2027-09-22", 22],
      ["botanik-platinum", "2027-09-23", "2027-09-25", 28],
      ["botanik-platinum", "2027-09-26", "2027-10-31", 33],
      ["botanik-hotel-resort", "2027-05-01", "2027-09-13", 33],
      ["botanik-hotel-resort", "2027-09-14", "2027-09-22", 22],
      ["botanik-hotel-resort", "2027-09-23", "2027-10-31", 33],
    ],
    israel: [
      ["delphin-imperial", "2027-04-04", "2027-05-12", 30],
      ["delphin-imperial", "2027-05-13", "2027-05-20", 25],
      ["delphin-imperial", "2027-05-21", "2027-05-27", 30],
      ["delphin-imperial", "2027-05-28", "2027-06-03", 25],
      ["delphin-imperial", "2027-06-04", "2027-08-11", 30],
      ["delphin-imperial", "2027-08-12", "2027-08-26", 35],
      ["delphin-imperial", "2027-08-27", "2027-09-13", 30],
      ["delphin-imperial", "2027-09-14", "2027-09-22", 18],
      ["delphin-imperial", "2027-09-23", "2027-09-24", 25],
      ["delphin-imperial", "2027-09-25", "2027-10-03", 30],
      ["delphin-imperial", "2027-10-04", "2027-10-23", 35],
      ["delphin-imperial", "2027-10-24", "2027-10-31", 30],
      ["delphin-be-grand-resort", "2027-04-04", "2027-04-29", 30],
      ["delphin-be-grand-resort", "2027-04-30", "2027-05-05", 25],
      ["delphin-be-grand-resort", "2027-05-06", "2027-05-13", 30],
      ["delphin-be-grand-resort", "2027-05-14", "2027-05-20", 25],
      ["delphin-be-grand-resort", "2027-05-21", "2027-08-17", 30],
      ["delphin-be-grand-resort", "2027-08-18", "2027-08-30", 35],
      ["delphin-be-grand-resort", "2027-08-31", "2027-09-13", 30],
      ["delphin-be-grand-resort", "2027-09-14", "2027-09-22", 18],
      ["delphin-be-grand-resort", "2027-09-23", "2027-09-28", 30],
      ["delphin-be-grand-resort", "2027-09-29", "2027-10-22", 35],
      ["delphin-be-grand-resort", "2027-10-23", "2027-10-31", 30],
      ["delphin-palace", "2027-04-01", "2027-05-02", 31],
      ["delphin-palace", "2027-05-03", "2027-06-05", 26],
      ["delphin-palace", "2027-06-06", "2027-08-15", 31],
      ["delphin-palace", "2027-08-16", "2027-08-28", 36],
      ["delphin-palace", "2027-08-29", "2027-09-13", 31],
      ["delphin-palace", "2027-09-14", "2027-09-22", 14],
      ["delphin-palace", "2027-09-23", "2027-10-01", 26],
      ["delphin-palace", "2027-10-02", "2027-10-31", 31],
      ["delphin-diva", "2027-04-01", "2027-04-13", 31],
      ["delphin-diva", "2027-04-14", "2027-05-14", 26],
      ["delphin-diva", "2027-05-15", "2027-05-20", 17],
      ["delphin-diva", "2027-05-21", "2027-06-06", 26],
      ["delphin-diva", "2027-06-07", "2027-07-19", 31],
      ["delphin-diva", "2027-07-20", "2027-08-30", 36],
      ["delphin-diva", "2027-08-31", "2027-09-13", 31],
      ["delphin-diva", "2027-09-14", "2027-09-22", 13],
      ["delphin-diva", "2027-09-23", "2027-10-10", 26],
      ["delphin-diva", "2027-10-11", "2027-10-31", 31],
      ["botanik-platinum", "2027-04-16", "2027-05-14", 31],
      ["botanik-platinum", "2027-05-15", "2027-05-19", 25],
      ["botanik-platinum", "2027-05-20", "2027-06-17", 31],
      ["botanik-platinum", "2027-06-18", "2027-07-02", 25],
      ["botanik-platinum", "2027-07-03", "2027-08-31", 31],
      ["botanik-platinum", "2027-09-01", "2027-09-07", 25],
      ["botanik-platinum", "2027-09-08", "2027-09-13", 31],
      ["botanik-platinum", "2027-09-14", "2027-09-22", 20],
      ["botanik-platinum", "2027-09-23", "2027-09-25", 25],
      ["botanik-platinum", "2027-09-26", "2027-10-31", 31],
      ["botanik-hotel-resort", "2027-05-01", "2027-09-13", 30],
      ["botanik-hotel-resort", "2027-09-14", "2027-09-22", 19],
      ["botanik-hotel-resort", "2027-09-23", "2027-10-31", 30],
    ],
    middleEast: [
      ["delphin-imperial", "2027-04-04", "2027-05-12", 30],
      ["delphin-imperial", "2027-05-13", "2027-05-20", 25],
      ["delphin-imperial", "2027-05-21", "2027-05-27", 30],
      ["delphin-imperial", "2027-05-28", "2027-06-03", 25],
      ["delphin-imperial", "2027-06-04", "2027-08-11", 30],
      ["delphin-imperial", "2027-08-12", "2027-08-26", 35],
      ["delphin-imperial", "2027-08-27", "2027-09-13", 30],
      ["delphin-imperial", "2027-09-14", "2027-09-22", 18],
      ["delphin-imperial", "2027-09-23", "2027-09-24", 25],
      ["delphin-imperial", "2027-09-25", "2027-10-03", 30],
      ["delphin-imperial", "2027-10-04", "2027-10-23", 35],
      ["delphin-imperial", "2027-10-24", "2027-10-31", 30],
      ["delphin-be-grand-resort", "2027-04-04", "2027-04-29", 30],
      ["delphin-be-grand-resort", "2027-04-30", "2027-05-05", 25],
      ["delphin-be-grand-resort", "2027-05-06", "2027-05-13", 30],
      ["delphin-be-grand-resort", "2027-05-14", "2027-05-20", 25],
      ["delphin-be-grand-resort", "2027-05-21", "2027-08-17", 30],
      ["delphin-be-grand-resort", "2027-08-18", "2027-08-30", 35],
      ["delphin-be-grand-resort", "2027-08-31", "2027-09-13", 30],
      ["delphin-be-grand-resort", "2027-09-14", "2027-09-22", 18],
      ["delphin-be-grand-resort", "2027-09-23", "2027-09-28", 30],
      ["delphin-be-grand-resort", "2027-09-29", "2027-10-22", 35],
      ["delphin-be-grand-resort", "2027-10-23", "2027-10-31", 30],
      ["delphin-palace", "2027-04-01", "2027-05-02", 31],
      ["delphin-palace", "2027-05-03", "2027-06-05", 26],
      ["delphin-palace", "2027-06-06", "2027-08-15", 31],
      ["delphin-palace", "2027-08-16", "2027-08-28", 36],
      ["delphin-palace", "2027-08-29", "2027-09-13", 31],
      ["delphin-palace", "2027-09-14", "2027-09-22", 14],
      ["delphin-palace", "2027-09-23", "2027-10-01", 26],
      ["delphin-palace", "2027-10-02", "2027-10-31", 31],
      ["delphin-diva", "2027-04-01", "2027-04-13", 31],
      ["delphin-diva", "2027-04-14", "2027-05-14", 26],
      ["delphin-diva", "2027-05-15", "2027-05-20", 17],
      ["delphin-diva", "2027-05-21", "2027-06-06", 26],
      ["delphin-diva", "2027-06-07", "2027-07-19", 31],
      ["delphin-diva", "2027-07-20", "2027-08-30", 36],
      ["delphin-diva", "2027-08-31", "2027-09-13", 31],
      ["delphin-diva", "2027-09-14", "2027-09-22", 13],
      ["delphin-diva", "2027-09-23", "2027-10-10", 26],
      ["delphin-diva", "2027-10-11", "2027-10-31", 31],
      ["botanik-platinum", "2027-04-16", "2027-05-14", 31],
      ["botanik-platinum", "2027-05-15", "2027-05-19", 25],
      ["botanik-platinum", "2027-05-20", "2027-06-17", 31],
      ["botanik-platinum", "2027-06-18", "2027-07-02", 25],
      ["botanik-platinum", "2027-07-03", "2027-08-31", 31],
      ["botanik-platinum", "2027-09-01", "2027-09-07", 25],
      ["botanik-platinum", "2027-09-08", "2027-09-13", 31],
      ["botanik-platinum", "2027-09-14", "2027-09-22", 20],
      ["botanik-platinum", "2027-09-23", "2027-09-25", 25],
      ["botanik-platinum", "2027-09-26", "2027-10-31", 31],
      ["botanik-hotel-resort", "2027-05-01", "2027-09-13", 30],
      ["botanik-hotel-resort", "2027-09-14", "2027-09-22", 19],
      ["botanik-hotel-resort", "2027-09-23", "2027-10-31", 30],
    ],
    domestic: [
      ["delphin-imperial", "2027-04-01", "2027-05-12", 37],
      ["delphin-imperial", "2027-05-13", "2027-05-20", 32],
      ["delphin-imperial", "2027-05-21", "2027-05-27", 37],
      ["delphin-imperial", "2027-05-28", "2027-06-03", 32],
      ["delphin-imperial", "2027-06-04", "2027-08-11", 37],
      ["delphin-imperial", "2027-08-12", "2027-08-26", 41],
      ["delphin-imperial", "2027-08-27", "2027-09-13", 37],
      ["delphin-imperial", "2027-09-14", "2027-09-22", 25],
      ["delphin-imperial", "2027-09-23", "2027-09-24", 32],
      ["delphin-imperial", "2027-09-25", "2027-10-03", 37],
      ["delphin-imperial", "2027-10-04", "2027-10-23", 41],
      ["delphin-imperial", "2027-10-24", "2027-10-31", 37],
      ["delphin-be-grand-resort", "2027-04-01", "2027-04-29", 37],
      ["delphin-be-grand-resort", "2027-04-30", "2027-05-05", 32],
      ["delphin-be-grand-resort", "2027-05-06", "2027-05-13", 37],
      ["delphin-be-grand-resort", "2027-05-14", "2027-05-20", 32],
      ["delphin-be-grand-resort", "2027-05-21", "2027-08-17", 37],
      ["delphin-be-grand-resort", "2027-08-18", "2027-08-30", 41],
      ["delphin-be-grand-resort", "2027-08-31", "2027-09-13", 37],
      ["delphin-be-grand-resort", "2027-09-14", "2027-09-22", 25],
      ["delphin-be-grand-resort", "2027-09-23", "2027-09-28", 37],
      ["delphin-be-grand-resort", "2027-09-29", "2027-10-22", 41],
      ["delphin-be-grand-resort", "2027-10-23", "2027-10-31", 37],
      ["delphin-palace", "2027-04-01", "2027-05-02", 37],
      ["delphin-palace", "2027-05-03", "2027-06-05", 32],
      ["delphin-palace", "2027-06-06", "2027-08-15", 37],
      ["delphin-palace", "2027-08-16", "2027-08-28", 41],
      ["delphin-palace", "2027-08-29", "2027-09-13", 37],
      ["delphin-palace", "2027-09-14", "2027-09-22", 21],
      ["delphin-palace", "2027-09-23", "2027-10-01", 32],
      ["delphin-palace", "2027-10-02", "2027-10-31", 37],
      ["delphin-diva", "2027-04-01", "2027-04-13", 37],
      ["delphin-diva", "2027-04-14", "2027-05-14", 32],
      ["delphin-diva", "2027-05-15", "2027-05-20", 23],
      ["delphin-diva", "2027-05-21", "2027-06-06", 32],
      ["delphin-diva", "2027-06-07", "2027-07-19", 37],
      ["delphin-diva", "2027-07-20", "2027-08-30", 41],
      ["delphin-diva", "2027-08-31", "2027-09-13", 37],
      ["delphin-diva", "2027-09-14", "2027-09-22", 20],
      ["delphin-diva", "2027-09-23", "2027-10-10", 32],
      ["delphin-diva", "2027-10-11", "2027-10-31", 37],
      ["botanik-platinum", "2027-04-16", "2027-05-14", 36],
      ["botanik-platinum", "2027-05-15", "2027-05-19", 32],
      ["botanik-platinum", "2027-05-20", "2027-06-17", 36],
      ["botanik-platinum", "2027-06-18", "2027-07-02", 32],
      ["botanik-platinum", "2027-07-03", "2027-08-31", 36],
      ["botanik-platinum", "2027-09-01", "2027-09-07", 32],
      ["botanik-platinum", "2027-09-08", "2027-09-13", 36],
      ["botanik-platinum", "2027-09-14", "2027-09-22", 27],
      ["botanik-platinum", "2027-09-23", "2027-09-25", 32],
      ["botanik-platinum", "2027-09-26", "2027-10-31", 36],
      ["botanik-hotel-resort", "2027-05-01", "2027-09-13", 36],
      ["botanik-hotel-resort", "2027-09-14", "2027-09-22", 26],
      ["botanik-hotel-resort", "2027-09-23", "2027-10-31", 36],
    ],
  },
};
const marketByCountry = new Map(Object.entries(markets).flatMap(([key, market]) =>
  market.countries.split(" ").map((country) => [country, { ...market, key }])));

const images = {
  "delphin-imperial": "https://www.delphinhotel.com/uploads/e2/e2f5382a0373e3ea86e42eae3be5173b3246dd30f8f58f9252dde669bae320a0/1823-1920.jpg",
  "delphin-be-grand-resort": "https://www.delphinhotel.com/uploads/3e/3e83c1c40a4b3a072b571b5d6fc8a6c35b70884502f3f8dbec53c8ad18edd387/1829-1920.jpg",
  "delphin-palace": "https://www.delphinhotel.com/uploads/31/314e43afcdda917c519ad12e4d8f6378fa5c8450a7d829d8eb8ee33d6ad2a3ed/1818-1920.jpg",
  "delphin-diva": "https://www.delphinhotel.com/uploads/bd/bd66187d903075a9d333103a35a799b0c9e1dcbba5e5c9fd143da919075b0ada/1828-1440.jpg",
  "botanik-platinum": "https://www.delphinhotel.com/uploads/f1/f1b3da421558b4f3a690fc1f63746cc69bf2ff21ab23d4e846ac3ce90e03f878/1843-1920.jpg",
  "botanik-hotel-resort": "https://www.delphinhotel.com/uploads/41/411e9f230c84e80856d4f429c8aa046d34fae011768b210b1b4ca8e5b7144a83/1844-1920.jpg",
};

export function offersForCountry(country, now = new Date()) {
  const today = turkeyDate.format(now);
  const market = marketByCountry.get(country);
  if (!market) return [];
  const rows = [];
  if (today >= SALE_START && today <= SALE_END) rows.push(...(OFFER_RATES.winter[market.rates || market.key] || []));
  if (today >= NOWRUZ_SALE_START && today <= NOWRUZ_SALE_END) rows.push(...(NOWRUZ_RATES[market.rates || market.key] || []));
  if (today >= SUMMER_SALE_START && today <= SUMMER_SALE_END) {
    rows.push(...(OFFER_RATES.summer[market.rates || market.key] || []).map((row) => [...row, "summer"]));
  }
  return rows.filter(([, , end]) => end >= today).map(([slug, start, end, discount, season]) => ({
    id: `${slug}-${start}`, hotel: HOTELS.find((hotel) => hotel.slug === slug).name,
    slug, start, end, discount, ...(season && { season }),
  }));
}

export function offerChatText(offer, lang) {
  const summer = offer.season === "summer";
  if (lang === "tr") {
    return `${offer.hotel} için seçtiğim ${summer ? "yaz" : "kış"} fırsatında oda müsaitliğini ve fiyatı öğrenmek istiyorum. Kampanyanın konaklama aralığı ${offer.start} – ${offer.end} (son gece dahil). Bu aralık kampanyanın geçerlilik dönemi, benim giriş ve çıkış tarihlerim henüz belli değil. Lütfen giriş ve çıkış tarihlerimi, yetişkin ve çocuk sayısını, çocuk varsa her çocuğun yaşını sor. Ardından rezervasyon sisteminden oda müsaitliğini ve geçerli fiyatı kontrol et. Sistemin verdiği fiyata ayrıca indirim uygulama.`;
  }
  return `I would like to check room availability and prices for the selected ${summer ? "summer" : "winter"} offer at ${offer.hotel}, for stay nights ${offer.start} through ${offer.end} inclusive. I have not chosen exact dates or provided guest counts yet. Please ask for my check-in and check-out dates, number of adults, number of children and each child's age if applicable, then follow the standard booking flow to check live availability and the actual price. Reply in my chat language. Use the booking system's quoted price and do not apply any additional discount manually.`;
}

const copy = {
  tr: {
    title: "Kış fırsatları", nav: "Fırsatlar", season: "Kış 2026–27", back: "Sohbete dön", sale: "Rezervasyon dönemi",
    intro: "Konaklama dönemini seçin, Flipper tarihlerinize uygun odaları bulsun.",
    action: "Müsaitliği sor", hotels: "Oteller", seasons: "Sezonlar",
    discount: "indirim",
    empty: "Ülkeniz için şu anda yayında olan bir kış fırsatı bulunmuyor.",
    terms: "Kampanya koşulları",
    conditions: "Fırsatlar belirtilen rezervasyon döneminde yapılan satışlar için geçerlidir. 31 Ocak 2027’ye kadar 2 gün release uygulanır. Kampanya başka indirimlerle birleştirilemez. Satışa kapalı tarihler ve çocuk indirimleri için kontrat koşulları geçerlidir. Fiyat ve oda müsaitliği seçtiğiniz tarihlere ve misafir sayısına göre sohbette kontrol edilir.",
  },
  en: {
    title: "Winter offers", nav: "Offers", season: "Winter 2026–27", back: "Back to chat", sale: "Booking window",
    intro: "Choose a stay period and let Flipper find rooms for your dates.",
    action: "Check availability", hotels: "Hotels", seasons: "Seasons",
    discount: "off",
    empty: "There are currently no active winter offers for your country.",
    terms: "Offer terms",
    conditions: "Offers apply to sales made during the booking window shown. A two-day release applies through 31 January 2027. This offer cannot be combined with other discounts. Stop-sale dates apply, and child discounts follow contract terms. Flipper checks prices and room availability for the dates and guests you provide.",
  },
  de: {
    title: "Winterangebote", nav: "Angebote", season: "Winter 2026–27", back: "Zurück zum Chat", sale: "Buchungszeitraum",
    intro: "Wählen Sie einen Aufenthaltszeitraum, Flipper findet passende Zimmer für Ihre Reisedaten.",
    action: "Verfügbarkeit prüfen", hotels: "Hotels", seasons: "Saisons",
    discount: "Rabatt",
    empty: "Für Ihr Land gibt es derzeit keine aktiven Winterangebote.",
    terms: "Angebotsbedingungen",
    conditions: "Die Angebote gelten für Buchungen im angegebenen Buchungszeitraum. Bis zum 31. Januar 2027 gilt ein Release von zwei Tagen. Das Angebot ist nicht mit anderen Rabatten kombinierbar. Es gelten Stop-Sale-Daten, Kinderermäßigungen richten sich nach den Vertragsbedingungen. Flipper prüft Preise und Zimmerverfügbarkeit für Ihre Reisedaten und Personenzahl.",
  },
};
// A market with both winter and summer offers (domestic) gets a combined title and a season tag per row.
const mixedCopy = {
  tr: { title: "Kış ve yaz fırsatları", season: "Kış 2026–27 · Yaz 2027", summerTag: "Yaz", winterTag: "Kış" },
  en: { title: "Winter and summer offers", season: "Winter 2026–27 · Summer 2027", summerTag: "Summer", winterTag: "Winter" },
  de: { title: "Winter- und Sommerangebote", season: "Winter 2026–27 · Sommer 2027", summerTag: "Sommer", winterTag: "Winter" },
};
// Extra terms shown when summer offers are on the page.
const summerTerms = {
  tr: "Yaz 2027 fırsatları 1–31 Aralık 2026 arasında yapılan satışlarda geçerlidir. Yeni açılan odalar yalnızca bu oranlarla satılır; ödeme kontrattaki erken rezervasyon koşullarına göre yapılır.",
  en: "Summer 2027 offers apply to sales made between 1 and 31 December 2026. Newly released rooms are sold at these rates only, and payment follows the early-booking terms of the contract.",
  de: "Die Sommerangebote 2027 gelten für Buchungen vom 1. bis 31. Dezember 2026. Neu freigegebene Zimmer werden nur zu diesen Raten verkauft, die Zahlung erfolgt nach den Frühbucherbedingungen des Vertrags.",
};
// The summer naming when every offer on the page is a summer offer: title, season line and empty-state text.
const summerCopy = {
  tr: { title: "Yaz fırsatları", season: "Sezon 2026–27", empty: "Ülkeniz için şu anda yayında olan bir fırsat bulunmuyor." },
  en: { title: "Summer offers", season: "Season 2026–27", empty: "There are currently no active offers for your country." },
  de: { title: "Sommerangebote", season: "Saison 2026–27", empty: "Für Ihr Land gibt es derzeit keine aktiven Angebote." },
};

// Everything on the offers page, for exports (Flipper's knowledge-base workbook).
export const OFFER_DATA = {
  markets, rates: OFFER_RATES,
  sale: { winter: [SALE_START, SALE_END], summer: [SUMMER_SALE_START, SUMMER_SALE_END], nowruz: [NOWRUZ_SALE_START, NOWRUZ_SALE_END] },
  nowruz: NOWRUZ_RATES,
  terms: { winter: copy.tr.conditions, summer: summerTerms.tr },
};

const hotelLocation = (slug) => { const hotel = HOTELS.find((item) => item.slug === slug); return `${hotel.area}, ${hotel.city}`; };

export function renderOffers(country, chatLang, styles) {
  const lang = copy[chatLang] ? chatLang : "en";
  const offers = offersForCountry(country);
  const hasSummer = offers.some((offer) => offer.season === "summer");
  const hasWinter = offers.some((offer) => !offer.season);
  const mixed = hasSummer && hasWinter;
  const t = mixed ? { ...copy[lang], ...mixedCopy[lang] }
    : hasSummer && !hasWinter ? { ...copy[lang], ...summerCopy[lang] } : copy[lang];
  const date = new Intl.DateTimeFormat({ tr: "tr-TR", de: "de-DE" }[lang] || "en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const period = (start, end) => date.formatRange(new Date(start), new Date(end));
  const both = hasSummer && hasWinter;
  const windows = [hasWinter && [both ? mixedCopy[lang].winterTag : "", SALE_START, SALE_END], hasSummer && [both ? mixedCopy[lang].summerTag : "", SUMMER_SALE_START, SUMMER_SALE_END]]
    .filter(Boolean).map(([tag, start, end]) => `${tag ? `${tag}: ` : ""}${period(start, end)}`).join(" · ");
  const conditions = hasSummer ? `${hasWinter ? `${t.conditions} ` : ""}${summerTerms[lang]}` : t.conditions;
  const rate = new Intl.NumberFormat(lang, { style: "percent" });
  const chat = `/?lang=${encodeURIComponent(chatLang)}`;
  const offerRow = (offer) => `
    <li class="offer" data-season="${seasonOf(offer)}">
      <div class="stay">
        ${mixed ? `<span class="change">${offer.season === "summer" ? t.summerTag : t.winterTag}</span>` : ""}
        <p class="stay-period">${period(offer.start, offer.end)}</p>
      </div>
      <p class="discount"><strong>${rate.format(offer.discount / 100)}</strong> ${t.discount}</p>
      <a class="action" href="${chat}&amp;offer=${offer.id}" aria-label="${t.action} · ${offer.hotel} · ${period(offer.start, offer.end)}">${t.action} <span aria-hidden="true">→</span></a>
    </li>`;
  const seasonOf = (offer) => offer.season || "winter";
  const hotels = Object.entries(Object.groupBy(offers, (offer) => offer.slug));
  const seasons = [...new Set(offers.map(seasonOf))];
  const seasonLabel = { winter: `${mixedCopy[lang].winterTag} 2026–27`, summer: `${mixedCopy[lang].summerTag} 2027` };
  // Season tabs (when both seasons are on sale) and one tab per hotel. The tab bars stay hidden until
  // the script runs; without it every hotel and season shows.
  const seasonTabs = seasons.length > 1 ? `<div class="tabs season-tabs" role="tablist" aria-label="${t.seasons}" hidden>${seasons.map((season) => `
      <button type="button" role="tab" id="tab-${season}" data-season="${season}" aria-controls="offers"><span class="ico" aria-hidden="true">${season === "summer" ? "☀︎" : "❄︎"}</span>${seasonLabel[season]}</button>`).join("")}
    </div>` : "";
  const hotelTabs = hotels.length > 1 ? `<div class="tabs hotel-tabs" role="tablist" aria-label="${t.hotels}" hidden>${hotels.map(([slug, hotelOffers]) => `
      <button type="button" role="tab" id="tab-${slug}" data-slug="${slug}" data-seasons="${[...new Set(hotelOffers.map(seasonOf))].join(" ")}" aria-controls="hotel-${slug}">${hotelOffers[0].hotel}</button>`).join("")}
    </div>` : "";
  const tabs = seasonTabs + hotelTabs;
  // Look of the page: winter (snow, aurora) or summer (sun, bubbles); with both seasons on sale the
  // script follows the selected season tab.
  const mood = offers.length && !hasWinter ? "summer" : "winter";
  const particles = Array.from({ length: 18 }, (_, i) =>
    `<i style="--x:${(i * 53 + 7) % 100}%;--s:${3 + (i * 7) % 6}px;--t:${9 + (i * 5) % 8}s;--d:-${(i * 1.3).toFixed(1)}s;--w:${((i % 5) - 2) * 14}px"></i>`).join("");
  const cards = hotels.map(([slug, hotelOffers]) => `
    <article class="hotel" id="hotel-${slug}"${hotelTabs && ` role="tabpanel" aria-labelledby="tab-${slug}"`}>
      <div class="photo">
        <img src="${images[slug]}" alt="" width="768" height="512" loading="lazy">
      </div>
      <div class="hotel-body">
        <div class="hotel-name"><h2>${hotelOffers[0].hotel}</h2><p>${hotelLocation(slug)}</p></div>
        <ul class="offer-list">${hotelOffers.map(offerRow).join("")}</ul>
      </div>
    </article>`).join("");
  return `<!doctype html>
<html lang="${lang}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" href="/flipper-icon.png">
<style>${styles}</style>
<title>${t.title} · Flipper</title>
</head>
<body data-mood="${mood}">
<header class="shell-header"><nav>
  <a class="brand" href="${chat}"><img src="/flipper-head.png" width="38" height="38" alt=""><span>Flipper<small>Delphin Hotels</small></span></a>
  <a class="back" href="${chat}"><span aria-hidden="true">←</span> ${t.back}</a>
  <a class="nav-current" href="${OFFERS_PATH}?lang=${encodeURIComponent(chatLang)}" aria-current="page">${t.nav}</a>
</nav></header>
<main>
  <div class="ocean" aria-hidden="true"></div>
  <div class="fx" aria-hidden="true">${particles}</div>
  <section class="intro">
    <div class="wrap intro-inner">
      <div>
        <p class="season">${t.season}</p>
        <h1>${t.title}</h1>
        ${offers.length ? `<p class="intro-text">${t.intro}</p>
        <div class="booking"><span>${marketByCountry.get(country).name[{ tr: 0, de: 2 }[lang] ?? 1]}</span><p><b>${t.sale}</b> ${windows}</p></div>` : ""}
      </div>
      <img class="mascot" src="/flipper-full.png" alt="" width="292" height="477">
    </div>
  </section>
  <div class="wrap results">
    ${offers.length ? `${tabs}<section class="grid" id="offers" aria-label="${t.title}">${cards}</section>
    <details class="terms"><summary>${t.terms}</summary><p>${conditions}</p></details>` : `<p class="empty">${t.empty}</p>`}
  </div>
</main>
${tabs && `<script>
(() => {
  // State lives in the address: #summer/delphin-palace, so a link opens the same tab.
  const seasonTabs = [...document.querySelectorAll("[data-season][role=tab]")];
  const hotelTabs = [...document.querySelectorAll("[data-slug][role=tab]")];
  const panels = [...document.querySelectorAll(".hotel")];
  const select = (tabs, on) => tabs.forEach((tab) => {
    const selected = tab === on;
    tab.setAttribute("aria-selected", selected);
    tab.tabIndex = selected ? 0 : -1;
    if (selected) tab.parentElement.scrollTo({ left: tab.offsetLeft - tab.parentElement.offsetLeft - 8 });
  });
  const show = (season, slug) => {
    const seasonTab = seasonTabs.find((tab) => tab.dataset.season === season) || seasonTabs[0];
    season = seasonTab?.dataset.season;
    const open = hotelTabs.filter((tab) => !season || tab.dataset.seasons.split(" ").includes(season));
    for (const tab of hotelTabs) tab.hidden = !open.includes(tab);
    const hotelTab = open.find((tab) => tab.dataset.slug === slug) || open[0];
    slug = hotelTab?.dataset.slug;
    if (seasonTab) select(seasonTabs, seasonTab);
    if (hotelTab) select(hotelTabs, hotelTab);
    if (season) document.body.dataset.mood = season;
    for (const panel of panels) {
      panel.hidden = hotelTabs.length > 0 && panel.id !== "hotel-" + slug;
      let i = 0;
      for (const row of panel.querySelectorAll(".offer")) {
        row.hidden = !!season && row.dataset.season !== season;
        if (!row.hidden) row.style.setProperty("--i", Math.min(i++, 12));
      }
      if (!panel.hidden) {
        panel.classList.remove("enter");
        void panel.offsetWidth;   // restart the entrance animation
        panel.classList.add("enter");
      }
    }
    return [season, slug].filter(Boolean).join("/");
  };
  const fromHash = () => {
    const parts = decodeURIComponent(location.hash.slice(1)).split("/");
    const season = parts.find((part) => seasonTabs.some((tab) => tab.dataset.season === part));
    show(season, parts.find((part) => part !== season));
  };
  const go = (season, slug) => history.replaceState(null, "", "#" + show(season, slug));
  const current = () => [seasonTabs.find((tab) => tab.ariaSelected === "true")?.dataset.season, hotelTabs.find((tab) => tab.ariaSelected === "true")?.dataset.slug];
  for (const bar of document.querySelectorAll(".tabs")) bar.hidden = false;
  document.querySelector(".grid").classList.add("tabbed");
  if (seasonTabs.length) document.querySelector(".grid").classList.add("by-season");
  fromHash();
  addEventListener("hashchange", fromHash);
  const keys = (tabs) => (event) => {
    const visible = tabs.filter((tab) => !tab.hidden);
    const i = visible.indexOf(event.currentTarget);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const next = step ? visible[(i + step + visible.length) % visible.length] : event.key === "Home" ? visible[0] : event.key === "End" ? visible.at(-1) : null;
    if (!next) return;
    event.preventDefault();
    next.click();
    next.focus();
  };
  for (const tab of seasonTabs) {
    tab.addEventListener("click", () => go(tab.dataset.season, current()[1]));
    tab.addEventListener("keydown", keys(seasonTabs));
  }
  for (const tab of hotelTabs) {
    tab.addEventListener("click", () => go(current()[0], tab.dataset.slug));
    tab.addEventListener("keydown", keys(hotelTabs));
  }
})();
</script>`}
</body>
</html>`;
}
