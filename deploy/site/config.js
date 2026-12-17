/* Site settings. Anything left empty is simply not shown on the page.
   Edit this file on the hosting (File Manager) to update details; no rebuild is needed.

   newsApi  : the control panel feed. Change only if the panel moves to another address.
              The partnership form sends to the same address (…/api/lead) automatically.
*/
window.SITE_CONFIG = {
  newsApi: "https://adminw.b-basket.com/api/news"

  /* ---- Optional. Remove the comment marks around a block once management approves its content. ----

  // Contact (phone, address, Instagram, X and TikTok are already set inside the page; override or add here):
  , phone: "920031878"
  , email: "info@example.com"                       // hidden while empty
  , addr: { ar: "الرياض - الورود", en: "Riyadh – Al Wurud" }
  , social: [
      { n: "Instagram", h: "@pizzainnsaudi", u: "https://www.instagram.com/pizzainnsaudi/" },
      { n: "X",         h: "@handle",        u: "https://x.com/handle" },
      { n: "TikTok",    h: "@handle",        u: "https://www.tiktok.com/@handle" }
    ]

  // "Group in numbers" strip under the hero. Shown only when at least 3 approved figures are listed (max 4).
  , stats: [
      { v: "5",   ar: "علامات",       en: "Brands" },
      { v: "000", ar: "فرع",          en: "Branches" },
      { v: "00",  ar: "مدينة",        en: "Cities" },
      { v: "000", ar: "طلب سنويًا",   en: "Orders a year" }
    ]
  , statsDate: { ar: "آخر تحديث: ...", en: "Updated ..." }

  // Milestones in "About us". Shown only with 2 or more entries.
  , timeline: [ { y: "1958", ar: "...", en: "..." }, { y: "20xx", ar: "...", en: "..." } ]

  // Real photos of the team, production and operations (files uploaded to assets/).
  , team: [ { u: "assets/team-1.jpg", ar: "...", en: "..." } ]

  // Company profile files (uploaded to assets/).
  , profile: { ar: "assets/profile-ar.pdf", en: "assets/profile-en.pdf" }

  // Per brand, in this order: Pizza Inn, Mr Charc, Nashmiya, Dr Pasta, Les Jours.
  //   kind: "branches" (open to visitors) or "cloud" (delivery only);  order: ordering channels (first one gets the "Order now" button)
  , brands: [
      { kind: "branches", branchUrl: "https://...", order: [ { n: "HungerStation", u: "https://..." } ],
        social: [ { n: "Instagram", h: "@pizzainnsaudi", u: "https://www.instagram.com/pizzainnsaudi/" } ] },
      { },
      { kind: "cloud", zones: { ar: "...", en: "..." }, zonesUrl: "https://..." },
      { },
      { }
    ]
  */
};
