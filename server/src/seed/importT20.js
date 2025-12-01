import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import csvtojson from 'csvtojson';
import dotenv from 'dotenv';
import { connectDB } from '../lib/db.js';
import Player from '../models/Player.js';
import Match from '../models/Match.js';
import BattingSummary from '../models/BattingSummary.js';
import BowlingSummary from '../models/BowlingSummary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root (three levels up from this file)
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.env') });

// Project root is three levels up from this file: server/src/seed -> final/
const PROJECT_ROOT = path.resolve(__dirname, '../../../');
const DATA_DIR = path.join(PROJECT_ROOT, 'data', 't20_csv_files');
const FILES = {
  players: 'dim_players.csv',
  batting: 'fact_bating_summary.csv',
  bowling: 'fact_bowling_summary.csv',
  matches: 'dim_match_summary.csv',
};

function safeNum(v) {
  const n = Number(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

async function readCsv(file) {
  const full = path.join(DATA_DIR, file);
  if (!fs.existsSync(full)) throw new Error(`Missing CSV: ${full}`);
  return csvtojson().fromFile(full);
}

function mapRole(roleRaw) {
  if (!roleRaw) return 'All-rounder';
  const s = String(roleRaw).toLowerCase();
  if (s.includes('wicket')) return 'Wicketkeeper';
  if (s.includes('keep') || s.includes('wk')) return 'Wicketkeeper';
  if (s.includes('bat')) return 'Batsman';
  if (s.includes('bowl')) return 'Bowler';
  if (s.includes('all')) return 'All-rounder';
  return 'All-rounder';
}

async function run() {
  const mongo = process.env.MONGODB_URI || process.env.MONGO_URI;
  await connectDB(mongo);

  console.log('Reading CSVs from', DATA_DIR);
  const [playersRows, battingRows, bowlingRows, matchesRows] = await Promise.all([
    readCsv(FILES.players),
    readCsv(FILES.batting),
    readCsv(FILES.bowling),
    readCsv(FILES.matches),
  ]);

  // Upsert matches by match_id
  let matchesCreated = 0, matchesUpdated = 0;
  for (const m of matchesRows) {
    const doc = {
      match_id: m.match_id,
      team1: m.team1,
      team2: m.team2,
      winner: m.winner,
      margin: m.margin,
      ground: m.ground,
      matchDate: m.matchDate,
    };
    const existing = await Match.findOne({ match_id: doc.match_id });
    if (existing) {
      await Match.findByIdAndUpdate(existing._id, doc);
      matchesUpdated += 1;
    } else {
      await Match.create(doc);
      matchesCreated += 1;
    }
  }

  // Upsert batting facts with match_id relationship
  let batCreated = 0, batUpdated = 0;
  for (const r of battingRows) {
    const doc = {
      match_id: r.match_id,
      match: r.match,
      teamInnings: r.teamInnings,
      battingPos: safeNum(r.battingPos),
      batsmanName: r.batsmanName,
      dismissal: r.dismissal || '',
      out: r['out/not_out'] || r.out || '',
      runs: r.runs,
      balls: r.balls,
      '4s': r['4s'],
      '6s': r['6s'],
      SR: r.SR,
    };
    const filter = {
      match_id: doc.match_id,
      batsmanName: doc.batsmanName,
      teamInnings: doc.teamInnings,
      battingPos: doc.battingPos,
    };
    const existing = await BattingSummary.findOne(filter);
    if (existing) {
      await BattingSummary.findByIdAndUpdate(existing._id, doc);
      batUpdated += 1;
    } else {
      await BattingSummary.create(doc);
      batCreated += 1;
    }
  }

  // Upsert bowling facts with match_id relationship
  let bowlCreated = 0, bowlUpdated = 0;
  for (const r of bowlingRows) {
    const doc = {
      match_id: r.match_id,
      match: r.match,
      bowlingTeam: r.bowlingTeam,
      bowlerName: r.bowlerName,
      overs: r.overs,
      maiden: r.maiden,
      runs: r.runs,
      wickets: r.wickets,
      economy: r.economy,
      '0s': r['0s'],
      '4s': r['4s'],
      '6s': r['6s'],
      wides: r.wides,
      noBalls: r.noBalls,
    };
    const filter = {
      match_id: doc.match_id,
      bowlingTeam: doc.bowlingTeam,
      bowlerName: doc.bowlerName,
    };
    const existing = await BowlingSummary.findOne(filter);
    if (existing) {
      await BowlingSummary.findByIdAndUpdate(existing._id, doc);
      bowlUpdated += 1;
    } else {
      await BowlingSummary.create(doc);
      bowlCreated += 1;
    }
  }

  // Index basic player info from dim_players
  const infoByNameTeam = new Map();
  for (const r of playersRows) {
    const name = r.name?.trim();
    const team = r.team?.trim();
    if (!name || !team) continue;
    infoByNameTeam.set(`${name}__${team}`, {
      name,
      team,
      battingStyle: r.battingStyle || r.batting_style || '',
      bowlingStyle: r.bowlingStyle || r.bowling_style || '',
      playingRole: r.playingRole || r.playing_role || '',
      description: r.description || '',
      role: mapRole(r.playingRole || r.playing_role || r.role),
    });
  }

  // Aggregate batting facts per player
  const agg = new Map(); // key: name__team
  for (const r of battingRows) {
    const name = (r.batsmanName || r.batsman || r.name || '').trim();
    const team = (r.teamInnings || r.team || '').trim();
    if (!name || !team) continue;
    const key = `${name}__${team}`;
    const o = agg.get(key) || {
      name,
      team,
      innings: 0,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      posSum: 0,
      posCnt: 0,
      outs: 0,
    };
    o.innings += 1;
    o.runs += safeNum(r.runs);
    o.balls += safeNum(r.balls);
    o.fours += safeNum(r['4s']);
    o.sixes += safeNum(r['6s']);
    const pos = safeNum(r.battingPos);
    if (pos > 0) { o.posSum += pos; o.posCnt += 1; }
    const outFlag = (r['out/not_out'] || r.out || '').toString().toLowerCase();
    if (outFlag.startsWith('out')) o.outs += 1;
    agg.set(key, o);
  }

  // Upsert into Player
  let created = 0, updated = 0;
  for (const [key, stats] of agg.entries()) {
    const base = infoByNameTeam.get(key) || { name: stats.name, team: stats.team, role: 'All-rounder' };
    const boundaryRuns = stats.fours * 4 + stats.sixes * 6;
    const boundaryPercent = stats.runs > 0 ? (boundaryRuns / stats.runs) * 100 : 0;
    const strikeRate = stats.balls > 0 ? (stats.runs / stats.balls) * 100 : 0;
    const outs = stats.outs > 0 ? stats.outs : Math.max(1, Math.round(stats.innings * 0.8));
    const average = outs > 0 ? stats.runs / outs : 0;
    const battingPosition = stats.posCnt > 0 ? stats.posSum / stats.posCnt : 0;

    const doc = {
      name: base.name,
      team: base.team,
      role: base.role,
      battingStyle: base.battingStyle,
      bowlingStyle: base.bowlingStyle,
      playingRole: base.playingRole,
      description: base.description,
      matches: stats.innings,
      runs: stats.runs,
      strikeRate: Number(strikeRate.toFixed(2)),
      average: Number(average.toFixed(2)),
      ballsFaced: stats.balls,
      battingPosition: Number(battingPosition.toFixed(1)),
      boundaryPercent: Number(boundaryPercent.toFixed(2)),
    };

    const existing = await Player.findOne({ name: doc.name, team: doc.team });
    if (existing) {
      await Player.findByIdAndUpdate(existing._id, doc);
      updated += 1;
    } else {
      await Player.create(doc);
      created += 1;
    }
  }

  // Ensure all players from dim_players.csv exist even if they have no batting records
  for (const [key, base] of infoByNameTeam.entries()) {
    const existing = await Player.findOne({ name: base.name, team: base.team });
    if (!existing) {
      const doc = {
        name: base.name,
        team: base.team,
        role: base.role,
        battingStyle: base.battingStyle,
        bowlingStyle: base.bowlingStyle,
        playingRole: base.playingRole,
        description: base.description,
      };
      await Player.create(doc);
      created += 1;
    }
  }

  console.log(`Matches -> Created: ${matchesCreated}, Updated: ${matchesUpdated}`);
  console.log(`Batting  -> Created: ${batCreated}, Updated: ${batUpdated}`);
  console.log(`Bowling  -> Created: ${bowlCreated}, Updated: ${bowlUpdated}`);
  console.log(`Players  -> Created: ${created}, Updated: ${updated}`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
