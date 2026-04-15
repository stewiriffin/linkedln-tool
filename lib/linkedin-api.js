class LinkedInAPI {
  constructor() {
    this.dailyLimit = 100;
    this.minDelay = 30000; // 30s
    this.maxDelay = 90000; // 90s
  }

  // Random delay to mimic human behavior
  async randomDelay() {
    const delay = Math.floor(Math.random() * (this.maxDelay - this.minDelay)) + this.minDelay;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  // Visit a profile
  async visitProfile(profileUrl) {
    return new Promise((resolve) => {
      chrome.tabs.create({ url: profileUrl, active: false }, async (tab) => {
        // Wait for page load
        await new Promise(r => setTimeout(r, 3000));
        
        // Scroll to simulate reading
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            window.scrollTo(0, document.body.scrollHeight / 2);
          }
        });

        await new Promise(r => setTimeout(r, 2000));
        
        // Close tab
        chrome.tabs.remove(tab.id);
        resolve({ success: true, url: profileUrl });
      });
    });
  }

  // Send connection request
  async sendConnectionRequest(profileUrl, message = '') {
    return new Promise((resolve) => {
      chrome.tabs.create({ url: profileUrl, active: false }, async (tab) => {
        await new Promise(r => setTimeout(r, 3000));

        const result = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (customMessage) => {
            // Find "Connect" button
            const connectBtn = Array.from(document.querySelectorAll('button'))
              .find(btn => btn.innerText.includes('Connect'));
            
            if (!connectBtn) return { success: false, reason: 'No connect button' };
            
            connectBtn.click();
            
            // Wait for modal
            setTimeout(() => {
              // Click "Add a note" if message provided
              if (customMessage) {
                const addNoteBtn = document.querySelector('button[aria-label="Add a note"]');
                if (addNoteBtn) {
                  addNoteBtn.click();
                  
                  setTimeout(() => {
                    const textarea = document.querySelector('textarea[name="message"]');
                    if (textarea) {
                      textarea.value = customMessage;
                      textarea.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                  }, 500);
                }
              }
              
              // Click send
              setTimeout(() => {
                const sendBtn = document.querySelector('button[aria-label="Send now"]') ||
                               Array.from(document.querySelectorAll('button'))
                                 .find(btn => btn.innerText === 'Send');
                if (sendBtn) sendBtn.click();
              }, 1000);
            }, 1000);
            
            return { success: true };
          },
          args: [message]
        });

        await new Promise(r => setTimeout(r, 3000));
        chrome.tabs.remove(tab.id);
        
        resolve(result[0].result);
      });
    });
  }

  // Scrape search results for profile URLs
  async scrapeSearchResults(searchUrl) {
    return new Promise((resolve) => {
      chrome.tabs.create({ url: searchUrl, active: false }, async (tab) => {
        await new Promise(r => setTimeout(r, 5000));

        const profiles = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            const results = [];
            const profileLinks = document.querySelectorAll('a[href*="/in/"]');
            
            profileLinks.forEach(link => {
              const href = link.href;
              const name = link.innerText || '';
              
              // Get job title and company from parent elements
              const parent = link.closest('.entity-result__item');
              const title = parent?.querySelector('.entity-result__primary-subtitle')?.innerText || '';
              const company = parent?.querySelector('.entity-result__secondary-subtitle')?.innerText || '';
              
              if (href.includes('/in/') && !results.find(r => r.url === href)) {
                results.push({
                  url: href.split('?')[0], // Clean URL
                  name,
                  title,
                  company
                });
              }
            });
            
            return results;
          }
        });

        chrome.tabs.remove(tab.id);
        resolve(profiles[0].result || []);
      });
    });
  }

  // Personalize message template
  personalizeMessage(template, profile) {
    return template
      .replace(/{firstName}/g, profile.name.split(' ')[0])
      .replace(/{lastName}/g, profile.name.split(' ').slice(1).join(' '))
      .replace(/{company}/g, profile.company)
      .replace(/{title}/g, profile.title);
  }
}

// Export singleton
window.linkedInAPI = new LinkedInAPI();