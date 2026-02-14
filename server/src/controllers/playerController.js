const Player = require('../models/Player');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const { asyncHandler } = require('../middleware/errorHandler');
const { deleteImage, getPublicIdFromUrl } = require('../config/cloudinary');
const csv = require('csv-parser');
const { Readable } = require('stream');

// @desc    Get players by tournament
// @route   GET /api/players/tournament/:tournamentId
// @access  Public
exports.getPlayersByTournament = asyncHandler(async (req, res) => {
  const { 
    status, 
    role, 
    team, 
    search,
    page = 1, 
    limit = 50,
    sortBy = 'name',
    sortOrder = 'asc'
  } = req.query;

  const query = { tournament: req.params.tournamentId };

  if (status) query.status = status;
  if (role) query.role = role;
  if (team) query.team = team === 'null' ? null : team;
  
  if (search) {
    const regex = { $regex: search, $options: 'i' };
    query.$or = [
      { name: regex },
      { email: regex }
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const sortOptions = {};
  sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

  const players = await Player.find(query)
    .populate('team', 'name shortName logo')
    .skip(skip)
    .limit(parseInt(limit))
    .sort(sortOptions);

  const total = await Player.countDocuments(query);

  // Get counts by status
  const statusCounts = await Player.aggregate([
    { $match: { tournament: require('mongoose').Types.ObjectId.createFromHexString(req.params.tournamentId) } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  res.json({
    success: true,
    data: players,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit))
    },
    statusCounts: statusCounts.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {})
  });
});

// @desc    Get single player
// @route   GET /api/players/:id
// @access  Public
exports.getPlayer = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id)
    .populate('tournament', 'name season')
    .populate('team', 'name shortName logo primaryColor');

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  res.json({
    success: true,
    data: player
  });
});

// @desc    Get player detailed stats
// @route   GET /api/players/:id/stats
// @access  Public
exports.getPlayerStats = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id)
    .populate('team', 'name shortName logo');

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  // Recalculate stats
  player.calculateStats();

  res.json({
    success: true,
    data: {
      player: {
        id: player._id,
        name: player.name,
        photo: player.photo,
        role: player.role,
        team: player.team
      },
      stats: player.stats
    }
  });
});

// @desc    Create player
// @route   POST /api/players
// @access  Private/Admin
exports.createPlayer = asyncHandler(async (req, res) => {
  const { tournament: tournamentId } = req.body;

  // Check tournament exists
  const tournament = await Tournament.findById(tournamentId);
  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Check if players are locked
  if (tournament.locks.playersLocked) {
    return res.status(400).json({
      success: false,
      error: 'Players are locked for this tournament'
    });
  }

  const player = await Player.create(req.body);

  res.status(201).json({
    success: true,
    data: player
  });
});

// @desc    Update player
// @route   PUT /api/players/:id
// @access  Private/Admin
exports.updatePlayer = asyncHandler(async (req, res) => {
  let player = await Player.findById(req.params.id);

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  // Check tournament lock
  const tournament = await Tournament.findById(player.tournament);
  if (tournament && tournament.locks.playersLocked && player.status !== 'available') {
    return res.status(400).json({
      success: false,
      error: 'Cannot update player after auction'
    });
  }

  // Prevent certain field updates after sold
  if (player.status === 'sold') {
    delete req.body.basePrice;
    delete req.body.team;
    delete req.body.soldPrice;
    delete req.body.status;
  }

  // If dateOfBirth is provided, auto-calculate age
  if (req.body.dateOfBirth && req.body.dateOfBirth.trim()) {
    const dob = new Date(req.body.dateOfBirth);
    if (!isNaN(dob.getTime())) {
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      
      if (age > 0) {
        req.body.age = age;
      }
    }
  }

  player = await Player.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.json({
    success: true,
    data: player
  });
});

// @desc    Delete player
// @route   DELETE /api/players/:id
// @access  Private/Admin
exports.deletePlayer = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  // Check if player is sold
  if (player.status === 'sold') {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete a sold player'
    });
  }

  // Delete photo from Cloudinary
  if (player.photo) {
    const publicId = getPublicIdFromUrl(player.photo);
    await deleteImage(publicId);
  }

  await player.deleteOne();

  res.json({
    success: true,
    message: 'Player deleted successfully'
  });
});

// @desc    Bulk upload players from CSV
// @route   POST /api/players/bulk-upload/:tournamentId
// @access  Private/Admin
// Helper function to calculate age from date of birth
const calculateAgeFromDOB = (dobString) => {
  if (!dobString) return undefined;
  
  // Parse date - handles formats like DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD
  let dob;
  if (dobString.includes('/')) {
    const parts = dobString.split('/');
    if (parts.length === 3) {
      // Check if format is DD/MM/YYYY or YYYY/MM/DD
      if (parseInt(parts[0]) > 31) {
        // YYYY/MM/DD format
        dob = new Date(`${parts[0]}-${parts[1]}-${parts[2]}`);
      } else {
        // DD/MM/YYYY format
        dob = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      }
    }
  } else if (dobString.includes('-')) {
    // Handle YYYY-MM-DD or DD-MM-YYYY
    const parts = dobString.split('-');
    if (parts.length === 3) {
      if (parseInt(parts[0]) > 31) {
        dob = new Date(dobString); // YYYY-MM-DD format
      } else {
        dob = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      }
    }
  } else {
    dob = new Date(dobString);
  }
  
  if (isNaN(dob.getTime())) return undefined;
  
  // Calculate age
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  
  return age > 0 ? age : undefined;
};

exports.bulkUpload = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  if (tournament.locks.playersLocked) {
    return res.status(400).json({
      success: false,
      error: 'Players are locked for this tournament'
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'Please upload a CSV file'
    });
  }

  const results = [];
  const errors = [];

  // Parse CSV from buffer
  const stream = Readable.from(req.file.buffer.toString());
  
  await new Promise((resolve, reject) => {
    stream
      .pipe(csv())
      .on('data', (row) => {
        results.push(row);
      })
      .on('end', resolve)
      .on('error', reject);
  });

  // Process each row
  const created = [];
  const skipped = [];

  for (let i = 0; i < results.length; i++) {
    const row = results[i];
    try {
      // Create a normalized row object with trimmed keys to handle spaces in CSV headers
      const normalizedRow = {};
      Object.keys(row).forEach(key => {
        normalizedRow[key.trim()] = row[key];
      });

      // Parse date of birth and calculate age
      const dobString = normalizedRow['Date of Birth'] || normalizedRow.dateOfBirth || normalizedRow['date_of_birth'];
      
      // Convert DOB string to proper date format
      let parsedDOB = undefined;
      if (dobString && dobString.trim()) {
        let dob;
        if (dobString.includes('/')) {
          const parts = dobString.split('/');
          if (parts.length === 3) {
            // Check if format is DD/MM/YYYY or YYYY/MM/DD
            if (parseInt(parts[0]) > 31) {
              // YYYY/MM/DD format
              dob = new Date(`${parts[0]}-${parts[1]}-${parts[2]}`);
            } else {
              // DD/MM/YYYY format
              dob = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
            }
          }
        } else if (dobString.includes('-')) {
          // Handle YYYY-MM-DD or DD-MM-YYYY
          const parts = dobString.split('-');
          if (parts.length === 3) {
            if (parseInt(parts[0]) > 31) {
              dob = new Date(dobString); // YYYY-MM-DD format
            } else {
              dob = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
            }
          }
        } else {
          dob = new Date(dobString);
        }
        
        if (dob && !isNaN(dob.getTime())) {
          parsedDOB = dob;
        }
      }
      
      const calculatedAge = calculateAgeFromDOB(dobString);

      // Map CSV columns to player fields (with normalized keys)
      const playerData = {
        name: normalizedRow.name || normalizedRow.Name,
        tournament: tournament._id,
        role: (normalizedRow.role || normalizedRow.Role || 'BAT').toUpperCase(),
        location: (normalizedRow.Location || normalizedRow.location || '').trim(),
        basePrice: parseInt(normalizedRow.basePrice || normalizedRow.base_price || normalizedRow['Base Price']) || 100000,
        battingStyle: normalizedRow.battingStyle || normalizedRow.batting_style || normalizedRow['Batting Style'] || 'right_hand',
        bowlingStyle: normalizedRow.bowlingStyle || normalizedRow.bowling_style || normalizedRow['Bowling Style'] || 'none',
        phone: (normalizedRow['Phone Number'] || normalizedRow.phone || normalizedRow.Phone || '').trim(),
        email: (normalizedRow['Email Address'] || normalizedRow.email || normalizedRow.Email || '').trim()
      };

      // Set age (calculated from DOB)
      if (calculatedAge) {
        playerData.age = calculatedAge;
        playerData.dateOfBirth = parsedDOB;
      }

      // Add photo if provided in CSV
      const photoUrl = normalizedRow['Player Profile Photo'] || normalizedRow.photo || normalizedRow.Photo || normalizedRow.photoUrl || normalizedRow.photo_url;
      if (photoUrl && photoUrl.trim() && photoUrl.trim().toLowerCase() !== 'file') {
        // Validate URL format
        try {
          new URL(photoUrl);
          playerData.photo = photoUrl;
        } catch (urlError) {
          // Photo URL invalid, skip it (will use default)
        }
      }

      // Validate required fields
      if (!playerData.name || !playerData.name.trim()) {
        skipped.push({ row: i + 1, reason: 'Name is required' });
        continue;
      }

      if (!['BAT', 'BOWL', 'AR', 'WK'].includes(playerData.role)) {
        skipped.push({ row: i + 1, reason: `Invalid role: ${playerData.role}` });
        continue;
      }

      const player = await Player.create(playerData);
      created.push(player);
    } catch (error) {
      skipped.push({ row: i + 1, reason: error.message });
    }
  }

  res.json({
    success: true,
    data: {
      total: results.length,
      created: created.length,
      skipped: skipped.length,
      errors: skipped
    }
  });
});

// @desc    Upload player photo
// @route   POST /api/players/:id/photo
// @access  Private/Admin
exports.uploadPhoto = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'Please upload a file'
    });
  }

  // Delete old photo if exists
  if (player.photo) {
    const publicId = getPublicIdFromUrl(player.photo);
    await deleteImage(publicId);
  }

  player.photo = req.file.path;
  await player.save();

  res.json({
    success: true,
    data: { photo: player.photo }
  });
});

// @desc    Update player status
// @route   PUT /api/players/:id/status
// @access  Private/Admin or Auctioneer
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status, teamId, soldPrice } = req.body;
  const player = await Player.findById(req.params.id);

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  const validStatuses = ['available', 'sold', 'unsold', 'reserve'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid status'
    });
  }

  // If marking as sold, require team and price
  if (status === 'sold') {
    if (!teamId || !soldPrice) {
      return res.status(400).json({
        success: false,
        error: 'Team and sold price are required when marking as sold'
      });
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Team not found'
      });
    }

    player.team = teamId;
    player.soldPrice = soldPrice;
  }

  // If changing from sold to something else, remove from team
  if (player.status === 'sold' && status !== 'sold') {
    // Refund to team
    if (player.team) {
      const team = await Team.findById(player.team);
      if (team) {
        team.budget.spent -= player.soldPrice || 0;
        team.squad = team.squad.filter(
          s => s.player.toString() !== player._id.toString()
        );
        await team.save();
      }
    }
    player.team = null;
    player.soldPrice = null;
  }

  player.status = status;
  await player.save();

  res.json({
    success: true,
    data: player
  });
});
