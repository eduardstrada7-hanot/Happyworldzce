OpenZeppelin Compact Contracts 0.4.1 (MIT), vendored from
`@openzeppelin/compact-contracts`.

Local change for Compact compiler 0.37: nested
`_operatorApprovals.lookup(canonOwner)` calls now use
`disclose(canonOwner)`. The account id is already a public hash of the
caller's secret; 0.4.1 omitted `disclose` on those lookup keys, and 0.37
rejects that.

Do not edit these files except to refresh the vendor copy and re-apply
that disclose patch.
