import mongoose from 'mongoose';

const MatchSchema = new mongoose.Schema(
  {
    match_id: { type: String, index: true },
    team1: { type: String, required: true, index: true },
    team2: { type: String, required: true, index: true },
    winner: String,
    margin: String,
    ground: String,
    matchDate: String,
    scorecard: String,
  },
  { timestamps: true }
);

MatchSchema.index({ team1: 1, team2: 1, matchDate: 1 });

export default mongoose.model('Match', MatchSchema);
