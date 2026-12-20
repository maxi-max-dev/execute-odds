# Execute Odds | Synthetic practice board

Clone this repository or extract the entire archive. Open `index.html` at the root. Keep the files together. The application runs locally in a modern browser without a server, installation, third-party libraries, account or network access.

Every team, map, defensive setup and round outcome in this demonstration is fictional. The estimates illustrate how the model works. They are neither match evidence nor a validation of coaching effectiveness.

## A drill to try

With the initial matchup, compare the B Site smoke and B Link flash against the A-heavy defence. The simulated entry led to 101 plants and 80 wins in 144 attempts. Which problem deserves another repetition, getting onto the site or holding it? Change only the opponent and check whether the top call changes.

## Try it

- Start on Attack. Select a call and toggle Utility to follow its projected direction.
- Switch to the next opponent. Compare the setup mix and the top call on the same map.
- Open Defence and toggle Scout myself to review your own simulated habits.
- Press Reset. In Execute odds, compare the rows with 14 and 15 rounds. Then change Scope to My team only.
- Select the map labelled no rounds to see the empty state. Reset restores the opening matchup.

## Source

The seven runtime files in this repository contain the full runnable interface and its synthetic fixture. The JavaScript model scores plays in the browser. Canvas draws the field. No match inputs, event processing pipeline, or external data service is required or included. The original MIT license is in LICENSE.

## Host a static copy

To use GitHub Pages, put these files at the root of a branch. In the repository's Pages settings, choose **Deploy from a branch**, select that branch and **/ (root)**, then save. Open the site address supplied by GitHub after the build. Keep the relative paths intact.

The entry point is `index.html`. The stylesheet is `css/style.css` and the fictional fixture is `sample.js`. The four scripts in `js/` implement scoring, matchup selection, rendering and controls. There is no build step.

[How the estimates work](METHOD.md) · [Development tools](TOOLS.md) · [MIT license](LICENSE)
