// Utility functions for LinkedIn automation

class Utils {
  // Random delay between min and max milliseconds
  static async delay(min, max) {
    const ms = Math.floor(Math.random() * (max - min)) + min;
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Human-like random delay (30-75 seconds)
  static async humanDelay() {
    return this.delay(30000, 75000);
  }

  // Short random delay (1-3 seconds)
  static async shortDelay() {
    return this.delay(1000, 3000);
  }

  // Clean LinkedIn URL (remove query params)
  static cleanLinkedInUrl(url) {
    if (!url) return '';
    return url.split('?')[0].split('#')[0];
  }

  // Extract name parts from full name
  static parseName(fullName) {
    if (!fullName) return { firstName: '', lastName: '' };
    
    const parts = fullName.trim().split(' ');
    return {
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || ''
    };
  }

  // Personalize message template
  static personalizeMessage(template, profile) {
    if (!template || !profile) return template || '';
    
    const { firstName, lastName } = this.parseName(profile.name);
    
    return template
      .replace(/{firstName}/g, firstName)
      .replace(/{lastName}/g, lastName)
      .replace(/{name}/g, profile.name || '')
      .replace(/{company}/g, profile.company || '')
      .replace(/{title}/g, profile.title || '')
      .replace(/{location}/g, profile.location || '');
  }

  // Validate LinkedIn profile URL
  static isValidLinkedInUrl(url) {
    if (!url) return false;
    return url.includes('linkedin.com/in/') || url.includes('linkedin.com/search');
  }

  // Extract profile ID from URL
  static getProfileId(url) {
    const match = url.match(/linkedin\.com\/in\/([^\/\?]+)/);
    return match ? match[1] : null;
  }

  // Generate random user agent
  static getRandomUserAgent() {
    const agents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15'
    ];
    return agents[Math.floor(Math.random() * agents.length)];
  }

  // Format number with commas
  static formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // Format date
  static formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  }

  // Calculate time ago
  static timeAgo(timestamp) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return this.formatDate(timestamp);
  }

  // Sanitize filename
  static sanitizeFilename(name) {
    return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  }

  // Export data to CSV
  static exportToCSV(data, filename = 'export.csv') {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const rows = data.map(row => 
      headers.map(header => {
        const value = row[header] || '';
        return `"${value.toString().replace(/"/g, '""')}"`;
      }).join(',')
    );
    
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    
    URL.revokeObjectURL(url);
  }

  // Check if running in development mode
  static isDevelopment() {
    return !('update_url' in chrome.runtime.getManifest());
  }

  // Log with timestamp (only in dev mode)
  static log(...args) {
    if (this.isDevelopment()) {
      console.log(`[${new Date().toISOString()}]`, ...args);
    }
  }

  // Shuffle array
  static shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  // Chunk array into smaller arrays
  static chunk(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  // Sleep/wait
  static async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Utils;
} else {
  window.Utils = Utils;
}