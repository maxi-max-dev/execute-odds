# Execute Odds | How the simulation works

## Synthetic scope

The fixture represents hand-designed tactical situations. All teams, maps, setup observations and outcomes are fictional. Its purpose is to make a decision rule inspectable. A different result under a different defence demonstrates sensitivity to the inputs. It does not validate a forecast.

## Define the opening before counting the outcome

The unit is one simulated attacking round on a map. Group the opening utility by category and projected zone during the first 40 seconds, ending earlier if the spike is planted. Use the most frequent component for the single-part view and the two most frequent distinct components for the two-part view. Their order represents frequency. The arrows show estimated aim, with no claim about exact landings.

Plant site is recorded separately, so attempts that fail to plant still contribute to the denominator. A round can appear at both detail levels. Do not sum them. Within a row, divide plants, attacking wins and attacking first kills separately by the number of attacking rounds.

## Compare the observed record with a scenario estimate

In the opening fictional matchup, the B Site smoke and B Link flash produce 101 plants and 80 wins in 144 rounds. The observed rate is 80 divided by 144, or 55.6%. The all-team attack baseline on this simulated map is 280 wins in 527 rounds, or 53.1%.

Classify setups around 20 seconds into a round. Three or more defenders at one site constitute a stack. The remaining usable setups are split. The default opponent has 89 A stacks, 15 B stacks and 29 splits across 133 snapshots.

For w wins in n rounds and baseline fraction b, the adjusted rate is **(w + 20b) / (n + 20)**. With at least eight opponent snapshots, weight the class estimates by that opponent’s setup shares. A class needs at least 15 matching rounds and an available class baseline. Otherwise it uses the opening’s overall adjusted rate. Below eight snapshots the model uses only that overall estimate.

This produces the initial **71.6%** estimate. The difference from the observed 55.6% reflects weighting and adjustment. The gap measures the effect of the calculation and cannot demonstrate an improvement in play. The point difference printed on the card compares the estimate to the map baseline.

## Decide what to rehearse

Eligible calls need at least 15 rounds, a plant rate of at least 30% and a resolved site. Two-part plays have priority. The model ranks by estimated win rate, breaking ties by sample size, and keeps up to three distinct combinations of site and leading component. An unselected play below baseline can appear as Avoid.

Changing Scope changes the table only. Team-specific percentages are hidden below 15 rounds. The map counts casts, which can outnumber rounds. A coach can use these distinctions to design a controlled repetition and decide what to measure next. These simulated comparisons cannot establish that any tactic causes more wins.
