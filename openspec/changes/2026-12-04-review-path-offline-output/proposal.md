# Proposal: valid evidence-bound offline review steps

The Playwright student path returned `MODEL_OUTPUT_INVALID` with the demo Compose configuration. The offline model emitted review steps without the required `knowledgePoint` and `detail` fields. Keep server validation and make the offline adapter produce steps tied to the supplied target evidence.
