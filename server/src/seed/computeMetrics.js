import { fileURLToPath } from 'url';
import path from 'path';
import dotenv from 'dotenv';
import XLSX from 'xlsx';
import mongoose from 'mongoose';
import { connectDB } from '../lib/db.js';
import BattingSummary from '../models/BattingSummary.js';
import BowlingSummary from '../models/BowlingSummary.js';
import PlayerMetrics from '../models/PlayerMetrics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root (three levels up from this file)
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.env') });

function safeNum(v) {
  const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function oversToBalls(oversStr) {
  if (oversStr == null) return 0;
  const s = String(oversStr).trim();
  if (s === '' || s === '0') return 0;
  const parts = s.split('.');
  const full = safeNum(parts[0]);
  const frac = parts.length > 1 ? safeNum(parts[1]) : 0;
  // Some datasets store overs like 3.4 meaning 3 overs + 4 balls
  return full * 6 + Math.min(frac, 5);
}

function computeBattingMetrics(rows) {
  // rows: documents from BattingSummary
  const map = new Map(); // key: name__team
  for (const r of rows) {
    const name = (r.batsmanName || '').trim();
    const team = (r.teamInnings || '').trim();
    if (!name || !team) continue;
    const key = `${name}__${team}`;
    const o = map.get(key) || {
      name,
      team,
      innings: 0,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      outs: 0,
      posSum: 0,
      posCnt: 0,
    };
    o.innings += 1;
    o.runs += safeNum(r.runs);
    o.balls += safeNum(r.balls);
    o.fours += safeNum(r['4s']);
    o.sixes += safeNum(r['6s']);
    const pos = safeNum(r.battingPos);
    if (pos > 0) { o.posSum += pos; o.posCnt += 1; }
    const outStr = String(r.out || r['out/not_out'] || '').toLowerCase();
    if (outStr.startsWith('out')) o.outs += 1;
    map.set(key, o);
  }

  const result = new Map();
  for (const [key, s] of map.entries()) {
    const strikeRate = s.balls > 0 ? (s.runs / s.balls) * 100 : 0;
    const boundaryRuns = s.fours * 4 + s.sixes * 6;
    const boundaryPercent = s.runs > 0 ? (boundaryRuns / s.runs) * 100 : 0;
    const outs = s.outs > 0 ? s.outs : Math.max(1, Math.round(s.innings * 0.8));
    const average = outs > 0 ? s.runs / outs : 0;
    const battingPositionAvg = s.posCnt > 0 ? s.posSum / s.posCnt : 0;

    result.set(key, {
      name: s.name,
      team: s.team,
      batting: {
        innings: s.innings,
        runs: s.runs,
        balls: s.balls,
        outs,
        fours: s.fours,
        sixes: s.sixes,
        average: Number(average.toFixed(2)),
        strikeRate: Number(strikeRate.toFixed(2)),
        boundaryPercent: Number(boundaryPercent.toFixed(2)),
        dots: 0,
        dotBallPercent: 0,
        battingPositionAvg: Number(battingPositionAvg.toFixed(1)),
      },
    });
  }
  return result; // Map key -> { name, team, batting }
}

function computeBowlingMetrics(rows) {
  const map = new Map(); // key: name__team
  for (const r of rows) {
    const name = (r.bowlerName || '').trim();
    const team = (r.bowlingTeam || '').trim();
    if (!name || !team) continue;
    const key = `${name}__${team}`;
    const o = map.get(key) || {
      name,
      team,
      innings: 0,
      balls: 0,
      runs: 0,
      wickets: 0,
      maidens: 0,
      dotBalls: 0,
      foursConceded: 0,
      sixesConceded: 0,
      wides: 0,
      noBalls: 0,
    };
    o.innings += 1;
    o.balls += oversToBalls(r.overs);
    o.runs += safeNum(r.runs);
    o.wickets += safeNum(r.wickets);
    o.maidens += safeNum(r.maiden);
    o.dotBalls += safeNum(r['0s']);
    o.foursConceded += safeNum(r['4s']);
    o.sixesConceded += safeNum(r['6s']);
    o.wides += safeNum(r.wides);
    o.noBalls += safeNum(r.noBalls);
    map.set(key, o);
  }

  const result = new Map();
  for (const [key, s] of map.entries()) {
    const overs = s.balls / 6;
    const economy = s.balls > 0 ? (s.runs * 6) / s.balls : 0;
    const average = s.wickets > 0 ? s.runs / s.wickets : 0;
    const strikeRate = s.wickets > 0 ? s.balls / s.wickets : 0;
    const dotBallPercent = s.balls > 0 ? (s.dotBalls / s.balls) * 100 : 0;

    result.set(key, {
      name: s.name,
      team: s.team,
      bowling: {
        innings: s.innings,
        balls: s.balls,
        overs: Number(overs.toFixed(1)),
        runsConceded: s.runs,
        wickets: s.wickets,
        maidens: s.maidens,
        economy: Number(economy.toFixed(2)),
        average: Number(average.toFixed(2)),
        strikeRate: Number(strikeRate.toFixed(2)),
        dotBalls: s.dotBalls,
        dotBallPercent: Number(dotBallPercent.toFixed(2)),
        foursConceded: s.foursConceded,
        sixesConceded: s.sixesConceded,
        wides: s.wides,
        noBalls: s.noBalls,
      },
    });
  }
  return result; // Map key -> { name, team, bowling }
}

function readRequestedMeasuresFromExcel(xlsxPath) {
  // Optional: detect requested measures names from Excel to report/limit selection
  try {
    const wb = XLSX.readFile(xlsxPath, { cellDates: true });
    const sheetNames = wb.SheetNames || [];
    const req = new Set();
    for (const sn of sheetNames) {
      const ws = wb.Sheets[sn];
      const json = XLSX.utils.sheet_to_json(ws, { header: 1 });
      for (const row of json) {
        for (const cell of row) {
          const c = String(cell ?? '').toLowerCase();
          if (c.includes('average')) req.add('average');
          if (c.includes('strike') && c.includes('rate')) req.add('strikeRate');
          if (c.includes('boundary')) req.add('boundaryPercent');
          if (c.includes('economy')) req.add('economy');
          if (c.includes('dot') && c.includes('ball')) req.add('dotBallPercent');
        }
      }
    }
    return Array.from(req);
  } catch (e) {
    return [];
  }
}

async function upsertMetrics(docs, scope = 'T20') {
  let upserts = 0;
  for (const doc of docs) {
    const filter = { name: doc.name, team: doc.team, scope };
    const existing = await PlayerMetrics.findOne(filter);
    const payload = { ...filter, lastComputedAt: new Date() };
    if (doc.batting) payload.batting = doc.batting;
    if (doc.bowling) payload.bowling = doc.bowling;
    if (existing) {
      await PlayerMetrics.updateOne({ _id: existing._id }, { $set: payload });
    } else {
      await PlayerMetrics.create(payload);
    }
    upserts += 1;
  }
  return upserts;
}

async function run() {
  const mongo = process.env.MONGODB_URI || process.env.MONGO_URI;
  await connectDB(mongo);

  const xlsxArg = process.argv[2];
  const xlsxPath = xlsxArg
    ? path.isAbsolute(xlsxArg) ? xlsxArg : path.resolve(__dirname, '../../../', xlsxArg)
    : path.resolve(__dirname, '../../../', 'DAX Measures and Calculated columns.xlsx');

  const requested = readRequestedMeasuresFromExcel(xlsxPath);
  if (requested.length) {
    console.log('Requested measures detected in Excel:', requested.join(', '));
  } else {
    console.log('No specific measures detected from Excel. Computing defaults.');
  }

  const [batRows, bowlRows] = await Promise.all([
    BattingSummary.find({}).lean(),
    BowlingSummary.find({}).lean(),
  ]);

  const batMap = computeBattingMetrics(batRows);
  const bowlMap = computeBowlingMetrics(bowlRows);

  // Merge keys
  const allKeys = new Set([...batMap.keys(), ...bowlMap.keys()]);
  const merged = [];
  for (const key of allKeys) {
    const b = batMap.get(key);
    const w = bowlMap.get(key);
    const name = (b?.name) || (w?.name);
    const team = (b?.team) || (w?.team);
    const doc = { name, team };
    if (b) doc.batting = b.batting;
    if (w) doc.bowling = w.bowling;
    merged.push(doc);
  }

  const count = await upsertMetrics(merged, 'T20');
  console.log(`Upserted metrics for ${count} player-team combinations.`);

  await mongoose.connection.close();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
