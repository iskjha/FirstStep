const PAGE_SIZE = 12;
const SEARCH_DELAY_MS = 300;
const CITY_ALIASES = {
  bangalore: "Bengaluru",
  gurgaon: "Gurugram",
  delhi: "New Delhi",
  "navi mumbai": "Mumbai"
};

const list = document.querySelector("#job-list");
const count = document.querySelector("#result-count");
const searchInput = document.querySelector("#search");
const cityDropdown = document.querySelector("#city-dropdown");
const cityTrigger = document.querySelector("#city-trigger");
const cityPanel = document.querySelector("#city-panel");
const cityLabel = document.querySelector("#city-label");
const citySearch = document.querySelector("#city-search");
const cityAll = document.querySelector("#city-all");
const cityOptions = document.querySelector("#city-options");
const cityEmpty = document.querySelector("#city-empty");
const sortMenu = document.querySelector("#sort-menu");
const sortLabel = document.querySelector("#sort-label");
const sortTrigger = sortMenu.querySelector("summary");
const loadMore = document.querySelector("#load-more");
const loadStatus = document.querySelector("#load-status");
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric"
});
const avatarPalette = ["#ffe9a8", "#dce6ff", "#ddf2e4", "#ffe1d6", "#eadffe", "#f3ead1"];
const selectedCities = new Set();
let cities = [];
let jobs = [];
let jobsByDate = { newest: [], oldest: [] };
let matches = [];
let shown = 0;
let sortOrder = "newest";
let searchQuery = "";
let searchTimer;
let jobsLoaded = false;
const observer = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) showNextPage();
  }, { rootMargin: "200px" })
  : null;

function updateCitySelection() {
  const selectedCount = selectedCities.size;
  cityAll.checked = selectedCount === cities.length;
  cityAll.indeterminate = selectedCount > 0 && selectedCount < cities.length;
  cityLabel.textContent = cityAll.checked ? "All cities" :
    selectedCount === 0 ? "No cities selected" :
    selectedCount === 1 ? [...selectedCities][0] : `${selectedCount} cities selected`;
  cityTrigger.setAttribute("aria-label", `Filter by city: ${cityLabel.textContent}`);
}

function selectCities(selection) {
  selectedCities.clear();
  selection.forEach(city => selectedCities.add(city));
  cityOptions.querySelectorAll("input").forEach(checkbox => {
    checkbox.checked = selectedCities.has(checkbox.value);
  });
  updateCitySelection();
  render();
}

function closeCityPanel() {
  cityPanel.hidden = true;
  cityTrigger.setAttribute("aria-expanded", "false");
}

function normalizeCity(city) {
  const cleanCity = String(city || "").trim();
  return CITY_ALIASES[cleanCity.toLocaleLowerCase()] ||
    cleanCity.toLocaleLowerCase().replace(/\b\w/g, character => character.toUpperCase());
}

function minimumExperience(experience) {
  const text = String(experience || "").toLocaleLowerCase();
  if (text.includes("fresher") || text.includes("intern")) return 0;
  const firstNumber = text.match(/\d+/);
  return firstNumber ? Number(firstNumber[0]) : null;
}

function fresherFriendly(job) {
  const years = minimumExperience(job.experience);
  return years !== null && years <= 1;
}

function prepareJobs(records) {
  const seen = new Set();
  return records.map(job => ({
    ...job,
    city: normalizeCity(job.city),
    searchTitle: String(job.title || "").toLocaleLowerCase()
  })).filter(job => {
    const key = [job.company, job.title, job.city]
      .map(value => String(value || "").trim().toLocaleLowerCase()).join("|");
    if (seen.has(key)) return false;
    // Keep the first duplicate even when it is not fresher-friendly.
    seen.add(key);
    return fresherFriendly(job);
  });
}

function comparePostedDates(firstJob, secondJob, order = "newest") {
  const first = String(firstJob.posted_on || "");
  const second = String(secondJob.posted_on || "");
  if (!first || !second) return first ? -1 : second ? 1 : 0;
  return order === "oldest" ? first.localeCompare(second) : second.localeCompare(first);
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function addTag(parent, text, extraClass) {
  const tag = document.createElement("span");
  tag.className = extraClass ? `tag ${extraClass}` : "tag";
  tag.textContent = text;
  parent.append(tag);
}

function formatDate(value) {
  if (!value) return "Date not listed";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return `Posted ${value}`;
  return `Posted ${dateFormatter.format(date)}`;
}

function createAvatar(companyName) {
  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.setAttribute("aria-hidden", "true");
  const name = String(companyName || "").trim();
  avatar.textContent = (name.charAt(0) || "?").toUpperCase();
  let hash = 0;
  for (const character of name) hash = (hash * 31 + character.charCodeAt(0)) % 997;
  avatar.style.background = avatarPalette[hash % avatarPalette.length];
  return avatar;
}

function createJobCard(job) {
  const card = document.createElement("article");
  card.className = "job-card";

  const details = document.createElement("div");
  const title = document.createElement("h3");
  title.className = "job-title";
  title.textContent = job.title || "Role not listed";

  const company = document.createElement("p");
  company.className = "company";
  company.textContent = job.company || "Company not listed";

  const head = document.createElement("div");
  head.className = "job-head";
  const titleWrap = document.createElement("div");
  titleWrap.append(title, company);
  head.append(createAvatar(job.company), titleWrap);

  const meta = document.createElement("div");
  meta.className = "job-meta";
  addTag(meta, job.city);
  addTag(meta, job.experience || "Experience not listed");
  addTag(meta, "Fresher friendly", "fresher");

  details.append(head, meta);

  const aside = document.createElement("div");
  aside.className = "job-aside";
  const posted = document.createElement("span");
  posted.className = "posted";
  posted.textContent = formatDate(job.posted_on);
  aside.append(posted);

  const url = safeHttpUrl(job.url);
  if (url) {
    const hostname = new URL(url).hostname;
    if (hostname === "example.com" || hostname.endsWith(".example.com")) {
      const notice = document.createElement("p");
      notice.className = "sample-notice";
      notice.setAttribute("role", "status");
      details.append(notice);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "apply-link";
      button.textContent = "View job";
      button.setAttribute("aria-label", `View ${job.title || "job"} at ${job.company || "company"}`);
      button.addEventListener("click", () => {
        notice.textContent = "This is a sample listing. No application link is available.";
      });
      aside.append(button);
    } else {
      const link = document.createElement("a");
      link.className = "apply-link";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View job";
      link.setAttribute("aria-label", `View ${job.title || "job"} at ${job.company || "company"}`);
      aside.append(link);
    }
  }

  card.append(details, aside);
  return card;
}

function showMessage(title, detail) {
  const message = document.createElement("div");
  message.className = "message";
  const heading = document.createElement("strong");
  heading.textContent = title;
  const copy = document.createElement("span");
  copy.textContent = detail;
  message.append(heading, copy);
  list.replaceChildren(message);
}

function showNextPage() {
  if (shown >= matches.length) return;
  const next = matches.slice(shown, shown + PAGE_SIZE);
  const fragment = document.createDocumentFragment();
  next.forEach((job, index) => {
    const card = createJobCard(job);
    card.style.animationDelay = `${Math.min(index * 45, 360)}ms`;
    // Clear the filled entrance animation so the hover lift can take over.
    card.addEventListener("animationend", () => { card.style.animation = "none"; }, { once: true });
    fragment.append(card);
  });
  list.append(fragment);
  shown += next.length;
  loadStatus.textContent = `Showing ${shown} of ${matches.length} jobs.`;
  loadMore.hidden = shown >= matches.length;
  if (observer) {
    observer.unobserve(loadMore);
    if (!loadMore.hidden) observer.observe(loadMore);
  }
}

function render() {
  if (!jobsLoaded) return;
  matches = jobsByDate[sortOrder].filter(job =>
    (cityAll.checked || selectedCities.has(job.city)) &&
    (!searchQuery || job.searchTitle.includes(searchQuery))
  );

  if (observer) observer.unobserve(loadMore);
  shown = 0;
  loadMore.hidden = true;
  loadStatus.textContent = "";
  list.replaceChildren();
  count.textContent = `${matches.length} ${matches.length === 1 ? "job" : "jobs"} found`;
  if (matches.length === 0) {
    showMessage("No jobs match those filters", "Try another title or choose a different city.");
    return;
  }
  showNextPage();
}

function buildMarquee(items) {
  if (items.length === 0) return;
  const track = document.querySelector("#marquee-track");
  // Two identical passes make the -50% translate loop seamless.
  for (let pass = 0; pass < 2; pass++) {
    items.forEach(job => {
      const card = document.createElement("div");
      card.className = "mini-card";
      const title = document.createElement("span");
      title.className = "mini-title";
      title.textContent = job.title || "Role not listed";
      const company = document.createElement("span");
      company.className = "mini-company";
      company.textContent = job.company || "Company not listed";
      const city = document.createElement("span");
      city.className = "mini-city";
      city.textContent = job.city;
      card.append(title, company, city);
      track.append(card);
    });
  }
  document.querySelector("#marquee").hidden = false;
}

function buildCityOptions() {
  cities = [...new Set(jobs.map(job => job.city).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  const fragment = document.createDocumentFragment();
  cities.forEach(city => {
    selectedCities.add(city);
    const label = document.createElement("label");
    label.className = "city-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = city;
    checkbox.checked = true;
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) selectedCities.add(city);
      else selectedCities.delete(city);
      updateCitySelection();
      render();
    });
    label.append(checkbox, document.createTextNode(city));
    fragment.append(label);
  });
  cityOptions.replaceChildren(fragment);
  updateCitySelection();
}

async function loadJobs() {
  try {
    const response = await fetch(new URL("data/jobs.json", document.baseURI));
    if (!response.ok) throw new Error(`Job data request failed (${response.status}).`);
    const records = await response.json();
    if (!Array.isArray(records)) throw new Error("Job data must be a JSON array.");

    jobs = prepareJobs(records);
    jobsByDate = {
      newest: [...jobs].sort((a, b) => comparePostedDates(a, b)),
      oldest: [...jobs].sort((a, b) => comparePostedDates(a, b, "oldest"))
    };
    buildCityOptions();
    cityTrigger.disabled = false;
    jobsLoaded = true;
    document.querySelector("#hero-badge-text").textContent = `${jobs.length} fresher-friendly jobs live now`;
    document.querySelector("#stat-jobs").textContent = jobs.length;
    document.querySelector("#stat-cities").textContent = cities.length;
    document.querySelector("#hero-stats").hidden = false;
    buildMarquee(jobsByDate.newest.slice(0, PAGE_SIZE));
    list.setAttribute("aria-busy", "false");
    render();
  } catch (error) {
    count.textContent = "Could not load jobs";
    list.setAttribute("aria-busy", "false");
    showMessage("The job feed could not be loaded", error.message);
  }
}

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    searchQuery = searchInput.value.trim().toLocaleLowerCase();
    render();
  }, SEARCH_DELAY_MS);
});
document.querySelector("#hero-search-link").addEventListener("click", () => {
  setTimeout(() => searchInput.focus({ preventScroll: true }), 350);
});
document.querySelector("#nav-internships").addEventListener("click", () => {
  if (!jobsLoaded) return;
  searchInput.value = "intern";
  searchQuery = "intern";
  render();
  document.querySelector("#jobs").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#nav-remote").addEventListener("click", () => {
  if (!jobsLoaded) return;
  selectCities(cities.filter(city => city === "Remote"));
  document.querySelector("#jobs").scrollIntoView({ behavior: "smooth" });
});
loadMore.addEventListener("click", showNextPage);
sortMenu.querySelectorAll(".sort-option").forEach(option => option.addEventListener("click", () => {
  const changed = sortOrder !== option.dataset.sort;
  sortOrder = option.dataset.sort;
  sortLabel.textContent = sortOrder === "oldest" ? "Oldest first" : "Newest first";
  sortTrigger.setAttribute("aria-label", `Sort jobs: ${sortLabel.textContent}`);
  sortMenu.querySelectorAll(".sort-option").forEach(item => {
    item.setAttribute("aria-pressed", String(item === option));
  });
  sortMenu.open = false;
  sortTrigger.focus();
  if (changed) render();
}));
cityTrigger.addEventListener("click", () => {
  if (!cityPanel.hidden) {
    closeCityPanel();
    return;
  }
  cityPanel.hidden = false;
  cityTrigger.setAttribute("aria-expanded", "true");
  citySearch.focus();
});
citySearch.addEventListener("input", () => {
  const query = citySearch.value.trim().toLocaleLowerCase();
  let visible = 0;
  cityOptions.querySelectorAll("label").forEach(option => {
    option.hidden = !option.textContent.toLocaleLowerCase().includes(query);
    if (!option.hidden) visible++;
  });
  cityEmpty.hidden = visible > 0;
});
cityAll.addEventListener("change", () => {
  selectCities(cityAll.checked ? cities : []);
});
document.addEventListener("click", event => {
  if (!cityDropdown.contains(event.target)) closeCityPanel();
  if (!sortMenu.contains(event.target)) sortMenu.open = false;
});
document.addEventListener("focusin", event => {
  if (!cityDropdown.contains(event.target)) closeCityPanel();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !cityPanel.hidden) {
    closeCityPanel();
    cityTrigger.focus();
  }
  if (event.key === "Escape" && sortMenu.open) {
    sortMenu.open = false;
    sortTrigger.focus();
  }
});
loadJobs();
