# Design: empty vector collection search

If Qdrant returns 404 for a scoped vector search, check the collection endpoint. Only a second 404 means the collection is not yet initialized, in which case return zero vector hits and allow keyword results to proceed. If the collection exists or the check errors, retain the retrieval failure. Add a focused Qdrant regression and repeat k6 with the real deployment.
