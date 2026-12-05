# Proposal: exact evidence citations in real content prompts

The real gateway generated a lesson draft whose four citation references matched immutable source IDs, versions, hashes and ranges, but each omitted `snippet`. The independent quality review correctly returned `CITATION_CONTENT_MISMATCH` and `UNGROUNDED_CONTENT`. Supply exact server-built citation objects and an explicit grounded text requirement in the prompt, while retaining independent review and teacher confirmation.
