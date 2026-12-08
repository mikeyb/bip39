import { HDKey } from "@scure/bip32";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip32-vectors.json");

const suites = [
  {
    id: 1,
    seed_hex: "000102030405060708090a0b0c0d0e0f",
    paths: [
      "m",
      "m/0'",
      "m/0'/1",
      "m/0'/1/2'",
      "m/0'/1/2'/2",
      "m/0'/1/2'/2/1000000000",
    ],
  },
  {
    id: 2,
    seed_hex:
      "fffcf9f6f3f0edeae7e2e8ecd9cc4ec7534d156d6c9fdb2a9421681d591ddf3568f0bd890a937b07aa9374fe3a8bd339",
    paths: [
      "m",
      "m/0",
      "m/0/2147483647'",
      "m/0/2147483647'/1",
      "m/0/2147483647'/1/2147483646'",
      "m/0/2147483647'/1/2147483646'/2",
    ],
  },
  {
    id: 3,
    seed_hex:
      "4b3819ddb581046dda29d2029488a0a67f260fb599feadff577f71991d9a308ef26b6db1267a5f138aae42f5966806366293645e29316c42fdd762775a1529495",
    paths: [
      "m",
      "m/0'",
      "m/0'/2147483647'",
      "m/0'/2147483647'/1'",
      "m/0'/2147483647'/1'/2147483646'",
      "m/0'/2147483647'/1'/2147483646'/2'",
    ],
  },
  {
    id: 4,
    seed_hex:
      "18e14a7b6a307f426a94d8118fe58a6d81337b13af49dcc92d1ded9368f6b576f9166738e23adbc06584fdecf9d4869d",
    paths: ["m/0/2147483647'/1/2147483646'/2/1000000000"],
  },
  {
    id: 5,
    seed_hex:
      "211bf457fde23de82d9564efeb5b7c71ce6cb0665eec6cf9837b71f928ea9dde27695e9171d16df8940496fa3ddf9987",
    paths: ["m/2147483646'/2002/1000000000"],
  },
];

const json = suites.map((suite) => ({
  id: suite.id,
  seed_hex: suite.seed_hex,
  steps: suite.paths.map((p) => {
    const node = HDKey.fromMasterSeed(Buffer.from(suite.seed_hex, "hex")).derive(p);
    return { path: p, xprv: node.privateExtendedKey };
  }),
}));

fs.writeFileSync(out, `${JSON.stringify(json, null, 2)}\n`);
console.log(`Wrote ${out}`);