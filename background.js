console.log('🚀 Background service worker started');

class LinkedInAPI {
  constructor() {
    this.dailyLimit = 100;
    this.minDelay = 5000; // 5s for testing
    this.maxDelay = 10000; // 10s for testing
    console.log('✅ LinkedInAPI initialized');
  }

  randomDelay() {
    const delay = Math.floor(Math.random() * (this.maxDelay - this.minDelay)) + this.minDelay;
    console.log(`⏱️ Waiting ${delay}ms`);
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  async visitProfile(profileUrl) {
    console.log('👀 Visiting profile:', profileUrl);
    
    return new Promise((resolve, reject) => {
      chrome.tabs.create({ url: profileUrl, active: false }, async (tab) => {
        if (chrome.runtime.lastError) {
          console.error('❌ Tab creation error:', chrome.runtime.lastError);
          reject(chrome.runtime.lastError);
          return;
        }

        console.log('✅ Tab created:', tab.id);

        setTimeout(async () => {
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              func: () => {
                console.log('📜 Scrolling page');
                window.scrollTo(0, document.body.scrollHeight / 3);
                setTimeout(() => window.scrollTo(0, document.body.scrollHeight / 2), 800);
              }
            });
            console.log('✅ Scroll executed');
          } catch (e) {
            console.error('❌ Scroll error:', e);
          }

          setTimeout(() => {
            console.log('🗑️ Closing tab:', tab.id);
            chrome.tabs.remove(tab.id);
            resolve({ success: true, url: profileUrl });
          }, 4000);
        }, 3000);
      });
    });
  }

  async scrapeSearchResults(searchUrl) {
    console.log('🔍 Scraping search:', searchUrl);
    
    return new Promise((resolve) => {
      chrome.tabs.create({ url: searchUrl, active: false }, async (tab) => {
        if (chrome.runtime.lastError) {
          console.error('❌ Tab creation error:', chrome.runtime.lastError);
          resolve([]);
          return;
        }

        console.log('✅ Search tab created:', tab.id);

        setTimeout(async () => {
          try {
            // Scroll to load results
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              func: () => {
                return new Promise((res) => {
                  let scrolls = 0;
                  const interval = setInterval(() => {
                    window.scrollBy(0, 800);
                    scrolls++;
                    if (scrolls >= 3) {
                      clearInterval(interval);
                      setTimeout(() => res(), 1000);
                    }
                  }, 600);
                });
              }
            });

            console.log('✅ Scrolling complete');

            // Scrape profiles
            const result = await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              func: () => {
                const results = [];
                
                // Find all profile links
                const links = document.querySelectorAll('a[href*="/in/"]');
                console.log('Found links:', links.length);
                
                links.forEach(link => {
                  const url = link.href.split('?')[0];
                  const name = link.innerText.trim();
                  
                  if (url.includes('/in/') && name && !results.find(r => r.url === url)) {
                    results.push({
                      url,
                      name,
                      title: 'Software Engineer', // Placeholder
                      company: 'Tech Company' // Placeholder
                    });
                  }
                });
                
                console.log('Scraped profiles:', results.length);
                return results;
              }
            });

            const profiles = result[0]?.result || [];
            console.log('✅ Scraped profiles:', profiles);

            chrome.tabs.remove(tab.id);
            resolve(profiles);

          } catch (error) {
            console.error('❌ Scraping error:', error);
            chrome.tabs.remove(tab.id);
            resolve([]);
          }
        }, 6000);
      });
    });
  }
}

class AutomationQueue {
  constructor() {
    this.isRunning = false;
    this.queue = [];
    this.api = new LinkedInAPI();
    console.log('✅ AutomationQueue initialized');
  }

  async start() {
    console.log('▶️ Queue start requested');
    
    if (this.isRunning) {
      console.log('⚠️ Already running');
      return;
    }

    const config = await chrome.storage.local.get(['enabled', 'dailyLimit', 'actionsToday']);
    console.log('📊 Config:', config);

    if (config.enabled === false) {
      console.log('❌ Automation disabled');
      return;
    }

    if ((config.actionsToday || 0) >= (config.dailyLimit || 100)) {
      console.log('❌ Daily limit reached');
      return;
    }

    this.isRunning = true;
    console.log('✅ Starting queue processing');
    this.processQueue();
  }

  async processQueue() {
    console.log('🔄 Processing queue, length:', this.queue.length);
    
    while (this.queue.length > 0 && this.isRunning) {
      const job = this.queue.shift();
      console.log('📋 Processing job:', job);

      try {
        let result;
        
        if (job.type === 'visit') {
          result = await this.api.visitProfile(job.url);
        }

        console.log('✅ Job completed:', result);

        // Increment counters
        const stats = await chrome.storage.local.get(['actionsToday', 'totalActions']);
        await chrome.storage.local.set({
          actionsToday: (stats.actionsToday || 0) + 1,
          totalActions: (stats.totalActions || 0) + 1
        });

        console.log('📊 Updated stats:', {
          actionsToday: stats.actionsToday + 1,
          totalActions: stats.totalActions + 1
        });

        // Check limit
        const newStats = await chrome.storage.local.get(['actionsToday', 'dailyLimit']);
        if (newStats.actionsToday >= (newStats.dailyLimit || 100)) {
          console.log('🛑 Daily limit reached, stopping');
          this.stop();
          break;
        }

        // Delay before next
        await this.api.randomDelay();

      } catch (err) {
        console.error('❌ Job failed:', err);
      }
    }

    this.isRunning = false;
    console.log('⏹️ Queue processing stopped');
  }

  addJobs(jobs) {
    console.log('➕ Adding jobs:', jobs.length);
    this.queue.push(...jobs);
    console.log('📊 Queue length:', this.queue.length);
  }

  stop() {
    console.log('🛑 Stopping queue');
    this.isRunning = false;
    this.queue = [];
  }
}

const queue = new AutomationQueue();

// Message handler
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  console.log('📨 Message received:', msg);

  const handle = async () => {
    try {
      switch (msg.type) {
        case 'START_AUTOMATION':
          console.log('🎬 Starting automation');
          queue.start();
          return { success: true };

        case 'STOP_AUTOMATION':
          console.log('🛑 Stopping automation');
          queue.stop();
          return { success: true };

        case 'ADD_JOBS':
          console.log('➕ Adding jobs:', msg.jobs?.length);
          queue.addJobs(msg.jobs);
          return { success: true, queued: msg.jobs.length };

        case 'SCRAPE_SEARCH':
          console.log('🔍 Scraping search');
          const profiles = await queue.api.scrapeSearchResults(msg.url);
          console.log('✅ Scrape complete:', profiles.length);
          return profiles;

        case 'GET_STATS':
          const stats = await chrome.storage.local.get(['actionsToday', 'totalActions']);
          console.log('📊 Stats requested:', stats);
          return stats;

        default:
          console.log('❓ Unknown message type:', msg.type);
          return { success: false, error: 'Unknown command' };
      }
    } catch (error) {
      console.error('❌ Handler error:', error);
      return { success: false, error: error.message };
    }
  };

  handle().then(result => {
    console.log('📤 Sending response:', result);
    respond(result);
  });
  
  return true; // Keep channel open
});

// Initialize storage
chrome.runtime.onInstalled.addListener(() => {
  console.log('🎉 Extension installed');
  chrome.storage.local.set({
    enabled: true,
    dailyLimit: 100,
    actionsToday: 0,
    totalActions: 0
  });
});

console.log('✅ Background script loaded successfully');