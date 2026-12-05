const markdownIt = require("markdown-it");

// Inline-only Markdown for short CMS text fields (e.g. News summaries), so editors
// can use **bold** / *italic*. Raw HTML stays escaped (html: false).
const inlineMd = markdownIt({ html: false, linkify: false, typographer: false });

module.exports = function(eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy({ "admin": "admin" });

  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));
  eleventyConfig.addFilter("htmlDateString", (dateObj) => new Date(dateObj).toISOString().split("T")[0]);
  eleventyConfig.addFilter("inlineMarkdown", (str) => inlineMd.renderInline(str || ""));

  // News order: upcoming events (those with an `event_date` on or after the build
  // day) soonest first; then ongoing items with no `event_date` (weekly services,
  // publications), newest posted first; then past events, most recent first.
  // "Today" is the build day, so a past event moves down on the next build/deploy.
  eleventyConfig.addCollection("news", function(collectionApi) {
    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const eventTime = (item) => item.data.event_date ? new Date(item.data.event_date).getTime() : null;
    const group = (item) => {
      const t = eventTime(item);
      if (t === null) return 1;
      return t >= today ? 0 : 2;
    };
    return collectionApi.getFilteredByGlob("src/content/news/*.md")
      .sort((a, b) => {
        const ga = group(a), gb = group(b);
        if (ga !== gb) return ga - gb;
        if (ga === 0) return eventTime(a) - eventTime(b);
        if (ga === 2) return eventTime(b) - eventTime(a);
        return b.date - a.date;
      });
  });

  // Community cards are listed alphabetically by title (AYWC-193). This replaced the
  // curated flagship-first order from AYWC-164; the `order` front-matter field
  // is no longer used for sorting.
  function byTitle(a, b) {
    return a.data.title.localeCompare(b.data.title);
  }

  eleventyConfig.addCollection("community", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/content/community/*.md")
      .sort(byTitle);
  });

  eleventyConfig.addCollection("communityPages", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/content/community/*.md")
      .filter(item => item.data.has_page === true)
      .sort(byTitle);
  });

  eleventyConfig.addCollection("studyGroups", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/content/community/*.md")
      .filter(item => item.data.types && item.data.types.includes("Study Group"))
      .sort(byTitle);
  });

  eleventyConfig.addCollection("resources", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/content/resources/*.md")
      .sort((a, b) => (a.data.order || 99) - (b.data.order || 99));
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data"
    }
  };
};
