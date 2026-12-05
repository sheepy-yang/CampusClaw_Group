# Proposal: fail quality checks on unformatted Go

The existing CI runs Go tests and vet but does not reject unformatted Go. Add a formatting gate to the existing Make and CI quality path.
