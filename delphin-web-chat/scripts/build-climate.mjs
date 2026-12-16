// Builds public/climate.json: monthly climate for the two Delphin areas from Open-Meteo history
// (air: ERA5 reanalysis 2016-2025, sea surface: marine model 2022-2025). Run once a year:
//   node scripts/build-climate.mjs
import { writeFile } from "node:fs/promises";

const AREAS = {
  lara: { name: "Lara, Antalya", lat: 36.86, lon: 30.85, sea: [36.84, 30.86] },
  alanya: { name: "Okurcalar, Alanya", lat: 36.66, lon: 31.7, sea: [36.64, 31.7] },
};
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); };
const avg = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

const out = { source: "Open-Meteo (ERA5 2016-2025, marine 2022-2025)", built: new Date().toISOString().slice(0, 10), areas: {} };
for (const [key, a] of Object.entries(AREAS)) {
  const air = await get(`https://archive-api.open-meteo.com/v1/archive?latitude=${a.lat}&longitude=${a.lon}&start_date=2016-01-01&end_date=2025-12-31` +
    "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration&timezone=Europe%2FIstanbul");
  const sea = await get(`https://marine-api.open-meteo.com/v1/marine?latitude=${a.sea[0]}&longitude=${a.sea[1]}&start_date=2022-01-01&end_date=2025-12-31` +
    "&daily=sea_surface_temperature_mean&timezone=Europe%2FIstanbul");
  const months = Array.from({ length: 12 }, () => ({ hi: [], lo: [], rain: [], sun: [], sea: [] }));
  const years = new Set();
  air.daily.time.forEach((d, i) => {
    const m = months[+d.slice(5, 7) - 1]; years.add(d.slice(0, 4));
    if (air.daily.temperature_2m_max[i] != null) m.hi.push(air.daily.temperature_2m_max[i]);
    if (air.daily.temperature_2m_min[i] != null) m.lo.push(air.daily.temperature_2m_min[i]);
    if (air.daily.precipitation_sum[i] != null) m.rain.push(air.daily.precipitation_sum[i]);
    if (air.daily.sunshine_duration[i] != null) m.sun.push(air.daily.sunshine_duration[i] / 3600);
  });
  sea.daily.time.forEach((d, i) => { const v = sea.daily.sea_surface_temperature_mean[i]; if (v != null) months[+d.slice(5, 7) - 1].sea.push(v); });
  out.areas[key] = {
    name: a.name, lat: a.lat, lon: a.lon, seaAt: a.sea,
    months: months.map((m) => ({
      hi: r1(avg(m.hi)), lo: r1(avg(m.lo)), sea: r1(avg(m.sea)), sun: r1(avg(m.sun)),
      rainDays: r1((m.rain.filter((v) => v >= 1).length) / years.size),   // days with >= 1 mm, per year
    })),
  };
  console.log(key, out.areas[key].months.map((m) => `${m.hi}/${m.sea}/${m.rainDays}`).join("  "));
}
await writeFile(new URL("../public/climate.json", import.meta.url), JSON.stringify(out));
console.log("public/climate.json yazıldı");
