# Proposal: initialize existing local environments before verification

An existing `.env` can contain real model settings while older infrastructure fields are empty or absent. `make verify` currently reaches Compose validation without filling those fields. Preserve nonempty settings and make verification initialize local demo defaults first.
