# Sov Token Launcher - Setup Guide

## Overview
This project contains the Sov Token Launcher smart contracts with bonding curve functionality and staking mechanisms deployed on Celo network.

## Contract Addresses

### Celo Testnet (Alfajores)
- **SovStaking**: `0x2880B11bcEBF4DB7Bd5A4eE6aA07d3d04377C9A8`
- **SovTokenFactory**: `TBD` (to be deployed)
- **Celo Token**: `0x471ece3750da237f93b8e339c536989b8978a438`

### Celo Mainnet
- **SovStaking**: `0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4`
- **SovTokenFactory**: `0x29f79ACcce642827208e9a1d4ea8d98F6D18cB37`
- **Celo Token**: `0x471ece3750da237f93b8e339c536989b8978a438`

## Setup Instructions

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Environment Configuration
Create a `.env` file in the root directory with the following variables:
```env
# Private key for deployment (without 0x prefix)
PRIVATE_KEY=your_private_key_here

# Celo API key for contract verification
CELO_API_KEY=your_celo_api_key_here

# Gas reporting (optional)
REPORT_GAS=true
```

### 3. Available Scripts

#### Compilation
```bash
pnpm run compile
```

#### Testing
```bash
pnpm run test
```

#### Deployment
```bash
# Deploy to Celo Testnet
pnpm run deploy:testnet

# Deploy to Celo Mainnet
pnpm run deploy:mainnet
```

#### Contract Verification
```bash
# Verify contracts on Celo Testnet
pnpm run verify:testnet

# Verify contracts on Celo Mainnet
pnpm run verify:mainnet
```

#### Development
```bash
# Start local Hardhat node
pnpm run node

# Clean build artifacts
pnpm run clean
```

## Network Configuration

The project is configured to work with:
- **Celo Testnet (Alfajores)**: Chain ID 44787
- **Celo Mainnet**: Chain ID 42220

## Contract Architecture

### SovStaking
- Manages staking functionality for Sov tokens
- Constructor takes: `sovTreasury` address

### SovTokenFactory
- Factory contract for creating new Sov tokens with bonding curves
- Constructor takes: `sovTreasury`, `stakingContract`, `baseToken` addresses

### SovBondingCurveToken
- Individual token contracts with bonding curve pricing
- Created through the factory contract

## Verification Process

The verification script automatically:
1. Verifies SovStaking contract with treasury address
2. Verifies SovTokenFactory contract with all constructor arguments
3. Handles missing factory addresses gracefully

## Security Notes

- Always verify contracts after deployment
- Use proper private key management
- Test thoroughly on testnet before mainnet deployment
- Review constructor arguments before verification

## Troubleshooting

### Common Issues
1. **Permission errors**: Use `pnpm` instead of `npm` for global installations
2. **Network connection**: Ensure RPC URLs are accessible
3. **Gas estimation**: Adjust gas prices in hardhat.config.js if needed
4. **Verification failures**: Check constructor arguments match deployment

### Getting Help
- Check contract addresses in `contracts.json`
- Review deployment logs for constructor arguments
- Verify network configuration in `hardhat.config.js`


