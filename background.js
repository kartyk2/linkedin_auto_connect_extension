chrome.runtime.onInstalled.addListener(() => {
  console.log('LinkedIn Auto-Connect extension installed');
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'log') {
    console.log(message.message);
  }
  return true;
});