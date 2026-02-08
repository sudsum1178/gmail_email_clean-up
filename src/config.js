import dotenv from 'dotenv';
dotenv.config();

export const config = {
  clientId: process.env.CLIENT_ID,
  clientSecret: process.env.CLIENT_SECRET,
  redirectUri: process.env.REDIRECT_URI || 'http://localhost:3000/oauth2callback',
  checkIntervalMinutes: parseInt(process.env.CHECK_INTERVAL_MINUTES) || 5,
  autoDeleteSpam: process.env.AUTO_DELETE_SPAM === 'true',
  autoArchiveMarketing: process.env.AUTO_ARCHIVE_MARKETING === 'true',
  importantLabel: process.env.IMPORTANT_LABEL || 'NEEDS_ATTENTION',

  // Scopes required for Gmail API
  scopes: [
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/gmail.labels'
  ],

  // Token storage path
  tokenPath: './token.json',

  // Keywords for detecting important emails
  importantKeywords: [
    'urgent', 'asap', 'important', 'action required', 'please review',
    'deadline', 'time-sensitive', 'respond by', 'needs approval',
    'invoice', 'payment due', 'expiring', 'confirm', 'verify'
  ],

  // Patterns for detecting marketing/promotional emails
  marketingPatterns: [
    'unsubscribe', 'opt out', 'promotional', 'newsletter',
    'marketing', 'advertisement', 'special offer', 'discount',
    'sale', 'deal', 'limited time', 'exclusive offer'
  ],

  // Sender domains to consider as marketing
  marketingDomains: [
    'noreply', 'no-reply', 'marketing', 'promo', 'newsletter',
    'notifications', 'updates'
  ]
};
