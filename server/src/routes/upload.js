import express from 'express';
import multer from 'multer';
import { uploadCSV, getUploadHistory } from '../controllers/uploadController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'players-' + uniqueSuffix + '.csv');
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Admin only routes
router.post('/csv', authenticateToken, requireAdmin, upload.single('csvFile'), uploadCSV);
router.get('/history', authenticateToken, requireAdmin, getUploadHistory);

export default router;
