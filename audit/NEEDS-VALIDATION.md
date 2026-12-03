# Findings Requiring Additional Validation

**Run ID:** `run-1`  
**Target:** `mikeyb/bip39` (`master` @ `f9de333556be55c44da58aeea4980a0dd10c9c5e`)  
**Run Status:** `complete`  
**Unresolved `needs_validation` Records:** `0`

All 17 candidates identified across Wave 1 and Wave 2 hunting were independently verified against repository source and sandboxed local execution harnesses in Phase 3 and independently re-verified in Phase 5 (with 4 records receiving Phase 5 improvements that passed fresh Phase 5b verification). Zero records remain in `needs_validation`, and zero candidates were left unvalidated in `coverage-ledger.json`.

## Execution Boundary & Coverage Scope Notes

- **Sandboxed local execution:** All local verification harnesses (Node v22.23.5 over `src/js/*`, `python3 compile.py` standalone compilation, and headless Chrome against local `file://` copies) ran offline (`unshare --net`) with an empty environment and dummy fixtures only.
- **Remote/external checks intentionally excluded:**
  - `dev_env_setup.sh` external `curl`/`wget` installers were verified statically and via shell-pipeline substitution fixtures without fetching external URLs or running `sudo`.
  - Full `tests/spec/tests.js` Selenium + Firefox Nightly execution could not run inside the offline sandbox because `tests/node_modules/` and Firefox Nightly are absent; individual vector equivalence checks and UI flows covered in confirmed findings were executed directly in Node and headless Chrome harnesses instead.
- **Rejected candidates:** `0` records in `audit/findings.json` (no refuted leads required retention).
