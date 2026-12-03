
const SITE_URL = "https://fic-g.com";
const API_URL = "https://basma-real-estate-api.onrender.com";
const COMPANY_NAME = "بصمة المستقبل";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function cleanText(value, max = 300) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function setMeta(html, attribute, name, content) {
  const escaped = escapeHtml(content);
  const regex = new RegExp(
    `<meta\\s+${attribute}=["']${name}["'][^>]*>`,
    "i"
  );

  const tag = `<meta ${attribute}="${name}" content="${escaped}" />`;

  return regex.test(html)
    ? html.replace(regex, tag)
    : html.replace("</head>", `  ${tag}\n</head>`);
}

function extractProjectKey(event) {
  const candidates = [
    event.queryStringParameters?.path,
    event.rawUrl
      ? new URL(event.rawUrl).searchParams.get("path")
      : null,
    event.path,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;

    try {
      const decoded = decodeURIComponent(candidate);
      const match = decoded.match(/(?:^|\/)projects\/([^/?#]+)\/?$/);

      if (match) return match[1];
    } catch {
      // Ignore invalid candidate.
    }
  }

  return null;
}

function getProjectImage(images) {
  const fallback = `${SITE_URL}/basma-favicon.png`;

  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [images];
    }
  }

  if (!Array.isArray(images)) {
    images = images ? [images] : [];
  }

  for (const item of images) {
    const value =
      typeof item === "string"
        ? item
        : item?.url || item?.src || item?.publicUrl;

    if (!value) continue;

    try {
      const url = new URL(value, SITE_URL);

      if (["https:", "http:"].includes(url.protocol)) {
        return url.href;
      }
    } catch {
      // Ignore invalid image URL.
    }
  }

  return fallback;
}

async function fetchWithTimeout(url, timeout = 20000) {
  return fetch(url, {
    headers: {
      Accept: "application/json, text/html",
    },
    signal: AbortSignal.timeout(timeout),
  });
}

export const handler = async (event) => {
  try {
    const projectKey = extractProjectKey(event);

    if (!projectKey) {
      return {
        statusCode: 400,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
        body: "Invalid project URL",
      };
    }

    const requestOrigin = event.rawUrl
      ? new URL(event.rawUrl).origin
      : SITE_URL;

    const htmlResponse = await fetchWithTimeout(
      `${requestOrigin}/index.html`,
      15000
    );

    if (!htmlResponse.ok) {
      throw new Error(`HTML request failed: ${htmlResponse.status}`);
    }

    let html = await htmlResponse.text();

    const projectResponse = await fetchWithTimeout(
      `${API_URL}/api/projects/${encodeURIComponent(projectKey)}`,
      30000
    );

    if (projectResponse.status === 404) {
      return {
        statusCode: 404,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
        body: html,
      };
    }

    if (!projectResponse.ok) {
      throw new Error(`Project API returned ${projectResponse.status}`);
    }

    const project = await projectResponse.json();

    if (project.status !== "PUBLISHED") {
      return {
        statusCode: 404,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
        body: html,
      };
    }

    const name = cleanText(project.name || "مشروع عقاري", 160);

    const location = [project.area, project.city]
      .filter(Boolean)
      .map((value) => cleanText(value, 100))
      .join("، ");

    const title =
      `${name}${location ? ` في ${location}` : ""} | ${COMPANY_NAME}`;

    const description = cleanText(
      project.summary ||
      project.description ||
      `تعرف على تفاصيل مشروع ${name}${location ? ` في ${location}` : ""}، وأنواع الوحدات وخطط السداد المتاحة مع ${COMPANY_NAME}.`
    );

    const canonicalKey = project.slug || project.id || projectKey;
    const canonical =
      `${SITE_URL}/projects/${encodeURIComponent(canonicalKey)}`;

    const image = getProjectImage(project.images);

    html = html.replace(
      /<title>[\s\S]*?<\/title>/i,
      `<title>${escapeHtml(title)}</title>`
    );

    html = setMeta(html, "name", "description", description);

    const canonicalTag =
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`;

    html = /<link\s+rel=["']canonical["'][^>]*>/i.test(html)
      ? html.replace(
          /<link\s+rel=["']canonical["'][^>]*>/i,
          canonicalTag
        )
      : html.replace("</head>", `  ${canonicalTag}\n</head>`);

    html = setMeta(html, "property", "og:type", "website");
    html = setMeta(html, "property", "og:title", title);
    html = setMeta(html, "property", "og:description", description);
    html = setMeta(html, "property", "og:url", canonical);
    html = setMeta(html, "property", "og:image", image);

    html = setMeta(html, "name", "twitter:card", "summary_large_image");
    html = setMeta(html, "name", "twitter:title", title);
    html = setMeta(html, "name", "twitter:description", description);
    html = setMeta(html, "name", "twitter:image", image);

    const structuredData = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      description,
      url: canonical,
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: image,
      },
      about: {
        "@type": "Place",
        name,
        ...(location ? { address: location } : {}),
      },
      publisher: {
        "@type": "Organization",
        name: COMPANY_NAME,
        url: SITE_URL,
      },
    };

    const jsonLd = JSON.stringify(structuredData)
      .replace(/</g, "\\u003c");

    html = html.replace(
      "</head>",
      `  <script type="application/ld+json">${jsonLd}</script>\n</head>`
    );

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        "X-Robots-Tag": "index, follow",
      },
      body: html,
    };
  } catch (error) {
    console.error("Project SEO Error:", error);

    return {
      statusCode: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
      body: "Project page is temporarily unavailable.",
    };
  }
};
