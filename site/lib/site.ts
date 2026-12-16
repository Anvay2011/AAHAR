/* Placeholders: change these two before the site goes public.
   CONTACT: every "Request a pilot" / "Ask a question" button, the nav and the
   footer use it. The address does not exist yet.
   SITE_URL: the live address, used to build absolute share-image links. Until
   it is set, Vercel's own production URL is used, then localhost. */
export const CONTACT = "hello@aahar.in";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
