# Proposal: measurable latency, error and throughput gate

The current load smoke measures p95 and failures but omits throughput, duration and tail percentiles. Extend the existing script and k6 threshold configuration so all three acceptance dimensions are enforced and reported.
