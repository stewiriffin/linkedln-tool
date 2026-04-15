class LinkedInToolsUI {
  constructor() {
    this.actionsToday = 0;
    this.totalActions = 0;
    this.isRunning = false;
    
    this.init();
  }

  async init() {
    // Load stats
    await this.loadStats();
    
    // Set up event listeners
    document.getElementById('startVisits').addEventListener('click', () => this.startProfileVisits());
    document.getElementById('startConnect').addEventListener('click', () => this.startConnecting());
    document.getElementById('stopBtn').addEventListener('click', () => this.stopAutomation());
    document.getElementById('enabledToggle').addEventListener('change', (e) => this.toggleEnabled(e.target.checked));
    document.getElementById('dailyLimit').addEventListener('change', (e) => this.setDailyLimit(e.target.value));
    
    // Load saved settings
    const settings = await chrome.storage.local.get(['enabled', 'dailyLimit']);
    document.getElementById('enabledToggle').checked = settings.enabled !== false;
    document.getElementById('dailyLimit').value = settings.dailyLimit || 100;
    
    // Update stats every 2 seconds
    setInterval(() => this.loadStats(), 2000);
  }

  async loadStats() {
    const stats = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
    this.actionsToday = stats.actionsToday || 0;
    this.totalActions = stats.totalActions || 0;
    
    document.getElementById('actionsToday').textContent = this.actionsToday;
    document.getElementById('totalActions').textContent = this.totalActions;
    
    // Check if limit reached
    const dailyLimit = parseInt(document.getElementById('dailyLimit').value);
    if (this.actionsToday >= dailyLimit) {
      this.showMessage('Daily limit reached!', 'warning');
    }
  }

  async startProfileVisits() {
    const searchUrl = document.getElementById('searchUrl').value.trim();
    const count = parseInt(document.getElementById('visitCount').value) || 50;
    
    if (!searchUrl) {
      this.showMessage('Enter a LinkedIn search URL', 'error');
      return;
    }
    
    if (!searchUrl.includes('linkedin.com/search')) {
      this.showMessage('Invalid LinkedIn search URL', 'error');
      return;
    }

    this.showMessage('Scraping profiles...', 'info');
    
    try {
      // Scrape profiles from search
      const profiles = await chrome.runtime.sendMessage({
        type: 'SCRAPE_SEARCH',
        url: searchUrl
      });
      
      if (!profiles || profiles.length === 0) {
        this.showMessage('No profiles found', 'error');
        return;
      }

      // Limit to requested count
      const targetProfiles = profiles.slice(0, count);
      
      // Create visit jobs
      const jobs = targetProfiles.map(p => ({
        type: 'visit',
        url: p.url,
        profile: p
      }));

      // Add to queue
      await chrome.runtime.sendMessage({
        type: 'ADD_JOBS',
        jobs: jobs
      });

      // Start automation
      await chrome.runtime.sendMessage({ type: 'START_AUTOMATION' });
      
      this.showMessage(`Started visiting ${jobs.length} profiles`, 'success');
      this.isRunning = true;
      
    } catch (error) {
      this.showMessage('Error: ' + error.message, 'error');
    }
  }

  async startConnecting() {
    const searchUrl = document.getElementById('searchUrl').value.trim();
    const messageTemplate = document.getElementById('messageTemplate').value.trim();
    
    if (!searchUrl) {
      this.showMessage('Enter a LinkedIn search URL', 'error');
      return;
    }

    this.showMessage('Scraping profiles...', 'info');
    
    try {
      const profiles = await chrome.runtime.sendMessage({
        type: 'SCRAPE_SEARCH',
        url: searchUrl
      });
      
      if (!profiles || profiles.length === 0) {
        this.showMessage('No profiles found', 'error');
        return;
      }

      // Create connection jobs
      const jobs = profiles.map(p => ({
        type: 'connect',
        url: p.url,
        message: this.personalizeMessage(messageTemplate, p),
        profile: p
      }));

      await chrome.runtime.sendMessage({
        type: 'ADD_JOBS',
        jobs: jobs
      });

      await chrome.runtime.sendMessage({ type: 'START_AUTOMATION' });
      
      this.showMessage(`Started connecting with ${jobs.length} people`, 'success');
      this.isRunning = true;
      
    } catch (error) {
      this.showMessage('Error: ' + error.message, 'error');
    }
  }

  personalizeMessage(template, profile) {
    if (!template) return '';
    
    const firstName = profile.name.split(' ')[0];
    const lastName = profile.name.split(' ').slice(1).join(' ');
    
    return template
      .replace(/{firstName}/g, firstName)
      .replace(/{lastName}/g, lastName)
      .replace(/{company}/g, profile.company || '')
      .replace(/{title}/g, profile.title || '');
  }

  async stopAutomation() {
    await chrome.runtime.sendMessage({ type: 'STOP_AUTOMATION' });
    this.showMessage('Stopped all automation', 'info');
    this.isRunning = false;
  }

  async toggleEnabled(enabled) {
    await chrome.storage.local.set({ enabled });
    this.showMessage(enabled ? 'Automation enabled' : 'Automation disabled', 'info');
  }

  async setDailyLimit(limit) {
    await chrome.storage.local.set({ dailyLimit: parseInt(limit) });
  }

  showMessage(text, type = 'info') {
    // Remove existing message
    const existing = document.querySelector('.message');
    if (existing) existing.remove();
    
    const msg = document.createElement('div');
    msg.className = `message message-${type}`;
    msg.textContent = text;
    
    document.querySelector('.container').insertBefore(msg, document.querySelector('.stats'));
    
    setTimeout(() => msg.remove(), 4000);
  }
}

// Initialize
new LinkedInToolsUI();