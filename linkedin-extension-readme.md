# LinkedIn Auto-Connect Chrome Extension

A Chrome extension that automatically sends connection requests to targeted professionals on LinkedIn company pages.

## 📋 Features

- **Smart Role Filtering**: Targets senior engineering roles (SDE-2+, Senior, Principal, Staff, Lead, Manager, Director, Founders)
- **Customizable Messages**: Send personalized connection requests with name/company placeholders
- **Rate Limiting**: Configurable delays between requests to avoid LinkedIn restrictions
- **Auto-Pagination**: Automatically clicks "Show more results" to load additional profiles
- **Real-time Stats**: Track sent, skipped, and total processed connections
- **Activity Logging**: Detailed logs of all actions taken

## 🚀 Installation

### 1. Download/Clone the Extension

Create a folder called `linkedin-auto-connect` with these files:
```
linkedin-auto-connect/
├── manifest.json
├── popup.html
├── popup.js
├── content.js
├── background.js
├── config.js          (optional - for advanced customization)
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### 2. Create Icon Images

Create three square PNG images (or use placeholders):
- `icon16.png` - 16x16 pixels
- `icon48.png` - 48x48 pixels
- `icon128.png` - 128x128 pixels

Place them in the `icons/` folder.

### 3. Load Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **"Developer mode"** (toggle in top-right corner)
3. Click **"Load unpacked"**
4. Select your `linkedin-auto-connect` folder
5. The extension icon should appear in your Chrome toolbar

## 📖 How to Use

### Step 1: Navigate to a Company's People Page

Go to any LinkedIn company page and click on the "People" tab:
```
https://www.linkedin.com/company/{company-name}/people/
```

Example:
```
https://www.linkedin.com/company/groww/people/
```

### Step 2: Configure Settings

1. Click the extension icon in your toolbar
2. Configure your preferences:
   - **Target Roles**: Select which roles to target (Senior, Principal, etc.)
   - **Delay**: Set time between requests (recommended: 3000ms or higher)
   - **Max Connections**: Limit connections per session
   - **Custom Message**: Enable/disable personalized messages

### Step 3: Start Auto-Connect

1. Click **"Start Auto-Connect"**
2. Watch the activity log to see real-time progress
3. Click **"Stop"** at any time to pause

## ⚙️ Configuration

### Basic Settings (In Extension Popup)

| Setting | Default | Description |
|---------|---------|-------------|
| **Delay** | 3000ms | Time between connection requests |
| **Max Connections** | 50 | Maximum connections per session |
| **Custom Message** | Enabled | Send personalized messages |

### Advanced Configuration

For advanced users who want to customize filtering logic, edit `content.js`:

#### 1. Modify Role Filters

**Location**: `content.js` → `checkTitle()` function (around line 450)

**To change which roles are targeted**, edit these patterns:

```javascript
// Match senior engineering roles using regex
const seniorPatterns = [
  /\bsenior\b/i,           // Senior Engineer, Senior SDE
  /\bsr\.?\s/i,            // Sr. Engineer, Sr Engineer
  /\bprincipal\b/i,        // Principal Engineer
  /\bstaff\b/i,            // Staff Engineer
  /\blead\b/i,             // Tech Lead, Engineering Lead
  /\barchitect\b/i,        // Architect, Solutions Architect
  /\bmanager\b/i,          // Engineering Manager
  /\bdirector\b/i,         // Director of Engineering
  /\bfounder\b/i,          // Founder, Co-Founder
  /\bcto\b/i,              // CTO
  /\bvp\b/i,               // VP of Engineering
  /\bhead of\b/i,          // Head of Engineering
  /\bsde[-\s]?(2|3|4)\b/i, // SDE-2, SDE-3, SDE-4
  /\bsde[-\s]?(ii|iii|iv)\b/i, // SDE II, SDE III, SDE IV
  /\b(ii|iii|iv)\b/i       // Roman numerals anywhere
];
```

**Examples:**

To **ONLY target Directors and above**:
```javascript
const seniorPatterns = [
  /\bdirector\b/i,
  /\bvp\b/i,
  /\bcto\b/i,
  /\bfounder\b/i,
  /\bhead of\b/i
];
```

To **include mid-level roles** (SDE-2, regular Software Engineers):
```javascript
const seniorPatterns = [
  /\bsoftware engineer\b/i,  // Any Software Engineer
  /\bsde\b/i,                // Any SDE level
  /\bengineer\b/i            // Any Engineer
];
```

#### 2. Modify Exclusion Filters

**Location**: `content.js` → `checkTitle()` function → `nonTechPatterns` array

**To skip certain roles**, edit this array:

```javascript
const nonTechPatterns = [
  /\b(sales|business development)\b/i,
  /\bproduct (manager|owner)\b/i,
  /\b(designer|ux|ui)\b/i,
  /\bcustomer (success|support)\b/i,
  /\b(marketing|content)\b/i,
  /\b(finance|financial|account)\b/i,
  /\b(operations|ops)\b/i,
  /\b(analyst|data analyst)\b/i,
  /\bintern\b/i,
  /\btrainee\b/i,
  /\bstudent\b/i
];
```

**Examples:**

To **also skip Product Managers**:
```javascript
const nonTechPatterns = [
  /\bproduct\b/i,  // Will skip all Product roles
  // ... rest of patterns
];
```

To **include Data Scientists**:
```javascript
// Remove or comment out this line:
// /\b(analyst|data analyst)\b/i,
```

#### 3. Change Title Character Limit

**Location**: `content.js` → `checkTitle()` function (line ~446)

Currently checks only first 35 characters:
```javascript
const titleStart = title.substring(0, 35).toLowerCase();
```

To check **more characters** (e.g., first 50):
```javascript
const titleStart = title.substring(0, 50).toLowerCase();
```

To check **entire title**:
```javascript
const titleStart = title.toLowerCase();
```

#### 4. Customize Connection Message

**Location**: Extension popup → Message Template field

Default template:
```
Hi {name}, I noticed you work at {company}. I'd love to connect and learn more about your experience in engineering.
```

Available placeholders:
- `{name}` - First name of the person
- `{company}` - Company name

**Examples:**

```
Hi {name}, I'm reaching out to {company} engineers. Would love to connect!
```

```
Hey {name}, impressed by your work at {company}. Let's connect!
```

## 🔧 Troubleshooting

### Extension Not Working

1. **Refresh the page** after installing or updating the extension
2. **Reload the extension** at `chrome://extensions/` (click refresh icon)
3. **Check Console** - Press F12, go to Console tab, look for errors
4. **Verify URL** - Must be on `/company/{name}/people/` page

### No Profiles Found

1. Make sure you're on the **People tab** of a company page
2. Scroll down manually first to load initial profiles
3. Check if LinkedIn is showing "Connect" buttons (some profiles may only have "Follow")
4. Try disabling and re-enabling filters in the popup

### Rate Limiting / Account Restrictions

LinkedIn may temporarily restrict your account if you send too many requests:

- **Use delays of 3000ms+** (recommended: 4000-5000ms)
- **Limit to 20-30 connections per session**
- **Take breaks** between sessions
- **Don't run 24/7** - use sparingly

### Connection Requests Not Sending

1. Check if modal is appearing when you click Connect manually
2. Verify custom message is under 300 characters
3. Check browser console for errors
4. LinkedIn may have changed their UI - selectors may need updating

## ⚠️ Important Warnings

### Terms of Service

- **LinkedIn prohibits automation** - use at your own risk
- **Account suspension possible** - LinkedIn may restrict or ban your account
- **This is for educational purposes** - not intended for commercial use

### Best Practices

✅ **DO:**
- Use reasonable delays (3000ms+)
- Limit connections per session (20-50 max)
- Personalize messages
- Target relevant professionals
- Monitor activity logs

❌ **DON'T:**
- Send hundreds of requests per day
- Use aggressive delays (<2000ms)
- Send generic spam messages
- Run continuously for hours
- Use on multiple accounts

## 🛠️ Development

### File Structure

```
linkedin-auto-connect/
├── manifest.json          # Extension configuration
├── popup.html            # User interface
├── popup.js              # UI logic and settings management
├── content.js            # Main automation script (runs on LinkedIn)
├── background.js         # Background service worker
└── icons/                # Extension icons
```

### Key Functions in content.js

| Function | Purpose |
|----------|---------|
| `startAutoConnect()` | Main loop - finds and processes profiles |
| `findProfiles()` | Locates profile cards on the page |
| `processProfile()` | Sends connection request to one profile |
| `checkTitle()` | Filters profiles by job title |
| `clickShowMoreButton()` | Clicks pagination button |

### Making Changes

1. Edit the relevant file
2. Save changes
3. Go to `chrome://extensions/`
4. Click refresh icon on the extension
5. Refresh the LinkedIn page
6. Test your changes

## 📄 License

This project is for educational purposes only. Use responsibly and at your own risk.

## 🤝 Contributing

This is a personal project. Feel free to fork and modify for your own use.

## 📞 Support

For issues or questions:
1. Check the Troubleshooting section
2. Review browser console logs (F12 → Console)
3. Verify you're using the latest version

---

**Remember**: Use this tool responsibly and ethically. Respect LinkedIn's terms of service and other users' privacy.