# Contract Verification Guide

This guide explains how to verify your Sov Token Launcher contracts on Celo mainnet using the new Etherscan API V2.

## 🔧 Setup

### 1. API Key Configuration
Your Etherscan API key is already configured in `hardhat.config.js`:
- **API Key**: `N6E9QDVAU69TSTXJMC1HNYIDQN4BRTM66Z`
- **API Version**: V2 (Etherscan unified API)
- **Base URL**: `https://api.etherscan.io/v2/api`
- **Chain ID**: 42220 (Celo Mainnet)

### 2. Contract Addresses
The following contracts are configured for verification:

**Celo Mainnet:**
- SovStaking: `0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4`
- SovTokenFactory: `0x29f79ACcce642827208e9a1d4ea8d98F6D18cB37`

## 🚀 Verification Methods

### Method 1: Interactive Script (Recommended)
```bash
node scripts/verify-interactive.js
```
This script provides a user-friendly interface to select verification options.

### Method 2: Direct Command
```bash
# Verify on Celo Mainnet
npx hardhat run scripts/verify-contracts-v2.js --network celoMainnet

# Verify on Celo Testnet  
npx hardhat run scripts/verify-contracts-v2.js --network celoTestnet
```

### Method 3: Individual Contract Verification
```bash
# Verify SovStaking only
npx hardhat verify --network celoMainnet 0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4 0x53eaf4cd171842d8144e45211308e5d90b4b0088

# Verify SovTokenFactory only
npx hardhat verify --network celoMainnet 0x29f79ACcce642827208e9a1d4ea8d98F6D18cB37 0x53eaf4cd171842d8144e45211308e5d90b4b0088 0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4 0x471ece3750da237f93b8e339c536989b8978a438
```

## 📋 Constructor Arguments

### SovStaking
- `sovTreasury`: `0x53eaf4cd171842d8144e45211308e5d90b4b0088`

### SovTokenFactory  
- `sovTreasury`: `0x53eaf4cd171842d8144e45211308e5d90b4b0088`
- `stakingContract`: `0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4`
- `baseToken`: `0x471ece3750da237f93b8e339c536989b8978a438` (CELO)

## 🔍 Troubleshooting

### Common Issues

1. **"Already Verified" Error**
   - This is not an error - the contract is already verified
   - You can view it on [Celoscan](https://celoscan.io)

2. **"Invalid API Key" Error**
   - Check that your API key has the correct permissions
   - Ensure the key is valid for Etherscan API V2

3. **"Deprecated V1 endpoint" Error**
   - This means the old API is still being used
   - Make sure `hardhat.config.js` uses `https://api.etherscan.io/v2/api`

4. **Network Issues**
   - Ensure you have a stable internet connection
   - Check that Celo mainnet RPC is accessible

### Verification Status Check
After running verification, you can check the status on:
- [Celoscan - SovStaking](https://celoscan.io/address/0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4)
- [Celoscan - SovTokenFactory](https://celoscan.io/address/0x29f79ACcce642827208e9a1d4ea8d98F6D18cB37)

## 📚 API V2 Migration Notes

This verification setup uses the new Etherscan API V2 which:
- ✅ Supports 60+ networks with a single API key
- ✅ Uses unified endpoint: `https://api.etherscan.io/v2/api`
- ✅ Requires `chainid` parameter (42220 for Celo)
- ✅ Replaces old chain-specific APIs

The migration from V1 to V2 ensures future compatibility and better performance.
