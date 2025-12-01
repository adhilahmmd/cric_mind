import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Player from '../models/Player.js';
import { connectDB } from '../lib/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the root .env file
dotenv.config({ path: path.join(__dirname, '../../../.env') });

const samplePlayers = [
  {
    name: 'Virat Kohli',
    team: 'India',
    role: 'Batsman',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium',
    matches: 254,
    runs: 12169,
    wickets: 4,
    average: 59.07,
    strikeRate: 93.17,
    economy: 0,
    centuries: 43,
    halfCenturies: 62,
    last5Scores: [82, 45, 67, 91, 23]
  },
  {
    name: 'Babar Azam',
    team: 'Pakistan',
    role: 'Batsman',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    matches: 102,
    runs: 4442,
    wickets: 0,
    average: 56.83,
    strikeRate: 88.28,
    economy: 0,
    centuries: 17,
    halfCenturies: 26,
    last5Scores: [74, 103, 45, 89, 67]
  },
  {
    name: 'Jos Buttler',
    team: 'England',
    role: 'Wicketkeeper',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    matches: 162,
    runs: 4120,
    wickets: 0,
    average: 40.78,
    strikeRate: 117.81,
    economy: 0,
    centuries: 9,
    halfCenturies: 22,
    last5Scores: [45, 78, 34, 92, 56]
  },
  {
    name: 'Jasprit Bumrah',
    team: 'India',
    role: 'Bowler',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast',
    matches: 72,
    runs: 89,
    wickets: 121,
    average: 4.21,
    strikeRate: 33.1,
    economy: 4.63,
    bestBowling: '6/19',
    last5Scores: [2, 0, 8, 12, 4]
  },
  {
    name: 'Rashid Khan',
    team: 'Afghanistan',
    role: 'All-rounder',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm legbreak',
    matches: 84,
    runs: 557,
    wickets: 161,
    average: 13.44,
    strikeRate: 95.38,
    economy: 4.33,
    bestBowling: '7/18',
    last5Scores: [23, 15, 8, 34, 19]
  },
  {
    name: 'David Warner',
    team: 'Australia',
    role: 'Batsman',
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    matches: 128,
    runs: 5455,
    wickets: 0,
    average: 44.83,
    strikeRate: 95.05,
    economy: 0,
    centuries: 18,
    halfCenturies: 23,
    last5Scores: [89, 45, 67, 123, 34]
  },
  {
    name: 'Trent Boult',
    team: 'New Zealand',
    role: 'Bowler',
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Left-arm fast-medium',
    matches: 78,
    runs: 245,
    wickets: 169,
    average: 25.21,
    strikeRate: 28.1,
    economy: 5.39,
    bestBowling: '7/34',
    last5Scores: [8, 2, 15, 0, 6]
  },
  {
    name: 'AB de Villiers',
    team: 'South Africa',
    role: 'Wicketkeeper',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    matches: 228,
    runs: 9577,
    wickets: 0,
    average: 53.5,
    strikeRate: 101.09,
    economy: 0,
    centuries: 25,
    halfCenturies: 53,
    last5Scores: [67, 89, 45, 78, 91]
  },
  {
    name: 'Ben Stokes',
    team: 'England',
    role: 'All-rounder',
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Right-arm fast-medium',
    matches: 104,
    runs: 2919,
    wickets: 74,
    average: 38.93,
    strikeRate: 93.37,
    economy: 5.61,
    bestBowling: '6/22',
    last5Scores: [45, 67, 23, 89, 56]
  },
  {
    name: 'Kagiso Rabada',
    team: 'South Africa',
    role: 'Bowler',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast',
    matches: 86,
    runs: 134,
    wickets: 147,
    average: 25.26,
    strikeRate: 28.9,
    economy: 5.24,
    bestBowling: '6/16',
    last5Scores: [4, 12, 0, 8, 15]
  }
];

const createSamplePlayers = async () => {
  try {
    await connectDB(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing players
    await Player.deleteMany({});
    console.log('Cleared existing players');

    // Create sample players
    for (const playerData of samplePlayers) {
      const player = new Player(playerData);
      await player.save();
      console.log(`Created player: ${player.name} (${player.team})`);
    }

    console.log(`${samplePlayers.length} sample players created successfully!`);
    process.exit(0);
  } catch (error) {
    console.error('Error creating sample players:', error);
    process.exit(1);
  }
};

createSamplePlayers();
