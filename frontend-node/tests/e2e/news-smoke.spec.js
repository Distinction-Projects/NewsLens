const { test, expect } = require("@playwright/test");

const NEWS_ROUTE_EXPECTATIONS = [
  { path: "/news/digest", heading: "News Digest" },
  { path: "/news/stats", heading: "News Stats" },
  { path: "/news/sources", heading: "News Sources" },
  { path: "/news/source-influence", heading: "News Source Influence" },
  { path: "/news/lenses", heading: "News Lenses" },
  { path: "/news/lens-matrix", heading: "Compare coverage" },
  { path: "/news/lens-correlations", heading: "News Lens Correlations" },
  { path: "/news/lens-pca", heading: "News Lens PCA" },
  { path: "/news/source-differentiation", heading: "News Source Differentiation" },
  { path: "/news/source-effects", heading: "News Source Effects" },
  { path: "/news/event-control", heading: "News Event Control" },
  { path: "/news/group-latent-space", heading: "Topic map" },
  { path: "/news/score-lab", heading: "News Score Lab" },
  { path: "/news/lens-explorer", heading: "News Lens Explorer" },
  { path: "/news/lens-by-source", heading: "News Lens by Source" },
  { path: "/news/lens-stability", heading: "News Lens Stability" },
  { path: "/news/tags", heading: "Topic attention" },
  { path: "/news/source-tag-matrix", heading: "News Source Tag Matrix" },
  { path: "/news/trends", heading: "Over time" },
  { path: "/news/scraped", heading: "News Scraped" },
  { path: "/news/workflow-status", heading: "News Workflow Status" },
  { path: "/news/data-quality", heading: "News Data Quality" },
  { path: "/news/snapshot-compare", heading: "News Snapshot Compare" },
  { path: "/news/raw-json", heading: "News Raw JSON" },
  { path: "/news/integration", heading: "News Integration" }
];

async function gotoWithRetry(page, url, attempts = 2) {
  let lastError = null;
  for (let i = 0; i < attempts; i += 1) {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 10_000 });
      return;
    } catch (error) {
      lastError = error;
      if (i < attempts - 1) {
        await page.waitForTimeout(500);
      }
    }
  }
  throw lastError;
}

test("news shell routes render", async ({ page, baseURL }) => {
  test.skip(
    Boolean(process.env.PLAYWRIGHT_START_FASTAPI),
    "Full route sweep is covered in fallback mode; live mode uses targeted data/visual checks."
  );
  test.setTimeout(90_000);

  await gotoWithRetry(page, `${baseURL}/news`);
  await expect(
    page.getByRole("heading", { name: "Explore the news" })
  ).toBeVisible();
  const digestNavLink = page.getByRole("link", { name: "Browse articles", exact: true });
  await expect(digestNavLink).toBeVisible();
  await expect(digestNavLink).toHaveAttribute("href", "/news/digest");
  await gotoWithRetry(page, `${baseURL}/news/digest`);
  await expect(page.getByRole("heading", { name: "News Digest", exact: true })).toBeVisible();
});

for (const { path, heading } of NEWS_ROUTE_EXPECTATIONS) {
  test(`news route ${path} renders its page shell`, async ({ page, baseURL }) => {
    test.skip(
      Boolean(process.env.PLAYWRIGHT_START_FASTAPI),
      "Full route sweep runs separately from fixture-backed visual checks."
    );
    await gotoWithRetry(page, `${baseURL}${path}`);
    await expect(page.getByRole("heading", { name: heading, level: 1, exact: true })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "News navigation" })).toBeVisible();
    await expect(page.locator("details.news-page-intro summary").first()).toContainText("What this page does");
    await expect(page.getByRole("heading", { name: "Migration In Progress" })).toHaveCount(0);
  });
}

test("news navigation keeps all views reachable without hiding the page content", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/digest`);
  const menu = page.locator("details.news-browse-menu");
  await expect(menu).not.toHaveAttribute("open");
  await expect(page.getByRole("heading", { name: "News Digest", level: 1 })).toBeInViewport();
  await expect(page.locator('.news-quick-links a[aria-current="page"]')).toHaveAttribute("href", "/news/digest");
  if (process.env.PLAYWRIGHT_START_FASTAPI) {
    await expect(page.locator('.news-freshness time')).toBeVisible();
    await expect(page.getByText("Feed update date unavailable")).toHaveCount(0);
  }

  await menu.locator("summary").click();
  await expect(menu).toHaveAttribute("open", "");
  const hrefs = await menu.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs.sort()).toEqual(NEWS_ROUTE_EXPECTATIONS.map((route) => route.path).sort());
  await menu.getByRole("link", { name: "News Source Effects", exact: true }).click();
  await expect(page).toHaveURL(/\/news\/source-effects$/);
  await expect(page.getByRole("heading", { name: "News Source Effects", level: 1 })).toBeInViewport();
  await expect(page.locator("details.news-browse-menu")).not.toHaveAttribute("open");
});

test("home and Explore prioritize four visual questions while retaining all research views", async ({ page, baseURL }) => {
  for (const path of ["/", "/news"]) {
    await gotoWithRetry(page, `${baseURL}${path}`);
    await expect(page.locator(".discovery-card")).toHaveCount(4);
    await expect(page.locator(".discovery-card h3")).toHaveText([
      "What topics are getting attention?", "How do sources frame the news?",
      "Which topics look similar?", "How is coverage changing?"
    ]);
    const mainNavigation = page.getByRole("navigation", { name: "Main navigation" });
    await expect(mainNavigation.getByRole("link", { name: "Articles", exact: true })).toHaveAttribute("href", "/news/digest");
    await expect(mainNavigation.getByRole("link", { name: "Explore", exact: true })).toHaveAttribute("href", "/news");
    await expect(mainNavigation.locator('a[href="/evaluation"], a[href="/text"]')).toHaveCount(0);
    await expect(page.locator('.discovery-card:has([data-preview="map"])')).toHaveAttribute(
      "href", "/news/group-latent-space?group_type=tag#topic-map"
    );
    await expect(page.getByText("Lens-based views use only scored articles", { exact: false })).toBeVisible();
    if (process.env.PLAYWRIGHT_START_FASTAPI) {
      await expect(page.locator('.discovery-bars[role="img"]')).toBeVisible();
      await expect(page.locator(".discovery-topic-shortcuts a").first()).toHaveAttribute("href", /\/news\/digest\?tag=/);
    }
  }
  await expect(page.getByRole("navigation", { name: "News navigation" })).toHaveCount(0);
  const directory = page.locator("details.news-all-views");
  await expect(directory).not.toHaveAttribute("open");
  await directory.locator("summary").click();
  await expect(directory.locator(".news-index-card")).toHaveCount(NEWS_ROUTE_EXPECTATIONS.length);
  await expect(directory.locator('a[href="/news/raw-json"]')).toBeVisible();
});

test("home and news navigation fit a narrow screen", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoWithRetry(page, `${baseURL}/`);
  await expect(page.getByRole("link", { name: "Browse articles", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Browse articles", exact: true }).click();
  await expect(page).toHaveURL(/\/news\/digest$/);
  await expect(page.getByRole("heading", { name: "News Digest", level: 1 })).toBeInViewport();

  for (const path of ["/", "/news", "/news/digest"]) {
    await gotoWithRetry(page, `${baseURL}${path}`);
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    expect(hasOverflow, `${path} should fit the mobile viewport`).toBe(false);
  }
  const tagInput = page.getByRole("textbox", { name: "Tag", exact: true });
  const tagLabel = page.locator('label[for="digest-tag-filter"]');
  const labelBounds = await tagLabel.boundingBox();
  const inputBounds = await tagInput.boundingBox();
  const formBounds = await page.locator('form:has(#digest-tag-filter)').boundingBox();
  expect(inputBounds.y).toBeGreaterThanOrEqual(labelBounds.y + labelBounds.height);
  expect(inputBounds.x + inputBounds.width).toBeLessThanOrEqual(formBounds.x + formBounds.width + 1);
  await tagInput.fill("Research");
  await page.locator('form:has(#digest-tag-filter)').getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page).toHaveURL(/tag=Research/);
  await expect(page.getByRole("textbox", { name: "Tag", exact: true })).toHaveValue("Research");
  const menu = page.locator("details.news-browse-menu");
  await menu.locator("summary").click();
  await expect(menu.getByRole("link", { name: "News Raw JSON", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
});

test("digest defaults to twenty results and preserves explicit limits", async ({ page, baseURL }) => {
  test.skip(!process.env.PLAYWRIGHT_START_FASTAPI, "Requires the fixture-backed API.");
  for (const [query, expected] of [["", "20"], ["?limit=", "20"], ["?limit=invalid", "20"], ["?limit=10", "10"], ["?limit=0", "1"], ["?limit=999", "200"]]) {
    await gotoWithRetry(page, `${baseURL}/news/digest${query}`);
    await expect(page.getByRole("spinbutton", { name: "Limit", exact: true })).toHaveValue(expected);
    await expect(page.getByRole("heading", { name: "API Error" })).toHaveCount(0);
  }
});

test("news scraped route shows raw payload explorer controls", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/scraped`);
  await expect(page.getByRole("heading", { name: "News Scraped" })).toBeVisible();
  const filtersHeading = page.getByRole("heading", { name: "Scraped Filters" });
  if ((await filtersHeading.count()) > 0) {
    await expect(filtersHeading).toBeVisible();
    await expect(page.locator('input[name="source"]')).toBeVisible();
    await expect(page.locator('input[name="limit"]')).toBeVisible();
    await expect(page.locator('select[name="only"]')).toBeVisible();
    await expect(
      page.locator('form:has(input[name="source"]):has(input[name="limit"]):has(select[name="only"]) button[type="submit"]')
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Refresh" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Raw Scraped Article Data" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Grouped by Source" })).toBeVisible();
  } else {
    await expect(page.getByRole("heading", { name: "API Error" })).toBeVisible();
  }
});

test("source differentiation supports pooled and within-topic modes", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/source-differentiation`);
  await expect(page.getByRole("heading", { name: "News Source Differentiation" })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.getByRole("link", { name: "Pooled (topic-confounded)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Within-topic" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Within-tag" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Source Reliability Assessment" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tag Reliability" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pooled Source Differentiation" })).toBeVisible();
  await expect(page.getByText("Label: topic-confounded")).toBeVisible();

  await page.getByRole("link", { name: "Within-topic" }).click();
  await expect(page).toHaveURL(/\/news\/source-differentiation\?mode=within-topic/);
  await expect(page.getByRole("heading", { name: /Within-Topic Source Differentiation/ })).toBeVisible();
  const topicLinks = page.locator('a[href*="mode=within-topic"][href*="topic="]');
  if ((await topicLinks.count()) > 0) {
    await expect(topicLinks.first()).toBeVisible();
  } else {
    await expect(page.getByText("No topic slices available for this dataset.")).toBeVisible();
  }

  await page.getByRole("link", { name: "Within-tag" }).click();
  await expect(page).toHaveURL(/\/news\/source-differentiation\?.*mode=within-tag/);
  await expect(page.getByRole("heading", { name: /Within-Tag Source Differentiation/ })).toBeVisible();
  const tagLinks = page.locator('a[href*="mode=within-tag"][href*="tag_slice="]');
  if ((await tagLinks.count()) > 0) {
    await expect(tagLinks.first()).toBeVisible();
    await expect(page.getByText("Reliability:").first()).toBeVisible();
  } else {
    const apiErrorAfterTag = page.getByRole("heading", { name: "API Error" });
    if ((await apiErrorAfterTag.count()) > 0) {
      await expect(apiErrorAfterTag).toBeVisible();
    } else {
      await expect(page.getByText("No data available.").first()).toBeVisible();
    }
  }
});

test("source effects supports pooled and within-topic modes", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/source-effects`);
  await expect(page.getByRole("heading", { name: "News Source Effects" })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.getByRole("link", { name: "Pooled (topic-confounded)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Within-topic" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Within-tag" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Source Reliability Assessment" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tag Reliability" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pooled Source Effects" })).toBeVisible();
  await expect(page.getByText("Label: topic-confounded")).toBeVisible();

  await page.getByRole("link", { name: "Within-topic" }).click();
  await expect(page).toHaveURL(/mode=within-topic/);
  await expect(page.getByRole("heading", { name: /Within-Topic Source Effects/ })).toBeVisible();
  const topicLinks = page.locator('a[href*="mode=within-topic"][href*="topic="]');
  if ((await topicLinks.count()) > 0) {
    await expect(topicLinks.first()).toBeVisible();
  } else {
    await expect(page.getByText("No topic slices available for this dataset.")).toBeVisible();
  }

  await page.getByRole("link", { name: "Within-tag" }).click();
  await expect(page).toHaveURL(/mode=within-tag/);
  await expect(page.getByRole("heading", { name: /Within-Tag Source Effects/ })).toBeVisible();
  const tagLinks = page.locator('a[href*="mode=within-tag"][href*="tag_slice="]');
  if ((await tagLinks.count()) > 0) {
    await expect(tagLinks.first()).toBeVisible();
    await expect(page.getByText("Reliability:").first()).toBeVisible();
  } else {
    const apiErrorAfterTag = page.getByRole("heading", { name: "API Error" });
    if ((await apiErrorAfterTag.count()) > 0) {
      await expect(apiErrorAfterTag).toBeVisible();
    } else {
      await expect(page.getByText("No data available.").first()).toBeVisible();
    }
  }
});

test("event control renders status, diagnostics, and export links", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/event-control`);
  await expect(page.getByRole("heading", { name: "News Event Control" })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.getByRole("heading", { name: "Event-Control Status" })).toBeVisible();
  await expect(page.getByText("Reliability Tier")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Display Controls and Exports" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Event Coverage by Source" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Same-Event Source Differentiation" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Same-Event Source Effects" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Matched Event Clusters" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Summary JSON" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Same-event source effects JSON" })).toBeVisible();
  await expect(page.locator('select[name="limit"]')).toBeVisible();
  await expect(page.locator('select[name="max_lenses"]')).toBeVisible();
});

test("tags page renders decayed momentum diagnostics", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/tags`);
  await expect(page.getByRole("heading", { name: "Topic attention", level: 1 })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.getByRole("heading", { name: "Tags Blowing Up" })).toBeVisible();
  await expect(page.getByText("Reference Date")).toBeVisible();
  await expect(page.getByText("Recent Articles")).toBeVisible();
  await expect(page.getByText("Baseline Articles")).toBeVisible();
  if ((await page.getByText("No data available.").count()) === 0) {
    await expect(page.getByText("Top Recent Source")).toBeVisible();
  }
});

test("trends page renders tag momentum over time", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/trends`);
  await expect(page.getByRole("heading", { name: "Over time", level: 1 })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.getByRole("heading", { name: "Tag Momentum Over Time" })).toBeVisible();
  await expect(page.getByText("Daily counts for the highest momentum tags")).toBeVisible();
});

test("chart-heavy pages render completed Plotly charts when API is available", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const chartPages = [
    { path: "/news/lens-matrix", heading: "Compare coverage" },
    { path: "/news/lens-correlations", heading: "News Lens Correlations" },
    { path: "/news/lens-pca", heading: "News Lens PCA" },
    { path: "/news/trends", heading: "Over time" },
    { path: "/news/source-differentiation", heading: "News Source Differentiation" },
    { path: "/news/source-effects", heading: "News Source Effects" },
  ];

  for (const { path, heading } of chartPages) {
    await gotoWithRetry(page, `${baseURL}${path}`);
    await expect(page.getByRole("heading", { name: heading, level: 1, exact: true })).toBeVisible();

    const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
    if (process.env.PLAYWRIGHT_START_FASTAPI) {
      await expect(apiErrorHeading).toHaveCount(0);
    }
    if ((await apiErrorHeading.count()) > 0) {
      await expect(apiErrorHeading).toBeVisible();
      continue;
    }

    await expect(page.locator(".plotly-chart .js-plotly-plot").first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".plotly-chart .main-svg").first()).toBeVisible();
    if (process.env.PLAYWRIGHT_START_FASTAPI && ["/news/lens-pca", "/news/source-effects"].includes(path)) {
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
        expect(await page.locator("table.news-table").evaluateAll((tables) => tables.every(table => table.closest(".table-scroll")))).toBe(true);
      }
      await page.setViewportSize({ width: 1280, height: 720 });
    }
  }
});

test("group latent space supports source topic and tag views", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/group-latent-space`);
  await expect(page.getByRole("heading", { name: "Topic map", level: 1 })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.getByRole("heading", { name: "Group Latent-Space Status" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Group View" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Group Centroid Maps" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sources PCA Clusters" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tag Lens PCA" })).toBeVisible();
  const tagPcaUnavailable = page.getByText("No tag lens-profile PCA coordinates available.");
  if ((await tagPcaUnavailable.count()) === 0) {
    await expect(page.getByRole("heading", { name: "Component-Defining Tags" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tag PCA Clusters" })).toBeVisible();
    await expect(page.getByText("Colored by Cluster")).toBeVisible();
    await expect(page.locator("#topic-map .xtitle")).toHaveText("PC1");
    await expect(page.locator("#topic-map .ytitle")).toHaveText("PC2");
  }
  await expect(page.getByRole("heading", { name: "Group Centroids" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sources", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Topics", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Tags", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Tags", exact: true }).click();
  await expect(page).toHaveURL(/group_type=tag/);
  await expect(page.getByRole("heading", { name: "Group Latent-Space Status" })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
  await expect(page.locator("#topic-map")).toHaveCount(1);
});

test("lens stability exposes ranking controls and chart output", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/news/lens-stability`);
  await expect(page.getByRole("heading", { name: "News Lens Stability" })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.getByRole("heading", { name: "Stability Summary" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stability Visuals" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lens Stability Table" })).toBeVisible();
  const plotCount = await page.locator(".plotly-chart").count();
  if (plotCount > 0) {
    await expect(page.locator(".plotly-chart").first()).toBeVisible();
  } else {
    await expect(page.getByText("No data available.").first()).toBeVisible();
  }
});

test("evaluation route renders corpus/model controls and visuals", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/evaluation`);
  await expect(page.getByRole("heading", { name: "Model Evaluation" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Corpus" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Model", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Summary" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "All Model Details" })).toBeVisible();

  const apiErrorHeading = page.getByRole("heading", { name: "API Error" });
  if ((await apiErrorHeading.count()) > 0) {
    await expect(apiErrorHeading).toBeVisible();
    return;
  }

  await expect(page.locator('a[href*="/evaluation?dataset=train5"]').first()).toBeVisible();
  await expect(page.locator('a[href*="/evaluation?dataset=news"]').first()).toBeVisible();
  await expect(page.locator('a[href*="model=naive%20bayes"]').first()).toBeVisible();
  await expect(page.locator(".stats-grid .stat-card").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Evaluation Visuals" })).toBeVisible();
  await expect(page.locator(".plotly-chart")).toHaveCount(2);
});

test("text and about routes render expected sections", async ({ page, baseURL }) => {
  await gotoWithRetry(page, `${baseURL}/text`);
  await expect(page.getByRole("heading", { name: "Test Your Own Text" })).toBeVisible();
  await expect(page.locator("select#model-select")).toBeVisible();
  await expect(page.locator("select#model-select")).toHaveValue("Naive Bayes");
  await expect(page.getByRole("button", { name: "Analyze" })).toBeVisible();

  await gotoWithRetry(page, `${baseURL}/about`);
  await expect(page.getByRole("heading", { name: "About This Project" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Project History" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Technical Stack" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Connect" })).toBeVisible();
  await expect(page.getByRole("link", { name: "GitHub" })).toBeVisible();

  await gotoWithRetry(page, `${baseURL}/research`);
  await expect(page.getByRole("heading", { name: "NewsLens Research Writeup Hub" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Poster Content Outline" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Paper Content Outline" })).toBeVisible();
});
