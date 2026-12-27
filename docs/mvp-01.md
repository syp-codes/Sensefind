# MVP-01.1 · Exact Search prototype

## Install locally

1. Use desktop Chrome 116 or later. Automated checks used Chrome 159 on Windows. No install script, package manager or model assets are required.
2. Open `chrome://extensions`, enable Developer mode if your browser policy permits it, select **Load unpacked** and choose the repository's **extension** folder. Never load the repository root.
3. Pin SenseFind. Visit a regular HTTP or HTTPS HTML page, click the toolbar icon, type a phrase and press Enter. Choose a maximum from 1 to 10. Select a result to scroll and highlight. After code changes reload the extension and refresh the test page.

## Manual QA

From the repository root run `node tests/chrome.mjs --fixture`. Open the printed loopback URL in Chrome. The test process serves only the synthetic HTML file. Stop it with Ctrl+C. It is independent of the extension.

| Requirement | Action | Expected result |
|---|---|---|
| SF-01 | Search for `Alpha trial` with limit 5 | Four occurrences in document order. The first spans two inline nodes. |
| SF-01 | Search for `alpha trial` and toggle Match case | Four hits with source capitalization by default. Checking the box gives zero. Uncheck before continuing. |
| SF-01 | Try `InvisibleText`, then spaces | No matches for hidden text. Blank input asks for text. |
| SF-01/05 | Search for `éCOLE σΣ k` and select the result | Highlight exactly `École Σς K` after the dotted I, emoji and Korean text. |
| SF-01/04/05 | Search for `orbit` with limit 1, then 10 | Seven total. The first hit is ORBIT in the main body. At 10 the sidebar is fifth and navigable. Match case leaves only lowercase orbit. |
| SF-01 | Try `[A+B] 3.14`, `😀 연구`, `a spaced phrase` and `<button>` | One literal match each. Markup stays inert. |
| SF-04 | Search for `item`, then choose limits 1 through 10 | Total stays 12. Showing equals the selected limit. A larger limit never pads a shorter list. |
| SF-05 | Search for `Alpha trial`, tab to a result and press Enter, then click the last two | Only the chosen occurrence is yellow and underlined. The page scrolls to each distinct location. |
| SF-05 | While results are open, edit the third occurrence in the fixture's Elements inspector, then select its old result | A refresh message replaces the list. Searching again returns three hits. |
| Access | Switch to another tab, then try a Chrome settings page | Prior results clear. A restricted page shows an access error distinct from no matches. |
| Privacy | Inspect panel and source network logs after the fixture loads | No HTTP requests from search or selection. Check for errors on the extension card. |

## Automated check

Run `node tests/chrome.mjs` from the root. Requires recent Node and Chrome supporting DevTools Extensions.loadUnpacked and triggerAction. Set CHROME to an alternate executable path if required. The runner creates an isolated ignored profile under tests/.chrome, uses a local debugging pipe for loading the unpacked build and activating its toolbar action, and stops its own browser and fixture server. Never use the automation switches on a personal browser profile. No permission or manifest substitution is used.

Checked in headless Chrome 159.0.8154.113 on Windows. The extension loaded, the toolbar opened the native side panel, and the automated cases above passed. No HTTP(S) requests or uncaught page/panel exceptions were observed during monitored interactions. This does not cover all browser processes or establish full privacy or accessibility compliance.

## Boundaries and permissions

The [Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) requires sidePanel. Chrome 116 added opening on a user gesture. [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) grants temporary access when invoked. [scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting) injects the local scanner and highlight rule. The [Tabs API](https://developer.chrome.com/docs/extensions/reference/api/tabs) can use tab IDs and events here without the broad tabs permission. No permanent host access, storage, remote code or telemetry.

Exact uses non-overlapping literal matches up to 512 UTF-16 units. Match case starts unchecked. Escaped Unicode regular expressions use simple case folding by default and strict matching when checked. Match offsets refer to the searched text without lowercasing it. This avoids offset drift after characters such as İ. There is no locale-specific folding, multi-character equivalence such as ß and ss, or Unicode normalization. Ordinary HTML whitespace collapses, preformatted runs retain spacing, and separate blocks are searched separately. Only a selected match is highlighted. Editing the query, switching tabs or closing the panel releases the result session. Search again after page changes. The page can observe scrolling and its own scripts may react.

### Main content first

The initial scanner followed DOM order and stopped after finding one extra result. An early sidebar could occupy every visible slot even if the article appeared more prominent on screen. The regression fixture reproduces that structure without relying on site-specific selectors. No live Wikipedia page was inspected.

Classify each occurrence by the ancestors of its first text node. Navigation and complementary landmarks (nav, aside and ARIA navigation, complementary, banner or contentinfo) always go last, even inside an article. Otherwise main, article and equivalent ARIA roles go first. Header and footer outside those content landmarks go last. Other text occupies the middle group. DOM order breaks ties. Unmarked navigation and unusual page structures may evade this heuristic.

Scan the entire supported page for Total. Retain at most K entries per group, concatenate in priority order and send only the first K excerpts to the panel. Showing counts these excerpts. The totals describe the search snapshot. Selection rechecks counts and source anchors. The cap no longer shortens the scan on high-match pages.

Main-frame light DOM only. Frames, shadow roots, PDFs, controls and editable regions are outside scope. Visibility is based on rendering and style checks, not pixel occlusion. Complex CSS clipping, transformed text, nested scrolling, virtual lists and dynamically replaced content can affect results. Each search and jump scans synchronously, so very large pages may pause. No semantic search, relevance controls or result expansion in this milestone.
