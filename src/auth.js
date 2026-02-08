import { google } from 'googleapis';
import fs from 'fs/promises';
import { createServer } from 'http';
import { parse } from 'url';
import { config } from './config.js';

export class GmailAuth {
  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      config.clientId,
      config.clientSecret,
      config.redirectUri
    );
  }

  /**
   * Load saved credentials from token file
   */
  async loadSavedCredentials() {
    try {
      const content = await fs.readFile(config.tokenPath);
      const credentials = JSON.parse(content);
      this.oauth2Client.setCredentials(credentials);
      return this.oauth2Client;
    } catch (err) {
      return null;
    }
  }

  /**
   * Save credentials to token file
   */
  async saveCredentials(credentials) {
    await fs.writeFile(config.tokenPath, JSON.stringify(credentials));
  }

  /**
   * Generate authorization URL
   */
  getAuthUrl() {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: config.scopes,
    });
  }

  /**
   * Authenticate with OAuth2 - opens browser for user consent
   */
  async authenticate() {
    // Try to load saved credentials first
    const savedAuth = await this.loadSavedCredentials();
    if (savedAuth) {
      console.log('✓ Using saved credentials');
      return savedAuth;
    }

    console.log('No saved credentials found. Starting OAuth flow...');

    return new Promise((resolve, reject) => {
      const authUrl = this.getAuthUrl();
      console.log('\n📧 Authorize this app by visiting this URL:');
      console.log(authUrl);
      console.log('\nWaiting for authorization...\n');

      // Create temporary server to receive OAuth callback
      const server = createServer(async (req, res) => {
        try {
          const url = parse(req.url, true);

          if (url.pathname === '/oauth2callback') {
            const code = url.query.code;

            if (!code) {
              res.writeHead(400, { 'Content-Type': 'text/html' });
              res.end('<h1>Error: No authorization code received</h1>');
              server.close();
              reject(new Error('No authorization code received'));
              return;
            }

            // Exchange code for tokens
            const { tokens } = await this.oauth2Client.getToken(code);
            this.oauth2Client.setCredentials(tokens);

            // Save credentials
            await this.saveCredentials(tokens);

            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end('<h1>✓ Authentication successful!</h1><p>You can close this window and return to the terminal.</p>');

            server.close();
            console.log('✓ Authentication successful!');
            resolve(this.oauth2Client);
          }
        } catch (error) {
          res.writeHead(500, { 'Content-Type': 'text/html' });
          res.end('<h1>Authentication failed</h1>');
          server.close();
          reject(error);
        }
      });

      server.listen(3000, () => {
        console.log('Listening on http://localhost:3000');
      });

      // Timeout after 5 minutes
      setTimeout(() => {
        server.close();
        reject(new Error('Authentication timeout'));
      }, 5 * 60 * 1000);
    });
  }

  /**
   * Get authenticated Gmail client
   */
  async getGmailClient() {
    const auth = await this.authenticate();
    return google.gmail({ version: 'v1', auth });
  }
}
