import { isItchioOrigin } from "common/constants/urls";
import { url, querystring } from "renderer/bridge";

const wellKnownProtocols = ["http:", "https:", "itch:"];

function isWellKnownProtocol(protocol: string): boolean {
  return wellKnownProtocols.indexOf(protocol) !== -1;
}

function upgradeItchioToHttps(req: string): string {
  try {
    const parsed = new URL(req);
    // "mailto:someone@itch.io" parses as host itch.io with a username
    if (parsed.protocol === "http:" && !parsed.username && !parsed.password) {
      parsed.protocol = "https:";
      if (isItchioOrigin(parsed.href)) {
        return parsed.href;
      }
    }
  } catch {}
  return req;
}

export function transformUrl(original: string): string {
  if (/^about:/.test(original)) {
    return original;
  }

  let req = original;
  const searchUrl = (q: string) => {
    return "https://duckduckgo.com/?" + querystring.stringify({ q, kae: "d" });
  };

  // special search URLs
  if (/^\?/.test(original)) {
    return searchUrl(original.substr(1));
  }

  // spaces and no dots ? smells like a search request
  if (original.indexOf(" ") !== -1 && original.indexOf(".") === -1) {
    return searchUrl(original);
  }

  // add http: if needed
  let parsed = url.parse(req);
  if (!parsed.protocol || !isWellKnownProtocol(parsed.protocol)) {
    req = "http://" + original;
    parsed = url.parse(req);
    if (!parsed.hostname) {
      return searchUrl(original);
    }
  }

  req = upgradeItchioToHttps(req);

  if (/^https?:/i.test(req)) {
    try {
      // normalize url so tab history works correctly
      return new URL(req).href;
    } catch {}
  }

  return req;
}
