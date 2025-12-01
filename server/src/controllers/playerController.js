import Player from '../models/Player.js';
import BattingSummary from '../models/BattingSummary.js';
import BowlingSummary from '../models/BowlingSummary.js';
import Match from '../models/Match.js';
import PlayerMetrics from '../models/PlayerMetrics.js';

export const getAllPlayers = async (req, res) => {
  try {
    const { team, role, matchType, search, page = 1, limit = 20 } = req.query;
    
    // Build filter object
    const filter = {};
    if (team) {
      if (Array.isArray(team)) {
        filter.team = { $in: team.filter(Boolean) };
      } else if (typeof team === 'string' && team.includes(',')) {
        const arr = team.split(',').map(s => s.trim()).filter(Boolean);
        filter.team = { $in: arr };
      } else {
        filter.team = team;
      }
    }
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { team: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get players with pagination
    const players = await Player.find(filter)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ name: 1 })
      .lean();

    const total = await Player.countDocuments(filter);

    // Enrich with aggregated metrics from PlayerMetrics so stats are accurate
    const pairs = players.map(p => ({ name: p.name, team: p.team })).filter(p => p.name && p.team);
    let metricsMap = new Map();
    if (pairs.length) {
      const metricDocs = await PlayerMetrics.find({ $or: pairs })
        .select('name team batting bowling')
        .lean();
      metricsMap = new Map(metricDocs.map(m => [`${m.name}__${m.team}`, m]));
    }

    const enriched = players.map(p => {
      const key = `${p.name}__${p.team}`;
      const m = metricsMap.get(key);
      if (!m) return p;
      const batting = m.batting || {};
      const bowling = m.bowling || {};
      return {
        ...p,
        // Prefer metrics when available
        runs: batting.runs ?? p.runs,
        average: batting.average ?? p.average,
        strikeRate: batting.strikeRate ?? p.strikeRate,
        wickets: bowling.wickets ?? p.wickets,
        economy: bowling.economy ?? p.economy,
      };
    });

    res.json({
      success: true,
      data: {
        players: enriched,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          count: players.length,
          totalPlayers: total
        }
      }
    });
  } catch (error) {
    console.error('Get players error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch players',
      error: error.message
    });
  }
};

export const getPlayerById = async (req, res) => {
  try {
    const { id } = req.params;
    const player = await Player.findById(id);

    if (!player) {
      return res.status(404).json({
        success: false,
        message: 'Player not found'
      });
    }

    res.json({
      success: true,
      data: { player }
    });
  } catch (error) {
    console.error('Get player error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch player',
      error: error.message
    });
  }
};

export const createPlayer = async (req, res) => {
  try {
    const playerData = req.body;
    const player = new Player(playerData);
    await player.save();

    res.status(201).json({
      success: true,
      message: 'Player created successfully',
      data: { player }
    });
  } catch (error) {
    console.error('Create player error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create player',
      error: error.message
    });
  }
};

export const updatePlayer = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const player = await Player.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!player) {
      return res.status(404).json({
        success: false,
        message: 'Player not found'
      });
    }

    res.json({
      success: true,
      message: 'Player updated successfully',
      data: { player }
    });
  } catch (error) {
    console.error('Update player error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update player',
      error: error.message
    });
  }
};

export const deletePlayer = async (req, res) => {
  try {
    const { id } = req.params;
    const player = await Player.findByIdAndDelete(id);

    if (!player) {
      return res.status(404).json({
        success: false,
        message: 'Player not found'
      });
    }

    res.json({
      success: true,
      message: 'Player deleted successfully'
    });
  } catch (error) {
    console.error('Delete player error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete player',
      error: error.message
    });
  }
};

export const getPlayerStats = async (req, res) => {
  try {
    const { matchType } = req.query;
    
    // Get aggregated statistics
    const stats = await Player.aggregate([
      {
        $group: {
          _id: null,
          totalPlayers: { $sum: 1 },
          totalRuns: { $sum: '$runs' },
          totalWickets: { $sum: '$wickets' },
          totalMatches: { $sum: '$matches' },
          avgBattingAverage: { $avg: '$average' },
          avgStrikeRate: { $avg: '$strikeRate' }
        }
      }
    ]);

    // Get top performers
    const topBatsmen = await Player.find({ role: { $in: ['Batsman', 'All-rounder'] } })
      .sort({ runs: -1 })
      .limit(5)
      .select('name team runs average strikeRate');

    const topBowlers = await Player.find({ role: { $in: ['Bowler', 'All-rounder'] } })
      .sort({ wickets: -1 })
      .limit(5)
      .select('name team wickets economy bestBowling');

    // Get team distribution
    const teamStats = await Player.aggregate([
      {
        $group: {
          _id: '$team',
          playerCount: { $sum: 1 },
          totalRuns: { $sum: '$runs' },
          totalWickets: { $sum: '$wickets' }
        }
      },
      { $sort: { playerCount: -1 } }
    ]);

    // Get role distribution
    const roleStats = await Player.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          totalPlayers: 0,
          totalRuns: 0,
          totalWickets: 0,
          totalMatches: 0,
          avgBattingAverage: 0,
          avgStrikeRate: 0
        },
        topBatsmen,
        topBowlers,
        teamStats,
        roleStats
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};

export const getTeams = async (req, res) => {
  try {
    const teams = await Player.distinct('team');
    res.json({
      success: true,
      data: { teams: teams.filter(team => team) }
    });
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch teams',
      error: error.message
    });
  }
};

export const getPlayerPerformance = async (req, res) => {
  try {
    const { name, team, limit = 12 } = req.query;
    if (!name || !team) {
      return res.status(400).json({ success: false, message: 'name and team are required' });
    }

    const docs = await BattingSummary.find({ batsmanName: name, teamInnings: team })
      .sort({ match_id: 1 })
      .lean();

    // Build a map of match_id -> matchDate for quick lookup
    const matchIds = Array.from(new Set(docs.map(d => d.match_id).filter(Boolean)));
    const matchDocs = matchIds.length
      ? await Match.find({ match_id: { $in: matchIds } }).select('match_id matchDate').lean()
      : [];
    const matchDateMap = new Map(matchDocs.map(m => [m.match_id, m.matchDate]));

    // Fetch bowling rows and map by match_id
    const bowlDocs = await BowlingSummary.find({ bowlerName: name, bowlingTeam: team })
      .sort({ match_id: 1 })
      .lean();

    const oversToBalls = (oversStr) => {
      if (oversStr == null) return 0;
      const s = String(oversStr).trim();
      if (s === '' || s === '0') return 0;
      const parts = s.split('.');
      const full = Number(parts[0]) || 0;
      const frac = parts.length > 1 ? Number(parts[1]) || 0 : 0;
      return full * 6 + Math.min(frac, 5);
    };

    const bowlMap = new Map();
    for (const b of bowlDocs) {
      const balls = oversToBalls(b.overs);
      const runsConc = Number(b.runs) || 0;
      const wickets = Number(b.wickets) || 0;
      const dotBalls = Number(b['0s']) || 0;
      const economy = Number(b.economy) || (balls > 0 ? (runsConc * 6) / balls : 0);
      const bowlStrikeRate = wickets > 0 ? balls / wickets : 0;
      const bowlAverage = wickets > 0 ? runsConc / wickets : 0;
      const dotBallPercent = balls > 0 ? (dotBalls / balls) * 100 : 0;
      bowlMap.set(b.match_id, {
        economy: Number(economy.toFixed(2)),
        bowlStrikeRate: Number(bowlStrikeRate.toFixed(2)),
        bowlAverage: Number(bowlAverage.toFixed(2)),
        dotBallPercent: Number(dotBallPercent.toFixed(2)),
      });
    }

    const out = [];
    let cumRuns = 0, cumOuts = 0;
    const ballsWindow = [];
    for (const r of docs) {
      const runs = Number(r.runs) || 0;
      const balls = Number(r.balls) || 0;
      const fours = Number(r['4s']) || 0;
      const sixes = Number(r['6s']) || 0;
      const sr = balls > 0 ? (runs / balls) * 100 : Number(r.SR) || 0;
      const boundaryRuns = fours * 4 + sixes * 6;
      const boundaryPercent = runs > 0 ? (boundaryRuns / runs) * 100 : 0;
      const outFlag = String(r.out || '').toLowerCase().startsWith('out') ? 1 : 0;

      cumRuns += runs;
      cumOuts += outFlag;
      const cumAverage = cumOuts > 0 ? cumRuns / cumOuts : cumRuns; // before first out, equals runs

      ballsWindow.push(balls);
      if (ballsWindow.length > 3) ballsWindow.shift();
      const ballsMA = ballsWindow.length > 0 ? ballsWindow.reduce((a, b) => a + b, 0) / ballsWindow.length : 0;

      out.push({
        match_id: r.match_id,
        match: r.match,
        matchDate: matchDateMap.get(r.match_id) || null,
        runs,
        balls,
        sr: Number(sr.toFixed(2)),
        boundaryPercent: Number(boundaryPercent.toFixed(2)),
        cumAverage: Number(cumAverage.toFixed(2)),
        ballsMA: Number(ballsMA.toFixed(2)),
        economy: bowlMap.get(r.match_id)?.economy ?? null,
        bowlStrikeRate: bowlMap.get(r.match_id)?.bowlStrikeRate ?? null,
        bowlAverage: bowlMap.get(r.match_id)?.bowlAverage ?? null,
        dotBallPercent: bowlMap.get(r.match_id)?.dotBallPercent ?? null,
      });
    }

    // Add bowling-only matches where there was no batting entry
    for (const [mid, vals] of bowlMap.entries()) {
      if (!out.find(o => o.match_id === mid)) {
        out.push({
          match_id: mid,
          match: (matchDateMap.has(mid) ? undefined : undefined),
          matchDate: matchDateMap.get(mid) || null,
          runs: 0,
          balls: 0,
          sr: 0,
          boundaryPercent: 0,
          cumAverage: 0,
          ballsMA: 0,
          economy: vals.economy,
          bowlStrikeRate: vals.bowlStrikeRate,
          bowlAverage: vals.bowlAverage,
          dotBallPercent: vals.dotBallPercent,
        });
      }
    }

    // Sort unified list by match_id order as a fallback
    out.sort((a, b) => String(a.match_id).localeCompare(String(b.match_id)));

    const sliced = out.slice(-Number(limit));
    const summary = {
      average: sliced.length ? Number((sliced.reduce((a, v) => a + v.runs, 0) / Math.max(1, sliced.filter(v => v.cumAverage !== 0).length)).toFixed(2)) : 0,
      strikeRate: sliced.length ? Number((sliced.reduce((a, v) => a + v.sr, 0) / sliced.length).toFixed(2)) : 0,
      boundaryPercent: sliced.length ? Number((sliced.reduce((a, v) => a + v.boundaryPercent, 0) / sliced.length).toFixed(2)) : 0,
      economy: sliced.length ? Number((sliced.reduce((a, v) => a + (v.economy ?? 0), 0) / Math.max(1, sliced.filter(v => v.economy != null).length)).toFixed(2)) : 0,
      bowlStrikeRate: sliced.length ? Number((sliced.reduce((a, v) => a + (v.bowlStrikeRate ?? 0), 0) / Math.max(1, sliced.filter(v => v.bowlStrikeRate != null).length)).toFixed(2)) : 0,
      bowlAverage: sliced.length ? Number((sliced.reduce((a, v) => a + (v.bowlAverage ?? 0), 0) / Math.max(1, sliced.filter(v => v.bowlAverage != null).length)).toFixed(2)) : 0,
      dotBallPercent: sliced.length ? Number((sliced.reduce((a, v) => a + (v.dotBallPercent ?? 0), 0) / Math.max(1, sliced.filter(v => v.dotBallPercent != null).length)).toFixed(2)) : 0,
    };

    res.json({ success: true, data: { name, team, innings: sliced, summary } });
  } catch (error) {
    console.error('Get player performance error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch performance', error: error.message });
  }
};

// Aggregated bowling metrics for Player Analysis (Bowler tab)
export const getBowlingMetrics = async (req, res) => {
  try {
    const { team, page = 1, limit = 500, search } = req.query;
    const filter = {};
    if (team) {
      if (Array.isArray(team)) filter.team = { $in: team.filter(Boolean) };
      else if (typeof team === 'string' && team.includes(',')) filter.team = { $in: team.split(',').map(s => s.trim()).filter(Boolean) };
      else filter.team = team;
    }
    filter['bowling.innings'] = { $gt: 0 };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { team: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      PlayerMetrics.find(filter)
        .select('name team bowling')
        .sort({ 'bowling.wickets': -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      PlayerMetrics.countDocuments(filter),
    ]);

    const pairs = items.map(it => ({ name: it.name, team: it.team }));
    const styles = pairs.length
      ? await Player.find({ $or: pairs.map(p => ({ name: p.name, team: p.team })) }).select('name team bowlingStyle').lean()
      : [];
    const styleMap = new Map(styles.map(s => [`${s.name}__${s.team}`, s.bowlingStyle || '-' ]));

    const list = items.map(it => ({
      name: it.name,
      team: it.team,
      bowlingStyle: styleMap.get(`${it.name}__${it.team}`) || '-',
      innings: it.bowling?.innings ?? 0,
      balls: it.bowling?.balls ?? 0,
      runsConceded: it.bowling?.runsConceded ?? 0,
      wickets: it.bowling?.wickets ?? 0,
      economy: it.bowling?.economy ?? 0,
      bowlAverage: it.bowling?.average ?? 0,
      bowlStrikeRate: it.bowling?.strikeRate ?? 0,
      dotBallPercent: it.bowling?.dotBallPercent ?? 0,
      maidens: it.bowling?.maidens ?? 0,
    }));

    res.json({
      success: true,
      data: {
        items: list,
        pagination: {
          current: Number(page),
          total: Math.ceil(total / Number(limit)),
          count: list.length,
          totalItems: total,
        },
      },
    });
  } catch (error) {
    console.error('Get bowling metrics error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch bowling metrics', error: error.message });
  }
};

// Fetch PlayerMetrics for specific name/team pairs (used by Best XI manual tab)
export const getMetricsByPairs = async (req, res) => {
  try {
    const { pairs } = req.body || {};
    if (!Array.isArray(pairs) || pairs.length === 0) {
      return res.status(400).json({ success: false, message: 'pairs array is required' });
    }
    const sanitized = pairs
      .map(p => ({ name: String(p.name || '').trim(), team: String(p.team || '').trim() }))
      .filter(p => p.name && p.team);
    if (!sanitized.length) {
      return res.json({ success: true, data: { items: [] } });
    }
    const docs = await PlayerMetrics.find({ $or: sanitized })
      .select('name team batting bowling')
      .lean();
    res.json({ success: true, data: { items: docs } });
  } catch (error) {
    console.error('Get metrics by pairs error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch metrics', error: error.message });
  }
};
