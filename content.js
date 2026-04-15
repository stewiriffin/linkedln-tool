// Monitor for LinkedIn warnings/CAPTCHAs
const observer = new MutationObserver(() => {
  // Check for security challenge
  if (document.querySelector('[data-test-id="security-challenge"]')) {
    chrome.runtime.sendMessage({ 
      type: 'SECURITY_WARNING',
      message: 'LinkedIn security challenge detected'
    }).catch(() => {}); // Ignore if no listener
  }
  
  // Check for rate limit warning
  if (document.body.innerText.includes('You've reached the limit')) {
    chrome.runtime.sendMessage({ 
      type: 'RATE_LIMIT',
      message: 'LinkedIn rate limit hit'
    }).catch(() => {}); // Ignore if no listener
  }
});

if (document.body) {
  observer.observe(document.body, { childList: true, subtree: true });
}