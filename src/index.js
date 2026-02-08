import { GmailAuth } from './auth.js';
import { GmailManager } from './gmailManager.js';
import { config } from './config.js';

class GmailAutoManager {
  constructor() {
    this.auth = new GmailAuth();
    this.manager = null;
    this.isRunning = false;
  }

  /**
   * Initialize the application
   */
  async initialize() {
    console.log('📧 Gmail Auto Manager');
    console.log('===================\n');

    // Validate configuration
    if (!config.clientId || !config.clientSecret) {
      console.error('❌ Error: Missing CLIENT_ID or CLIENT_SECRET in .env file');
      console.log('\nPlease create a .env file based on .env.example and add your Gmail API credentials.');
      console.log('See README.md for setup instructions.');
      process.exit(1);
    }

    try {
      // Authenticate with Gmail
      console.log('Authenticating with Gmail...');
      const gmail = await this.auth.getGmailClient();

      // Initialize Gmail manager
      this.manager = new GmailManager(gmail);
      await this.manager.initialize();

      console.log('\n✓ Initialization complete!\n');
    } catch (error) {
      console.error('❌ Initialization failed:', error.message);
      process.exit(1);
    }
  }

  /**
   * Process emails once
   */
  async processOnce() {
    try {
      const result = await this.manager.processUnreadEmails();
      const stats = this.manager.getStats(result.processed);

      console.log('\n📊 Summary:');
      console.log(`  Total processed: ${result.total}`);
      console.log(`  Tagged as important: ${stats.tagged}`);
      console.log(`  Archived (marketing): ${stats.archived}`);
      console.log(`  Deleted (spam): ${stats.deleted}`);

      return result;
    } catch (error) {
      console.error('❌ Error processing emails:', error.message);
      return null;
    }
  }

  /**
   * Start continuous monitoring
   */
  async startMonitoring() {
    console.log(`🔄 Starting continuous monitoring...`);
    console.log(`   Checking every ${config.checkIntervalMinutes} minute(s)`);
    console.log(`   Press Ctrl+C to stop\n`);

    this.isRunning = true;

    // Process immediately on start
    await this.processOnce();

    // Then set up interval
    const intervalMs = config.checkIntervalMinutes * 60 * 1000;
    const intervalId = setInterval(async () => {
      if (!this.isRunning) {
        clearInterval(intervalId);
        return;
      }

      console.log(`\n${'='.repeat(50)}`);
      console.log(`⏰ ${new Date().toLocaleString()}`);
      console.log('='.repeat(50));

      await this.processOnce();
    }, intervalMs);

    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n\n👋 Shutting down...');
      this.isRunning = false;
      clearInterval(intervalId);
      process.exit(0);
    });
  }

  /**
   * Run the application
   */
  async run() {
    await this.initialize();

    // Check if running in continuous mode or one-time mode
    const args = process.argv.slice(2);
    const runOnce = args.includes('--once') || args.includes('-o');

    if (runOnce) {
      console.log('Running in one-time mode...\n');
      await this.processOnce();
      console.log('\n✓ Done!');
    } else {
      await this.startMonitoring();
    }
  }
}

// Run the application
const app = new GmailAutoManager();
app.run().catch(error => {
  console.error('❌ Fatal error:', error.message);
  process.exit(1);
});
