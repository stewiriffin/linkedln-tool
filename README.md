# LinkedIn Power Tools

A powerful Chrome Extension to automate your LinkedIn profile visits, connections, and lead generation tasks. This tool simulates human behavior through random delays and page scrolling to operate safely and effectively.

## Features

- **Automated Profile Visits**: Queue up profile URLs and the extension will visit them one by one.
- **Search Scraping**: Automatically scrape profile links from LinkedIn search results pages.
- **Human-like Behavior**: Employs random delays between actions and simulates scrolling to mimic organic browsing behavior.
- **Daily Limits**: Built-in safety limits (default 100 actions per day) to keep your account safe.
- **Action Queueing**: Background service worker processes tasks efficiently even when the popup is closed.

## Installation

1. Clone or download this repository.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable "Developer mode" in the top right corner.
4. Click on "Load unpacked" and select the repository folder.
5. The extension icon will appear in your browser toolbar.

## Usage

1. Click on the extension icon to open the popup interface.
2. Configure your daily action limits and delay settings if needed.
3. Queue up profile visits manually or use the search scraping tool to gather profiles from LinkedIn search.
4. Click "Start" to begin the automation process.

## Architecture

Built using Manifest V3:
- **Service Worker (`background.js`)**: Manages the API, the automation queue, job tracking, and Chrome storage.
- **Content Scripts (`content.js`)**: Runs directly on LinkedIn pages to extract data and interact with DOM elements.
- **Popup (`popup.html` / `popup.js`)**: The user interface for interacting with and monitoring the extension.

## Author

Created and maintained by [Ian Gicheha Mbae (Dr-Rank1)](https://github.com/Dr-Rank1).

## Disclaimer

Use this tool responsibly. Excessive automation on LinkedIn may lead to account restrictions. The built-in limits are meant to provide a safeguard, but users are entirely responsible for how they use this extension.
