// Background script for SubSpace Minker v1.5
chrome.runtime.onInstalled.addListener(() => {
  console.log('SubSpace Minker v1.5 installed');
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'WORDS_UPDATED') {
    // Forward message to popup if needed
    chrome.runtime.sendMessage(message).catch(() => {
      // Popup might not be open
    });
  }
});

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
  // This will open the popup automatically due to manifest configuration
});
