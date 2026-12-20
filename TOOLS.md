# Development tools

## Runtime

The browser runs plain JavaScript against a local, fictional fixture. HTML and CSS provide the controls and comparison table. The Canvas API draws the field, projected utility directions and defensive setups. No server, third-party library or API key is needed.

## JetBrains WebStorm

WebStorm's command-line inspection tool (`inspect.sh`) flagged two ambiguous assignments in the shared team and opponent selectors. In the original handlers, unary plus immediately followed the assignment operator. Converting an empty string could produce zero and accidentally select a valid ID.

The revised handlers in [js/app.js](js/app.js) use the roster checks in [js/scout.js](js/scout.js) before accepting a change. Invalid input restores the previous selection. Changing teams also refreshes the list of eligible opponents.

The before-and-after inspections ran on a separate build that shares these handlers. The follow-up cleared the two targeted warnings. A later inspection included a copy of these same runtime files. It reported 81 findings for that copy, none of which were `JSSuspiciousEqPlus`. Checking both versions together also produced duplicate-code findings.

## Try the change

Select a team and inspect the opponent menu. Switch teams again. The selected team should always be absent from the opponent list. Turn on **Scout myself** to review the selected team from the other side, then reset.
