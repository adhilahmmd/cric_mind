import csvtojson from 'csvtojson';
import Player from '../models/Player.js';
import fs from 'fs';

export const uploadCSV = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No CSV file uploaded'
      });
    }

    const filePath = req.file.path;
    
    // Convert CSV to JSON
    const jsonArray = await csvtojson().fromFile(filePath);
    
    if (jsonArray.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'CSV file is empty or invalid'
      });
    }

    // Process and validate data
    const playersData = [];
    const errors = [];

    for (let i = 0; i < jsonArray.length; i++) {
      const row = jsonArray[i];
      
      try {
        // Map CSV columns to Player schema
        const playerData = {
          name: row.name || row.Name || row.player_name,
          team: row.team || row.Team,
          role: mapRole(row.role || row.Role || row.playing_role),
          battingStyle: row.batting_style || row.battingStyle,
          bowlingStyle: row.bowling_style || row.bowlingStyle,
          matches: parseInt(row.matches || row.Matches || 0),
          runs: parseInt(row.runs || row.Runs || 0),
          wickets: parseInt(row.wickets || row.Wickets || 0),
          average: parseFloat(row.average || row.Average || 0),
          strikeRate: parseFloat(row.strike_rate || row.strikeRate || row.StrikeRate || 0),
          economy: parseFloat(row.economy || row.Economy || 0),
          centuries: parseInt(row.centuries || row.Centuries || 0),
          halfCenturies: parseInt(row.half_centuries || row.halfCenturies || 0),
          bestBowling: row.best_bowling || row.bestBowling || '0/0'
        };

        // Validate required fields
        if (!playerData.name || !playerData.team || !playerData.role) {
          errors.push(`Row ${i + 1}: Missing required fields (name, team, role)`);
          continue;
        }

        playersData.push(playerData);
      } catch (error) {
        errors.push(`Row ${i + 1}: ${error.message}`);
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    if (playersData.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid player data found in CSV',
        errors
      });
    }

    // Insert or update players in database
    const results = {
      created: 0,
      updated: 0,
      errors: [...errors]
    };

    for (const playerData of playersData) {
      try {
        const existingPlayer = await Player.findOne({ 
          name: playerData.name, 
          team: playerData.team 
        });

        if (existingPlayer) {
          await Player.findByIdAndUpdate(existingPlayer._id, playerData);
          results.updated++;
        } else {
          await Player.create(playerData);
          results.created++;
        }
      } catch (error) {
        results.errors.push(`Failed to save ${playerData.name}: ${error.message}`);
      }
    }

    res.json({
      success: true,
      message: 'CSV upload processed successfully',
      data: {
        totalProcessed: playersData.length,
        created: results.created,
        updated: results.updated,
        errors: results.errors
      }
    });

  } catch (error) {
    // Clean up file if it exists
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error('File cleanup error:', cleanupError);
      }
    }

    console.error('CSV upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process CSV upload',
      error: error.message
    });
  }
};

// Helper function to map role variations to standard roles
function mapRole(role) {
  if (!role) return 'All-rounder';
  
  const roleStr = role.toString().toLowerCase();
  
  if (roleStr.includes('bat')) return 'Batsman';
  if (roleStr.includes('bowl')) return 'Bowler';
  if (roleStr.includes('keep') || roleStr.includes('wk')) return 'Wicketkeeper';
  if (roleStr.includes('all')) return 'All-rounder';
  
  // Default mapping
  switch (roleStr) {
    case 'batsman':
    case 'batter':
      return 'Batsman';
    case 'bowler':
      return 'Bowler';
    case 'wicketkeeper':
    case 'keeper':
    case 'wk':
      return 'Wicketkeeper';
    case 'all-rounder':
    case 'allrounder':
    case 'all rounder':
      return 'All-rounder';
    default:
      return 'All-rounder';
  }
}

export const getUploadHistory = async (req, res) => {
  try {
    // This would typically come from a separate UploadLog model
    // For now, return basic info
    const totalPlayers = await Player.countDocuments();
    const lastUpdated = await Player.findOne().sort({ updatedAt: -1 }).select('updatedAt');

    res.json({
      success: true,
      data: {
        totalPlayers,
        lastUpdated: lastUpdated?.updatedAt || null,
        // In a real app, you'd track upload history in a separate collection
        uploadHistory: []
      }
    });
  } catch (error) {
    console.error('Get upload history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upload history',
      error: error.message
    });
  }
};
