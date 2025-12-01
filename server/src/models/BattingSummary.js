import mongoose from 'mongoose';

const BattingSummarySchema = new mongoose.Schema(
  {
    match_id: { type: String, index: true },
    match: { type: String, index: true },
    teamInnings: { type: String, index: true },
    battingPos: Number,
    batsmanName: { type: String, index: true },
    dismissal: String,
    out: String,
    runs: String,
    balls: String,
    '4s': String,
    '6s': String,
    SR: String,
  },
  { timestamps: true }
);

BattingSummarySchema.index({ batsmanName: 'text', teamInnings: 'text', match: 'text' });

export default mongoose.model('BattingSummary', BattingSummarySchema);
