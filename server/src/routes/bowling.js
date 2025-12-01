import { Router } from 'express';
import BowlingSummary from '../models/BowlingSummary.js';

const router = Router();

// GET /api/bowling
// query: bowler, team, match, page, limit
router.get('/', async (req, res) => {
  try {
    const { bowler, team, match } = req.query;
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);

    const filter = {};
    if (bowler) filter.bowlerName = new RegExp(bowler, 'i');
    if (team) filter.bowlingTeam = team;
    if (match) filter.match = new RegExp(match, 'i');

    const [items, total] = await Promise.all([
      BowlingSummary.find(filter)
        .sort({ match: 1, bowlerName: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      BowlingSummary.countDocuments(filter),
    ]);

    res.json({ items, page, limit, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
