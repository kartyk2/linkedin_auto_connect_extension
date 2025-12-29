let isRunning = false;
let settings = {};
let stats = { sent: 0, skipped: 0, total: 0 };
let processedProfiles = new Set();
let autoConnectInterval = null;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "start") {
    if (isRunning) {
      log("⚠️ Already running!");
      sendResponse({ success: false, message: "Already running" });
      return true;
    }

    isRunning = true;
    settings = message.settings;
    stats = { sent: 0, skipped: 0, total: 0 };
    processedProfiles.clear();

    log("✅ Received start command");
    startAutoConnect();
    sendResponse({ success: true });
  } else if (message.action === "stop") {
    isRunning = false;
    if (autoConnectInterval) {
      clearInterval(autoConnectInterval);
      autoConnectInterval = null;
    }
    log("✅ Received stop command");
    sendResponse({ success: true });
  }
  return true;
});

async function startAutoConnect() {
  log("🚀 Starting auto-connect process...");
  let noProfilesCount = 0;
  let lastProfileCount = 0;

  while (isRunning && stats.sent < settings.maxConnections) {
    // Check if still running at the start of each iteration
    if (!isRunning) {
      log("🛑 Stopped by user");
      break;
    }

    const profiles = findProfiles();

    if (profiles.length === 0) {
      noProfilesCount++;
      log(`⚠️ No new profiles found (attempt ${noProfilesCount}/3)`);

      if (noProfilesCount >= 2) {
        // Try to click "Show more results" button before giving up
        log('🔍 Looking for "Show more results" button...');
        const showMoreClicked = await clickShowMoreButton();

        if (showMoreClicked) {
          log('✅ Clicked "Show more results" - loading next page...');
          await sleep(4000); // Wait longer for new profiles to load
          noProfilesCount = 0;
          continue;
        } else {
          log('❌ No "Show more" button found');
        }
      }

      // Try scrolling
      window.scrollTo(0, document.body.scrollHeight);
      await sleep(2000);

      // If we've tried 3 times with no profiles and no button, stop
      if (noProfilesCount >= 3) {
        log("🛑 No more profiles available. Stopping...");
        isRunning = false;
        break;
      }
      continue;
    }

    // Reset counter when profiles are found
    if (profiles.length > 0) {
      noProfilesCount = 0;
      log(`📋 Processing ${profiles.length} profiles...`);
    }

    for (const profile of profiles) {
      // Check if still running before each profile
      if (!isRunning || stats.sent >= settings.maxConnections) {
        log("🛑 Stopping - limit reached or stopped by user");
        break;
      }

      await processProfile(profile);
      await sleep(settings.delay);
    }

    // After processing all current profiles, scroll down
    window.scrollTo(0, document.body.scrollHeight);
    await sleep(2000);
  }

  if (stats.sent >= settings.maxConnections) {
    log(`✅ Reached maximum connections (${settings.maxConnections})`);
  }

  isRunning = false;
  log("🏁 Auto-connect process finished");
}

async function clickShowMoreButton() {
  // Try multiple selectors for the "Show more results" button
  const buttonSelectors = [
    "button.scaffold-finite-scroll__load-button",
    'button[aria-label*="Show more"]',
    'button[aria-label*="show more"]',
    "button.artdeco-button--secondary",
  ];

  // Also try finding by text content
  const allButtons = Array.from(document.querySelectorAll("button"));
  const showMoreBtn = allButtons.find((btn) => {
    const text = btn.textContent.trim().toLowerCase();
    return (
      text.includes("show more") ||
      text.includes("load more") ||
      text.includes("see more")
    );
  });

  if (showMoreBtn) {
    // Check if button is visible and not disabled
    const isVisible = showMoreBtn.offsetParent !== null;
    const isDisabled =
      showMoreBtn.disabled ||
      showMoreBtn.getAttribute("aria-disabled") === "true";

    if (isVisible && !isDisabled) {
      log(`🔘 Found and clicking: "${showMoreBtn.textContent.trim()}"`);
      showMoreBtn.click();
      return true;
    } else {
      log(`⚠️ Button found but ${!isVisible ? "not visible" : "disabled"}`);
    }
  }

  // Try each selector as fallback
  for (const selector of buttonSelectors) {
    try {
      const btn = document.querySelector(selector);
      if (btn && btn.offsetParent !== null && !btn.disabled) {
        log(`🔘 Clicking button: ${selector}`);
        btn.click();
        return true;
      }
    } catch (e) {
      continue;
    }
  }

  return false;
}

function findProfiles() {
  const profiles = [];

  // Try multiple selectors as LinkedIn's structure varies
  const selectors = [
    ".org-people-profile-card",
    ".scaffold-finite-scroll__content > div",
    '[data-view-name="org-people-profile-card"]',
    "li.org-people-profile-card__profile-item",
  ];

  let containers = [];
  for (const selector of selectors) {
    containers = document.querySelectorAll(selector);
    if (containers.length > 0) {
      log(`📋 Found ${containers.length} profiles using selector: ${selector}`);
      break;
    }
  }

  if (containers.length === 0) {
    // Try finding any list items with Connect buttons
    const allButtons = document.querySelectorAll("button");
    const connectButtons = Array.from(allButtons).filter(
      (btn) =>
        btn.textContent.includes("Connect") ||
        btn.getAttribute("aria-label")?.includes("Invite")
    );

    log(`🔍 Found ${connectButtons.length} Connect buttons via fallback`);

    connectButtons.forEach((btn) => {
      const container =
        btn.closest("li") || btn.closest('div[class*="profile"]');
      if (!container) return;

      const profileId =
        container.querySelector("a")?.href || Math.random().toString();
      if (processedProfiles.has(profileId)) return;

      // Try multiple name selectors
      const nameElement =
        container.querySelector(".org-people-profile-card__profile-title") ||
        container.querySelector('[class*="profile-card__title"]') ||
        container.querySelector('a[href*="/in/"]');

      // Try multiple title selectors
      const titleElement =
        container.querySelector(".lt-line-clamp--single-line") ||
        container.querySelector('[class*="headline"]') ||
        container.querySelector(".artdeco-entity-lockup__subtitle");

      if (!nameElement || !titleElement) return;

      const name = nameElement.textContent.trim();
      const title = titleElement.textContent.trim().toLowerCase();

      profiles.push({
        id: profileId,
        name,
        title,
        connectBtn: btn,
        container,
      });
    });

    return profiles;
  }

  containers.forEach((container) => {
    const profileId =
      container.getAttribute("data-control-id") ||
      container.querySelector('a[href*="/in/"]')?.href ||
      Math.random().toString();

    if (processedProfiles.has(profileId)) return;

    // Try multiple name selectors
    const nameElement =
      container.querySelector(".org-people-profile-card__profile-title") ||
      container.querySelector('[class*="profile-title"]') ||
      container.querySelector('a[href*="/in/"]') ||
      container.querySelector('[class*="entity-lockup__title"]');

    // Try multiple title selectors
    const titleElement =
      container.querySelector(".lt-line-clamp--single-line") ||
      container.querySelector('[class*="headline"]') ||
      container.querySelector(".artdeco-entity-lockup__subtitle") ||
      container.querySelector('[class*="secondary-subtitle"]');

    // Try multiple connect button selectors
    const connectBtn =
      container.querySelector('button[aria-label^="Invite"]') ||
      container.querySelector('button[aria-label*="Connect"]') ||
      Array.from(container.querySelectorAll("button")).find(
        (btn) => btn.textContent.trim() === "Connect"
      );

    if (!nameElement || !titleElement || !connectBtn) {
      log(
        `⚠️ Missing elements - Name: ${!!nameElement}, Title: ${!!titleElement}, Button: ${!!connectBtn}`
      );
      return;
    }

    const name = nameElement.textContent.trim();
    const title = titleElement.textContent.trim().toLowerCase();

    profiles.push({
      id: profileId,
      name,
      title,
      connectBtn,
      container,
    });
  });

  return profiles;
}
async function processProfile(profile) {
  processedProfiles.add(profile.id);
  stats.total++;

  log(`🔍 Checking: ${profile.name} - "${profile.title}"`);

  const shouldConnect = checkTitle(profile.title);

  if (!shouldConnect) {
    stats.skipped++;
    log(
      `⏭️ Skipped: ${profile.name} (Title: ${profile.title.substring(0, 50)})`
    );
    updateStats();
    return;
  }

  log(`✅ Matched: ${profile.name} - Sending connection...`);

  try {
    // Click connect button
    profile.connectBtn.click();
    log(`🖱️ Clicked Connect button for ${profile.name}`);
    await sleep(1500);

    // Check if modal appeared
    const modalPresent =
      document.querySelector('[role="dialog"]') ||
      document.querySelector(".artdeco-modal");

    if (!modalPresent) {
      log(`⚠️ No modal appeared for ${profile.name}`);
      stats.skipped++;
      updateStats();
      return;
    }

    if (settings.customMessage) {
      log(`📝 Adding custom message for ${profile.name}`);
      const addNoteBtn = document.querySelector(
        'button[aria-label="Add a note"]'
      );

      if (addNoteBtn) {
        addNoteBtn.click();
        await sleep(800);

        const textarea = document.querySelector('textarea[name="message"]');
        if (textarea) {
          const company = extractCompany();
          const message = settings.messageTemplate
            .replace("{name}", profile.name.split(" ")[0])
            .replace("{company}", company);

          textarea.value = message;
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
          await sleep(800);

          const sendBtn =
            document.querySelector('button[aria-label="Send invitation"]') ||
            document.querySelector('button[aria-label="Send now"]');
          if (sendBtn && !sendBtn.disabled) {
            sendBtn.click();
            stats.sent++;
            log(`✅ Sent connection with note to: ${profile.name}`);
          } else {
            log(`⚠️ Send button not found or disabled for ${profile.name}`);
            stats.skipped++;
          }
        } else {
          log(`⚠️ Message textarea not found for ${profile.name}`);
          stats.skipped++;
        }
      } else {
        log(`⚠️ Add note button not found for ${profile.name}`);
        stats.skipped++;
      }
    } else {
      // Send without note
      const sendBtn =
        document.querySelector('button[aria-label="Send without a note"]') ||
        document.querySelector('button[aria-label="Send now"]') ||
        document.querySelector('button[aria-label="Send invitation"]');

      if (sendBtn && !sendBtn.disabled) {
        sendBtn.click();
        stats.sent++;
        log(`✅ Sent connection to: ${profile.name}`);
      } else {
        log(`⚠️ Send button not found or disabled for ${profile.name}`);
        stats.skipped++;
      }
    }

    // Close modal
    await sleep(800);
    const closeBtn =
      document.querySelector('button[aria-label="Dismiss"]') ||
      document.querySelector("button[data-test-modal-close-btn]") ||
      document.querySelector(".artdeco-modal__dismiss");

    if (closeBtn) {
      closeBtn.click();
      log(`🔒 Closed modal for ${profile.name}`);
    } else {
      log(`⚠️ Close button not found, pressing Escape`);
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", keyCode: 27 })
      );
    }
  } catch (error) {
    stats.skipped++;
    log(`❌ Error processing ${profile.name}: ${error.message}`);

    // Try to close any open modal
    const closeBtn = document.querySelector('button[aria-label="Dismiss"]');
    if (closeBtn) closeBtn.click();
  }

  updateStats();
  saveStats();
  log(
    `📊 Stats - Sent: ${stats.sent}, Skipped: ${stats.skipped}, Total: ${stats.total}`
  );
}
function checkTitle(title) {
  // Only check first 35 characters for better accuracy
  const titleStart = title.substring(0, 35).toLowerCase();

  // // Skip entry-level roles - check for SDE/Software Engineer without level indicators
  // if (titleStart.match(/\bsde\b/) && !titleStart.match(/sde[-\s]?(2|3|4|ii|iii|iv)/i)) {
  //   return false; // Skip plain "SDE" without level
  // }

  // // Skip "Software Engineer" or "Software Developer" without senior indicators
  // if (titleStart.match(/software (engineer|developer)/i) &&
  //     !titleStart.match(/senior|sr\.|staff|principal|lead|ii|iii|iv|2|3|4/i)) {
  //   return false;
  // }

  // Skip obvious non-tech roles (but keep HR/Talent)
  const nonTechPatterns = [
    /\b(sales|business development)\b/i,
    /\bproduct (manager|owner)\b/i,
    /\b(designer|ux|ui)\b/i,
    /\bcustomer (success|support)\b/i,
    /\b(marketing|content)\b/i,
    /\b(finance|financial|account)\b/i,
    /\b(operations|ops)\b/i,
    /\b(analyst|data analyst)\b/i,
    /\bintern\b/i,
    /\btrainee\b/i,
    /\bstudent\b/i,
  ];

  for (const pattern of nonTechPatterns) {
    if (titleStart.match(pattern)) {
      return false;
    }
  }

  // Match senior engineering roles using regex
  const seniorPatterns = [
    /\bsenior\b/i,
    /\bsr\.?\s/i,
    /\bprincipal\b/i,
    /\bstaff\b/i,
    /\blead\b/i,
    /\barchitect\b/i,
    /\bmanager\b/i,
    /\bdirector\b/i,
    /\bfounder\b/i,
    /\bcto\b/i,
    /\bvp\b/i,
    /\bhead of\b/i,
    /\bsde[-\s]?(2|3|4)\b/i,
    /\bsde[-\s]?(ii|iii|iv)\b/i,
    /\b(ii|iii|iv)\b/i, // Roman numerals
  ];

  for (const pattern of seniorPatterns) {
    if (titleStart.match(pattern)) {
      return true;
    }
  }

  return true;
}

function extractCompany() {
  const h1 = document.querySelector("h1");
  return h1 ? h1.textContent.trim() : "your company";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function log(message) {
  console.log(message);
  chrome.runtime.sendMessage({ action: "log", message });
}

function updateStats() {
  chrome.runtime.sendMessage({ action: "updateStats", stats });
}

function saveStats() {
  chrome.storage.sync.set({ stats });
}
