import express from 'express';
import { generateBestXI, getPlayerRecommendations, compareAndSuggest } from '../ai/recommendation.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get Best XI recommendation
router.get('/best-xi', optionalAuth, async (req, res) => {
  try {
    const { team, matchType } = req.query;
    const result = await generateBestXI({ team, matchType });
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Best XI API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate Best XI',
      error: error.message
    });
  }
});

// Get player recommendations by role
router.get('/recommendations', optionalAuth, async (req, res) => {
  try {
    const { role, limit } = req.query;
    const result = await getPlayerRecommendations(role, parseInt(limit) || 5);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Recommendations API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recommendations',
      error: error.message
    });
  }
});

// Compare players
router.post('/compare', optionalAuth, async (req, res) => {
  try {
    const { playerIds } = req.body;
    
    if (!playerIds || !Array.isArray(playerIds)) {
      return res.status(400).json({
        success: false,
        message: 'playerIds array is required'
      });
    }

    const result = await compareAndSuggest(playerIds);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Compare API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to compare players',
      error: error.message
    });
  }
});

export default router;
