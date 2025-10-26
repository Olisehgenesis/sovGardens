// Lyfted Token Launch Platform - Contract Addresses
export const CONTRACTS = {
  // Celo Mainnet
  MAINNET: {
    FACTORY: '0x28C5796FBfd4DaFfd294b9dCbb4f5707713cA7eD',
    STAKING: '0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4',
    TREASURY: '0x53eaf4cd171842d8144e45211308e5d90b4b0088',
    CELO: '0x471EcE3750Da237f93B8E339c536989b8978a438'
  },
  // Celo Sepolia Testnet
  TESTNET: {
    FACTORY: '0x28C5796FBfd4DaFfd294b9dCbb4f5707713cA7eD',
    STAKING: '0x2880B11bcEBF4DB7Bd5A4eE6aA07d3d04377C9A8',
    TREASURY: '0x53eaf4cd171842d8144e45211308e5d90b4b0088',
    CELO: '0x471EcE3750Da237f93B8E339c536989b8978a438'
  }
} as const;

export type ContractAddresses = typeof CONTRACTS.TESTNET;

export const getContractAddresses = (isMainnet: boolean = false): typeof CONTRACTS.MAINNET | typeof CONTRACTS.TESTNET => {
  return isMainnet ? CONTRACTS.MAINNET : CONTRACTS.TESTNET;
};
