// Use Netlify's country lookup for the default homepage language.
const languageByCountry = {
  BG: "bg",
  FR: "fr",
  MC: "fr",
};

function isSiteLanguage(language) {
  return language === "en" || language === "bg" || language === "fr";
}

export default function chooseSiteLanguage(request, context) {
  if (request.method !== "GET" && request.method !== "HEAD") return;

  const destination = new URL(request.url);
  const explicitLanguage = destination.searchParams.get("lang");
  const savedLanguage = context.cookies.get("site_language");
  const language = isSiteLanguage(explicitLanguage) ? explicitLanguage
    : isSiteLanguage(savedLanguage) ? savedLanguage
    : languageByCountry[context.geo?.country?.code];

  if (!isSiteLanguage(language) || language === "en") return;

  const phoneEdition = destination.pathname === "/phone-folio" || destination.pathname === "/phone-folio/";
  destination.pathname = `${phoneEdition ? "/phone-folio" : ""}/index.${language}.html`;
  destination.searchParams.delete("lang");
  return new Response(null, {
    status: 302,
    headers: {
      Location: destination.href,
      "Cache-Control": "private, no-store",
    },
  });
}

export const config = {
  path: ["/", "/phone-folio", "/phone-folio/"],
};
