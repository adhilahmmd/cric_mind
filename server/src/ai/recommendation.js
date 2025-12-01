import Player from '../models/Player.js';
import PlayerMetrics from '../models/PlayerMetrics.js';

/**
 * Generate Best Playing XI based on player statistics
 * This is a placeholder implementation for future ML integration
 */
export const generateBestXI = async (filters = {}) => {
  try {
    const { team, matchType = 'all' } = filters;

    // Build query
    const query = {};
    if (team) {
      if (Array.isArray(team)) {
        const arr = team.filter(Boolean);
        if (arr.length) query.team = { $in: arr };
      } else if (typeof team === 'string' && team.includes(',')) {
        const arr = team.split(',').map(s => s.trim()).filter(Boolean);
        if (arr.length) query.team = { $in: arr };
      } else {
        query.team = team;
      }
    }

    // Get all players
    const allPlayers = await Player.find(query).sort({ runs: -1, wickets: -1 });

    if (allPlayers.length === 0) {
      return {
        success: false,
        message: 'No players found for the given criteria'
      };
    }

    // Simple algorithm to select best XI
    const bestXI = {
      batsmen: [],
      allRounders: [],
      bowlers: [],
      wicketkeeper: null
    };

    // Select wicketkeeper (best by runs among wicketkeepers)
    const wicketkeepers = allPlayers.filter(p => p.role === 'Wicketkeeper');
    if (wicketkeepers.length > 0) {
      bestXI.wicketkeeper = wicketkeepers.sort((a, b) => b.runs - a.runs)[0];
    }

    // Select top batsmen (excluding selected wicketkeeper)
    const batsmen = allPlayers.filter(p => 
      p.role === 'Batsman' && 
      (!bestXI.wicketkeeper || p._id.toString() !== bestXI.wicketkeeper._id.toString())
    );
    bestXI.batsmen = batsmen.slice(0, 4); // Top 4 batsmen

    // Select all-rounders
    const allRounders = allPlayers.filter(p => 
      p.role === 'All-rounder' &&
      (!bestXI.wicketkeeper || p._id.toString() !== bestXI.wicketkeeper._id.toString())
    );
    bestXI.allRounders = allRounders.slice(0, 3); // Top 3 all-rounders

    // Select bowlers
    const bowlers = allPlayers.filter(p => 
      p.role === 'Bowler' &&
      (!bestXI.wicketkeeper || p._id.toString() !== bestXI.wicketkeeper._id.toString())
    );
    bestXI.bowlers = bowlers.slice(0, 3); // Top 3 bowlers

    // Compile final XI with per-team cap (max 7)
    const finalXI = [];
    const teamCounts = Object.create(null);
    const tryAdd = (p) => {
      if (!p) return;
      const team = String(p.team || 'Unknown');
      const count = teamCounts[team] || 0;
      if (count >= 7) return; // respect cap
      finalXI.push(p);
      teamCounts[team] = count + 1;
    };

    if (bestXI.wicketkeeper) tryAdd(bestXI.wicketkeeper);
    bestXI.batsmen.forEach(tryAdd);
    bestXI.allRounders.forEach(tryAdd);
    bestXI.bowlers.forEach(tryAdd);

    // If we don't have 11 players, fill with remaining best players
    if (finalXI.length < 11) {
      const selectedIds = new Set(finalXI.map(p => p._id.toString()));
      const remaining = allPlayers.filter(p => !selectedIds.has(p._id.toString()));
      for (const p of remaining) {
        if (finalXI.length >= 11) break;
        const team = String(p.team || 'Unknown');
        const count = teamCounts[team] || 0;
        if (count >= 7) continue;
        tryAdd(p);
        selectedIds.add(p._id.toString());
      }
      // Fallback: if still not 11 (e.g., all remaining exceed cap), fill ignoring cap
      if (finalXI.length < 11) {
        for (const p of remaining) {
          if (finalXI.length >= 11) break;
          if (selectedIds.has(p._id.toString())) continue;
          finalXI.push(p);
          selectedIds.add(p._id.toString());
        }
      }
    }

    // Work with exactly XI players
    const xi = finalXI.slice(0, 11);
    const XI_COUNT = 11;

    // Calculate team stats (basic totals)
    const teamStatsBase = {
      totalRuns: xi.reduce((sum, p) => sum + (p.runs || 0), 0),
      totalWickets: xi.reduce((sum, p) => sum + (p.wickets || 0), 0),
    };

    // Enrich from PlayerMetrics to compute DAX-like team measures
    const pairs = xi.map(p => ({ name: (p.name || '').trim(), team: (p.team || '').trim() })).filter(p => p.name && p.team);
    let metricsMap = new Map();
    if (pairs.length) {
      const metricDocs = await PlayerMetrics.find({ $or: pairs })
        .select('name team batting bowling')
        .lean();
      metricsMap = new Map(
        metricDocs.map(m => [
          `${String(m.name || '').trim().toLowerCase()}__${String(m.team || '').trim().toLowerCase()}`,
          m
        ])
      );
    }

    // Collect per-player values safely
    const vals = xi.map(p => {
      const key = `${String(p.name || '').trim().toLowerCase()}__${String(p.team || '').trim().toLowerCase()}`;
      const m = metricsMap.get(key);
      const bat = m?.batting || {};
      const bowl = m?.bowling || {};
      const avgBallsFaced = bat.innings > 0 ? (bat.balls || 0) / bat.innings : 0;
      return {
        battingAverage: Number(bat.average || 0),
        strikeRate: Number(bat.strikeRate || 0),
        avgBallsFaced: Number(avgBallsFaced || 0),
        bowlAverage: Number(bowl.average || 0),
        bowlStrikeRate: Number(bowl.strikeRate || 0),
        economy: Number(bowl.economy || 0),
        dotBallPercent: Number(bowl.dotBallPercent || 0),
      };
    });

    const teamStats = {
      ...teamStatsBase,
      battingAverage: Number((vals.reduce((s, v) => s + (Number.isFinite(v.battingAverage) ? v.battingAverage : 0), 0) / XI_COUNT).toFixed(2)),
      strikeRate: Number((vals.reduce((s, v) => s + (Number.isFinite(v.strikeRate) ? v.strikeRate : 0), 0) / XI_COUNT).toFixed(2)),
      avgBallsFaced: Number((vals.reduce((s, v) => s + (Number.isFinite(v.avgBallsFaced) ? v.avgBallsFaced : 0), 0) / XI_COUNT).toFixed(2)),
      bowlAverage: Number((vals.reduce((s, v) => s + (Number.isFinite(v.bowlAverage) ? v.bowlAverage : 0), 0) / XI_COUNT).toFixed(2)),
      bowlStrikeRate: Number((vals.reduce((s, v) => s + (Number.isFinite(v.bowlStrikeRate) ? v.bowlStrikeRate : 0), 0) / XI_COUNT).toFixed(2)),
      economy: Number((vals.reduce((s, v) => s + (Number.isFinite(v.economy) ? v.economy : 0), 0) / XI_COUNT).toFixed(2)),
      dotBallPercent: Number((vals.reduce((s, v) => s + (Number.isFinite(v.dotBallPercent) ? v.dotBallPercent : 0), 0) / XI_COUNT).toFixed(2)),
    };

    return {
      success: true,
      data: {
        bestXI: xi, // Exactly 11 players
        teamComposition: {
          batsmen: bestXI.batsmen.length,
          allRounders: bestXI.allRounders.length,
          bowlers: bestXI.bowlers.length,
          wicketkeeper: bestXI.wicketkeeper ? 1 : 0
        },
        teamStats,
        algorithm: 'Basic Statistical Selection',
        generatedAt: new Date()
      }
    };

  } catch (error) {
    console.error('AI Recommendation error:', error);
    return {
      success: false,
      message: 'Failed to generate Best XI',
      error: error.message
    };
  }
};

/**
 * Get player recommendations based on role and performance
 */
export const getPlayerRecommendations = async (role, limit = 5) => {
  try {
    const query = role ? { role } : {};
    
    const recommendations = await Player.find(query)
      .sort({ runs: -1, wickets: -1, average: -1 })
      .limit(limit);

    return {
      success: true,
      data: {
        recommendations,
        role,
        criteria: 'Based on runs, wickets, and batting average'
      }
    };
  } catch (error) {
    console.error('Player recommendations error:', error);
    return {
      success: false,
      message: 'Failed to get player recommendations',
      error: error.message
    };
  }
};

/**
 * Compare players and suggest better alternatives
 */
export const compareAndSuggest = async (playerIds) => {
  try {
    const players = await Player.find({ _id: { $in: playerIds } });
    
    if (players.length < 2) {
      return {
        success: false,
        message: 'At least 2 players required for comparison'
      };
    }

    // Simple comparison based on key stats
    const comparison = players.map(player => ({
      player,
      score: calculatePlayerScore(player)
    })).sort((a, b) => b.score - a.score);

    return {
      success: true,
      data: {
        comparison,
        recommendation: comparison[0].player,
        reason: 'Based on overall performance score'
      }
    };
  } catch (error) {
    console.error('Compare players error:', error);
    return {
      success: false,
      message: 'Failed to compare players',
      error: error.message
    };
  }
};

// Helper function to calculate player score
function calculatePlayerScore(player) {
  let score = 0;
  
  // Batting contribution
  score += (player.runs || 0) * 0.1;
  score += (player.average || 0) * 2;
  score += (player.strikeRate || 0) * 0.5;
  
  // Bowling contribution
  score += (player.wickets || 0) * 5;
  if (player.economy > 0) {
    score += (10 - player.economy) * 2; // Lower economy is better
  }
  
  // Recent form
  if (player.last5Scores && player.last5Scores.length > 0) {
    const recentAvg = player.last5Scores.reduce((a, b) => a + b, 0) / player.last5Scores.length;
    score += recentAvg * 0.5;
  }
  
  return Math.round(score * 100) / 100;
}
