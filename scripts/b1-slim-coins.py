#!/usr/bin/env python3
"""Phase B1: slim networks list and bitcoinjs extension files."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

KEEP_NAMES = {
    "ATOM - Cosmos Hub",
    "BCH - Bitcoin Cash",
    "BTC - Bitcoin",
    "BTC - Bitcoin RegTest",
    "BTC - Bitcoin Testnet",
    "DOGE - Dogecoin",
    "ETH - Ethereum",  # renamed to ETH (EVM Networks) after extract
    "LTC - Litecoin",
    "TRX - Tron",
    "XLM - Stellar",
    "XRP - Ripple",
}

CUSTOM_SLIP44_ENTRY = """
        {
            name: "Custom (SLIP-44 Coin Type)",
            segwitAvailable: false,
            onSelect: function() {
                network = libs.bitcoin.networks.bitcoin;
                DOM.customCoinIdContainer.removeClass("hidden");
                DOM.customSlip44Banner.removeClass("hidden");
                updateCustomSlip44Coin();
            },
        },
"""

EXTENSION_KEEP = {"dogecoin", "litecoinXprv", "litecointestnet", "regtest"}

SEGWIT_KEEP = {"bitcoin", "testnet", "regtest", "litecoin", "litecointestnet"}


def extract_network_objects(js: str) -> list[str]:
    start = js.index("var networks = [")
    depth = 0
    i = start + len("var networks = ")
    assert js[i] == "["
    array_start = i
    depth = 1
    i += 1
    while i < len(js) and depth:
        c = js[i]
        if c == "[":
            depth += 1
        elif c == "]":
            depth -= 1
        i += 1
    array_body = js[array_start:i]
    inner = array_body[1:-1]
    objects: list[str] = []
    depth = 0
    obj_start = None
    for pos, c in enumerate(inner):
        if c == "{":
            if depth == 0:
                obj_start = pos
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0 and obj_start is not None:
                objects.append(inner[obj_start : pos + 1])
                obj_start = None
    return objects


def slim_index_js() -> None:
    path = ROOT / "src/js/index.js"
    text = path.read_text(encoding="utf-8")
    objects = extract_network_objects(text)
    kept: list[str] = []
    for obj in objects:
        m = re.search(r'name:\s*"([^"]+)"', obj)
        if m and m.group(1) in KEEP_NAMES:
            block = obj
            if m.group(1) == "ETH - Ethereum":
                block = block.replace(
                    'name: "ETH - Ethereum"',
                    'name: "ETH (EVM Networks)"',
                )
            kept.append(block)
    if len(kept) != 11:
        found = [
            re.search(r'name:\s*"([^"]+)"', o).group(1)
            for o in objects
            if re.search(r'name:\s*"([^"]+)"', o)
            and re.search(r'name:\s*"([^"]+)"', o).group(1) in KEEP_NAMES
        ]
        raise SystemExit(f"expected 11 networks, got {len(kept)}: {found}")
    new_array = "var networks = [\n" + ",\n".join(kept)
    new_array += ",\n" + CUSTOM_SLIP44_ENTRY.strip() + "\n    ]\n"
    text = re.sub(
        r"var networks = \[[\s\S]*?\n    \]\n",
        new_array,
        text,
        count=1,
    )
    path.write_text(text, encoding="utf-8")


def slim_network_assignments(content: str, keep: set[str]) -> str:
    pattern = re.compile(
        r"(libs\.bitcoin\.networks\.(\w+)\s*=\s*\{)",
        re.MULTILINE,
    )
    matches = list(pattern.finditer(content))
    if not matches:
        return content
    parts: list[str] = []
    last = 0
    for idx, m in enumerate(matches):
        name = m.group(2)
        start = m.start()
        if start > last:
            parts.append(content[last:start])
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(content)
        block = content[m.start() : end].rstrip()
        if name in keep:
            if not block.endswith("\n"):
                block += "\n"
            parts.append(block + "\n")
        last = end
    return "".join(parts).strip() + "\n"


def slim_extensions() -> None:
    path = ROOT / "src/js/bitcoinjs-extensions.js"
    content = path.read_text(encoding="utf-8")
    path.write_text(slim_network_assignments(content, EXTENSION_KEEP), encoding="utf-8")


def slim_segwit() -> None:
    path = ROOT / "src/js/segwit-parameters.js"
    content = path.read_text(encoding="utf-8")
    # assignments like libs.bitcoin.networks.foo.p2wpkh =
    pattern = re.compile(
        r"libs\.bitcoin\.networks\.(\w+)\.(p2wpkh|p2wpkhInP2sh|p2wsh|p2wshInP2sh)\s*=",
    )
    lines = content.splitlines(keepends=True)
    out: list[str] = []
    i = 0
    header = "(function() {\n\n"
    if content.startswith(header):
        out.append(header)
        i = 2
    while i < len(lines):
        line = lines[i]
        m = pattern.match(line.lstrip())
        if m and m.group(1) not in SEGWIT_KEEP:
            # skip until closing };
            depth = 0
            while i < len(lines):
                for ch in lines[i]:
                    if ch == "{":
                        depth += 1
                    elif ch == "}":
                        depth -= 1
                i += 1
                if depth <= 0 and "};" in lines[i - 1]:
                    break
            continue
        out.append(line)
        i += 1
    body = "".join(out)
    if not body.rstrip().endswith("})();"):
        body = body.rstrip()
        if not body.endswith("\n"):
            body += "\n"
        body += "\n})();\n"
    path.write_text(body, encoding="utf-8")


def main() -> None:
    slim_index_js()
    slim_extensions()
    slim_segwit()
    print("slim complete")


if __name__ == "__main__":
    main()