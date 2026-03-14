const TAB_LABELS = {
  forYou: ["おすすめ", "For you"],
  following: ["フォロー中", "Following"],
};

const HIDDEN_STYLE_ID = "x-following-only-style";
const HOME_PATH_PATTERN = /^\/home(?:\/)?$/;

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
    [data-x-following-only-hidden="true"] {
      display: none !important;
    }
  `;
  document.documentElement.appendChild(style);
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
  container.setAttribute("data-x-following-only-hidden", "true");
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

const observer = new MutationObserver(() => {
  applyHomeTabPreference();
});

applyHomeTabPreference();

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-selected"],
});

window.addEventListener("popstate", applyHomeTabPreference);
window.addEventListener("hashchange", applyHomeTabPreference);
