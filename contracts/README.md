# ZeroForm AI — Web3 Contracts

Two minimal, privacy-safe Solidity contracts that complement ZeroForm AI's Postgres backend. **No student names, roll numbers, grades, or timetables are ever stored on-chain** — only SHA-256 digests (`bytes32`).

| Contract | Purpose |
|---|---|
| `ZeroFormRegistry.sol` | Anchors canonical SHA-256 hashes of published campus plans (`exam`, `cbcs`, `teams`, `tch`). Anyone can verify a plan has not been altered via `/verify.html?hash=0x...`. |
| `ZeroFormSBT.sol` | Non-transferable Soulbound Badges for ≥75% attendance proofs and campus achievements. |

## Quick deploy (2 minutes via Remix IDE)
1. Open https://remix.ethereum.org and paste `ZeroFormRegistry.sol` (or `ZeroFormSBT.sol`).
2. Compile with Solidity `0.8.20+`.
3. Select **Injected Provider - MetaMask** on **Base Sepolia** (Chain ID `84532`) or **Polygon Amoy** (`80002`).
4. Click **Deploy** and copy the contract address.
5. In ZeroForm AI Admin Portal → **Version history**, click **Anchor** to store the on-chain tx receipt alongside the publication.

## Testnet faucets
- Base Sepolia: https://www.alchemy.com/faucets/base-sepolia
- Polygon Amoy: https://faucet.polygon.technology/

## Production note on SIWE
Wallet linking (`/api/web3/nonce` + `/api/web3/link`) challenges the browser with a random nonce and records the wallet + signature format. For full cryptographic EIP-191 `ecrecover` sign-in without a password, add `ethers` or `viem` on the server and verify the recovered address matches the challenged nonce.
