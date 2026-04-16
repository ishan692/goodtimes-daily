const state = {
  filter: "interesting",
  tag: "all"
};

const prettyDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric"
});

const today = new Date();
const dateKey = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(
  today.getDate()
).padStart(2, "0")}`;

const fallbackDateKey = "04-15";

const storyList = document.querySelector("#story-list");
const sourceList = document.querySelector("#source-list");
const resultsCopy = document.querySelector("#results-copy");
const template = document.querySelector("#story-template");

const editionTag = document.querySelector("#edition-tag");
const heroDate = document.querySelector("#hero-date");
const heroKicker = document.querySelector("#hero-kicker");
const railTitle = document.querySelector("#rail-title");
const dateLensCopy = document.querySelector("#date-lens-copy");
const editionStatus = document.querySelector("#edition-status");
const archiveFallbackNote = document.querySelector("#archive-fallback-note");

let storiesByDate = {};
let activeDateKey = fallbackDateKey;
let activeStories = [];

function formatDateKey(key) {
  const [month, day] = key.split("-").map(Number);
  const date = new Date(2024, month - 1, day);
  return prettyDateFormatter.format(date);
}

function getVisibleStories() {
  return activeStories.filter((story) => {
    const passesInteresting = state.filter === "all" ? true : story.interesting;
    const passesTag = state.tag === "all" ? true : story.tag === state.tag;
    return passesInteresting && passesTag;
  });
}

function renderPageCopy() {
  const liveLabel = formatDateKey(dateKey);
  const activeLabel = formatDateKey(activeDateKey);
  const isFallback = activeDateKey !== dateKey;

  document.title = `GoodTimes Daily | ${activeLabel} Edition`;
  editionTag.textContent = `Special Issue | ${activeLabel}`;
  heroDate.textContent = activeLabel;
  railTitle.textContent = `${activeLabel} Uplift Timeline`;

  heroKicker.textContent = isFallback
    ? `Today's date is ${liveLabel}. Until a fresh archive is added for that day, this front page is showing the curated ${activeLabel} world edition with uplifting and interesting stories sorted from the earliest year downward.`
    : `A newspaper-style wall of uplifting, curious, and genuinely worth-reading events tied to ${activeLabel}, curated with a global lens and sorted from the earliest year downward.`;

  dateLensCopy.textContent = isFallback
    ? `This edition follows the browser's current date. No curated archive is loaded yet for ${liveLabel}, so the page is temporarily showing the ${activeLabel} world set instead.`
    : `This edition follows the browser's current date and is currently showing the ${activeLabel} archive with a more global mix of stories.`;

  editionStatus.textContent = isFallback
    ? "Archive fallback active"
    : "Date-aware edition active";

  archiveFallbackNote.hidden = !isFallback;
}

function renderMessage(title, body, deskLabel = "Archive status") {
  storyList.innerHTML = `
    <article class="empty-state">
      <p class="story-desk">${deskLabel}</p>
      <h3>${title}</h3>
      <p>${body}</p>
    </article>
  `;
}

function renderStories() {
  const visibleStories = getVisibleStories();
  storyList.innerHTML = "";

  if (visibleStories.length === 0) {
    renderMessage(
      "That filter combination cleared the page.",
      'Try switching to "Show all" or choosing another desk.',
      "No matches"
    );
    resultsCopy.textContent = "0 stories in this cut.";
    return;
  }

  visibleStories.forEach((story) => {
    const node = template.content.cloneNode(true);
    node.querySelector(".story-year").textContent = story.year;
    node.querySelector(".story-badge").textContent = story.badge;
    node.querySelector(".story-desk").textContent = story.desk;
    node.querySelector(".story-interest").textContent = story.interestLabel;
    node.querySelector(".story-title").textContent = story.title;
    node.querySelector(".story-summary").textContent = story.summary;
    node.querySelector(".story-why").textContent = story.whyItMatters;

    const image = node.querySelector(".story-image");
    image.src = story.image;
    image.alt = story.imageAlt;
    image.loading = "lazy";

    node.querySelector(".story-credit").textContent = story.imageCredit;

    const link = node.querySelector(".story-link");
    link.href = story.source;
    link.textContent = `Read source | ${story.sourceLabel}`;

    storyList.appendChild(node);
  });

  resultsCopy.textContent =
    visibleStories.length === 1
      ? "1 story in this cut."
      : `${visibleStories.length} stories in this cut.`;
}

function renderSources() {
  const uniqueSources = Array.from(
    new Map(
      activeStories.map((story) => [
        story.source,
        { label: story.sourceLabel, href: story.source }
      ])
    ).values()
  );

  sourceList.innerHTML = "";

  uniqueSources.forEach((source) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = source.href;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = source.label;
    item.appendChild(link);
    sourceList.appendChild(item);
  });
}

function activateButtons(selector, activeValue, key) {
  document.querySelectorAll(selector).forEach((button) => {
    button.classList.toggle("active", button.dataset[key] === activeValue);
  });
}

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    activateButtons(".filter-chip", state.filter, "filter");
    renderStories();
  });
});

document.querySelectorAll(".tag-chip").forEach((button) => {
  button.addEventListener("click", () => {
    state.tag = button.dataset.tag;
    activateButtons(".tag-chip", state.tag, "tag");
    renderStories();
  });
});

async function loadStories() {
  renderMessage(
    "Loading today's edition...",
    "Pulling the archive for the current month and day.",
    "Press run"
  );

  try {
    const response = await fetch("./data/stories.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Request failed with ${response.status}`);
    }

    storiesByDate = await response.json();
    activeDateKey = storiesByDate[dateKey] ? dateKey : fallbackDateKey;
    activeStories = [...(storiesByDate[activeDateKey] || [])].sort(
      (a, b) => a.year - b.year
    );

    renderPageCopy();
    renderSources();
    renderStories();
  } catch (error) {
    renderPageCopy();
    resultsCopy.textContent = "Archive unavailable.";
    sourceList.innerHTML = "";
    renderMessage(
      "The archive could not be loaded.",
      "Check that data/stories.json is present in the deployed site and try again.",
      "Load error"
    );
    console.error(error);
  }
}

loadStories();
