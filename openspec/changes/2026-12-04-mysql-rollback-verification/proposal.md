# Proposal: prove MySQL document and index rollback

The SQL persistence path updates a document and its indexes in one transaction, but the existing integration test does not verify a failure after partial writes. Add a real MySQL failure injection check against an isolated test database.
