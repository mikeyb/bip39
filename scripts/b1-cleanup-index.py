#!/usr/bin/env python3
"""Remove dead coin code paths from src/js/index.js after B1 network slim."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
path = ROOT / "src/js/index.js"
text = path.read_text(encoding="utf-8")

# Remove GRS root key branch
text = text.replace(
    """        bip32RootKey = libs.bitcoin.HDNode.fromSeedHex(seed, network);
        if(isGRS())
            bip32RootKey = libs.groestlcoinjs.HDNode.fromSeedHex(seed, network);
        return true;""",
    """        bip32RootKey = libs.bitcoin.HDNode.fromSeedHex(seed, network);
        return true;""",
)

text = text.replace(
    """    function calcBip32RootKeyFromBase58(rootKeyBase58) {
        if(isGRS()) {
            calcBip32RootKeyFromBase58GRS(rootKeyBase58);
            return;
        }
        // try parsing""",
    """    function calcBip32RootKeyFromBase58(rootKeyBase58) {
        // try parsing""",
)

# Drop GRS helper functions
for fn in ("calcBip32RootKeyFromBase58GRS", "validateRootKeyGRS"):
    m = re.search(rf"\n    function {fn}\([^)]*\) \{{", text)
    if not m:
        continue
    start = m.start()
    depth = 0
    i = m.end() - 1
    while i < len(text):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                end = i + 1
                break
        i += 1
    text = text[:start] + text[end:]

text = text.replace(
    """    function validateRootKey(rootKeyBase58) {
        if(isGRS())
            return validateRootKeyGRS(rootKeyBase58);

        // try various""",
    """    function validateRootKey(rootKeyBase58) {
        // try various""",
)

# Remove isGRS / isELA and ELA block in calcForDerivationPath
text = text.replace(
    """        if (isELA() && !bip44TabSelected()) {
            showSegwitAvailable();
            showValidationError("Elastos derivation uses the BIP44 tab path (m/44'/coin'/account'/change/index).");
            return;
        }
        // Don't show segwit""",
    """        if (isCustomSlip44() && !validateCustomSlip44CoinId()) {
            hidePending();
            return;
        }
        // Don't show segwit""",
)

text = re.sub(
    r"\n    function isGRS\(\) \{[\s\S]*?\n    \}\n",
    "\n",
    text,
    count=1,
)
text = re.sub(
    r"\n    function isELA\(\) \{[\s\S]*?\n    \}\n",
    "\n",
    text,
    count=1,
)

text = text.replace(
    """        if (isELA()) {
            displayBip44InfoForELA();
        }
""",
    "",
)
text = text.replace(
    """        if (isELA()) {
            displayBip32InfoForELA();
        }
""",
    "",
)

# Remove trailing RSK + ELA sections
text = re.sub(
    r"\n    // RSK - RSK functions - begin[\s\S]*?// ELA - Elastos functions - end\n",
    "\n",
    text,
    count=1,
)

# Simplify networkIsEthereum / remove networkIsRsk
text = re.sub(
    r"    function networkIsEthereum\(\) \{[\s\S]*?\n    \}\n",
    """    function networkIsEthereum() {
        return networks[DOM.network.val()].name == "ETH (EVM Networks)";
    }
""",
    text,
    count=1,
)
text = re.sub(r"\n    function networkIsRsk\(\) \{[\s\S]*?\n    \}\n", "\n", text, count=1)

text = re.sub(
    r"    function coinUsesNonBitcoinAddressEncoding\(\) \{[\s\S]*?\n    \}\n",
    """    function coinUsesNonBitcoinAddressEncoding() {
        if (isCustomSlip44()) {
            return true;
        }
        if (networkIsEthereum()) {
            return true;
        }
        var name = networks[DOM.network.val()].name;
        return name == "TRX - Tron"
            || name == "XLM - Stellar"
            || name == "XRP - Ripple"
            || name == "BCH - Bitcoin Cash"
            || name == "ATOM - Cosmos Hub";
    }
""",
    text,
    count=1,
)

path.write_text(text, encoding="utf-8")
print("index.js cleanup pass 1 done")