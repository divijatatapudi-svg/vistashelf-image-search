const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const results = document.getElementById("results");
const resultPlaceholder = document.querySelector(".result-placeholder");
const emptyState = document.getElementById("emptyState");
const emptyStateTitle = document.getElementById("emptyStateTitle");
const emptyStateMessage = document.getElementById("emptyStateMessage");
const searchButton = document.getElementById("searchButton");
const categoryChips = document.querySelectorAll("[data-category]");
let isSearching = false;
let activeSearchQuery = "";

function showStateMessage(title, message) {
  emptyStateTitle.textContent = title;
  emptyStateMessage.textContent = message;
  emptyState.hidden = false;
}

function resetStateMessage() {
  emptyStateTitle.textContent = "Your visual collection starts here.";
  emptyStateMessage.textContent =
    "Search for a place, a feeling, or a passing thought to see what you find.";
}

function stripMarkup(value) {
  if (!value) {
    return "";
  }

  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchImages(rawQuery) {
  const query = rawQuery.trim();

  if (!query) {
    return;
  }

  if (isSearching && activeSearchQuery === query) {
    return;
  }

  isSearching = true;
  activeSearchQuery = query;
  searchButton.disabled = true;
  results.innerHTML = "";
  emptyState.hidden = true;
  resetStateMessage();
  resultPlaceholder.textContent = "Searching for images...";

  try {
    const encodedQuery = encodeURIComponent(query);
    const requestUrl =
      "https://commons.wikimedia.org/w/api.php?" +
      "action=query&generator=search&gsrsearch=" +
      encodedQuery +
      "&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=640&format=json&origin=*";

    const response = await fetch(requestUrl);

    if (!response.ok) {
      throw new Error("Wikimedia Commons request failed");
    }

    const data = await response.json();
    const pages = data.query && data.query.pages ? data.query.pages : {};
    let renderedCount = 0;

    results.innerHTML = "";

    Object.values(pages).forEach((page) => {
      if (!Array.isArray(page.imageinfo) || page.imageinfo.length === 0) {
        return;
      }

      const imageInfo = page.imageinfo[0];
      const thumbnailUrl = imageInfo.thumburl || imageInfo.url;

      if (!thumbnailUrl) {
        return;
      }

      const metadata = imageInfo.extmetadata || {};
      const objectName = stripMarkup(metadata.ObjectName && metadata.ObjectName.value);
      const artist = stripMarkup(metadata.Artist && metadata.Artist.value);
      const licence = stripMarkup(metadata.LicenseShortName && metadata.LicenseShortName.value);

      const card = document.createElement("article");
      card.className = "result-card";

      const originalUrl =
        metadata.DescriptionUrl && metadata.DescriptionUrl.value
          ? metadata.DescriptionUrl.value
          : "https://commons.wikimedia.org/wiki/" +
            encodeURIComponent(page.title.replace(/ /g, "_"));

      const link = document.createElement("a");
      link.className = "result-card-link";
      link.href = originalUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      const image = document.createElement("img");
      image.src = thumbnailUrl;
      image.alt = objectName || page.title.replace(/^File:/, "").replace(/\.[^.]+$/, "");
      image.loading = "lazy";
      image.decoding = "async";

      const caption = document.createElement("div");
      caption.className = "result-card-caption";

      const title = document.createElement("span");
      title.className = "result-card-title";
      title.textContent = page.title;

      const attributionParts = [];
      if (artist) {
        attributionParts.push("By " + artist);
      }
      if (licence) {
        attributionParts.push(licence);
      }

      caption.appendChild(title);

      if (attributionParts.length > 0) {
        const meta = document.createElement("span");
        meta.className = "result-card-meta";
        meta.textContent = attributionParts.join(" · ");
        caption.appendChild(meta);
      }

      link.appendChild(image);
      link.appendChild(caption);
      card.appendChild(link);
      results.appendChild(card);
      renderedCount += 1;
    });

    if (renderedCount === 0) {
      showStateMessage(
        "No results found.",
        "Try another search."
      );
      resultPlaceholder.textContent = 'No results for "' + query + '"';
      return;
    }

    resultPlaceholder.textContent =
      "Showing " + renderedCount + " result" +
      (renderedCount === 1 ? "" : "s") +
      ' for "' + query + '"';
  } catch (error) {
    results.innerHTML = "";
    showStateMessage(
      "Something went wrong.",
      "Please try again."
    );
    resultPlaceholder.textContent = "Something went wrong. Please try again.";
  } finally {
    isSearching = false;
    activeSearchQuery = "";
    searchButton.disabled = false;
  }
}

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const query = searchInput.value;

  if (!query.trim()) {
    return;
  }

  searchImages(query);
});

categoryChips.forEach(function (chip) {
  chip.addEventListener("click", function () {
    const category = chip.dataset.category;
    searchInput.value = category;
    searchImages(category);
  });

  chip.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const category = chip.dataset.category;
      searchInput.value = category;
      searchImages(category);
    }
  });
});
