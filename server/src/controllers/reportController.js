const PDFDocument = require('pdfkit');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const Match = require('../models/Match');
const Auction = require('../models/Auction');
const { asyncHandler } = require('../middleware/errorHandler');

// Helper function to format currency
const formatCurrency = (amount) => {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString()}`;
};

// Helper function to fetch image as buffer
const https = require('https');
const http = require('http');

const fetchImageBuffer = (url) => {
  return new Promise((resolve, reject) => {
    if (!url) {
      resolve(null);
      return;
    }
    
    const protocol = url.startsWith('https') ? https : http;
    
    protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        resolve(null);
        return;
      }
      
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve(Buffer.concat(chunks)));
      response.on('error', () => resolve(null));
    }).on('error', () => resolve(null));
  });
};

// @desc    Generate registered players report PDF with photos
// @route   GET /api/reports/players/:tournamentId
// @access  Private/Admin or Auctioneer
exports.generatePlayersReport = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const players = await Player.find({ tournament: tournament._id })
    .sort({ name: 1 })
    .populate('team', 'name shortName');

  const doc = new PDFDocument({ margin: 30, size: 'A4', landscape: true });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=players-${tournament.shortName || tournament.name}-${Date.now()}.pdf`);

  doc.pipe(res);

  // Title Page
  doc.fontSize(28).font('Helvetica-Bold').text(tournament.name, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(18).font('Helvetica').text('Registered Players', { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(12).text(`Season: ${tournament.season}`, { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(10).text(`Total Players: ${players.length}`, { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(8).fillColor('#666666').text(`Generated on ${new Date().toLocaleString()}`, { align: 'center' });
  doc.fillColor('#000000');
  
  // Display all players
  doc.moveDown(2);
  doc.fontSize(12).font('Helvetica-Bold').text('Player Details', { align: 'center' });
  doc.moveDown(0.8);
  doc.fontSize(9).font('Helvetica');

  // Display players with photos in table format - LANDSCAPE
  const photoSize = 80;
  const photoColWidth = photoSize + 2;
  const numberColWidth = 22;
  const nameColWidth = 100;
  const roleColWidth = 35;
  const locationColWidth = 60;
  const phoneColWidth = 70;
  const ageColWidth = 28;
  const dobColWidth = 65;
  
  // Table header
  const headerY = doc.y;
  doc.fontSize(7).font('Helvetica-Bold').fillColor('#1f2937');
  doc.rect(30, headerY - 2, 750, 18).fill('#d1d5db');
  doc.fillColor('#000000');
  
  let headerX = 32;
  doc.text('Photo', headerX, headerY + 4, { width: photoColWidth });
  headerX += photoColWidth + 1;
  doc.text('#', headerX, headerY + 4, { width: numberColWidth });
  headerX += numberColWidth + 1;
  doc.text('Player Name', headerX, headerY + 4, { width: nameColWidth });
  headerX += nameColWidth + 1;
  doc.text('Role', headerX, headerY + 4, { width: roleColWidth });
  headerX += roleColWidth + 1;
  doc.text('Location', headerX, headerY + 4, { width: locationColWidth });
  headerX += locationColWidth + 1;
  doc.text('Mobile #', headerX, headerY + 4, { width: phoneColWidth });
  headerX += phoneColWidth + 1;
  doc.text('Age', headerX, headerY + 4, { width: ageColWidth });
  headerX += ageColWidth + 1;
  doc.text('DOB', headerX, headerY + 4, { width: dobColWidth });
  
  let y = headerY + 20;
  doc.fontSize(6.5).font('Helvetica');
  
  for (let i = 0; i < players.length; i++) {
    const player = players[i];
    
    // Check if we need to add a new page
    if (y + photoSize + 2 > 545) {
      doc.addPage();
      doc.fontSize(10).font('Helvetica-Bold').text('Player Details (continued)', { align: 'center' });
      doc.moveDown(0.5);
      y = doc.y;
    }
    
    // Alternate row colors
    if (i % 2 === 0) {
      doc.rect(30, y - 2, 750, photoSize + 2).fill('#f3f4f6');
      doc.fillColor('#000000');
    }
    
    let x = 32;
    
    // Photo thumbnail - LARGER size (80x80)
    if (player.photo) {
      try {
        const photoBuffer = await fetchImageBuffer(player.photo);
        if (photoBuffer) {
          doc.image(photoBuffer, x, y, { width: photoSize, height: photoSize });
        } else {
          doc.rect(x, y, photoSize, photoSize).stroke('#cbd5e1');
        }
      } catch (error) {
        doc.rect(x, y, photoSize, photoSize).stroke('#cbd5e1');
      }
    } else {
      doc.rect(x, y, photoSize, photoSize).stroke('#cbd5e1');
    }
    
    x += photoColWidth + 1;
    const photoMidY = y + (photoSize / 2) - 3;
    
    // Serial number
    doc.text((i + 1).toString(), x, photoMidY, { width: numberColWidth });
    x += numberColWidth + 1;
    
    // Player name
    doc.font('Helvetica-Bold').text(player.name, x, photoMidY, { width: nameColWidth });
    doc.font('Helvetica');
    x += nameColWidth + 1;
    
    // Role with color coding
    const roleColors = { BAT: '#2563eb', BOWL: '#22c55e', AR: '#9333ea', WK: '#f59e0b' };
    doc.fillColor(roleColors[player.role] || '#6b7280').text(player.role, x, photoMidY, { width: roleColWidth });
    doc.fillColor('#000000');
    x += roleColWidth + 1;
    
    // Location
    doc.text(player.location || '-', x, photoMidY, { width: locationColWidth });
    x += locationColWidth + 1;
    
    // Phone/Mobile
    doc.text(player.phone || '-', x, photoMidY, { width: phoneColWidth });
    x += phoneColWidth + 1;
    
    // Age
    doc.text(player.age ? player.age.toString() : '-', x, photoMidY, { width: ageColWidth, align: 'center' });
    x += ageColWidth + 1;
    
    // Date of Birth
    if (player.dateOfBirth) {
      const dob = new Date(player.dateOfBirth);
      const dobStr = dob.toLocaleDateString('en-GB');
      doc.text(dobStr, x, photoMidY, { width: dobColWidth });
    } else {
      doc.text('-', x, photoMidY, { width: dobColWidth });
    }
    
    y += photoSize + 4;
  }

  // Footer on each page
//   const pages = doc.bufferedPageRange();
//   for (let i = 0; i < pages.count; i++) {
//     doc.switchToPage(i);
//     doc.fontSize(7).fillColor('#999999');
//     doc.text(
//       `Page ${i + 1} of ${pages.count} | ${tournament.name} - Players List`,
//       40,
//       doc.page.height - 30,
//       { align: 'center', width: doc.page.width - 80 }
//     );
//   }

//   doc.end();
// });
// Footer on each page
const pages = doc.bufferedPageRange();

for (let i = 0; i < pages.count; i++) {
  doc.switchToPage(pages.start + i);

  doc.fontSize(7).fillColor('#999999');
  doc.text(
    `Page ${i + 1} of ${pages.count} | ${tournament.name} - Players List`,
    40,
    doc.page.height - 30,
    {
      align: 'center',
      width: doc.page.width - 80,
    }
  );
}

doc.end();
});

// @desc    Generate team squad PDF with player details
// @route   GET /api/reports/team/:teamId/squad
// @access  Private/Admin, Auctioneer, or Team Owner
exports.generateTeamSquadReport = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.teamId)
    .populate('tournament', 'name season status')
    .populate('owner', 'name email');

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  // Check if user has permission (team owner can only see their own team)
  if (req.user.role === 'team_owner' && team.owner?._id.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      error: 'Not authorized to view this team'
    });
  }

  const players = await Player.find({ team: team._id })
    .sort({ soldPrice: -1, name: 1 });

  const doc = new PDFDocument({ margin: 40, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=squad-${team.shortName || team.name}-${Date.now()}.pdf`);

  doc.pipe(res);

  // Header with team details
  doc.fontSize(24).font('Helvetica-Bold').text(team.name, { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(14).font('Helvetica').text(`(${team.shortName})`, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(12).text(team.tournament?.name || 'Tournament', { align: 'center' });
  doc.fontSize(10).text(`Season: ${team.tournament?.season || 'N/A'}`, { align: 'center' });
  
  doc.moveDown();
  
  // Team financial summary box
  doc.rect(40, doc.y, 515, 70).fillAndStroke('#f3f4f6', '#e5e7eb');
  
  const summaryY = doc.y + 10;
  doc.fillColor('#000000');
  doc.fontSize(11).font('Helvetica-Bold').text('Team Summary', 50, summaryY);
  
  doc.fontSize(9).font('Helvetica');
  doc.text(`Total Budget: ${formatCurrency(team.budget.total)}`, 50, summaryY + 18);
  doc.text(`Amount Spent: ${formatCurrency(team.budget.spent)}`, 200, summaryY + 18);
  doc.text(`Remaining: ${formatCurrency(team.budget.remaining)}`, 350, summaryY + 18);
  
  doc.text(`Squad Size: ${players.length} players`, 50, summaryY + 35);
  if (team.owner) {
    doc.text(`Owner: ${team.owner.name}`, 200, summaryY + 35);
  }
  
  doc.y = summaryY + 70;
  doc.moveDown();

  // Squad breakdown by role
  const batsmen = players.filter(p => p.role === 'BAT');
  const bowlers = players.filter(p => p.role === 'BOWL');
  const allRounders = players.filter(p => p.role === 'AR');
  const wicketKeepers = players.filter(p => p.role === 'WK');

  doc.fontSize(10).font('Helvetica-Bold').text('Squad Composition: ', { continued: true });
  doc.font('Helvetica').text(`BAT: ${batsmen.length} | BOWL: ${bowlers.length} | AR: ${allRounders.length} | WK: ${wicketKeepers.length}`);
  doc.moveDown();

  // Players table with photos
  doc.fontSize(14).font('Helvetica-Bold').text('Squad List');
  doc.moveDown(0.5);

  // Table header
  const tableTop = doc.y;
  const photoSize = 55;
  const cols = { photo: photoSize + 3, num: 18, name: 90, role: 40, cat: 28, price: 65 };
  
  doc.fontSize(8).font('Helvetica-Bold').fillColor('#374151');
  doc.rect(40, tableTop - 2, 515, 16).fill('#e5e7eb');
  doc.fillColor('#000000');
  
  let x = 42;
  doc.text('Photo', x, tableTop + 3, { width: cols.photo });
  x += cols.photo + 2;
  doc.text('#', x, tableTop + 3, { width: cols.num });
  x += cols.num + 2;
  doc.text('Name', x, tableTop + 3, { width: cols.name });
  x += cols.name + 2;
  doc.text('Role', x, tableTop + 3, { width: cols.role });
  x += cols.role + 2;
  doc.text('Cat', x, tableTop + 3, { width: cols.cat });
  x += cols.cat + 2;
  doc.text('Price', x, tableTop + 3, { width: cols.price });

  let y = tableTop + 18;
  doc.fontSize(7).font('Helvetica');

  let totalSpent = 0;
  
  for (let i = 0; i < players.length; i++) {
    const player = players[i];
    
    if (y + photoSize + 3 > 750) {
      doc.addPage();
      y = 50;
    }

    // Alternate row colors
    if (i % 2 === 0) {
      doc.rect(40, y - 2, 515, photoSize + 2).fill('#f9fafb');
      doc.fillColor('#000000');
    }

    x = 42;
    
    // Photo thumbnail - medium size
    if (player.photo) {
      try {
        const photoBuffer = await fetchImageBuffer(player.photo);
        if (photoBuffer) {
          doc.image(photoBuffer, x, y, { width: photoSize, height: photoSize });
        } else {
          doc.rect(x, y, photoSize, photoSize).stroke('#999999');
        }
      } catch (error) {
        doc.rect(x, y, photoSize, photoSize).stroke('#999999');
      }
    } else {
      doc.rect(x, y, photoSize, photoSize).stroke('#999999');
    }
    
    x += cols.photo + 2;
    const photoMidY = y + (photoSize / 2) - 4;
    doc.text((i + 1).toString(), x, photoMidY, { width: cols.num });
    x += cols.num + 2;
    doc.font('Helvetica-Bold').text(player.name, x, photoMidY, { width: cols.name });
    doc.font('Helvetica');
    x += cols.name + 2;
    
    // Role with color coding
    const roleColors = { BAT: '#3b82f6', BOWL: '#22c55e', AR: '#a855f7', WK: '#f59e0b' };
    doc.fillColor(roleColors[player.role] || '#6b7280').text(player.role, x, photoMidY, { width: cols.role });
    doc.fillColor('#000000');
    x += cols.role + 2;
    
    // Location
    doc.text(player.location || '-', x, photoMidY, { width: cols.cat });
    x += cols.cat + 2;
    
    doc.font('Helvetica-Bold').fillColor('#059669').text(formatCurrency(player.soldPrice || 0), x, photoMidY, { width: cols.price });
    doc.font('Helvetica').fillColor('#000000');
    
    totalSpent += player.soldPrice || 0;
    y += photoSize + 4;
  }

  // Total row
  y += 5;
  doc.rect(40, y - 3, 515, 18).fill('#d1fae5');
  doc.fillColor('#000000');
  doc.fontSize(10).font('Helvetica-Bold');
  doc.text('TOTAL SPENT', 45, y, { width: 200 });
  doc.text(formatCurrency(totalSpent), 45 + cols.num + cols.name + cols.role + cols.cat + cols.style, y, { width: cols.price });

  // Footer
  doc.fontSize(8).fillColor('#6b7280');
  doc.text(
    `Generated on ${new Date().toLocaleString()} | ${team.tournament?.name} - ${team.name} Squad`,
    40,
    doc.page.height - 30,
    { align: 'center', width: doc.page.width - 80 }
  );

  doc.end();
});

// @desc    Generate all teams squads PDF (for tournament overview)
// @route   GET /api/reports/tournament/:tournamentId/all-squads
// @access  Private/Admin or Auctioneer
exports.generateAllSquadsReport = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const teams = await Team.find({ tournament: tournament._id })
    .populate('owner', 'name')
    .sort({ name: 1 });

  const doc = new PDFDocument({ margin: 40, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=all-squads-${tournament.shortName || tournament.name}-${Date.now()}.pdf`);

  doc.pipe(res);

  // Title Page
  doc.fontSize(28).font('Helvetica-Bold').text(tournament.name, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(18).font('Helvetica').text('All Teams - Squad List', { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(12).text(`Season: ${tournament.season}`, { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(10).text(`Total Teams: ${teams.length}`, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(8).fillColor('#666666').text(`Generated on ${new Date().toLocaleString()}`, { align: 'center' });
  doc.fillColor('#000000');

  for (const team of teams) {
    const players = await Player.find({ team: team._id }).sort({ soldPrice: -1 });

    doc.addPage();
    
    // Team header
    doc.fontSize(18).font('Helvetica-Bold').text(team.name, { align: 'center' });
    doc.fontSize(12).font('Helvetica').text(`(${team.shortName})`, { align: 'center' });
    doc.moveDown(0.5);

    // Budget info
    doc.fontSize(10).font('Helvetica');
    doc.text(`Budget: ${formatCurrency(team.budget.total)} | Spent: ${formatCurrency(team.budget.spent)} | Remaining: ${formatCurrency(team.budget.remaining)}`, { align: 'center' });
    doc.text(`Squad Size: ${players.length} players`, { align: 'center' });
    doc.moveDown();

    // Players table with photos - medium size
    const tableTop = doc.y;
    const photoSize = 40;
    doc.fontSize(8).font('Helvetica-Bold');
    doc.text('Photo', 40, tableTop, { width: photoSize + 3 });
    doc.text('#', 85, tableTop, { width: 16 });
    doc.text('Player', 103, tableTop, { width: 100 });
    doc.text('Role', 205, tableTop, { width: 40 });
    doc.text('Location', 247, tableTop, { width: 80 });
    doc.text('Price', 329, tableTop, { width: 70 });

    doc.moveTo(40, tableTop + 12).lineTo(500, tableTop + 12).stroke();

    let y = tableTop + 15;
    doc.fontSize(7).font('Helvetica');

    for (let i = 0; i < players.length; i++) {
      const player = players[i];
      
      if (y + photoSize + 2 > 750) {
        doc.addPage();
        doc.fontSize(12).font('Helvetica-Bold').text(`${team.name} (continued)`, { align: 'center' });
        doc.moveDown();
        y = doc.y;
      }

      // Photo thumbnail - medium size
      if (player.photo) {
        try {
          const photoBuffer = await fetchImageBuffer(player.photo);
          if (photoBuffer) {
            doc.image(photoBuffer, 40, y, { width: photoSize, height: photoSize });
          } else {
            doc.rect(40, y, photoSize, photoSize).stroke('#999999');
          }
        } catch (error) {
          doc.rect(40, y, photoSize, photoSize).stroke('#999999');
        }
      } else {
        doc.rect(40, y, photoSize, photoSize).stroke('#999999');
      }

      const photoMidY = y + (photoSize / 2) - 3;
      doc.text((i + 1).toString(), 85, photoMidY, { width: 16 });
      doc.text(player.name, 103, photoMidY, { width: 100 });
      doc.text(player.role, 205, photoMidY, { width: 40 });
      doc.text(player.location || '-', 247, photoMidY, { width: 80 });
      doc.text(formatCurrency(player.soldPrice || 0), 329, photoMidY, { width: 70 });
      y += photoSize + 2;
    }

    if (players.length === 0) {
      doc.text('No players in squad', { align: 'center' });
    }
  }

  doc.end();
});

// @desc    Generate auction report PDF
// @route   GET /api/reports/auction/:tournamentId
// @access  Private/Admin or Auctioneer
exports.generateAuctionReport = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!tournament || !auction) {
    return res.status(404).json({
      success: false,
      error: 'Tournament or auction not found'
    });
  }

  const teams = await Team.find({ tournament: tournament._id })
    .populate({
      path: 'squad.player',
      select: 'name role location'
    });

  const soldPlayers = await Player.find({
    tournament: tournament._id,
    status: 'sold'
  }).populate('team', 'name shortName');

  const unsoldPlayers = await Player.find({
    tournament: tournament._id,
    status: 'unsold'
  });

  // Create PDF
  const doc = new PDFDocument({ margin: 50 });

  // Set response headers
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=auction-report-${tournament.shortName || tournament.name}.pdf`);

  // Pipe PDF to response
  doc.pipe(res);

  // Title
  doc.fontSize(24).font('Helvetica-Bold').text(tournament.name, { align: 'center' });
  doc.fontSize(16).font('Helvetica').text('Auction Report', { align: 'center' });
  doc.moveDown();

  // Summary
  doc.fontSize(14).font('Helvetica-Bold').text('Auction Summary');
  doc.fontSize(10).font('Helvetica');
  doc.text(`Total Players: ${auction.stats.totalPlayers}`);
  doc.text(`Sold: ${auction.stats.soldPlayers}`);
  doc.text(`Unsold: ${auction.stats.unsoldPlayers}`);
  doc.text(`Total Amount Spent: ${formatCurrency(auction.stats.totalSpent)}`);
  doc.moveDown();

  // Team-wise summary
  doc.fontSize(14).font('Helvetica-Bold').text('Team-wise Summary');
  doc.moveDown(0.5);

  for (const team of teams) {
    doc.fontSize(11).font('Helvetica-Bold').text(team.name);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Budget: ${formatCurrency(team.budget.total)} | Spent: ${formatCurrency(team.budget.spent)} | Remaining: ${formatCurrency(team.budget.remaining)}`);
    doc.text(`Players: ${team.squad.length}`);
    doc.moveDown(0.5);
  }

  doc.addPage();

  // Sold Players
  doc.fontSize(14).font('Helvetica-Bold').text('Sold Players');
  doc.moveDown(0.5);

  // Table header
  const tableTop = doc.y;
  doc.fontSize(9).font('Helvetica-Bold');
  doc.text('Player', 50, tableTop, { width: 150 });
  doc.text('Role', 200, tableTop, { width: 50 });
  doc.text('Location', 250, tableTop, { width: 80 });
  doc.text('Team', 330, tableTop, { width: 70 });
  doc.text('Price', 400, tableTop, { width: 100 });

  doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

  let y = tableTop + 20;
  doc.fontSize(9).font('Helvetica');

  for (const player of soldPlayers) {
    if (y > 750) {
      doc.addPage();
      y = 50;
    }
    doc.text(player.name, 50, y, { width: 150 });
    doc.text(player.role, 200, y, { width: 50 });
    doc.text(player.location || '-', 250, y, { width: 80 });
    doc.text(player.team?.shortName || 'N/A', 330, y, { width: 70 });
    doc.text(formatCurrency(player.soldPrice), 400, y, { width: 100 });
    y += 15;
  }

  doc.addPage();

  // Unsold Players
  doc.fontSize(14).font('Helvetica-Bold').text('Unsold Players');
  doc.moveDown(0.5);

  y = doc.y + 20;
  doc.fontSize(9).font('Helvetica-Bold');
  doc.text('Player', 50, doc.y, { width: 200 });
  doc.text('Role', 250, doc.y, { width: 100 });
  doc.text('Base Price', 350, doc.y, { width: 100 });
  
  doc.moveTo(50, doc.y + 15).lineTo(550, doc.y + 15).stroke();
  y = doc.y + 20;
  
  doc.fontSize(9).font('Helvetica');
  for (const player of unsoldPlayers) {
    if (y > 750) {
      doc.addPage();
      y = 50;
    }
    doc.text(player.name, 50, y, { width: 200 });
    doc.text(player.role, 250, y, { width: 100 });
    doc.text(formatCurrency(player.basePrice), 350, y, { width: 100 });
    y += 15;
  }

  // Footer
  doc.fontSize(8).text(
    `Generated on ${new Date().toLocaleString()}`,
    50,
    doc.page.height - 50,
    { align: 'center' }
  );

  doc.end();
});

// @desc    Generate team-wise auction report
// @route   GET /api/reports/auction/:tournamentId/team-wise
// @access  Private/Admin, Auctioneer, or Team Owner
exports.generateTeamWiseAuctionReport = asyncHandler(async (req, res) => {
  const { teamId } = req.query;
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  let teams;
  if (teamId) {
    teams = await Team.find({ _id: teamId, tournament: tournament._id });
  } else {
    teams = await Team.find({ tournament: tournament._id });
  }

  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=team-auction-report.pdf`);

  doc.pipe(res);

  doc.fontSize(24).font('Helvetica-Bold').text(tournament.name, { align: 'center' });
  doc.fontSize(16).font('Helvetica').text('Team-wise Auction Report', { align: 'center' });
  doc.moveDown();

  for (const team of teams) {
    const players = await Player.find({ team: team._id }).sort({ soldPrice: -1 });

    doc.fontSize(16).font('Helvetica-Bold').text(team.name);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Short Name: ${team.shortName}`);
    doc.text(`Total Budget: ${formatCurrency(team.budget.total)}`);
    doc.text(`Amount Spent: ${formatCurrency(team.budget.spent)}`);
    doc.text(`Remaining: ${formatCurrency(team.budget.remaining)}`);
    doc.text(`Squad Size: ${players.length}`);
    doc.moveDown();

    // Players table
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Squad:', { underline: true });
    doc.moveDown(0.5);

    const tableTop = doc.y;
    doc.text('Player', 50, tableTop, { width: 200 });
    doc.text('Role', 250, tableTop, { width: 50 });
    doc.text('Price', 300, tableTop, { width: 100 });

    doc.moveTo(50, tableTop + 12).lineTo(450, tableTop + 12).stroke();

    let y = tableTop + 17;
    doc.fontSize(9).font('Helvetica');

    for (const player of players) {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      doc.text(player.name, 50, y, { width: 200 });
      doc.text(player.role, 250, y, { width: 50 });
      doc.text(formatCurrency(player.soldPrice), 300, y, { width: 100 });
      y += 15;
    }

    doc.moveDown(2);

    if (teams.indexOf(team) < teams.length - 1) {
      doc.addPage();
    }
  }

  doc.end();
});

// @desc    Generate match scorecard PDF
// @route   GET /api/reports/match/:matchId/scorecard
// @access  Private/Admin or Scorer
exports.generateMatchScorecard = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.matchId)
    .populate('tournament', 'name')
    .populate('team1', 'name shortName')
    .populate('team2', 'name shortName')
    .populate('innings1.batting.player', 'name')
    .populate('innings1.bowling.player', 'name')
    .populate('innings2.batting.player', 'name')
    .populate('innings2.bowling.player', 'name')
    .populate('manOfTheMatch.player', 'name');

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=scorecard-match-${match.matchNumber}.pdf`);

  doc.pipe(res);

  // Title
  doc.fontSize(20).font('Helvetica-Bold').text(match.tournament.name, { align: 'center' });
  doc.fontSize(14).font('Helvetica').text(`Match ${match.matchNumber}`, { align: 'center' });
  doc.fontSize(16).font('Helvetica-Bold').text(
    `${match.team1.name} vs ${match.team2.name}`,
    { align: 'center' }
  );
  doc.moveDown();

  // Match info
  doc.fontSize(10).font('Helvetica');
  if (match.venue?.name) doc.text(`Venue: ${match.venue.name}`);
  doc.text(`Date: ${new Date(match.scheduledDate).toLocaleDateString()}`);
  if (match.toss?.winner) {
    doc.text(`Toss: ${match.toss.winner.name} won and chose to ${match.toss.decision}`);
  }
  doc.moveDown();

  // Result
  if (match.result?.description) {
    doc.fontSize(12).font('Helvetica-Bold');
    doc.text(`Result: ${match.result.winner?.name || ''} won by ${match.result.description}`, { align: 'center' });
    doc.moveDown();
  }

  // Function to draw innings scorecard
  const drawInnings = (innings, inningsNum) => {
    if (!innings) return;

    doc.addPage();
    doc.fontSize(14).font('Helvetica-Bold');
    doc.text(`${inningsNum === 1 ? 'First' : 'Second'} Innings`);
    doc.fontSize(12).text(
      `${innings.totalRuns}/${innings.totalWickets} (${innings.totalOvers}.${innings.totalBalls % 6} overs)`
    );
    doc.moveDown();

    // Batting
    doc.fontSize(11).font('Helvetica-Bold').text('Batting');
    const batTableTop = doc.y;
    doc.fontSize(8);
    doc.text('Batsman', 50, batTableTop, { width: 150 });
    doc.text('R', 200, batTableTop, { width: 30 });
    doc.text('B', 230, batTableTop, { width: 30 });
    doc.text('4s', 260, batTableTop, { width: 30 });
    doc.text('6s', 290, batTableTop, { width: 30 });
    doc.text('SR', 320, batTableTop, { width: 50 });

    doc.moveTo(50, batTableTop + 12).lineTo(400, batTableTop + 12).stroke();

    let y = batTableTop + 17;
    doc.font('Helvetica');

    for (const bat of innings.batting) {
      doc.text(bat.player?.name || 'Unknown', 50, y, { width: 150 });
      doc.text(bat.runs.toString(), 200, y, { width: 30 });
      doc.text(bat.balls.toString(), 230, y, { width: 30 });
      doc.text(bat.fours.toString(), 260, y, { width: 30 });
      doc.text(bat.sixes.toString(), 290, y, { width: 30 });
      doc.text(bat.strikeRate.toFixed(2), 320, y, { width: 50 });
      y += 12;
    }

    // Extras
    y += 5;
    doc.font('Helvetica-Bold').text(
      `Extras: ${innings.extras.total} (WD: ${innings.extras.wides}, NB: ${innings.extras.noBalls}, B: ${innings.extras.byes}, LB: ${innings.extras.legByes})`,
      50, y
    );

    doc.moveDown(2);

    // Bowling
    doc.fontSize(11).font('Helvetica-Bold').text('Bowling');
    const bowlTableTop = doc.y;
    doc.fontSize(8);
    doc.text('Bowler', 50, bowlTableTop, { width: 150 });
    doc.text('O', 200, bowlTableTop, { width: 30 });
    doc.text('M', 230, bowlTableTop, { width: 30 });
    doc.text('R', 260, bowlTableTop, { width: 30 });
    doc.text('W', 290, bowlTableTop, { width: 30 });
    doc.text('Econ', 320, bowlTableTop, { width: 50 });

    doc.moveTo(50, bowlTableTop + 12).lineTo(400, bowlTableTop + 12).stroke();

    y = bowlTableTop + 17;
    doc.font('Helvetica');

    for (const bowl of innings.bowling) {
      doc.text(bowl.player?.name || 'Unknown', 50, y, { width: 150 });
      doc.text(`${bowl.overs}.${bowl.balls % 6}`, 200, y, { width: 30 });
      doc.text(bowl.maidens.toString(), 230, y, { width: 30 });
      doc.text(bowl.runs.toString(), 260, y, { width: 30 });
      doc.text(bowl.wickets.toString(), 290, y, { width: 30 });
      doc.text(bowl.economy.toFixed(2), 320, y, { width: 50 });
      y += 12;
    }

    // Fall of wickets
    if (innings.fallOfWickets?.length > 0) {
      doc.moveDown();
      doc.fontSize(9).font('Helvetica-Bold').text('Fall of Wickets:');
      doc.font('Helvetica');
      const fowText = innings.fallOfWickets.map(
        (fow, i) => `${fow.runs}/${i + 1} (${fow.overs})`
      ).join(', ');
      doc.text(fowText);
    }
  };

  drawInnings(match.innings1, 1);
  drawInnings(match.innings2, 2);

  // Man of the Match
  if (match.manOfTheMatch?.player) {
    doc.addPage();
    doc.fontSize(14).font('Helvetica-Bold').text('Man of the Match', { align: 'center' });
    doc.fontSize(12).font('Helvetica').text(match.manOfTheMatch.player.name, { align: 'center' });
  }

  doc.end();
});

// @desc    Generate standings report
// @route   GET /api/reports/tournament/:tournamentId/standings
// @access  Private/Admin
exports.generateStandingsReport = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const teams = await Team.find({ tournament: tournament._id })
    .sort({ 'stats.points': -1, 'stats.netRunRate': -1 });

  const doc = new PDFDocument({ margin: 50, layout: 'landscape' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=standings-${tournament.shortName || 'tournament'}.pdf`);

  doc.pipe(res);

  doc.fontSize(24).font('Helvetica-Bold').text(tournament.name, { align: 'center' });
  doc.fontSize(16).font('Helvetica').text('Points Table', { align: 'center' });
  doc.moveDown();

  // Table header
  const tableTop = doc.y;
  doc.fontSize(10).font('Helvetica-Bold');
  
  const cols = { pos: 50, team: 80, p: 220, w: 260, l: 300, t: 340, nr: 380, pts: 420, nrr: 470 };
  
  doc.text('#', cols.pos, tableTop, { width: 30 });
  doc.text('Team', cols.team, tableTop, { width: 140 });
  doc.text('P', cols.p, tableTop, { width: 30 });
  doc.text('W', cols.w, tableTop, { width: 30 });
  doc.text('L', cols.l, tableTop, { width: 30 });
  doc.text('T', cols.t, tableTop, { width: 30 });
  doc.text('NR', cols.nr, tableTop, { width: 30 });
  doc.text('Pts', cols.pts, tableTop, { width: 40 });
  doc.text('NRR', cols.nrr, tableTop, { width: 60 });

  doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

  let y = tableTop + 22;
  doc.font('Helvetica');

  teams.forEach((team, index) => {
    doc.text((index + 1).toString(), cols.pos, y, { width: 30 });
    doc.text(team.name, cols.team, y, { width: 140 });
    doc.text(team.stats.played.toString(), cols.p, y, { width: 30 });
    doc.text(team.stats.won.toString(), cols.w, y, { width: 30 });
    doc.text(team.stats.lost.toString(), cols.l, y, { width: 30 });
    doc.text(team.stats.tied.toString(), cols.t, y, { width: 30 });
    doc.text(team.stats.noResult.toString(), cols.nr, y, { width: 30 });
    doc.text(team.stats.points.toString(), cols.pts, y, { width: 40 });
    doc.text(team.stats.netRunRate.toFixed(3), cols.nrr, y, { width: 60 });
    y += 18;
  });

  doc.end();
});

// @desc    Generate stats report
// @route   GET /api/reports/tournament/:tournamentId/stats
// @access  Private/Admin
exports.generateStatsReport = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Get top stats
  const topRunScorers = await Player.find({ tournament: tournament._id })
    .sort({ 'stats.runs': -1 })
    .limit(10)
    .populate('team', 'shortName');

  const topWicketTakers = await Player.find({ tournament: tournament._id })
    .sort({ 'stats.wickets': -1 })
    .limit(10)
    .populate('team', 'shortName');

  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=stats-report.pdf`);

  doc.pipe(res);

  doc.fontSize(24).font('Helvetica-Bold').text(tournament.name, { align: 'center' });
  doc.fontSize(16).font('Helvetica').text('Statistics Report', { align: 'center' });
  doc.moveDown(2);

  // Top Run Scorers
  doc.fontSize(14).font('Helvetica-Bold').text('Top 10 Run Scorers');
  doc.moveDown(0.5);

  let y = doc.y;
  doc.fontSize(9).font('Helvetica-Bold');
  doc.text('#', 50, y);
  doc.text('Player', 70, y);
  doc.text('Team', 200, y);
  doc.text('Runs', 260, y);
  doc.text('Avg', 310, y);
  doc.text('SR', 360, y);

  y += 15;
  doc.font('Helvetica');

  topRunScorers.forEach((player, i) => {
    doc.text((i + 1).toString(), 50, y);
    doc.text(player.name, 70, y);
    doc.text(player.team?.shortName || 'N/A', 200, y);
    doc.text(player.stats.runs.toString(), 260, y);
    doc.text(player.stats.battingAverage.toFixed(2), 310, y);
    doc.text(player.stats.strikeRate.toFixed(2), 360, y);
    y += 15;
  });

  doc.addPage();

  // Top Wicket Takers
  doc.fontSize(14).font('Helvetica-Bold').text('Top 10 Wicket Takers');
  doc.moveDown(0.5);

  y = doc.y;
  doc.fontSize(9).font('Helvetica-Bold');
  doc.text('#', 50, y);
  doc.text('Player', 70, y);
  doc.text('Team', 200, y);
  doc.text('Wkts', 260, y);
  doc.text('Avg', 310, y);
  doc.text('Econ', 360, y);

  y += 15;
  doc.font('Helvetica');

  topWicketTakers.forEach((player, i) => {
    doc.text((i + 1).toString(), 50, y);
    doc.text(player.name, 70, y);
    doc.text(player.team?.shortName || 'N/A', 200, y);
    doc.text(player.stats.wickets.toString(), 260, y);
    doc.text(player.stats.bowlingAverage.toFixed(2), 310, y);
    doc.text(player.stats.economyRate.toFixed(2), 360, y);
    y += 15;
  });

  doc.end();
});

// @desc    Generate awards report
// @route   GET /api/reports/tournament/:tournamentId/awards
// @access  Private/Admin
exports.generateAwardsReport = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId)
    .populate({
      path: 'awards.orangeCap.player',
      select: 'name stats.runs',
      populate: { path: 'team', select: 'name' }
    })
    .populate({
      path: 'awards.purpleCap.player',
      select: 'name stats.wickets',
      populate: { path: 'team', select: 'name' }
    })
    .populate({
      path: 'awards.mvp.player',
      select: 'name',
      populate: { path: 'team', select: 'name' }
    });

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=awards-report.pdf`);

  doc.pipe(res);

  doc.fontSize(24).font('Helvetica-Bold').text(tournament.name, { align: 'center' });
  doc.fontSize(16).font('Helvetica').text('Tournament Awards', { align: 'center' });
  doc.moveDown(2);

  const drawAward = (title, player, stat, statValue) => {
    doc.fontSize(14).font('Helvetica-Bold').text(title);
    if (player) {
      doc.fontSize(12).font('Helvetica');
      doc.text(`Winner: ${player.name}`);
      doc.text(`Team: ${player.team?.name || 'N/A'}`);
      if (stat && statValue !== undefined) {
        doc.text(`${stat}: ${statValue}`);
      }
    } else {
      doc.fontSize(10).font('Helvetica').text('To be announced');
    }
    doc.moveDown();
  };

  drawAward(
    '🏏 Orange Cap (Most Runs)',
    tournament.awards.orangeCap?.player,
    'Runs',
    tournament.awards.orangeCap?.runs
  );

  drawAward(
    '🎳 Purple Cap (Most Wickets)',
    tournament.awards.purpleCap?.player,
    'Wickets',
    tournament.awards.purpleCap?.wickets
  );

  drawAward(
    '⭐ Most Valuable Player',
    tournament.awards.mvp?.player,
    'MVP Points',
    tournament.awards.mvp?.points
  );

  doc.end();
});