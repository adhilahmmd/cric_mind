import mongoose from 'mongoose';

const BowlingSummarySchema = new mongoose.Schema(
  {
    match_id: { type: String, index: true },
    match: { type: String, index: true },
    bowlingTeam: { type: String, index: true },
    bowlerName: { type: String, index: true },
    overs: String,
    maiden: String,
    runs: String,
    wickets: String,
    economy: String,
    '0s': String,
    '4s': String,
    '6s': String,
    wides: String,
    noBalls: String,
  },
  { timestamps: true }
);

BowlingSummarySchema.index({ bowlerName: 'text', bowlingTeam: 'text', match: 'text' });

export default mongoose.model('BowlingSummary', BowlingSummarySchema);
