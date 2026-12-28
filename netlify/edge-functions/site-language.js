// Select the homepage edition and use Netlify's country lookup for its language.
const languageByCountry = {
  BG: "bg",
  FR: "fr",
  MC: "fr",
};

function isSiteLanguage(language) {
  return language === "en" || language === "bg" || language === "fr";
}

function isPhone(request) {
  if (request.headers.get("Sec-CH-UA-Mobile") === "?1") return true;
  const userAgent = request.headers.get("User-Agent") ?? "";
  return /\biPhone\b|\biPod\b|\bAndroid\b.*\bMobile\b/i.test(userAgent);
}

export default function chooseSiteLanguage(request, context) {
  if (request.method !== "GET" && request.method !== "HEAD") return;

  const destination = new URL(request.url);
  const phoneEdition = destination.pathname === "/phone-folio" || destination.pathname === "/phone-folio/";
  const goingToFolio = !phoneEdition && isPhone(request);
  if (!goingToFolio && !phoneEdition && destination.pathname !== "/") return;

  const explicitLanguage = destination.searchParams.get("lang");
  const languageFromPath = destination.pathname.match(/^\/index\.(bg|fr)(?:\.html)?$/)?.[1];
  const savedLanguage = context.cookies.get("site_language");
  const language = isSiteLanguage(explicitLanguage) ? explicitLanguage
    : languageFromPath ?? (isSiteLanguage(savedLanguage) ? savedLanguage : languageByCountry[context.geo?.country?.code]);

  const localized = language === "bg" || language === "fr";
  if (!goingToFolio && !localized) return;

  const editionPath = phoneEdition || goingToFolio ? "/phone-folio" : "";
  destination.pathname = localized ? `${editionPath}/index.${language}.html` : `${editionPath}/`;
  if (localized) destination.searchParams.delete("lang");
  return new Response(null, {
    status: 302,
    headers: {
      Location: destination.href,
      "Cache-Control": "private, no-store",
    },
  });
}

export const config = {
  path: [
    "/", "/index", "/index.html", "/index.bg", "/index.bg.html", "/index.fr", "/index.fr.html",
    "/phone-folio", "/phone-folio/",
  ],
};
