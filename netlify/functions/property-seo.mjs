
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

function replaceMeta(html, attribute, name, content) {
  const pattern = new RegExp(
    `<meta\\s+${attribute}=["']${name}["'][^>]*>`,
    "i"
  );

  const tag = `<meta ${attribute}="${name}" content="${escapeHtml(content)}" />`;

  if (pattern.test(html)) {
    return html.replace(pattern, tag);
  }

  return html.replace("</head>", `  ${tag}\n</head>`);
}

function extractPropertyId(event) {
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
      const decoded = decodeURIComponent(candidate).trim();
      const match = decoded.match(
        /(?:^|\/)properties\/([^/?#]+)\/?$/
      );

      if (match) return match[1];
    } catch {
      continue;
    }
  }

  return null;
}

function getPropertyImage(images) {
  const fallback = `${SITE_URL}/basma-favicon.png`;

  if (!images) return fallback;

  let list = images;

  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = [list];
    }
  }

  if (!Array.isArray(list)) list = [list];

  for (const item of list) {
    const value =
      typeof item === "string"
        ? item
        : item?.url || item?.src || item?.publicUrl;

    if (!value) continue;

    try {
      const url = new URL(value, SITE_URL);

      if (url.protocol === "https:" || url.protocol === "http:") {
        return url.href;
      }
    } catch {
      continue;
    }
  }

  return fallback;
}

function cleanDescription(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

async function fetchWithTimeout(url, options = {}, timeout = 20000) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeout),
  });
}

export const handler = async (event) => {
  try {
    // 1. Extract property ID.
    const propertyId = extractPropertyId(event);

    if (!propertyId) {
      return {
        statusCode: 400,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
        body: "Invalid property URL",
      };
    }

    // 2. Use the same host serving this request.
    const requestUrl = event.rawUrl
      ? new URL(event.rawUrl)
      : new URL(SITE_URL);

    const requestOrigin = requestUrl.origin;

    // 3. Load the HTML from the current environment.
    const htmlResponse = await fetchWithTimeout(
      `${requestOrigin}/index.html`,
      {
        headers: {
          Accept: "text/html",
        },
      },
      15000
    );

    if (!htmlResponse.ok) {
      throw new Error(
        `HTML request failed: ${htmlResponse.status}`
      );
    }

    let html = await htmlResponse.text();

    // 4. Fetch the property from the existing backend.
    const propertyResponse = await fetchWithTimeout(
      `${API_URL}/api/units/${encodeURIComponent(propertyId)}`,
      {
        headers: {
          Accept: "application/json",
        },
      },
      30000
    );

    if (propertyResponse.status === 404) {
      return {
        statusCode: 404,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
        body: html,
      };
    }

    if (!propertyResponse.ok) {
      throw new Error(
        `Property API returned ${propertyResponse.status}`
      );
    }

    const property = await propertyResponse.json();

    // 5. Prepare SEO data.
    const propertyTitle =
      property.title || property.code || "وحدة عقارية";

    const city = property.city || "مصر";
    const address = property.address || city;

    const purpose =
      String(property.purpose || "SALE").toUpperCase() === "RENT"
        ? "للإيجار"
        : "للبيع";

    const price = Number(property.price || 0);
    const currency = property.currency || "EGP";

    const title =
      `${propertyTitle} ${purpose} في ${city} | ${COMPANY_NAME}`;

    const description = cleanDescription(
      property.description ||
      `${propertyTitle} ${purpose} في ${city}، بمساحة ${property.areaSqm || 0} متر مربع، مع ${COMPANY_NAME} للتسويق العقاري.`
    );

    const canonical =
      `${SITE_URL}/properties/${encodeURIComponent(propertyId)}`;

    const image = getPropertyImage(property.images);

    // 6. Update title.
    html = html.replace(
      /<title>[\s\S]*?<\/title>/i,
      `<title>${escapeHtml(title)}</title>`
    );

    // 7. Update description.
    html = replaceMeta(
      html,
      "name",
      "description",
      description
    );

    // 8. Update canonical.
    const canonicalTag =
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`;

    if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
      html = html.replace(
        /<link\s+rel=["']canonical["'][^>]*>/i,
        canonicalTag
      );
    } else {
      html = html.replace(
        "</head>",
        `  ${canonicalTag}\n</head>`
      );
    }

    // 9. Update Open Graph.
    html = replaceMeta(html, "property", "og:type", "product");
    html = replaceMeta(html, "property", "og:title", title);
    html = replaceMeta(html, "property", "og:description", description);
    html = replaceMeta(html, "property", "og:url", canonical);
    html = replaceMeta(html, "property", "og:image", image);

    // 10. Update Twitter.
    html = replaceMeta(
      html,
      "name",
      "twitter:card",
      "summary_large_image"
    );

    html = replaceMeta(html, "name", "twitter:title", title);
    html = replaceMeta(html, "name", "twitter:description", description);
    html = replaceMeta(html, "name", "twitter:image", image);

    // 11. Structured data for the property.
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "Residence",
      name: propertyTitle,
      description,
      url: canonical,
      image,
      address: {
        "@type": "PostalAddress",
        streetAddress: address,
        addressLocality: city,
        addressCountry: "EG",
      },
    };

    if (Number(property.areaSqm) > 0) {
      structuredData.floorSize = {
        "@type": "QuantitativeValue",
        value: Number(property.areaSqm),
        unitCode: "MTK",
      };
    }

    if (Number(property.bedrooms) > 0) {
      structuredData.numberOfBedrooms =
        Number(property.bedrooms);
    }

    if (Number(property.bathrooms) > 0) {
      structuredData.numberOfBathroomsTotal =
        Number(property.bathrooms);
    }

    if (price > 0) {
      structuredData.offers = {
        "@type": "Offer",
        price,
        priceCurrency: currency,
        availability: "https://schema.org/InStock",
        url: canonical,
      };
    }

    const jsonLd = JSON.stringify(structuredData).replace(
      /</g,
      "\\u003c"
    );

    html = html.replace(
      "</head>",
      `  <script type="application/ld+json">${jsonLd}</script>\n</head>`
    );

    // 12. Return HTML.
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
    console.error("Property SEO Error:", error);

    return {
      statusCode: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
      body: "Property page is temporarily unavailable.",
    };
  }
};
