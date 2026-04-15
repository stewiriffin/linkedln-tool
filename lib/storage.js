// Simple wrapper for Chrome storage operations
class StorageManager {
  constructor() {
    this.local = chrome.storage.local;
    this.sync = chrome.storage.sync;
  }

  // Get from local storage
  async get(keys) {
    return new Promise((resolve) => {
      this.local.get(keys, (result) => {
        resolve(result);
      });
    });
  }

  // Set in local storage
  async set(data) {
    return new Promise((resolve) => {
      this.local.set(data, () => {
        resolve();
      });
    });
  }

  // Remove from local storage
  async remove(keys) {
    return new Promise((resolve) => {
      this.local.remove(keys, () => {
        resolve();
      });
    });
  }

  // Clear all local storage
  async clear() {
    return new Promise((resolve) => {
      this.local.clear(() => {
        resolve();
      });
    });
  }

  // Get stats
  async getStats() {
    return this.get(['actionsToday', 'totalActions', 'dailyLimit']);
  }

  // Increment action counter
  async incrementActions() {
    const stats = await this.getStats();
    await this.set({
      actionsToday: (stats.actionsToday || 0) + 1,
      totalActions: (stats.totalActions || 0) + 1
    });
    return stats.actionsToday + 1;
  }

  // Reset daily counter
  async resetDaily() {
    await this.set({ actionsToday: 0 });
  }

  // Check if daily limit reached
  async isLimitReached() {
    const stats = await this.getStats();
    return (stats.actionsToday || 0) >= (stats.dailyLimit || 100);
  }

  // Save profile data
  async saveProfile(profile) {
    const { profiles = [] } = await this.get('profiles');
    profiles.push({
      ...profile,
      timestamp: Date.now()
    });
    await this.set({ profiles });
  }

  // Get all saved profiles
  async getProfiles() {
    const { profiles = [] } = await this.get('profiles');
    return profiles;
  }

  // Clear old profiles (older than 30 days)
  async cleanupProfiles() {
    const { profiles = [] } = await this.get('profiles');
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    const cleaned = profiles.filter(p => p.timestamp > thirtyDaysAgo);
    await this.set({ profiles: cleaned });
    return profiles.length - cleaned.length;
  }
}

// Export singleton
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StorageManager;
} else {
  window.StorageManager = StorageManager;
}