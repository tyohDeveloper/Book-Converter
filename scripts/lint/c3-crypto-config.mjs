// Reference C-3 cryptography configuration for the TypeScript binding, scoped to PURE and DATA paths.
// Only hashes with an accumulator (and HMAC) are pure (coding core, Terms: I/O). Everything else in
// node:crypto, and the common cipher and signing packages, is I/O and is reached through a port.
const message =
  "C-3: only hashing is pure; reach randomness, keys, ciphers and signing through a port";

export const c3CryptoAllowed = [
  "createHash",
  "createHmac",
  "hash",
  "getHashes",
  "timingSafeEqual",
];
export const c3CryptoPackages = [
  "@noble/ciphers",
  "@noble/curves",
  "@noble/post-quantum",
  "tweetnacl",
  "libsodium-wrappers",
  "node-forge",
  "jose",
];

// For @typescript-eslint/no-restricted-imports.
export const c3CryptoRestrictedImports = {
  paths: ["node:crypto", "crypto"].map((name) => ({
    name,
    allowImportNames: c3CryptoAllowed,
    message,
    allowTypeImports: true,
  })),
  patterns: [
    {
      group: c3CryptoPackages.flatMap((name) => [name, `${name}/*`]),
      message,
      allowTypeImports: true,
    },
  ],
};

export const c3CryptoRules = {
  "@typescript-eslint/no-restricted-imports": [
    "error",
    c3CryptoRestrictedImports,
  ],
};
