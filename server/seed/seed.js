import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import { connectDB } from '../src/lib/db.js';
import Player from '../src/models/Player.js';
import Match from '../src/models/Match.js';
import BattingSummary from '../src/models/BattingSummary.js';
import BowlingSummary from '../src/models/BowlingSummary.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function dataPath(...segments) {
  // server/seed -> go two levels up to project root, then into data/t20_json_files/t20_json_files
  return path.resolve(__dirname, '..', '..', 'data', 't20_json_files', 't20_json_files', ...segments);
}

async function readJson(file) {
  const full = dataPath(file);
  const raw = await fs.readFile(full, 'utf-8');
  return JSON.parse(raw);
}

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  console.log('Clearing collections...');
  await Promise.all([
    Player.deleteMany({}),
    Match.deleteMany({}),
    BattingSummary.deleteMany({}),
    BowlingSummary.deleteMany({}),
  ]);

  // Matches
  console.log('Seeding matches...');
  const matchesJson = await readJson('t20_wc_match_results.json');
  const matchDocs = [];
  for (const block of matchesJson) {
    const arr = block.matchSummary || [];
    for (const m of arr) matchDocs.push(m);
  }
  if (matchDocs.length) await Match.insertMany(matchDocs);
  console.log(`Inserted matches: ${matchDocs.length}`);

  // Players
  console.log('Seeding players...');
  const playersJson = await readJson('t20_wc_player_info.json');
  if (playersJson?.length) await Player.insertMany(playersJson);
  console.log(`Inserted players: ${playersJson.length}`);

  // Batting
  console.log('Seeding batting summaries...');
  const battingJson = await readJson('t20_wc_batting_summary.json');
  const battingDocs = [];
  for (const block of battingJson) {
    const arr = block.battingSummary || [];
    for (const b of arr) battingDocs.push(b);
  }
  if (battingDocs.length) await BattingSummary.insertMany(battingDocs);
  console.log(`Inserted batting rows: ${battingDocs.length}`);

  // Bowling
  console.log('Seeding bowling summaries...');
  const bowlingJson = await readJson('t20_wc_bowling_summary.json');
  const bowlingDocs = [];
  for (const block of bowlingJson) {
    const arr = block.bowlingSummary || [];
    for (const b of arr) bowlingDocs.push(b);
  }
  if (bowlingDocs.length) await BowlingSummary.insertMany(bowlingDocs);
  console.log(`Inserted bowling rows: ${bowlingDocs.length}`);

  console.log('Seeding complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
