# Gmail Auto Manager

Automatically manage your Gmail inbox by:
- **Tagging important emails** that need your attention
- **Archiving marketing/promotional emails**
- **Deleting spam emails**

## Features

- **Smart Email Classification**: Uses keyword analysis and pattern matching to identify:
  - Important emails that need attention (urgent, deadline, action required, etc.)
  - Marketing/promotional emails (newsletters, advertisements, etc.)
  - Spam emails

- **Automated Actions**:
  - Tags important emails with a custom label (NEEDS_ATTENTION)
  - Archives marketing emails to keep your inbox clean
  - Deletes or archives spam emails

- **Continuous Monitoring**: Runs in the background and checks your inbox at regular intervals

- **Configurable**: Customize keywords, intervals, and behaviors via environment variables

## Prerequisites

- Node.js (v14 or higher)
- A Google account
- Gmail API credentials (see setup below)

## Setup Instructions

### 1. Clone or Download this Project

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Gmail API Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Gmail API:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Gmail API"
   - Click "Enable"

4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Web application"
   - Add authorized redirect URI: `http://localhost:3000/oauth2callback`
   - Click "Create"
   - Download the credentials or copy the Client ID and Client Secret

5. Configure OAuth consent screen:
   - Go to "APIs & Services" > "OAuth consent screen"
   - Choose "External" (unless you have a Google Workspace)
   - Fill in the required fields (app name, user support email, etc.)
   - Add your email as a test user
   - Save

### 4. Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your credentials:
   ```env
   CLIENT_ID=your_client_id_here
   CLIENT_SECRET=your_client_secret_here
   REDIRECT_URI=http://localhost:3000/oauth2callback

   # Configuration
   CHECK_INTERVAL_MINUTES=5
   AUTO_DELETE_SPAM=false
   AUTO_ARCHIVE_MARKETING=true
   IMPORTANT_LABEL=NEEDS_ATTENTION
   ```

### 5. First Run - Authentication

Run the app for the first time:

```bash
npm start
```

- The app will open your browser for Gmail authorization
- Sign in with your Google account
- Grant the requested permissions
- You'll be redirected to a success page
- Return to the terminal - the app is now running!

## Usage

### Continuous Monitoring Mode (Default)

Runs continuously and checks your inbox every 5 minutes (configurable):

```bash
npm start
```

Press `Ctrl+C` to stop.

### One-Time Processing Mode

Process current unread emails once and exit:

```bash
npm start -- --once
```

or

```bash
npm start -- -o
```

## Configuration Options

Edit `.env` to customize behavior:

| Variable | Description | Default |
|----------|-------------|---------|
| `CLIENT_ID` | Google OAuth Client ID | Required |
| `CLIENT_SECRET` | Google OAuth Client Secret | Required |
| `REDIRECT_URI` | OAuth redirect URI | `http://localhost:3000/oauth2callback` |
| `CHECK_INTERVAL_MINUTES` | How often to check inbox (minutes) | `5` |
| `AUTO_DELETE_SPAM` | Automatically delete spam emails | `false` |
| `AUTO_ARCHIVE_MARKETING` | Automatically archive marketing emails | `true` |
| `IMPORTANT_LABEL` | Label name for important emails | `NEEDS_ATTENTION` |

### Customizing Email Detection

You can customize the keywords and patterns used for classification in `src/config.js`:

- **Important Keywords**: Keywords that indicate an email needs attention
- **Marketing Patterns**: Patterns that identify promotional emails
- **Marketing Domains**: Sender domains commonly used for marketing

## How It Works

### Email Classification

1. **Important Emails** are identified by:
   - Keywords like "urgent", "deadline", "action required", "invoice", etc.
   - Direct emails from real people (not automated senders)

2. **Marketing Emails** are identified by:
   - Unsubscribe links or "opt-out" text
   - Marketing keywords like "promotional", "newsletter", "sale", "discount"
   - Common marketing sender domains (noreply, marketing, etc.)

3. **Spam Emails** are identified by:
   - Gmail's built-in spam detection
   - Common spam keywords and patterns
   - Suspicious sender domains

### Actions Taken

- **Important emails**: Tagged with custom label (e.g., "NEEDS_ATTENTION")
- **Marketing emails**: Archived (removed from inbox but kept in "All Mail")
- **Spam emails**: Deleted (moved to trash) or archived based on configuration

## Security & Privacy

- Your credentials are stored locally in `.env` and `token.json`
- The app only accesses your Gmail account with the permissions you grant
- No data is sent to external servers
- All processing happens locally on your machine

## Troubleshooting

### "Missing CLIENT_ID or CLIENT_SECRET" Error

Make sure you've:
1. Created a `.env` file (not `.env.example`)
2. Added your actual Google API credentials to `.env`

### Authentication Issues

1. Make sure the redirect URI in Google Cloud Console matches exactly: `http://localhost:3000/oauth2callback`
2. Add your email as a test user in the OAuth consent screen
3. Delete `token.json` and try authenticating again

### No Emails Being Processed

- The app only processes **unread** emails in your **inbox**
- Check your configuration - some features may be disabled
- Review the keywords in `src/config.js` to ensure they match your needs

## Advanced Usage

### Running as a Background Service

**Windows (Task Scheduler)**:
1. Create a batch file that runs `npm start`
2. Use Task Scheduler to run it at system startup

**Linux/Mac (systemd or cron)**:
```bash
# Add to crontab to run at startup
@reboot cd /path/to/gmail-auto-manager && npm start
```

### Logging

Redirect output to a log file:
```bash
npm start >> gmail-manager.log 2>&1
```

## License

MIT

## Disclaimer

This tool modifies your Gmail inbox. While it's designed to be safe, always:
- Test with a non-critical email account first
- Review the configuration before running
- Monitor the output to ensure it's working as expected
- Keep backups of important emails

Use at your own risk.
