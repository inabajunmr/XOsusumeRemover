const TAB_LABELS = {
  forYou: ["おすすめ", "For you"],
  following: ["フォロー中", "Following"],
};

const HIDDEN_STYLE_ID = "x-following-only-style";
const HIDDEN_ATTRIBUTE = "data-x-following-only-hidden";
const HOME_PATH_PATTERN = /^\/home(?:\/)?$/;
const NOTIFICATION_LINK_SELECTORS = [
  '[data-testid="AppTabBar_Notifications_Link"]',
  'a[href="/notifications"]',
];
const RIGHT_SIDEBAR_SELECTORS = [
  '[data-testid="sidebarColumn"]',
];
const ACCOUNT_SWITCHER_SELECTORS = [
  '[data-testid*="AccountSwitcher"]',
  '[data-testid*="MultiAccount"]',
  '[data-testid="UserCell"]',
  '[role="menu"]',
];
const TWEET_COUNT_BUTTON_SELECTORS = [
  '[data-testid="retweet"]',
  '[data-testid="unretweet"]',
  '[data-testid="like"]',
  '[data-testid="unlike"]',
];
const UNREAD_COUNT_LABEL_PATTERNS = [
  /未読(?:項目|通知)/,
  /\bunread\s+(?:item|items|notification|notifications)\b/i,
];
const VIEW_COUNT_LABEL_PATTERNS = [
  /件の表示.*アナリティクス/,
  /\bviews?\b.*\bpost analytics\b/i,
];
const FOLLOW_COUNT_LINK_PATH_PATTERN =
  /\/(?:following|followers|verified_followers)\/?$/;
const FORMATTED_COUNT_TEXT_PATTERN =
  /^[\d０-９][\d０-９.,，]*(?:[KkMmBb]|万|億)?$/;
const PAGE_TITLE_NOTIFICATION_COUNT_PATTERN = /^\(\d+\)\s*/;
let observedTitleElement = null;

const titleObserver = new MutationObserver(() => {
  hidePageTitleNotificationCount();
});

function normalizeText(value) {
  return value.replace(/\s+/g, " ").trim();
}

function isHomeTimeline() {
  return HOME_PATH_PATTERN.test(window.location.pathname);
}

function ensureHiddenStyle() {
  if (document.getElementById(HIDDEN_STYLE_ID)) {
    return;
  }

  const style = document.createElement("style");
  style.id = HIDDEN_STYLE_ID;
  style.textContent = `
    [${HIDDEN_ATTRIBUTE}="true"] {
      display: none !important;
    }
  `;
  document.documentElement.appendChild(style);
}

function hideElement(element) {
  if (!element) {
    return;
  }

  element.setAttribute(HIDDEN_ATTRIBUTE, "true");
}

function hidePageTitleNotificationCount() {
  const title = document.title.replace(PAGE_TITLE_NOTIFICATION_COUNT_PATTERN, "");

  if (title !== document.title) {
    document.title = title;
  }
}

function observePageTitle() {
  const titleElement = document.querySelector("title");

  if (!titleElement || titleElement === observedTitleElement) {
    return;
  }

  titleObserver.disconnect();
  titleObserver.observe(titleElement, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  observedTitleElement = titleElement;
}

function findTabByLabel(tabList, labels) {
  const tabs = tabList.querySelectorAll('[role="tab"]');

  for (const tab of tabs) {
    const text = normalizeText(tab.textContent || "");
    if (labels.includes(text)) {
      return tab;
    }
  }

  return null;
}

function findHomeTabList() {
  const tabLists = document.querySelectorAll('[role="tablist"]');

  for (const tabList of tabLists) {
    const forYouTab = findTabByLabel(tabList, TAB_LABELS.forYou);
    const followingTab = findTabByLabel(tabList, TAB_LABELS.following);

    if (forYouTab && followingTab) {
      return { tabList, forYouTab, followingTab };
    }
  }

  return null;
}

function hideForYouTab(forYouTab) {
  const container = forYouTab.closest('[role="presentation"]') || forYouTab;
  hideElement(container);
}

function selectFollowingTab(followingTab) {
  if (followingTab.getAttribute("aria-selected") === "true") {
    return;
  }

  followingTab.click();
}

function applyHomeTabPreference() {
  if (!isHomeTimeline()) {
    return;
  }

  ensureHiddenStyle();

  const homeTabs = findHomeTabList();
  if (!homeTabs) {
    return;
  }

  hideForYouTab(homeTabs.forYouTab);
  selectFollowingTab(homeTabs.followingTab);
}

function hideNotificationTabs() {
  for (const selector of NOTIFICATION_LINK_SELECTORS) {
    for (const link of document.querySelectorAll(selector)) {
      hideElement(link);
    }
  }
}

function hideRightSidebar() {
  for (const selector of RIGHT_SIDEBAR_SELECTORS) {
    for (const sidebar of document.querySelectorAll(selector)) {
      hideElement(sidebar);
    }
  }
}

function isUnreadCountElement(element) {
  const label = element.getAttribute("aria-label") || "";
  return UNREAD_COUNT_LABEL_PATTERNS.some((pattern) => pattern.test(label));
}

function isInAccountSwitcher(element) {
  return ACCOUNT_SWITCHER_SELECTORS.some((selector) => element.closest(selector));
}

function hideAccountSwitcherNotificationCounts() {
  for (const element of document.querySelectorAll("[aria-label]")) {
    if (isUnreadCountElement(element) && isInAccountSwitcher(element)) {
      hideElement(element);
    }
  }
}

function getTweetActionSlot(actionButton) {
  return (
    actionButton.closest('[role="group"] > div') ||
    actionButton.parentElement ||
    actionButton
  );
}

function hideTweetActionCounts() {
  const selector = TWEET_COUNT_BUTTON_SELECTORS.join(",");

  for (const actionButton of document.querySelectorAll(selector)) {
    const actionContent = actionButton.firstElementChild;
    if (!actionContent) {
      continue;
    }

    for (const countElement of Array.from(actionContent.children).slice(1)) {
      hideElement(countElement);
    }
  }
}

function isViewCountElement(element) {
  const label = element.getAttribute("aria-label") || "";
  return VIEW_COUNT_LABEL_PATTERNS.some((pattern) => pattern.test(label));
}

function hideTweetViewCountSlots() {
  for (const link of document.querySelectorAll('a[href$="/analytics"][aria-label]')) {
    if (isViewCountElement(link) && link.closest('[role="group"]')) {
      hideElement(getTweetActionSlot(link));
    }
  }
}

function isFollowCountLink(link) {
  const href = link.getAttribute("href");

  if (!href) {
    return false;
  }

  try {
    const { pathname } = new URL(href, window.location.origin);
    return FOLLOW_COUNT_LINK_PATH_PATTERN.test(pathname);
  } catch {
    return false;
  }
}

function isFormattedCountText(value) {
  return FORMATTED_COUNT_TEXT_PATTERN.test(normalizeText(value).replace(/\s/g, ""));
}

function hideFollowCounts() {
  for (const link of document.querySelectorAll("a[href]")) {
    if (!isFollowCountLink(link)) {
      continue;
    }

    const countElement = link.firstElementChild;
    if (countElement && isFormattedCountText(countElement.textContent || "")) {
      hideElement(countElement);
    }
  }
}

function applyPreferences() {
  ensureHiddenStyle();
  observePageTitle();
  hidePageTitleNotificationCount();
  applyHomeTabPreference();
  hideNotificationTabs();
  hideRightSidebar();
  hideAccountSwitcherNotificationCounts();
  hideTweetActionCounts();
  hideTweetViewCountSlots();
  hideFollowCounts();
}

const observer = new MutationObserver(() => {
  applyPreferences();
});

applyPreferences();

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-label", "aria-selected", "data-testid", "href"],
});

window.addEventListener("popstate", applyPreferences);
window.addEventListener("hashchange", applyPreferences);
