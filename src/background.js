// Open the side panel from the toolbar action. This API is supported by recent
// Chromium browsers; the manifest keeps the panel available in the action menu.
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error) => {
    console.warn("GradTrack could not enable toolbar side-panel opening:", error);
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
});
