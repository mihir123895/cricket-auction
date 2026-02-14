const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Storage for team logos
const teamLogoStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'cricket-tournament/team-logos',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    transformation: [{ width: 500, height: 500, crop: 'limit' }]
  }
});

// Storage for player photos
const playerPhotoStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'cricket-tournament/player-photos',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    transformation: [{ width: 400, height: 500, crop: 'limit' }]
  }
});

// Storage for tournament banners
const tournamentBannerStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'cricket-tournament/tournament-banners',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    transformation: [{ width: 1200, height: 400, crop: 'limit' }]
  }
});

// Multer upload instances
const uploadTeamLogo = multer({ 
  storage: teamLogoStorage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

const uploadPlayerPhoto = multer({ 
  storage: playerPhotoStorage,
  limits: { fileSize: 5 * 1024 * 1024 }
});

const uploadTournamentBanner = multer({ 
  storage: tournamentBannerStorage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// CSV upload for bulk player import
const csvStorage = multer.memoryStorage();
const uploadCSV = multer({
  storage: csvStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

// Delete image from Cloudinary
const deleteImage = async (publicId) => {
  try {
    if (publicId) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error('Error deleting image from Cloudinary:', error);
  }
};

// Extract public ID from Cloudinary URL
const getPublicIdFromUrl = (url) => {
  if (!url) return null;
  const parts = url.split('/');
  const filename = parts[parts.length - 1];
  const folder = parts[parts.length - 2];
  const subfolder = parts[parts.length - 3];
  return `${subfolder}/${folder}/${filename.split('.')[0]}`;
};

module.exports = {
  cloudinary,
  uploadTeamLogo,
  uploadPlayerPhoto,
  uploadTournamentBanner,
  uploadCSV,
  deleteImage,
  getPublicIdFromUrl
};
