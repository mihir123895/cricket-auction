# OBS Studio Setup Guide - Auction Strip

## Quick Setup (2 minutes)

### Step 1: Add Browser Source in OBS
1. Open OBS Studio
2. Click **"+"** in Sources panel → Select **"Browser"**
3. Give it a name: `Auction Strip`

### Step 2: Configure URL
- **URL**: `http://localhost:5173/overlay` (or your live server URL)
- **Width**: `1280`
- **Height**: `200`
- ✅ Check **"Custom CSS"** checkbox

### Step 3: Add Custom CSS
Copy ALL the CSS from `obs-custom.css` and paste into the Custom CSS field:

```
1. Click the Custom CSS text box
2. Ctrl+A (select all)
3. Paste the entire obs-custom.css content
4. Click "OK"
```

### Step 4: Position in Scene
- Right-click source → **"Transform"** → **"Fit to Screen"** (optional)
- Drag to your desired position on canvas
- Resize if needed (recommended: full width, place at bottom)

---

## Why This CSS? 🎯

| Issue | Solution |
|-------|----------|
| **GIFs get cut off** | `overflow: visible !important` on all containers |
| **Animations clipped** | z-index: 100, absolute positioning, no overflow hidden |
| **Transparency not working** | `background: transparent` on html/body |
| **Wrong size** | 160px GIFs + 130px circles sized for 1280x200 browser |
| **Drop shadows invisible** | Using `drop-shadow` filter instead of box-shadow |

---

## Recommended OBS Settings

### Browser Source Properties:
```
✅ URL: http://localhost:5173/overlay
✅ Width: 1280
✅ Height: 200
✅ Custom CSS: [paste full obs-custom.css]
✅ Refresh browser when scene becomes active: YES
✅ Control audio via OBS: NO
✅ Shutdown source when not visible: NO
```

### Scene Setup:
- Place Auction Strip at **bottom** of your stream (uses negative z-space for animations)
- Set as **topmost layer** in source list
- Optional: Add slight **blur background** layer behind it

---

## What You'll See in OBS

### When Player Sold:
```
┌─────────────────────────────────────────┐
│  💚 SOLD GIF (left)                     │
│       ↓ ANIMATION BOUNCES                │
│   [Player Photo] → PLAYER NAME          │
│   [Tournament Logo] [Current Bid]       │
│                                [Team]   │  
│                   SOLD GIF (right) ✅   │
│       (Background glows green)          │
└─────────────────────────────────────────┘
```

### When Player Unsold:
```
┌─────────────────────────────────────────┐
│  ❌ UNSOLD GIF (left, grayscale)        │
│       ↓ ANIMATION BOUNCES              │
│   [Player Photo] → PLAYER NAME          │
│   [Tournament Logo] [Current Bid]       │
│                                [Team]   │
│            UNSOLD GIF (right, gray) ❌  │
│       (Background glows red)            │
└─────────────────────────────────────────┘
```

---

## Troubleshooting

### GIFs Not Showing?
- ✅ Ensure `/sold.gif` exists in client/public folder
- ✅ Hard refresh browser source (F5 in OBS)
- ✅ Check browser console (F12) for 404 errors

### Animations Cut Off?
- ✅ browser height set to **200px** (not 160px)
- ✅ Custom CSS includes `overflow: visible !important`
- ✅ z-index is set to 100

### Size Wrong?
- ✅ Use **1280x200** for full width animation room
- ✅ For smaller: use **640x180** (half scale)
- ✅ For larger: use **1920x240** (4K scale)

### Text Blurry?
- ✅ Set OBS browser source to **Native** resolution (not scaled)
- ✅ Close/reopen OBS if blur persists

---

## Advanced: Custom Dimensions

If your stream is different size, adjust:

**For 720p stream:**
```
Browser: 960x150
GIFs: 120px (multiply by 0.75)
Circles: 95px (multiply by 0.75)
```

**For 1440p stream:**
```
Browser: 1920x250
GIFs: 200px (multiply by 1.25)
Circles: 160px (multiply by 1.25)
```

The CSS responsive media query at `max-width: 1024px` handles smaller screens automatically!

---

## Testing Before Stream

1. **Test sold animation**: Go to admin page → select player → click "Sold" button
2. **Test unsold animation**: Go to admin page → select player → click "Unsold" button
3. **Watch OBS**: GIFs should bounce from both sides, background glows
4. **Verify no clipping**: If GIFs stick out, increase browser height by 20px

---

## File Location

The custom CSS is saved at:
```
d:\cricket final\client\public\obs-custom.css
```

You can also edit it directly and reload the OBS browser source (Ctrl+R)!
