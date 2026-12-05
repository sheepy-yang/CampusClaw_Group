# Design

Construct allowed citation objects from the existing validated grounding sources. Include each object with `snippet` in the structured prompt and require verbatim reuse; key point text and preview summary must match the cited snippet. Do not mutate model output or fill missing citation fields server-side. Continue to save failing drafts as `needs_revision` for teacher correction. Use a focused prompt regression, then one controlled real request per skill before deciding whether further work is necessary.
