# API govulncheck finding inventory

- Scanner: govulncheck v1.9.0, source mode, Go go1.27.4, database updated 2026-11-24T15:56:00Z.
- Findings: 49; called-symbol paths: 0; imported-package only: 4; required-module only: 45.
- Severity: the Go vulnerability database entries in this scan do not supply a severity score. Rows show `unknown` until a cited authoritative advisory supplies one.

For the four imported-package findings, linked upstream/GitHub advisories classified [GO-2026-4503](https://github.com/advisories/GHSA-fw7p-63qq-7hpr) as Low, [GO-2026-5841](https://github.com/klauspost/compress/security/advisories/GHSA-259r-337f-4rfw) as High, [GO-2026-5026](https://github.com/advisories/GHSA-w2q5-6q6x-x959) as Critical (unreviewed), and [GO-2026-5970](https://github.com/advisories/GHSA-jpjm-c3r5-q96r) as High (unreviewed). The table retains `unknown` for the Go JSON source because it did not carry these external severity fields. None had a called-symbol path in this scan, but the High/Critical dependency risk was addressed by the fixed module versions; the final scan has zero findings at all depths. This is a historical pre-upgrade snapshot, not the current dependency state.

| Module | Found | Finding | Fixed | Depth | Severity |
|---|---|---|---|---|---|
| `filippo.io/edwards25519` | `v1.1.0` | [GO-2026-4503](https://pkg.go.dev/vuln/GO-2026-4503) (CVE-2026-26958) | `v1.1.1` | required module | unknown |
| `filippo.io/edwards25519` | `v1.1.0` | [GO-2026-4503](https://pkg.go.dev/vuln/GO-2026-4503) (CVE-2026-26958) | `v1.1.1` | imported package | unknown |
| `github.com/klauspost/compress` | `v1.17.11` | [GO-2026-5841](https://pkg.go.dev/vuln/GO-2026-5841) (GHSA-259r-337f-4rfw) | `v1.18.7` | required module | unknown |
| `github.com/klauspost/compress` | `v1.17.11` | [GO-2026-5841](https://pkg.go.dev/vuln/GO-2026-5841) (GHSA-259r-337f-4rfw) | `v1.18.7` | imported package | unknown |
| `github.com/klauspost/compress` | `v1.17.11` | [GO-2026-6865](https://pkg.go.dev/vuln/GO-2026-6865) (CVE-2026-116591, GHSA-fpmh-frq8-7rj8) | `v1.20.2` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2025-3487](https://pkg.go.dev/vuln/GO-2025-3487) (CVE-2025-22869) | `v0.35.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2025-4116](https://pkg.go.dev/vuln/GO-2025-4116) (CVE-2025-47913) | `v0.43.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2025-4134](https://pkg.go.dev/vuln/GO-2025-4134) (CVE-2025-58181, GHSA-j5w8-q4qc-rx2x) | `v0.45.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2025-4135](https://pkg.go.dev/vuln/GO-2025-4135) (CVE-2025-47914, GHSA-f6x5-jh6r-wrfv) | `v0.45.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5005](https://pkg.go.dev/vuln/GO-2026-5005) (CVE-2026-39833, GHSA-jppx-rxg9-jmrx) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5006](https://pkg.go.dev/vuln/GO-2026-5006) (CVE-2026-39832, GHSA-f5wc-c3c7-36mc) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5013](https://pkg.go.dev/vuln/GO-2026-5013) (CVE-2026-46597) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5014](https://pkg.go.dev/vuln/GO-2026-5014) (CVE-2026-39828) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5015](https://pkg.go.dev/vuln/GO-2026-5015) (CVE-2026-39835) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5016](https://pkg.go.dev/vuln/GO-2026-5016) (CVE-2026-39827) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5017](https://pkg.go.dev/vuln/GO-2026-5017) (CVE-2026-39830) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5018](https://pkg.go.dev/vuln/GO-2026-5018) (CVE-2026-39829) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5019](https://pkg.go.dev/vuln/GO-2026-5019) (CVE-2026-39831) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5020](https://pkg.go.dev/vuln/GO-2026-5020) (CVE-2026-39834) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5021](https://pkg.go.dev/vuln/GO-2026-5021) (CVE-2026-42508, GHSA-5cgq-3rg8-m6cv) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5033](https://pkg.go.dev/vuln/GO-2026-5033) (CVE-2026-46598) | `v0.52.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-5932](https://pkg.go.dev/vuln/GO-2026-5932) | `v0.58.1-0.20261009181718-2f1f834330b2` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-6303](https://pkg.go.dev/vuln/GO-2026-6303) (CVE-2026-56854) | `v0.55.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-6354](https://pkg.go.dev/vuln/GO-2026-6354) (CVE-2026-78662) | `v0.56.0` | required module | unknown |
| `golang.org/x/crypto` | `v0.31.0` | [GO-2026-6355](https://pkg.go.dev/vuln/GO-2026-6355) (CVE-2026-56855) | `v0.56.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2025-3503](https://pkg.go.dev/vuln/GO-2025-3503) (CVE-2025-22870, GHSA-qxp5-gwg8-xv66) | `v0.36.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2025-3595](https://pkg.go.dev/vuln/GO-2025-3595) (CVE-2025-22872) | `v0.38.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-4440](https://pkg.go.dev/vuln/GO-2026-4440) (CVE-2025-47911) | `v0.45.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-4441](https://pkg.go.dev/vuln/GO-2026-4441) (CVE-2025-58190) | `v0.45.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-4918](https://pkg.go.dev/vuln/GO-2026-4918) (CVE-2026-33814) | `v0.53.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5025](https://pkg.go.dev/vuln/GO-2026-5025) (CVE-2026-42506) | `v0.55.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5026](https://pkg.go.dev/vuln/GO-2026-5026) (CVE-2026-39821) | `v0.57.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5026](https://pkg.go.dev/vuln/GO-2026-5026) (CVE-2026-39821) | `v0.57.0` | imported package | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5027](https://pkg.go.dev/vuln/GO-2026-5027) (CVE-2026-42502) | `v0.55.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5028](https://pkg.go.dev/vuln/GO-2026-5028) (CVE-2026-25680) | `v0.55.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5029](https://pkg.go.dev/vuln/GO-2026-5029) (CVE-2026-25681) | `v0.55.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5030](https://pkg.go.dev/vuln/GO-2026-5030) (CVE-2026-27136) | `v0.55.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-5942](https://pkg.go.dev/vuln/GO-2026-5942) (CVE-2026-46600) | `v0.56.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-6603](https://pkg.go.dev/vuln/GO-2026-6603) (CVE-2026-78659) | `v0.60.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-6610](https://pkg.go.dev/vuln/GO-2026-6610) (CVE-2026-78660) | `v0.60.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-6611](https://pkg.go.dev/vuln/GO-2026-6611) (CVE-2026-78669) | `v0.60.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-6612](https://pkg.go.dev/vuln/GO-2026-6612) (CVE-2026-78663) | `v0.60.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-6617](https://pkg.go.dev/vuln/GO-2026-6617) (CVE-2026-97032) | `v0.60.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-6860](https://pkg.go.dev/vuln/GO-2026-6860) (CVE-2026-78661) | `v0.62.0` | required module | unknown |
| `golang.org/x/net` | `v0.33.0` | [GO-2026-6866](https://pkg.go.dev/vuln/GO-2026-6866) (CVE-2026-97045) | `v0.62.0` | required module | unknown |
| `golang.org/x/sys` | `v0.28.0` | [GO-2026-5024](https://pkg.go.dev/vuln/GO-2026-5024) (CVE-2026-39824) | `v0.44.0` | required module | unknown |
| `golang.org/x/text` | `v0.21.0` | [GO-2026-5970](https://pkg.go.dev/vuln/GO-2026-5970) (CVE-2026-56852) | `v0.39.0` | required module | unknown |
| `golang.org/x/text` | `v0.21.0` | [GO-2026-5970](https://pkg.go.dev/vuln/GO-2026-5970) (CVE-2026-56852) | `v0.39.0` | imported package | unknown |
| `golang.org/x/text` | `v0.21.0` | [GO-2026-6629](https://pkg.go.dev/vuln/GO-2026-6629) (CVE-2026-56851) | `v0.41.0` | required module | unknown |
