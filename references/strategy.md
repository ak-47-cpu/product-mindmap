# SWOT and competitive map

Start with the existing project research, product brief, release history, and map. If the user needs current competitor behavior, check the official feature and help pages for the versions or markets in scope. Keep citations with the relevant observations. An interview, review, or survey can establish a reported problem. A vendor page can establish a documented feature. Those sources cannot establish that the proposed product solves the problem better.

## SWOT

- **Strengths:** internal capabilities or advantages supported by product evidence. Label anything still planned.
- **Weaknesses:** internal limitations, implementation gaps, costs, or dependencies.
- **Opportunities:** external user needs or changes the product could serve.
- **Threats:** external alternatives, changes, or risks that could erode the opportunity.

Use short named findings with one explanation each. Include only quadrants and claims supported by the material. Corporate or product claims based on assumptions belong in the evidence note as hypotheses. Enter them under `strategy` as described in [schema.md](schema.md).

## Rank for a decision

1. Name the real situation the person is trying to resolve. Use a scenario the product already documents. A rank is meaningful for that scenario and audience.
2. Select the strongest relevant released alternatives, including specialized options when their workflows overlap. Explain in a few words what each option is best for. Include the current product as a released row when its workflow is verifiable. Include a separate target when there is a documented future workflow.
3. Define a few criteria that change the decision. Write the 0, 1, and 2 anchors and the weights before evaluating the products. Use 0 for a documented mismatch, 1 for partial fit, and 2 for full fit. Give extra weight to a constraint the research says matters, and apply the same weights to every product.
4. Score each workflow from the evidence. Cite official sources and record any plan, region, account, or product edition needed. Use `null` when a feature is unscored. The chart totals documented points only. If the unknowns could change the leading result, flag that in the notes or leave the comparison qualitative. Preserve ties. Treat app store ratings and scenario fit as separate measures.
5. Describe the few strongest reasons someone would choose the product and mention where a leading rival remains a better fit. Connect advantages to user needs or points of contrast supported by research. Label proposed advantages and preserve the difference between a product target and observed user outcomes.

The shared builder computes the weighted ranking from `strategy.comparison`, shows the planned target separately, and puts the evidence below the visual. For an existing artifact, add or refresh that section using the same source JSON and link to `#overview-comparison`. The SWOT is at `#overview-strategy`.

[The Fernly strategy fixture](../examples/fernly-strategy.json) is fictional and exercises the workflow with a tie, a planned target, and an unscored criterion. It illustrates the scoring format. Use the project's actual research in a user-facing artifact.
