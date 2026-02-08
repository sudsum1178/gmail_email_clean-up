import { config } from './config.js';
import { EmailClassifier } from './emailClassifier.js';

export class GmailManager {
  constructor(gmail) {
    this.gmail = gmail;
    this.classifier = new EmailClassifier();
    this.importantLabelId = null;
  }

  /**
   * Initialize - create label if it doesn't exist
   */
  async initialize() {
    await this.ensureLabelExists();
  }

  /**
   * Ensure the "NEEDS_ATTENTION" label exists, create it if not
   */
  async ensureLabelExists() {
    try {
      // List all labels
      const response = await this.gmail.users.labels.list({ userId: 'me' });
      const labels = response.data.labels || [];

      // Check if label exists
      const existingLabel = labels.find(label =>
        label.name === config.importantLabel
      );

      if (existingLabel) {
        this.importantLabelId = existingLabel.id;
        console.log(`✓ Using existing label: ${config.importantLabel}`);
      } else {
        // Create the label
        const createResponse = await this.gmail.users.labels.create({
          userId: 'me',
          requestBody: {
            name: config.importantLabel,
            labelListVisibility: 'labelShow',
            messageListVisibility: 'show',
            color: {
              backgroundColor: '#fb4c2f',
              textColor: '#ffffff'
            }
          }
        });

        this.importantLabelId = createResponse.data.id;
        console.log(`✓ Created new label: ${config.importantLabel}`);
      }
    } catch (error) {
      console.error('Error managing labels:', error.message);
      throw error;
    }
  }

  /**
   * Add label to a message
   */
  async addLabel(messageId, labelId) {
    try {
      await this.gmail.users.messages.modify({
        userId: 'me',
        id: messageId,
        requestBody: {
          addLabelIds: [labelId]
        }
      });
      return true;
    } catch (error) {
      console.error(`Error adding label to message ${messageId}:`, error.message);
      return false;
    }
  }

  /**
   * Archive a message (remove INBOX label)
   */
  async archiveMessage(messageId) {
    try {
      await this.gmail.users.messages.modify({
        userId: 'me',
        id: messageId,
        requestBody: {
          removeLabelIds: ['INBOX']
        }
      });
      return true;
    } catch (error) {
      console.error(`Error archiving message ${messageId}:`, error.message);
      return false;
    }
  }

  /**
   * Delete a message (move to trash)
   */
  async deleteMessage(messageId) {
    try {
      await this.gmail.users.messages.trash({
        userId: 'me',
        id: messageId
      });
      return true;
    } catch (error) {
      console.error(`Error deleting message ${messageId}:`, error.message);
      return false;
    }
  }

  /**
   * Get unread messages from inbox
   */
  async getUnreadMessages() {
    try {
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: 'is:unread in:inbox',
        maxResults: 50
      });

      const messages = response.data.messages || [];
      return messages;
    } catch (error) {
      console.error('Error fetching messages:', error.message);
      return [];
    }
  }

  /**
   * Get full message details
   */
  async getMessageDetails(messageId) {
    try {
      const response = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching message ${messageId}:`, error.message);
      return null;
    }
  }

  /**
   * Process a single email
   */
  async processEmail(messageId) {
    const message = await this.getMessageDetails(messageId);
    if (!message) return null;

    const classification = this.classifier.classifyEmail(message);
    const { subject, from } = classification.content;

    console.log(`\nProcessing: "${subject}" from ${from}`);

    const actions = [];

    // Handle important emails
    if (classification.isImportant && !classification.isSpam) {
      const success = await this.addLabel(messageId, this.importantLabelId);
      if (success) {
        console.log(`  → Tagged as ${config.importantLabel}`);
        actions.push('tagged');
      }
    }

    // Handle spam emails
    if (classification.isSpam) {
      if (config.autoDeleteSpam) {
        const success = await this.deleteMessage(messageId);
        if (success) {
          console.log('  → Deleted (spam)');
          actions.push('deleted');
        }
      } else {
        console.log('  → Detected as spam (auto-delete disabled)');
      }
    }
    // Handle marketing emails (only if not spam)
    else if (classification.isMarketing) {
      if (config.autoArchiveMarketing) {
        const success = await this.archiveMessage(messageId);
        if (success) {
          console.log('  → Archived (marketing)');
          actions.push('archived');
        }
      } else {
        console.log('  → Detected as marketing (auto-archive disabled)');
      }
    }

    if (actions.length === 0) {
      console.log('  → No action taken');
    }

    return {
      messageId,
      classification,
      actions
    };
  }

  /**
   * Process all unread emails
   */
  async processUnreadEmails() {
    console.log('\n🔍 Checking for unread emails...');

    const messages = await this.getUnreadMessages();

    if (messages.length === 0) {
      console.log('No unread emails found.');
      return { total: 0, processed: [] };
    }

    console.log(`Found ${messages.length} unread email(s)`);

    const results = [];

    for (const message of messages) {
      const result = await this.processEmail(message.id);
      if (result) {
        results.push(result);
      }
    }

    return {
      total: messages.length,
      processed: results
    };
  }

  /**
   * Get processing statistics
   */
  getStats(results) {
    const tagged = results.filter(r => r.actions.includes('tagged')).length;
    const archived = results.filter(r => r.actions.includes('archived')).length;
    const deleted = results.filter(r => r.actions.includes('deleted')).length;

    return { tagged, archived, deleted };
  }
}
