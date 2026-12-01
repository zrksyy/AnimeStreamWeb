import otakudesuConfig from "@configs/otakudesu.config.js";
import getHTML, { userAgent } from "@helpers/getHTML.js";
import { parse, type HTMLElement } from "node-html-parser";
import errorinCuy from "@helpers/errorinCuy.js";

const { baseUrl } = otakudesuConfig;

async function readJson(response: Response): Promise<{ data?: string }> {
  if (!response.ok) errorinCuy(response.status > 399 ? response.status : 502);

  try {
    return (await response.json()) as { data?: string };
  } catch {
    errorinCuy(502, "Sumber mengembalikan respons non-JSON (kemungkinan diblokir atau domain berubah)");
    return {};
  }
}

const otakudesuScraper = {
  async scrapeDOM(pathname: string, ref?: string, sanitize: boolean = false): Promise<HTMLElement> {
    const html = await getHTML(baseUrl, pathname, ref, sanitize);
    const document = parse(html, {
      parseNoneClosedTags: true,
    });

    return document;
  },

  async scrapeNonce(body: string, referer: string): Promise<{ data?: string }> {
    const nonceResponse = await fetch(new URL("/wp-admin/admin-ajax.php", baseUrl), {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "User-Agent": userAgent,
        "X-Requested-With": "XMLHttpRequest",
        Referer: referer,
        Origin: new URL(baseUrl).origin,
      },
      redirect: "follow",
    });

    return readJson(nonceResponse);
  },

  async scrapeServer(body: string, referer: string): Promise<{ data?: string }> {
    const serverResponse = await fetch(new URL("/wp-admin/admin-ajax.php", baseUrl), {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "User-Agent": userAgent,
        "X-Requested-With": "XMLHttpRequest",
        Origin: new URL(baseUrl).origin,
        Referer: referer,
      },
      redirect: "follow",
    });

    return readJson(serverResponse);
  },
};

export default otakudesuScraper;
