import axios from "axios";

// ─── CONFIG ───────────────────────────────────────────────
const API_KEY = "a0df021880b44ed5a81ddd07c44ee023";
const BASE_URL = "https://api.rawg.io/api";

// ─── STATE ────────────────────────────────────────────────
let currentQuery = "";
let currentPlatform = "";
let currentPage = 1;
let totalResults = 0;

// ─── DOM ──────────────────────────────────────────────────
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const gamesGrid = document.getElementById("gamesGrid");
const loading = document.getElementById("loading");
const errorMsg = document.getElementById("errorMsg");
const resultsTitle = document.getElementById("resultsTitle");
const resultsCount = document.getElementById("resultsCount");
const loadMoreBtn = document.getElementById("loadMore");
const themeToggle = document.getElementById("themeToggle");
const filterBtns = document.querySelectorAll(".filter-btn");
const modalOverlay = document.getElementById("modalOverlay");
const modalContent = document.getElementById("modalContent");
const modalClose = document.getElementById("modalClose");

// ─── THEME TOGGLE ─────────────────────────────────────────
themeToggle.addEventListener("click", () => {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  themeToggle.querySelector(".theme-icon").textContent = isDark ? "🌙" : "☀️";
});

// ─── FETCH GAMES ──────────────────────────────────────────
async function fetchGames(page = 1, append = false) {
  setLoading(true);
  setError("");

  try {
    const params = {
      key: API_KEY,
      page_size: 20,
      page,
    };

    if (currentQuery) params.search = currentQuery;
    else params.ordering = "-rating";
    if (currentPlatform) params.platforms = currentPlatform;

    const response = await axios.get(`${BASE_URL}/games`, { params });
    const data = response.data;

    totalResults = data.count;
    resultsCount.textContent = `${totalResults.toLocaleString()} games`;

    if (append) {
      renderCards(data.results, true);
    } else {
      renderCards(data.results, false);
    }

    loadMoreBtn.style.display =
      data.next && data.results.length > 0 ? "block" : "none";
  } catch (err) {
    setError("Something went wrong. Please try again.");
    console.error(err);
  } finally {
    setLoading(false);
  }
}

// ─── RENDER CARDS ─────────────────────────────────────────
function renderCards(games, append) {
  if (!append) gamesGrid.innerHTML = "";

  if (games.length === 0) {
    gamesGrid.innerHTML =
      '<p class="empty">No games found. Try a different search.</p>';
    return;
  }

  games.forEach((game) => {
    const card = document.createElement("div");
    card.className = "game-card";

    const img = game.background_image
      ? game.background_image
      : "https://via.placeholder.com/400x225?text=No+Image";

    const rating = game.rating ? `${game.rating.toFixed(1)} ★` : "N/A";
    const released = game.released
      ? new Date(game.released).toLocaleDateString("no-NO", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "TBA";

    const platforms = game.platforms
      ? game.platforms
          .slice(0, 3)
          .map((p) => p.platform.name)
          .join(", ")
      : "Unknown";

    card.innerHTML = `
      <div class="card-img" style="background-image: url('${img}')"></div>
      <div class="card-info">
        <h3 class="card-title">${game.name}</h3>
        <div class="card-meta">
          <span class="card-released">${released}</span>
          <span class="card-rating">${rating}</span>
        </div>
        <p class="card-platforms">${platforms}</p>
      </div>
    `;

    card.addEventListener("click", () => openModal(game.id));
    gamesGrid.appendChild(card);
  });
}

// ─── MODAL ────────────────────────────────────────────────
async function openModal(gameId) {
  modalContent.innerHTML =
    '<div class="modal-loading"><div class="spinner"></div></div>';
  modalOverlay.classList.add("active");
  document.body.style.overflow = "hidden";

  try {
    const [detailRes, screenshotRes] = await Promise.all([
      axios.get(`${BASE_URL}/games/${gameId}`, { params: { key: API_KEY } }),
      axios.get(`${BASE_URL}/games/${gameId}/screenshots`, {
        params: { key: API_KEY },
      }),
    ]);

    const g = detailRes.data;
    const screenshots = screenshotRes.data.results.slice(0, 4);

    const released = g.released
      ? new Date(g.released).toLocaleDateString("no-NO", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "TBA";

    const genres = g.genres?.map((g) => g.name).join(", ") || "N/A";
    const developers = g.developers?.map((d) => d.name).join(", ") || "N/A";
    const publishers = g.publishers?.map((p) => p.name).join(", ") || "N/A";
    const platforms =
      g.platforms?.map((p) => p.platform.name).join(", ") || "N/A";
    const metacritic = g.metacritic
      ? `<span class="metacritic">${g.metacritic}</span>`
      : '<span class="muted">N/A</span>';
    const website = g.website
      ? `<a href="${g.website}" target="_blank" rel="noopener" class="modal-link">Visit website →</a>`
      : "";

    const screenshotsHTML = screenshots.length
      ? `<div class="modal-screenshots">
          ${screenshots.map((s) => `<img src="${s.image}" alt="Screenshot" loading="lazy" />`).join("")}
        </div>`
      : "";

    const description = g.description_raw
      ? `<p class="modal-desc">${g.description_raw.slice(0, 500)}${g.description_raw.length > 500 ? "..." : ""}</p>`
      : "";

    modalContent.innerHTML = `
      <div class="modal-hero" style="background-image: url('${g.background_image}')"></div>
      <div class="modal-body">
        <h2 class="modal-title">${g.name}</h2>
        <div class="modal-tags">
          ${g.genres?.map((g) => `<span class="tag">${g.name}</span>`).join("") || ""}
        </div>
        ${description}
        <div class="modal-meta-grid">
          <div class="modal-meta-item">
            <span class="meta-label">Released</span>
            <span class="meta-value">${released}</span>
          </div>
          <div class="modal-meta-item">
            <span class="meta-label">Rating</span>
            <span class="meta-value">${g.rating ? `${g.rating.toFixed(1)} / 5` : "N/A"}</span>
          </div>
          <div class="modal-meta-item">
            <span class="meta-label">Metacritic</span>
            <span class="meta-value">${metacritic}</span>
          </div>
          <div class="modal-meta-item">
            <span class="meta-label">Developer</span>
            <span class="meta-value">${developers}</span>
          </div>
          <div class="modal-meta-item">
            <span class="meta-label">Publisher</span>
            <span class="meta-value">${publishers}</span>
          </div>
          <div class="modal-meta-item">
            <span class="meta-label">Platforms</span>
            <span class="meta-value">${platforms}</span>
          </div>
        </div>
        ${screenshotsHTML}
        ${website}
      </div>
    `;
  } catch (err) {
    modalContent.innerHTML =
      '<p class="modal-error">Could not load game details.</p>';
    console.error(err);
  }
}

function closeModal() {
  modalOverlay.classList.remove("active");
  document.body.style.overflow = "";
  modalContent.innerHTML = "";
}

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// ─── SEARCH ───────────────────────────────────────────────
function handleSearch() {
  const query = searchInput.value.trim();
  if (!query) return;
  currentQuery = query;
  currentPage = 1;
  resultsTitle.textContent = `Results for "${query}"`;
  fetchGames(1, false);
}

searchBtn.addEventListener("click", handleSearch);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSearch();
});

// ─── PLATFORM FILTERS ─────────────────────────────────────
filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentPlatform = btn.dataset.platform;
    currentQuery = "";
    currentPage = 1;
    searchInput.value = "";
    const label =
      btn.textContent === "All"
        ? "Popular right now"
        : `Popular on ${btn.textContent}`;
    resultsTitle.textContent = label;
    fetchGames(1, false);
  });
});

// ─── LOAD MORE ────────────────────────────────────────────
loadMoreBtn.addEventListener("click", () => {
  currentPage++;
  fetchGames(currentPage, true);
});

// ─── HELPERS ──────────────────────────────────────────────
function setLoading(state) {
  loading.style.display = state ? "flex" : "none";
}

function setError(msg) {
  errorMsg.textContent = msg;
  errorMsg.style.display = msg ? "block" : "none";
}

// ─── INIT ─────────────────────────────────────────────────
fetchGames(1, false);
