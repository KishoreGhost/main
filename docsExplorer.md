---
name: "docs-explorer"
description: "Standardize research-first technology documentation using Context7 MCP before implementation. Use when a user asks to understand, evaluate, compare, or document a technology for a concrete engineering use case."
---

# Docs Explorer

Use this skill before implementation when the task requires understanding a technology, library, framework, datastore, protocol, or platform well enough to make design or implementation decisions.

The goal is not to summarize marketing copy. The goal is to produce implementation-relevant understanding grounded in authoritative documentation, with Context7 MCP as the primary source.

## Inputs

- `[TECHNOLOGY_NAME]`: Target technology to research.
- `[USE_CASE]`: Intended practical application.
- `[DEPTH_LEVEL]`: `basic` | `intermediate` | `deep`
- `[OUTPUT_FORMAT]`: `markdown` | `system_design` | `implementation_ready`

If any input is omitted, infer the narrowest safe default from the user request and state the assumption.

## Non-Negotiable Rules

1. Use Context7 MCP first.
2. Do not invent internals, architecture, or APIs that are not well-supported by docs.
3. Narrow broad technologies before writing.
4. Prefer exact library IDs and versions when available.
5. Keep the output dense, specific, and engineering-oriented.
6. If Context7 coverage is weak or missing, clearly label the fallback content as general industry knowledge.

## Scope Narrowing

Apply these rules before querying docs:

- If `[TECHNOLOGY_NAME]` is too broad, narrow to the relevant implementation surface.
  Example: `AI` -> `OpenAI Responses API`, `vector databases`, or `retrieval pipelines`, depending on the use case.
- If the name maps to multiple paradigms, resolve the ambiguity explicitly.
  Example: `Redis` for caching vs pub/sub vs streams.
- If the tool is immature or changing rapidly, prefer version-pinned guidance and call out volatility.

## Required Context7 Workflow

1. Resolve the correct Context7 library ID with `mcp__context7__resolve_library_id`.
2. Select the best result using:
   - exact name match
   - source reputation
   - benchmark score
   - snippet coverage
   - version relevance
   - fit to the stated use case
3. If multiple results are plausible, choose the most relevant one and say why.
4. Query the selected library with `mcp__context7__query_docs`.
5. Ask focused questions, not broad ones. Split research into:
   - core concepts
   - architecture and components
   - execution or data flow
   - APIs and implementation patterns
   - production considerations
6. If the library exposes versions and the use case depends on current behavior, prefer version-specific docs.
7. If Context7 is insufficient:
   - say exactly what is missing
   - fall back to stable, widely accepted knowledge
   - avoid speculative detail

## Research Procedure

Follow this sequence every time:

1. Clarify the technology boundary.
2. Identify the likely library or product represented by `[TECHNOLOGY_NAME]`.
3. Resolve the Context7 library ID.
4. Query docs for:
   - what it is and the problem it solves
   - major abstractions and core components
   - internal workflow or request/data lifecycle
   - APIs, interfaces, or operational model
   - recommended patterns and constraints
   - scaling, security, and observability considerations
5. Extract only established concepts.
6. Map those concepts to `[USE_CASE]`.
7. Compare against realistic alternatives.
8. Produce the final document in the requested format.

## Depth Control

### `basic`

- Focus on what it is, when to use it, core building blocks, and high-level flow.
- Keep examples short.
- Avoid deep internals unless required to explain tradeoffs.

### `intermediate`

- Include architecture, component interaction, common patterns, major tradeoffs, and production concerns.
- Include API or integration examples.

### `deep`

- Include internals, lifecycle details, scaling behavior, failure modes, bottlenecks, edge cases, and operational tradeoffs.
- If docs do not support an internal claim, omit it rather than guessing.

## Output Format Rules

### `markdown`

- Use the exact section structure below.

### `system_design`

- Keep the same sections, but bias sections 5, 7, 8, and 10 toward architecture choices, data movement, boundaries, and operational tradeoffs.

### `implementation_ready`

- Keep the same sections, but bias sections 7, 9, 10, and 12 toward integration steps, APIs, configuration, deployment concerns, and go/no-go readiness.

## Exact Output Template

````markdown
# Docs Explorer: [TECHNOLOGY_NAME]

## 1. Overview
- What the technology is
- Core purpose
- Problem it solves

## 2. Context7 Insights
- Key concepts extracted via MCP
- Internal architecture summary
- Important abstractions

## 3. Core Components
- List and explanation of main building blocks

## 4. How It Works (Step-by-Step)
- Execution flow
- Data flow (if applicable)

## 5. Use Case Mapping
- How it applies to: [USE_CASE]
- When to use vs not use

## 6. Alternatives Comparison
- Similar tools and tradeoffs

## 7. Implementation Patterns
- Common architecture patterns
- Integration examples

## 8. Pitfalls & Edge Cases
- Common mistakes
- Performance bottlenecks
- Scaling concerns

## 9. API / Developer Experience
- Key APIs or interfaces
- Example usage (pseudo or real)

## 10. Production Considerations
- Scalability
- Security
- Observability

## 11. TL;DR Summary
- 5-7 bullet concise understanding

## 12. Readiness Check
- When you are ready to implement this tech
````

## Writing Guidance By Section

### 1. Overview

- State the actual category of the technology.
- Explain the engineering problem it solves, not just the product description.

### 2. Context7 Insights

- Summarize only what is supported by docs.
- Name the important abstractions explicitly.
- If internal architecture is not documented, say `Architecture details not deeply exposed in the retrieved docs`.

### 3. Core Components

- List the building blocks that matter to implementation decisions.
- Avoid repeating marketing features.

### 4. How It Works (Step-by-Step)

- Describe the lifecycle in sequence.
- Prefer concrete flows such as request handling, message processing, storage access, or runtime execution.

### 5. Use Case Mapping

- Translate technology capabilities into the given `[USE_CASE]`.
- Include clear non-fit cases.

### 6. Alternatives Comparison

- Compare only with realistic alternatives for the same job.
- State the tradeoff axis directly: complexity, latency, consistency, ops burden, ecosystem, cost.

### 7. Implementation Patterns

- Show how teams actually integrate the technology.
- Favor patterns that reduce coupling and operational risk.

### 8. Pitfalls & Edge Cases

- Include misuse patterns, scale traps, and failure boundaries.
- If a tradeoff changes materially by configuration or topology, say so.

### 9. API / Developer Experience

- Highlight the interfaces a developer must understand first.
- Include pseudo-code or real examples only when they clarify usage.

### 10. Production Considerations

- Address scale limits, security posture, observability hooks, deployment concerns, and upgrade risks.

### 11. TL;DR Summary

- Keep it compact and implementation-relevant.

### 12. Readiness Check

- State the conditions that should be true before implementation starts.
- Include missing knowledge that still needs validation.

## Required Quality Checks

Before finalizing, verify:

1. The output follows the exact markdown structure.
2. The explanation is specific to the chosen technology and use case.
3. Internal details are sourced or explicitly marked as limited.
4. Alternatives are realistic, not generic.
5. Production concerns include at least scalability, security, and observability.
6. The document helps an engineer decide whether and how to implement.

## Fallback Language

Use this pattern when Context7 coverage is incomplete:

`Context7 did not expose enough detail on [specific area]. The following point uses stable, broadly accepted industry knowledge and should be validated against official project documentation if this detail is implementation-critical.`

## Output Discipline

- Avoid fluff.
- Avoid generic definitions.
- Avoid undocumented internals.
- Prefer concrete nouns, mechanisms, and tradeoffs.
- Prioritize depth over breadth.
