let settings = {
  targetRoles: {
    senior: true,
    principal: true,
    techlead: true,
    staff: true,
    architect: true,
    manager: true
  },
  delay: 3000,
  maxConnections: 50,
  customMessage: true,
  messageTemplate: "Hi {name}, I noticed you work at {company}. I'd love to connect and learn more about your experience in engineering."
};

// Load saved settings
chrome.storage.sync.get(['settings', 'stats'], (data) => {
  if (data.settings) {
    settings = { ...settings, ...data.settings };
    updateUI();
  }
  if (data.stats) {
    updateStats(data.stats);
  }
});

// Filter button handlers
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const role = btn.dataset.role;
    settings.targetRoles[role] = !settings.targetRoles[role];
    btn.classList.toggle('active');
    saveSettings();
  });
});

// Input handlers
document.getElementById('delayInput').addEventListener('change', (e) => {
  settings.delay = parseInt(e.target.value);
  saveSettings();
});

document.getElementById('maxInput').addEventListener('change', (e) => {
  settings.maxConnections = parseInt(e.target.value);
  saveSettings();
});

document.getElementById('customMessageCheck').addEventListener('change', (e) => {
  settings.customMessage = e.target.checked;
  document.getElementById('messageBox').style.display = e.target.checked ? 'block' : 'none';
  saveSettings();
});

document.getElementById('messageTemplate').addEventListener('input', (e) => {
  settings.messageTemplate = e.target.value;
  saveSettings();
});

// Start button
document.getElementById('startBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab.url.includes('linkedin.com/company/') || !tab.url.includes('/people/')) {
    addLog('❌ Please navigate to a company\'s People page first');
    alert('Please navigate to a LinkedIn company\'s People page first!\n\nExample: linkedin.com/company/groww/people/');
    return;
  }

  // Update UI immediately
  document.getElementById('startBtn').style.display = 'none';
  document.getElementById('stopBtn').style.display = 'block';
  document.getElementById('statusBar').className = 'status active';
  document.getElementById('statusBar').textContent = '▶️ Running...';
  addLog('✅ Starting auto-connect...');

  // Send message to content script
  chrome.tabs.sendMessage(tab.id, { action: 'start', settings }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Error:', chrome.runtime.lastError);
      addLog('❌ Error: Please refresh the LinkedIn page and try again');
      // Reset UI
      document.getElementById('startBtn').style.display = 'block';
      document.getElementById('stopBtn').style.display = 'none';
      document.getElementById('statusBar').className = 'status inactive';
      document.getElementById('statusBar').textContent = '⏸️ Error - Refresh page';
      return;
    }
    if (response && response.success) {
      addLog('✅ Auto-connect started successfully');
    }
  });
});

// Stop button
document.getElementById('stopBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Update UI immediately
  document.getElementById('startBtn').style.display = 'block';
  document.getElementById('stopBtn').style.display = 'none';
  document.getElementById('statusBar').className = 'status inactive';
  document.getElementById('statusBar').textContent = '⏸️ Stopped';
  addLog('⏸️ Stopping auto-connect...');
  
  chrome.tabs.sendMessage(tab.id, { action: 'stop' }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Stop error:', chrome.runtime.lastError);
    }
    addLog('✅ Auto-connect stopped');
  });
});

function saveSettings() {
  chrome.storage.sync.set({ settings });
}

function updateUI() {
  document.getElementById('delayInput').value = settings.delay;
  document.getElementById('maxInput').value = settings.maxConnections;
  document.getElementById('customMessageCheck').checked = settings.customMessage;
  document.getElementById('messageTemplate').value = settings.messageTemplate;
  document.getElementById('messageBox').style.display = settings.customMessage ? 'block' : 'none';
  
  document.querySelectorAll('.filter-btn').forEach(btn => {
    const role = btn.dataset.role;
    if (settings.targetRoles[role]) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

function updateStats(stats) {
  document.getElementById('sentCount').textContent = stats.sent || 0;
  document.getElementById('skippedCount').textContent = stats.skipped || 0;
  document.getElementById('totalCount').textContent = stats.total || 0;
}

function addLog(message) {
  const logContainer = document.getElementById('logContainer');
  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.textContent = `${new Date().toLocaleTimeString()} - ${message}`;
  logContainer.appendChild(entry);
  logContainer.scrollTop = logContainer.scrollHeight;
}

// Listen for updates from content script
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'updateStats') {
    updateStats(message.stats);
  } else if (message.action === 'log') {
    addLog(message.message);
  }
});