import mongoose from 'mongoose';

const PlayerSchema = new mongoose.Schema(
  {
    name: { type: String, index: true, required: true },
    team: { type: String, index: true, required: true },
    role: { 
      type: String, 
      enum: ['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'],
      required: true 
    },
    battingStyle: String,
    bowlingStyle: String,
    playingRole: String,
    description: String,
    
    // Cricket Statistics
    matches: { type: Number, default: 0 },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    average: { type: Number, default: 0 },
    strikeRate: { type: Number, default: 0 },
    economy: { type: Number, default: 0 },
    // Extended stats for analysis
    ballsFaced: { type: Number, default: 0 },
    battingPosition: { type: Number, default: 0 },
    boundaryPercent: { type: Number, default: 0 },
    
    // Recent form (last 5 scores)
    last5Scores: [{ type: Number }],
    
    // Additional stats
    centuries: { type: Number, default: 0 },
    halfCenturies: { type: Number, default: 0 },
    bestBowling: { type: String, default: '0/0' },
    
    // Match type specific stats
    t20Stats: {
      matches: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      average: { type: Number, default: 0 },
      strikeRate: { type: Number, default: 0 }
    },
    odiStats: {
      matches: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      average: { type: Number, default: 0 },
      strikeRate: { type: Number, default: 0 }
    },
    testStats: {
      matches: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      average: { type: Number, default: 0 },
      strikeRate: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

PlayerSchema.index({ name: 'text', team: 'text', role: 'text' });

export default mongoose.model('Player', PlayerSchema);
