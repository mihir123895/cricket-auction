# CSV Photo URL Feature Guide

## Overview
You can now include player photos as direct URLs in your CSV file when doing bulk imports. This allows you to import players with their photos without needing to upload files separately.

## Features
- ✅ Support for photo URLs directly in CSV
- ✅ Optional photo column (photo URL is not required)
- ✅ URL validation to ensure photo links are valid
- ✅ Automatic error reporting for invalid URLs
- ✅ CSV template download with photo column example

## CSV Format

### With Photo URLs
```csv
name,role,location,basePrice,battingStyle,bowlingStyle,photo
Virat Kohli,BAT,Delhi,2000000,right_hand,right_arm_medium,https://example.com/virat.jpg
Jasprit Bumrah,BOWL,Mumbai,1500000,right_hand,right_arm_fast,https://example.com/bumrah.jpg
Hardik Pandya,AR,Baroda,1800000,right_hand,right_arm_medium,https://example.com/hardik.jpg
MS Dhoni,WK,Ranchi,1500000,right_hand,none,https://example.com/dhoni.jpg
```

### Without Photo URLs (Still Works)
```csv
name,role,location,basePrice,battingStyle,bowlingStyle
Virat Kohli,BAT,Delhi,2000000,right_hand,right_arm_medium
Jasprit Bumrah,BOWL,Mumbai,1500000,right_hand,right_arm_fast
```

## Column Names

The photo column can be named any of these:
- `photo` (lowercase)
- `Photo` (capitalized)
- `photoUrl` (camelCase)
- `photo_url` (snake_case)

All formats are supported for flexibility.

## How to Use

### Step 1: Prepare Your CSV File

Create a CSV file with player data including photo URLs:

```csv
name,role,category,basePrice,battingStyle,bowlingStyle,photo
John Doe,BAT,A,2000000,right_hand,right_arm_medium,https://cdn.example.com/players/john-doe.jpg
Jane Smith,BOWL,B,1500000,right_hand,right_arm_fast,https://cdn.example.com/players/jane-smith.jpg
```

### Step 2: Download Template (Optional)

1. Go to Admin → Manage Players
2. Click "CSV Template" button
3. This will download a sample CSV with the photo column included

### Step 3: Import CSV

1. Select your tournament
2. Click "Import CSV" button
3. Select your CSV file with photo URLs
4. Click Open

### Step 4: Review Results

The system will show:
- Total rows processed
- Successfully imported players
- Failed rows with error reasons (e.g., invalid URLs)

## Validation Rules

### Photo URL Requirements
- Must be a valid URL (starts with http:// or https://)
- Must be accessible and return an image
- Common image formats: JPG, PNG, GIF, WebP
- No specific size limit (same as regular photo uploads)

### Valid Examples
✅ `https://example.com/player.jpg`
✅ `https://cdn.mysite.com/photos/player-01.png`
✅ `https://images.sports.com/player.gif`

### Invalid Examples
❌ `player.jpg` (no protocol)
❌ `http:/example.com/player.jpg` (malformed)
❌ `example.com/player.jpg` (no protocol)

## Error Handling

If a row has an invalid photo URL:
- The row will be **skipped**
- Error message will show: "Invalid photo URL: [url]"
- Other rows will continue to import

### To Fix Invalid URLs
1. Edit your CSV file
2. Correct or remove invalid photo URLs
3. Re-import the CSV

## Best Practices

1. **Test URLs Before Import**
   - Ensure all URLs work and return actual images
   - Use a tool like a browser to verify URLs

2. **Use HTTPS**
   - Always use HTTPS URLs when possible
   - Secure URLs are more reliable

3. **Host Images Reliably**
   - Use a reliable image hosting service (Cloudinary, AWS S3, etc.)
   - Avoid URLs that might break in the future

4. **Backup Original CSV**
   - Keep a copy of your CSV file
   - Useful for reference or re-importing

## Troubleshooting

### Issue: "Invalid photo URL" Error
**Solution:** 
- Check that the URL is complete (starts with http:// or https://)
- Verify the URL works in your browser
- Make sure there are no typos

### Issue: Photos Not Showing After Import
**Solution:**
- The URL might be incorrect or the hosted image might be down
- Use the download template and verify URL format
- Consider re-hosting images on a more reliable service

### Issue: Import Fails for All Rows
**Solution:**
- Check your CSV file format
- Ensure required columns are present (name, role, location, basePrice)
- Download the template and compare formats

## Column Reference

| Column | Required | Format | Example |
|--------|----------|--------|---------|
| name | Yes | String | Virat Kohli |
| role | No | BAT, BOWL, AR, WK | BAT |
| location | No | String | Delhi |
| basePrice | No | Integer | 2000000 |
| battingStyle | No | right_hand, left_hand | right_hand |
| bowlingStyle | No | right_arm_fast, right_arm_medium, right_arm_offbreak, right_arm_legbreak, left_arm_fast, left_arm_medium, left_arm_offbreak, left_arm_legbreak, none | right_arm_medium |
| photo | No | Valid URL | https://example.com/player.jpg |
| age | No | Integer | 25 |
| phone | No | String | 9876543210 |
| email | No | Email | player@example.com |

## Support

For issues or feature requests:
1. Check if the photo URL is valid
2. Review this guide for best practices
3. Report issues with detailed CSV format

## Tips & Tricks

### Tip 1: Using Cloudinary for Hosting
If you don't have a hosting service, consider using Cloudinary's free tier:
1. Sign up at https://cloudinary.com
2. Upload images and get direct URLs
3. Use those URLs in your CSV

### Tip 2: Batch Processing
- Import players in smaller batches (20-50 at a time)
- Easier to debug if errors occur
- Better error tracking

### Tip 3: Data Validation
- Always verify:
  - All names are unique
  - Base prices are reasonable
  - Roles are valid (BAT, BOWL, AR, WK)

## Updates & Changes

### Version 1.0 (Current)
- ✅ Photo URL support in CSV
- ✅ Multiple column name formats supported
- ✅ URL validation
- ✅ Error reporting
- ✅ CSV template download
