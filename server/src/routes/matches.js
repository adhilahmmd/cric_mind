import { Router } from 'express';
import Match from '../models/Match.js';

const router = Router();

// GET /api/matches
// query: team, winner, ground, q, page, limit
router.get('/', async (req, res) => {
  try {
    const { team, winner, ground, q } = req.query;
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);

    const filter = {};
    if (team) filter.$or = [{ team1: team }, { team2: team }];
    if (winner) filter.winner = winner;
    if (ground) filter.ground = ground;
    if (q) {
      filter.$or = [
        ...(filter.$or || []),
        { team1: new RegExp(q, 'i') },
        { team2: new RegExp(q, 'i') },
        { winner: new RegExp(q, 'i') },
        { ground: new RegExp(q, 'i') },
      ];
    }

    const [items, total] = await Promise.all([
      Match.find(filter)
        .sort({ matchDate: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Match.countDocuments(filter),
    ]);

    res.json({ items, page, limit, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
