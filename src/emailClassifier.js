import { config } from './config.js';

export class EmailClassifier {
  /**
   * Decode base64url encoded string
   */
  decodeBase64(str) {
    try {
      return Buffer.from(str, 'base64').toString('utf-8');
    } catch (error) {
      return '';
    }
  }

  /**
   * Extract email content from message
   */
  extractEmailContent(message) {
    const headers = message.payload?.headers || [];
    const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value || '';
    const from = headers.find(h => h.name.toLowerCase() === 'from')?.value || '';
    const to = headers.find(h => h.name.toLowerCase() === 'to')?.value || '';

    let body = '';

    // Extract body from different possible locations
    if (message.payload?.body?.data) {
      body = this.decodeBase64(message.payload.body.data);
    } else if (message.payload?.parts) {
      for (const part of message.payload.parts) {
        if (part.mimeType === 'text/plain' && part.body?.data) {
          body += this.decodeBase64(part.body.data);
        }
      }
    }

    return { subject, from, to, body, snippet: message.snippet || '' };
  }

  /**
   * Check if email is important and needs attention
   */
  isImportant(message) {
    const { subject, body, snippet, from } = this.extractEmailContent(message);
    const searchText = `${subject} ${body} ${snippet}`.toLowerCase();

    // Check for important keywords
    const hasImportantKeyword = config.importantKeywords.some(keyword =>
      searchText.includes(keyword.toLowerCase())
    );

    // Check if it's a direct email (not CC/BCC)
    const isDirect = !searchText.includes('cc:') && !searchText.includes('bcc:');

    // Check if sender is not automated (no "noreply" or "no-reply")
    const isFromRealPerson = !from.toLowerCase().includes('noreply') &&
                              !from.toLowerCase().includes('no-reply');

    // Email is important if:
    // 1. Contains important keywords, OR
    // 2. Is a direct email from a real person with no marketing indicators
    return hasImportantKeyword || (isDirect && isFromRealPerson && !this.isMarketing(message));
  }

  /**
   * Check if email is marketing/promotional
   */
  isMarketing(message) {
    const { subject, body, snippet, from } = this.extractEmailContent(message);
    const searchText = `${subject} ${body} ${snippet}`.toLowerCase();

    // Check for marketing keywords/patterns
    const hasMarketingPattern = config.marketingPatterns.some(pattern =>
      searchText.includes(pattern.toLowerCase())
    );

    // Check if sender domain indicates marketing
    const hasMarketingDomain = config.marketingDomains.some(domain =>
      from.toLowerCase().includes(domain.toLowerCase())
    );

    // Check for unsubscribe links (strong indicator of marketing)
    const hasUnsubscribeLink = searchText.includes('unsubscribe') ||
                                searchText.includes('opt-out') ||
                                searchText.includes('update your preferences');

    return hasMarketingPattern || hasMarketingDomain || hasUnsubscribeLink;
  }

  /**
   * Check if email is spam
   */
  isSpam(message) {
    const labels = message.labelIds || [];

    // Gmail's built-in spam detection
    if (labels.includes('SPAM')) {
      return true;
    }

    const { subject, body, snippet, from } = this.extractEmailContent(message);
    const searchText = `${subject} ${body} ${snippet}`.toLowerCase();

    // Common spam indicators
    const spamIndicators = [
      'click here now',
      'act now',
      'limited time',
      'make money fast',
      'buy now',
      'free money',
      'viagra',
      'casino',
      'lottery',
      'winner',
      'congratulations you have won',
      'claim your prize',
      'nigerian prince'
    ];

    const hasSpamIndicator = spamIndicators.some(indicator =>
      searchText.includes(indicator)
    );

    // Check for suspicious sender
    const hasSuspiciousSender = from.includes('@') &&
                                (from.split('@')[1] || '').length < 5;

    return hasSpamIndicator || hasSuspiciousSender;
  }

  /**
   * Classify email into categories
   */
  classifyEmail(message) {
    return {
      messageId: message.id,
      threadId: message.threadId,
      isImportant: this.isImportant(message),
      isMarketing: this.isMarketing(message),
      isSpam: this.isSpam(message),
      content: this.extractEmailContent(message)
    };
  }
}
