# Same Revenue. Different Value. (Ungated)

Interactive version of the side-by-side valuation graphic. Two companies with the same revenue, gross margin and earnings. Owner Dependency and Revenue Engine Quality are adjustable on each side, and the multiple, valuation and gap update from them.

This is the ungated version: all results are visible.

## Files

- `index.html`, `styles.css`, `app.js`: the page. Identical in the gated and ungated repositories.
- `valuation-model.js`: every number and rule behind the output (industry multiples, size ranges, how much each driver moves the multiple). Identical in both repositories. Sources and assumptions are listed at the top of the file.
- `config.js`: the only file that differs. `gated: true` or `false`, plus `leadEndpoint` for gate form submissions.

Static site, no build step. Open `index.html` or deploy the folder as is.
