# Design: valid evidence-bound offline review steps

Decode the structured user input passed to the offline model. For review-path requests, select the supplied target knowledge point and emit four typed steps with title, detail and that point. If no target is supplied, leave the output invalid for the service to reject. Add an adapter regression and rerun the full E2E against a rebuilt demo stack.
