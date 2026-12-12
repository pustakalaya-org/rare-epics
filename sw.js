/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "e5b7eb834336";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/agriculture.html", "subjects/algebra-geometry.html", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/biography.html", "subjects/chemistry.html", "subjects/childrens-books.html", "subjects/crafts.html", "subjects/earth-environment.html", "subjects/economics.html", "subjects/education.html", "subjects/engineering.html", "subjects/epics.html", "subjects/geography.html", "subjects/history-of-education.html", "subjects/history-of-science.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-mind.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks-yoga.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/indian-languages.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/mathematics.html", "subjects/medicine.html", "subjects/metallurgy.html", "subjects/military-history.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/poetry.html", "subjects/psychology.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/trade.html", "subjects/traditional-medicine.html", "subjects/visual-arts.html", "subjects/yoga.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-epics/lib-valmikiramayanabymnduttbook1-balakandavalmikiramayanamnduttvolume1-text", "rare-epics/lib-3-sir-edwin-arnold-the-song-celestial-or-bhagavad-gita-text", "rare-epics/lib-5notesofastudyofthepreliminarychaptersofthemahabharata-text", "rare-epics/lib-sukthankar-prolegomena-mahabharata-critical-edition-text", "rare-epics/lib-themahabharataasitwasisandevershallbe-text", "rare-epics/lib-rediscoveringinidathegarudapuranavol7-text", "rare-epics/lib-ksu-r3383-bhagavadgitathir0000amah-text", "rare-epics/lib-gss-factsinramayana0000swam-r8v2-text", "rare-epics/lib-mahabharata-book-iiiafront-cover-text", "rare-epics/lib-mahabharata-book-twelve-part-one-text", "rare-epics/lib-mahabharata-book-twelve-part-two-text", "rare-epics/lib-mahabharata-books-four-and-five-text", "rare-epics/lib-bhagavad-gita-charles-wilkins-text", "rare-epics/lib-india-history-resource-107586-text", "rare-epics/lib-india-history-resource-118372-text", "rare-epics/lib-ramayanamahabhar0000unse-y3x9-text", "rare-epics/lib-india-history-resource-77336-text", "rare-epics/lib-india-history-resource-78151-text", "rare-epics/lib-india-history-resource-78243-text", "rare-epics/lib-india-history-resource-84869-text", "rare-epics/lib-india-history-resource-84910-text", "rare-epics/lib-india-history-resource-89773-text", "rare-epics/lib-india-history-resource-78184-text", "rare-epics/lib-india-history-resource-94316-text", "rare-epics/lib-parashurama-jarl-charpentier-text", "rare-epics/lib-india-history-resource-70624-text", "rare-epics/lib-theramayanakishkindhakandam-text", "rare-epics/lib-aclassicaldictio00dowsuoft-text", "rare-epics/lib-bhagavadgitaorsa00davirich-text", "rare-epics/lib-bhagavadgitawith00maharich-text", "rare-epics/lib-indianidyllsfrom00arnouoft-text", "rare-epics/lib-mahabharataofkri03roypuoft-text", "rare-epics/lib-mahabharataofkri04calcuoft-text", "rare-epics/lib-mahabharataofkri04roypuoft-text", "rare-epics/lib-mahabharataofkri05roypuoft-text", "rare-epics/lib-mahabharataofkri06calcuoft-text", "rare-epics/lib-mahabharataofkri06roypuoft-text", "rare-epics/lib-mahabharataofkri07roypuoft-text", "rare-epics/lib-sakuntalaorfatal00kalirich-text", "rare-epics/lib-scienceofsocialo00dasbiala-text", "rare-epics/lib-studiesinthebhag00dreauoft-text", "rare-epics/lib-divinearcherfoun00gouliala-text", "rare-epics/lib-hinduliteraturec00wilsuoft-text", "rare-epics/lib-mahabharataofkri02calcuoft-text", "rare-epics/lib-mahabharataofkri12roypuoft-text", "rare-epics/lib-philosophyofbhag00subbiala-text", "rare-epics/lib-twoindianreforme00grierich-text", "rare-epics/lib-iliadofeastselec00macdrich-text", "rare-epics/lib-notesofstudyofpr00venkiala-text", "rare-epics/lib-astudyofthebhaga00sinhuoft-text", "rare-epics/lib-bijakofkabirtran00kabiuoft-text", "rare-epics/lib-bookofgoodcounse00londrich-text", "rare-epics/lib-centuryofindiane00bhariala-text", "rare-epics/lib-gleaningsfromind00duttrich-text", "rare-epics/lib-heartofbuddhismb00saunuoft-text", "rare-epics/lib-hitopadesanewlit00pincuoft-text", "rare-epics/lib-bhagavadgita0000unse-q5h3-text", "rare-epics/lib-gita-various-writers-1895-text", "rare-epics/lib-mahabharata-book-thirteen-text", "rare-epics/lib-ravanathegreatki004127mbp-text", "rare-epics/lib-songcelestialor01arnogoog-text", "rare-epics/lib-historyhindosta00maurgoog-text", "rare-epics/lib-mahabharatakris00ganggoog-text", "rare-epics/lib-mahabharatakris00unkngoog-text", "rare-epics/lib-researchesinton00kenngoog-text", "rare-epics/lib-nalaanddamayant00presgoog-text", "rare-epics/lib-nalaanddamayant00rudogoog-text", "rare-epics/lib-acenturyindiane00conggoog-text", "rare-epics/lib-aclassicaldicti00dowsgoog-text", "rare-epics/lib-akoontalorlostr00monigoog-text", "rare-epics/lib-aninvestigation00harrgoog-text", "rare-epics/lib-aproseenglishtr00duttgoog-text", "rare-epics/lib-aviewhistorylit00wardgoog-text", "rare-epics/lib-bhagavadgtoradi00whargoog-text", "rare-epics/lib-bhagavadgtoradi01whargoog-text", "rare-epics/lib-bhagavadgtorlor00unkngoog-text", "rare-epics/lib-birthwargodapoe02grifgoog-text", "rare-epics/lib-bookgoodcounsel01arnogoog-text", "rare-epics/lib-hindoomythology00mythgoog-text", "rare-epics/lib-hintsonstudybha00besagoog-text", "rare-epics/lib-hitopadeaorsalu00johngoog-text", "rare-epics/lib-hitopadesaanewl00johngoog-text", "rare-epics/lib-hindugodsheroess00barn-0-text", "rare-epics/lib-in-ernet-dli-2015-103980-text", "rare-epics/lib-in-ernet-dli-2015-180964-text", "rare-epics/lib-in-ernet-dli-2015-188637-text", "rare-epics/lib-in-ernet-dli-2015-217224-text", "rare-epics/lib-in-ernet-dli-2015-217233-text", "rare-epics/lib-in-ernet-dli-2015-217248-text", "rare-epics/lib-in-ernet-dli-2015-217263-text", "rare-epics/lib-in-ernet-dli-2015-217266-text", "rare-epics/lib-in-ernet-dli-2015-217267-text", "rare-epics/lib-in-ernet-dli-2015-217268-text", "rare-epics/lib-in-ernet-dli-2015-217275-text", "rare-epics/lib-in-ernet-dli-2015-217277-text", "rare-epics/lib-in-ernet-dli-2015-217278-text", "rare-epics/lib-in-ernet-dli-2015-217280-text", "rare-epics/lib-in-ernet-dli-2015-217282-text", "rare-epics/lib-in-ernet-dli-2015-217284-text", "rare-epics/lib-in-ernet-dli-2015-217285-text", "rare-epics/lib-in-ernet-dli-2015-217286-text", "rare-epics/lib-in-ernet-dli-2015-217399-text", "rare-epics/lib-in-ernet-dli-2015-218329-text", "rare-epics/lib-in-ernet-dli-2015-220642-text", "rare-epics/lib-in-ernet-dli-2015-283205-text", "rare-epics/lib-in-ernet-dli-2015-506061-text", "rare-epics/lib-in-ernet-dli-2015-536924-text", "rare-epics/lib-mahabharata-book-three-2-text", "rare-epics/lib-ramayanaoftulsid0000unse-text", "rare-epics/lib-strayleavesfroms0000unse-text", "rare-epics/lib-the-ramayana-volume-four-text", "rare-epics/lib-in-ernet-dli-2015-180969-text", "rare-epics/lib-in-ernet-dli-2015-196042-text", "rare-epics/lib-in-ernet-dli-2015-217221-text", "rare-epics/lib-in-ernet-dli-2015-217252-text", "rare-epics/lib-in-ernet-dli-2015-217257-text", "rare-epics/lib-in-ernet-dli-2015-217262-text", "rare-epics/lib-in-ernet-dli-2015-217264-text", "rare-epics/lib-in-ernet-dli-2015-217271-text", "rare-epics/lib-in-ernet-dli-2015-217272-text", "rare-epics/lib-in-ernet-dli-2015-217276-text", "rare-epics/lib-in-ernet-dli-2015-228417-text", "rare-epics/lib-in-ernet-dli-2015-529054-text", "rare-epics/lib-ramayanamahabhar0000valm-text", "rare-epics/lib-taleofindianhero0000unse-text", "rare-epics/lib-in-ernet-dli-2015-501918-text", "rare-epics/lib-bhagavadgitaorso0000fran-text", "rare-epics/lib-in-ernet-dli-2015-180559-text", "rare-epics/lib-hitopadesabookof0000unse-text", "rare-epics/lib-hitopadesaeineal0000unse-text", "rare-epics/lib-in-ernet-dli-2015-17426-text", "rare-epics/lib-in-ernet-dli-2015-20809-text", "rare-epics/lib-in-ernet-dli-2015-21568-text", "rare-epics/lib-in-ernet-dli-2015-30960-text", "rare-epics/lib-in-ernet-dli-2015-31720-text", "rare-epics/lib-in-ernet-dli-2015-40231-text", "rare-epics/lib-in-ernet-dli-2015-43864-text", "rare-epics/lib-in-ernet-dli-2015-46689-text", "rare-epics/lib-in-ernet-dli-2015-59028-text", "rare-epics/lib-in-ernet-dli-2015-68494-text", "rare-epics/lib-in-ernet-dli-2015-68601-text", "rare-epics/lib-in-ernet-dli-2015-68949-text", "rare-epics/lib-in-ernet-dli-2015-76481-text", "rare-epics/lib-in-ernet-dli-2015-90056-text", "rare-epics/lib-in-ernet-dli-2015-92919-text", "rare-epics/lib-in-ernet-dli-2015-93403-text", "rare-epics/lib-in-ernet-dli-2015-96466-text", "rare-epics/lib-in-ernet-dli-2015-99587-text", "rare-epics/lib-the-ramayana-volume-one-text", "rare-epics/lib-the-ramayana-volume-two-text", "rare-epics/lib-theramayanauttarakandam-text", "rare-epics/lib-in-ernet-dli-2015-21567-text", "rare-epics/lib-in-ernet-dli-2015-21781-text", "rare-epics/lib-in-ernet-dli-2015-22442-text", "rare-epics/lib-in-ernet-dli-2015-31071-text", "rare-epics/lib-in-ernet-dli-2015-31520-text", "rare-epics/lib-in-ernet-dli-2015-40228-text", "rare-epics/lib-in-ernet-dli-2015-40242-text", "rare-epics/lib-in-ernet-dli-2015-46692-text", "rare-epics/lib-in-ernet-dli-2015-46701-text", "rare-epics/lib-in-ernet-dli-2015-56915-text", "rare-epics/lib-in-ernet-dli-2015-68946-text", "rare-epics/lib-indianmythology0006keit-text", "rare-epics/lib-in-ernet-dli-2015-80965-text", "rare-epics/lib-in-ernet-dli-2015-95927-text", "rare-epics/lib-akoontalorlostr00klgoog-text", "rare-epics/lib-epicmythology00hopkuoft-text", "rare-epics/lib-bhagavadgitabook00judg-text", "rare-epics/lib-bishopcaldwellon00cald-text", "rare-epics/lib-in-ernet-dli-2015-1257-text", "rare-epics/lib-indianpoetry00arnoiala-text", "rare-epics/lib-mahabharataofkri05royp-text", "rare-epics/lib-mahabharataofkri06royp-text", "rare-epics/lib-mahabharataofkri09royp-text", "rare-epics/lib-metamorphosisofs00dudl-text", "rare-epics/lib-rmyanaoftuls00tulauoft-text", "rare-epics/lib-shrrmachandr00besauoft-text", "rare-epics/lib-thebhagavadgita-201709-text", "rare-epics/lib-viewofhistorylit00ward-text", "rare-epics/lib-bhagavadgitaorlo00besa-text", "rare-epics/lib-bhagavadgitaorme00chic-text", "rare-epics/lib-godsheroesofbhag00barb-text", "rare-epics/lib-greatindianepics00oman-text", "rare-epics/lib-iliadofeastselec00macd-text", "rare-epics/lib-indianepicpoetry00moni-text", "rare-epics/lib-mahabharataofkri07royp-text", "rare-epics/lib-mahabharataofkri08royp-text", "rare-epics/lib-bhagavadgitaorme00rama-text", "rare-epics/lib-storyofgreatwars00besa-text", "rare-epics/lib-birthofwargodpoe00kali-text", "rare-epics/lib-centuryofindiane00bhar-text", "rare-epics/lib-dli-bengal-10689-11324-text", "rare-epics/lib-dli-bengal-10689-11352-text", "rare-epics/lib-mahabharata00duttuoft-text", "rare-epics/lib-mythshindusbudd00nive-text", "rare-epics/lib-pli-kerala-rare-11558-text", "rare-epics/lib-gardener0000tago-a5f3-text", "rare-epics/lib-mahabharata-book-six-text", "rare-epics/lib-vishnupuranam-202308-text", "rare-epics/lib-vishnupurnsyst01wils-text", "rare-epics/lib-vishnupurnsyst51wils-text", "rare-epics/lib-gtu-a32400006343390b-text", "rare-epics/lib-bhagavadgt00unkngoog-text", "rare-epics/lib-bub-gb-jpgiybetdq8c-text", "rare-epics/lib-bub-gb-rf3dwwyp40uc-text", "rare-epics/lib-bub-gb-v3bwnfp5bjwc-text", "rare-epics/lib-bub-gb-ro8oaaaayaaj-text", "rare-epics/lib-bub-gb-z7eqgd-dyf0c-text", "rare-epics/lib-kuh-og-1585-s032303-text", "rare-epics/lib-bub-gb-8wbkcqbig-yc-text", "rare-epics/lib-dli-ministry-13964-text", "rare-epics/lib-dli-ministry-16646-text", "rare-epics/lib-dli-ministry-16647-text", "rare-epics/lib-dli-ministry-16648-text", "rare-epics/lib-dli-ministry-16652-text", "rare-epics/lib-dli-ministry-19587-text", "rare-epics/lib-dli-ministry-19592-text", "rare-epics/lib-dli-ministry-19595-text", "rare-epics/lib-hindutriad0000unse-text", "rare-epics/lib-isbn-9781141362684-text", "rare-epics/lib-dli-ministry-13932-text", "rare-epics/lib-kuh-ag-1418-032213-text", "rare-epics/lib-isbn-9781172206926-text", "rare-epics/lib-bala-ramayana-1910-text", "rare-epics/lib-dli-ministry-16653-text", "rare-epics/lib-in-gov-ignca-9036-text", "rare-epics/lib-cu31924023015542-text", "rare-epics/lib-cu31924023202678-text", "rare-epics/lib-the-bhagavadgita-text", "rare-epics/lib-cu31924077155707-text", "rare-epics/lib-cu31924091602726-text", "rare-epics/lib-cu31924071123099-text", "rare-epics/lib-cu31924022967578-text", "rare-epics/lib-cu31924022992410-text", "rare-epics/lib-cu31924023022951-text", "rare-epics/lib-cu31924023158953-text", "rare-epics/lib-cu31924023165248-text", "rare-epics/lib-dli-ernet-506022-text", "rare-epics/lib-ramayana-201309-text", "rare-epics/lib-dli-ernet-30416-text", "rare-epics/lib-b33520379-0001-text", "rare-epics/lib-b33520379-0002-text", "rare-epics/lib-biostor-281242-text", "rare-epics/lib-jstor-25207576-text", "rare-epics/lib-bwb-p9-csd-781-text", "rare-epics/lib-jstor-3014445-text", "rare-epics/lib-gc-sh10-0057-text", "rare-epics/lib-dli-csl-5274-text", "rare-epics/lib-yaksas02coom-text", "rare-epics/lib-dli-csl-6409-text", "rare-epics/lib-dli-csl-3791-text", "rare-epics/lib-dli-csl-6255-text", "rare-epics/lib-10251276bsb-text", "rare-epics/lib-10251279bsb-text", "rare-epics/lib-11181065bsb-text", "rare-epics/lib-11542024bsb-text", "rare-epics/lib-11799006bsb-text", "rare-epics/lib-11542023bsb-text", "rare-epics/lib-ic-2685664-text", "rare-epics/lib-ic-2544900-text", "rare-epics/lib-ic-2545027-text", "rare-epics/lib-ic-2563356-text", "rare-epics/lib-ic-2564426-text", "rare-epics/lib-ic-2564665-text", "rare-epics/lib-ic-2650793-text", "rare-epics/lib-ic-3087788-text", "rare-epics/lib-ic-3089274-text", "rare-epics/lib-ic-3089473-text", "rare-epics/lib-ic-3090881-text", "rare-epics/lib-ic-3090883-text", "rare-epics/lib-ic-2308602-text", "rare-epics/lib-ic-2309977-text", "rare-epics/lib-ic-2310452-text", "rare-epics/lib-b29003258-text", "rare-epics/lib-ic-240444-text", "rare-epics/lib-ic-240607-text", "rare-epics/lib-ic-240792-text", "rare-epics/lib-ic-240815-text", "rare-epics/lib-ic-241820-text", "rare-epics/lib-ic-241825-text", "rare-epics/lib-ic-241843-text", "rare-epics/lib-ic-241902-text", "rare-epics/lib-ic-242308-text", "rare-epics/lib-ic-242968-text", "rare-epics/lib-ic-243292-text", "rare-epics/lib-ic-243671-text", "rare-epics/lib-ic-243700-text", "rare-epics/lib-ic-239173-text", "rare-epics/lib-ic-240728-text", "rare-epics/lib-ic-243303-text", "rare-epics/lib-b30621392-text", "rare-epics/lib-ic-241622-text", "rare-epics/lib-ic-242329-text", "rare-epics/lib-ic-241174-text", "rare-epics/lib-ic-241594-text", "rare-epics/lib-b24861777-text", "rare-epics/lib-b24876847-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
