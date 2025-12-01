import { Router } from 'express';
import BattingSummary from '../models/BattingSummary.js';

const router = Router();

// GET /api/batting
// query: player, team, match, minRuns, page, limit
router.get('/', async (req, res) => {
  try {
    const { player, team, match, minRuns } = req.query;
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);

    const filter = {};
    if (player) filter.batsmanName = new RegExp(player, 'i');
    if (team) filter.teamInnings = team;
    if (match) filter.match = new RegExp(match, 'i');
    if (minRuns) filter.runs = { $gte: String(minRuns) };

    const [items, total] = await Promise.all([
      BattingSummary.find(filter)
        .sort({ match: 1, battingPos: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      BattingSummary.countDocuments(filter),
    ]);

    res.json({ items, page, limit, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
