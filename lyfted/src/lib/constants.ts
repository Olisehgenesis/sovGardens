// Lyfted Platform Constants with Full Celo Token Support
export const LYFTED_CONTRACTS = {
  MAINNET: {
    FACTORY: '0x28C5796FBfd4DaFfd294b9dCbb4f5707713cA7eD',
    STAKING: '0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4',
    TREASURY: '0x53eaf4cd171842d8144e45211308e5d90b4b0088'
  },
  TESTNET: {
    FACTORY: '0x28C5796FBfd4DaFfd294b9dCbb4f5707713cA7eD',
    STAKING: '0x2880B11bcEBF4DB7Bd5A4eE6aA07d3d04377C9A8',
    TREASURY: '0x53eaf4cd171842d8144e45211308e5d90b4b0088'
  }
} as const;

// Legacy export for compatibility  
export const SOV_CONTRACTS = {
  FACTORY: '0x28C5796FBfd4DaFfd294b9dCbb4f5707713cA7eD',
  STAKING: '0x2880B11bcEBF4DB7Bd5A4eE6aA07d3d04377C9A8',
  TREASURY: '0x53eaf4cd171842d8144e45211308e5d90b4b0088'
};

// Celo Token Contracts - Comprehensive List
export const CELO_TOKENS = {
  MAINNET: {
    CELO: {
      name: 'Celo',
      symbol: 'CELO',
      address: '0x471EcE3750Da237f93B8E339c536989b8978a438',
      decimals: 18,
      category: 'native'
    },
    cUSD: {
      name: 'Celo Dollar',
      symbol: 'cUSD', 
      address: '0x765de816845861e75a25fca122bb6898b8b1282a',
      decimals: 18,
      category: 'stable'
    },
    cEUR: {
      name: 'Celo Euro',
      symbol: 'cEUR',
      address: '0xd8763cba276a3738e6de85b4b3bf5fded6d6ca73',
      decimals: 18,
      category: 'stable'
    },
    cREAL: {
      name: 'Celo Brazilian Real',
      symbol: 'cREAL',
      address: '0xe8537a3d056DA446677B9E9d6c5dB704EaAb4787',
      decimals: 18,
      category: 'stable'
    },
    eXOF: {
      name: 'ECO CFA',
      symbol: 'eXOF',
      address: '0x73F93dcc49cB8A239e2032663e9475dd5ef29A08',
      decimals: 18,
      category: 'stable'
    },
    cKES: {
      name: 'Celo Kenyan Shilling',
      symbol: 'cKES',
      address: '0x456a3D042C0DbD3db53D5489e98dFb038553B0d0',
      decimals: 18,
      category: 'stable'
    },
    PUSO: {
      name: 'PUSO',
      symbol: 'PUSO',
      address: '0x105d4A9306D2E55a71d2Eb95B81553AE1dC20d7B',
      decimals: 18,
      category: 'stable'
    },
    cCOP: {
      name: 'Celo Colombian Peso',
      symbol: 'cCOP',
      address: '0x8A567e2aE79CA692Bd748aB832081C45de4041eA',
      decimals: 18,
      category: 'stable'
    },
    cGHS: {
      name: 'Celo Ghanaian Cedi',
      symbol: 'cGHS',
      address: '0xfAeA5F3404bbA20D3cc2f8C4B0A888F55a3c7313',
      decimals: 18,
      category: 'stable'
    },
    USDT: {
      name: 'Tether USD',
      symbol: 'USDT',
      address: '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e',
      decimals: 6,
      category: 'stable'
    },
    USDC: {
      name: 'USD Coin',
      symbol: 'USDC',
      address: '0xcebA9300f2b948710d2653dD7B07f33A8B32118C',
      decimals: 6,
      category: 'stable'
    },
    USDGLO: {
      name: 'USD Global',
      symbol: 'USDGLO',
      address: '0x4F604735c1cF31399C6E711D5962b2B3E0225AD3',
      decimals: 18,
      category: 'stable'
    },
    WETH: {
      name: 'Wrapped Ether',
      symbol: 'WETH',
      address: '0xD221812de1BD094f35587EE8E174B07B6167D9Af',
      decimals: 18,
      category: 'crypto'
    }
  },
  TESTNET: {
    CELO: {
      name: 'Celo',
      symbol: 'CELO',
      address: '0x471EcE3750Da237f93B8E339c536989b8978a438',
      decimals: 18,
      category: 'native'
    },
    PUSO: {
      name: 'PUSO',
      symbol: 'PUSO',
      address: '0x0352976d940a2C3FBa0C3623198947Ee1d17869E',
      decimals: 18,
      category: 'stable'
    },
    cZAR: {
      name: 'Celo South African Rand',
      symbol: 'cZAR',
      address: '0x10CCfB235b0E1Ed394bACE4560C3ed016697687e',
      decimals: 18,
      category: 'stable'
    },
    cREAL: {
      name: 'Celo Brazilian Real',
      symbol: 'cREAL',
      address: '0x13d68A1Bf4a8cB7d9feF54EF70401871b666269c',
      decimals: 18,
      category: 'stable'
    },
    cREAL2: {
      name: 'Celo Brazilian Real',
      symbol: 'cREAL',
      address: '0x2294298942fdc79417DE9E0D740A4957E0e7783a',
      decimals: 18,
      category: 'stable'
    },
    cCHF: {
      name: 'Celo Swiss Franc',
      symbol: 'cCHF',
      address: '0x284E9b7B623eAE866914b7FA0eB720C2Bb3C2980',
      decimals: 18,
      category: 'stable'
    },
    WETH: {
      name: 'Wrapped Ether',
      symbol: 'WETH',
      address: '0x2cE73DC897A3E10b3FF3F86470847c36ddB735cf',
      decimals: 18,
      category: 'crypto'
    },
    cNGN: {
      name: 'Celo Nigerian Naira',
      symbol: 'cNGN',
      address: '0x3d5ae86F34E2a82771496D140daFAEf3789dF888',
      decimals: 18,
      category: 'stable'
    },
    eXOF: {
      name: 'ECO CFA',
      symbol: 'eXOF',
      address: '0x5505b70207aE3B826c1A7607F19F3Bf73444A082',
      decimals: 18,
      category: 'stable'
    },
    cAUD: {
      name: 'Celo Australian Dollar',
      symbol: 'cAUD',
      address: '0x5873Faeb42F3563dcD77F0fbbdA818E6d6DA3139',
      decimals: 18,
      category: 'stable'
    },
    cCOP: {
      name: 'Celo Colombian Peso',
      symbol: 'cCOP',
      address: '0x5F8d55c3627d2dc0a2B4afa798f877242F382F67',
      decimals: 18,
      category: 'stable'
    },
    cGHS: {
      name: 'Celo Ghanaian Cedi',
      symbol: 'cGHS',
      address: '0x5e94B8C872bD47BC4255E60ECBF44D5E66e7401C',
      decimals: 18,
      category: 'stable'
    },
    cEUR: {
      name: 'Celo Euro',
      symbol: 'cEUR',
      address: '0x6B172e333e2978484261D7eCC3DE491E79764BbC',
      decimals: 18,
      category: 'stable'
    },
    cJPY: {
      name: 'Celo Japanese Yen',
      symbol: 'cJPY',
      address: '0x85Bee67D435A39f7467a8a9DE34a5B73D25Df426',
      decimals: 18,
      category: 'stable'
    },
    cGBP: {
      name: 'Celo British Pound',
      symbol: 'cGBP',
      address: '0x85F5181Abdbf0e1814Fc4358582Ae07b8eBA3aF3',
      decimals: 18,
      category: 'stable'
    },
    cEUR2: {
      name: 'Celo Euro',
      symbol: 'cEUR',
      address: '0xA99dC247d6b7B2E3ab48a1fEE101b83cD6aCd82a',
      decimals: 18,
      category: 'stable'
    },
    cKES: {
      name: 'Celo Kenyan Shilling',
      symbol: 'cKES',
      address: '0xC7e4635651E3e3Af82b61d3E23c159438daE3BbF',
      decimals: 18,
      category: 'stable'
    },
    cUSD: {
      name: 'Celo Dollar',
      symbol: 'cUSD',
      address: '0xEF4d55D6dE8e8d73232827Cd1e9b2F2dBb45bC80',
      decimals: 18,
      category: 'stable'
    },
    cCAD: {
      name: 'Celo Canadian Dollar',
      symbol: 'cCAD',
      address: '0xF151c9a13b78C84f93f50B8b3bC689fedc134F60',
      decimals: 18,
      category: 'stable'
    },
    cUSD2: {
      name: 'Celo Dollar',
      symbol: 'cUSD',
      address: '0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b',
      decimals: 18,
      category: 'stable'
    },
    USDC: {
      name: 'USD Coin',
      symbol: 'USDC',
      address: '0x01C5C0122039549AD1493B8220cABEdD739BC44E',
      decimals: 6,
      category: 'stable'
    },
    USDT: {
      name: 'Tether USD',
      symbol: 'USDT',
      address: '0xd077A400968890Eacc75cdc901F0356c943e4fDb',
      decimals: 6,
      category: 'stable'
    }
  }
} as const;

export interface TokenInfo {
  name: string;
  symbol: string;
  address: string;
  decimals: number;
  category: 'native' | 'stable' | 'crypto';
}

export const getAvailableTokens = (isMainnet: boolean = false): Record<string, TokenInfo> => {
  return isMainnet ? CELO_TOKENS.MAINNET : CELO_TOKENS.TESTNET;
};

export const getTokenByAddress = (address: string, isMainnet: boolean = false): TokenInfo | null => {
  const tokens = getAvailableTokens(isMainnet);
  return Object.values(tokens).find(token => 
    token.address.toLowerCase() === address.toLowerCase()
  ) || null;
};

// Enhanced token name parsing with intelligent fallbacks
export const getTokenDisplayInfo = (address: string, isMainnet: boolean = false): {symbol: string, name: string, category: string} => {
  const tokenInfo = getTokenByAddress(address, isMainnet);
  
  if (tokenInfo) {
    return {
      symbol: tokenInfo.symbol,
      name: tokenInfo.name,
      category: tokenInfo.category
    };
  }
  
  // Intelligent fallback based on common patterns
  const addressLower = address.toLowerCase();
  
  // Check for common token patterns
  if (addressLower.includes('usd') || addressLower.includes('dollar')) {
    return { symbol: 'USD', name: 'USD Token', category: 'stable' };
  }
  if (addressLower.includes('eur') || addressLower.includes('euro')) {
    return { symbol: 'EUR', name: 'Euro Token', category: 'stable' };
  }
  if (addressLower.includes('btc') || addressLower.includes('bitcoin')) {
    return { symbol: 'BTC', name: 'Bitcoin Token', category: 'crypto' };
  }
  if (addressLower.includes('eth') || addressLower.includes('ethereum')) {
    return { symbol: 'ETH', name: 'Ethereum Token', category: 'crypto' };
  }
  if (addressLower.includes('celo')) {
    return { symbol: 'CELO', name: 'Celo Token', category: 'native' };
  }
  
  // Default fallback with shortened address
  return { 
    symbol: `Token (${address.slice(0, 6)}...)`, 
    name: `Token ${address.slice(0, 8)}`, 
    category: 'unknown' 
  };
};

export const getTokensByCategory = (category: string, isMainnet: boolean = false): Record<string, TokenInfo> => {
  const tokens = getAvailableTokens(isMainnet);
  return Object.fromEntries(
    Object.entries(tokens).filter(([_, token]) => token.category === category)
  );
};

export const TOKEN_CATEGORIES = {
  native: 'Native',
  stable: 'Stablecoins',
  crypto: 'Crypto Assets'
} as const;

export const BONDING_CURVE_PRESETS = {
  CONSERVATIVE: {
    startPrice: '0.0001',
    slope: '0.000005',
    name: 'Conservative Growth'
  },
  MODERATE: {
    startPrice: '0.0005', 
    slope: '0.00001',
    name: 'Moderate Growth'
  },
  AGGRESSIVE: {
    startPrice: '0.001',
    slope: '0.00005', 
    name: 'Aggressive Growth'
  }
} as const;

export const FEE_PRESETS = {
  STANDARD: {
    treasuryPct: 2,
    creatorPct: 3,
    stakingRewardsPct: 0
  },
  CREATOR_FOCUS: {
    treasuryPct: 1,
    creatorPct: 5,
    stakingRewardsPct: 0
  },
  COMMUNITY: {
    treasuryPct: 2,
    creatorPct: 2,
    stakingRewardsPct: 2
  }
} as const;

export const LOCK_PERIODS = {
  MINIMUM: 24 * 3600, // 24 hours
  STANDARD: 30 * 24 * 3600, // 30 days
  EXTENDED: 90 * 24 * 3600, // 90 days
  MAXIMUM: 365 * 24 * 3600 // 1 year
} as const;

export const USER_ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin'
} as const;
