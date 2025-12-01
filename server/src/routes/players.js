import express from 'express';
import {
  getAllPlayers,
  getPlayerById,
  createPlayer,
  updatePlayer,
  deletePlayer,
  getPlayerStats,
  getTeams,
  getPlayerPerformance,
  getBowlingMetrics,
  getMetricsByPairs
} from '../controllers/playerController.js';
import { authenticateToken, requireAdmin, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes (with optional auth)
router.get('/', optionalAuth, getAllPlayers);
router.get('/stats', optionalAuth, getPlayerStats);
router.get('/teams', getTeams);
router.get('/performance', optionalAuth, getPlayerPerformance);
router.get('/bowling-metrics', optionalAuth, getBowlingMetrics);
router.post('/metrics-by-pairs', optionalAuth, getMetricsByPairs);
router.get('/:id', optionalAuth, getPlayerById);

// Admin only routes
router.post('/', authenticateToken, requireAdmin, createPlayer);
router.put('/:id', authenticateToken, requireAdmin, updatePlayer);
router.delete('/:id', authenticateToken, requireAdmin, deletePlayer);

export default router;
