const User = require('../models/User');
const Team = require('../models/Team');
const Tournament = require('../models/Tournament');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { role, search, page = 1, limit = 20 } = req.query;

  const query = {};

  if (role) {
    query.role = role;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const users = await User.find(query)
    .populate('assignedTeam', 'name shortName')
    .select('-password')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

  const total = await User.countDocuments(query);

  res.json({
    success: true,
    data: users,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit))
    }
  });
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private/Admin
exports.getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate('assignedTeam', 'name shortName logo')
    .populate('assignedTournaments', 'name season status');

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  res.json({
    success: true,
    data: user.toPublicJSON()
  });
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private/Admin
exports.updateUser = asyncHandler(async (req, res) => {
  const { name, email, phone, role, isActive } = req.body;

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Check if email is being changed and if it's already in use
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Email already in use'
      });
    }
    user.email = email;
  }

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (role) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;

  await user.save();

  res.json({
    success: true,
    data: user.toPublicJSON()
  });
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Prevent admin from deleting themselves
  if (user._id.toString() === req.user.id) {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete your own account'
    });
  }

  await user.deleteOne();

  res.json({
    success: true,
    message: 'User deleted successfully'
  });
});

// @desc    Update user role
// @route   PUT /api/users/:id/role
// @access  Private/Admin
exports.updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  if (!role) {
    return res.status(400).json({
      success: false,
      error: 'Role is required'
    });
  }

  const validRoles = ['admin', 'auctioneer', 'team_owner', 'scorer', 'viewer'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid role'
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  res.json({
    success: true,
    data: user.toPublicJSON()
  });
});

// @desc    Toggle user status (active/inactive)
// @route   PUT /api/users/:id/status
// @access  Private/Admin
exports.toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Prevent admin from deactivating themselves
  if (user._id.toString() === req.user.id) {
    return res.status(400).json({
      success: false,
      error: 'Cannot deactivate your own account'
    });
  }

  user.isActive = !user.isActive;
  await user.save();

  res.json({
    success: true,
    data: user.toPublicJSON()
  });
});

// @desc    Assign user to team
// @route   PUT /api/users/:id/assign-team
// @access  Private/Admin
exports.assignTeam = asyncHandler(async (req, res) => {
  const { teamId } = req.body;

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  if (teamId) {
    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Team not found'
      });
    }

    // Update team owner
    team.owner = user._id;
    await team.save();
  }

  user.assignedTeam = teamId || null;
  await user.save();

  const updatedUser = await User.findById(user._id)
    .populate('assignedTeam', 'name shortName logo');

  res.json({
    success: true,
    data: updatedUser.toPublicJSON()
  });
});

// @desc    Assign user to tournament
// @route   PUT /api/users/:id/assign-tournament
// @access  Private/Admin
exports.assignTournament = asyncHandler(async (req, res) => {
  const { tournamentId, action = 'add' } = req.body;

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  const tournament = await Tournament.findById(tournamentId);
  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  if (action === 'add') {
    if (!user.assignedTournaments.includes(tournamentId)) {
      user.assignedTournaments.push(tournamentId);
    }
  } else if (action === 'remove') {
    user.assignedTournaments = user.assignedTournaments.filter(
      t => t.toString() !== tournamentId
    );
  }

  await user.save();

  const updatedUser = await User.findById(user._id)
    .populate('assignedTournaments', 'name season status');

  res.json({
    success: true,
    data: updatedUser.toPublicJSON()
  });
});
