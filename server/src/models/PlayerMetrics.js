import mongoose from 'mongoose';

const MetricNumber = { type: Number, default: 0 };

const PlayerMetricsSchema = new mongoose.Schema(
  {
    name: { type: String, index: true, required: true },
    team: { type: String, index: true, required: true },
    scope: { type: String, default: 'T20', index: true },

    batting: {
      innings: MetricNumber,
      runs: MetricNumber,
      balls: MetricNumber,
      outs: MetricNumber,
      fours: MetricNumber,
      sixes: MetricNumber,
      average: MetricNumber,
      strikeRate: MetricNumber,
      boundaryPercent: MetricNumber,
      dots: MetricNumber,
      dotBallPercent: MetricNumber,
      battingPositionAvg: MetricNumber
    },

    bowling: {
      innings: MetricNumber,
      balls: MetricNumber,
      overs: MetricNumber,
      runsConceded: MetricNumber,
      wickets: MetricNumber,
      maidens: MetricNumber,
      economy: MetricNumber,
      average: MetricNumber,
      strikeRate: MetricNumber,
      dotBalls: MetricNumber,
      dotBallPercent: MetricNumber,
      foursConceded: MetricNumber,
      sixesConceded: MetricNumber,
      wides: MetricNumber,
      noBalls: MetricNumber
    },

    lastComputedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

PlayerMetricsSchema.index({ name: 1, team: 1, scope: 1 }, { unique: true });

export default mongoose.model('PlayerMetrics', PlayerMetricsSchema);
