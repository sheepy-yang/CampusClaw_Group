# Proposal: search before first vector collection upsert

The full k6 read/search path failed every search request on a fresh real `.env` deployment. Qdrant was healthy, but its collection did not exist until the first material upsert. Searching that empty state returned 503. Distinguish an absent collection from a failed existing collection without weakening retrieval failure handling.
