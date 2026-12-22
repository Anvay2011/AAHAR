/* SITE_URL: the live address, used to build absolute share-image links. Until
   it is set, Vercel's own production URL is used, then localhost. */
export const REPO_URL = "https://github.com/Anvay2011/AAHAR";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
