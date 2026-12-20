// ZeroForm AI Web3 & Cryptographic Proof helpers (zero external dependencies; Node built-in crypto).
// Only SHA-256 fingerprints are anchored on-chain — zero student names, rolls, or PII ever leave Postgres.
const crypto = require('crypto');

function canonicalize(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalize).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalize(value[k])).join(',') + '}';
}

function sha256(input) {
  const str = typeof input === 'string' ? input : canonicalize(input);
  return '0x' + crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

function planHash(mod, version, data) {
  return sha256({ app: 'zeroform-ai', module: mod, version: Number(version), data });
}

function badgeProofHash(username, badgeKey, title) {
  return sha256({ app: 'zeroform-ai', type: 'sbt-badge', holder: username, badgeKey, title });
}

function voteReceiptHash(eventId, voter, nonce) {
  return sha256({ app: 'zeroform-ai', type: 'event-vote', eventId: Number(eventId), voter, nonce });
}

function makeNonce() {
  return crypto.randomBytes(16).toString('hex');
}

function isEthAddress(addr) {
  return typeof addr === 'string' && /^0x[0-9a-fA-F]{40}$/.test(addr.trim());
}

function isEthSignature(sig) {
  return typeof sig === 'string' && /^0x[0-9a-fA-F]{130}$/.test(sig.trim());
}

function isTxHash(tx) {
  return typeof tx === 'string' && /^0x[0-9a-fA-F]{64}$/.test(tx.trim());
}

function explorerUrl(chain, txHash) {
  if (!isTxHash(txHash)) return null;
  const c = String(chain || '').toLowerCase();
  if (c.includes('polygon') || c.includes('amoy')) return `https://amoy.polygonscan.com/tx/${txHash}`;
  if (c.includes('sepolia') && !c.includes('base')) return `https://sepolia.etherscan.io/tx/${txHash}`;
  return `https://sepolia.basescan.org/tx/${txHash}`;
}

module.exports = {
  canonicalize,
  sha256,
  planHash,
  badgeProofHash,
  voteReceiptHash,
  makeNonce,
  isEthAddress,
  isEthSignature,
  isTxHash,
  explorerUrl
};
