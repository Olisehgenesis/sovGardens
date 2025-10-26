require("@nomicfoundation/hardhat-toolbox");
require("@nomicfoundation/hardhat-verify");
require("hardhat-gas-reporter");
require("solidity-coverage");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },
  networks: {
    hardhat: {
      chainId: 1337,
    },
    celoTestnet: {
      url: "https://alfajores-forno.celo-testnet.org",
      chainId: 44787,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    celoMainnet: {
      url: "https://forno.celo.org",
      chainId: 42220,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    celo: {
      url: "https://forno.celo.org",
      chainId: 42220,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY || "N6E9QDVAU69TSTXJMC1HNYIDQN4BRTM66Z",
    customChains: [
      {
        network: "celoTestnet",
        chainId: 44787,
        urls: {
          apiURL: "https://api.celoscan.io/v2/api",
          browserURL: "https://alfajores.celoscan.io",
        },
      },
      {
        network: "celoMainnet",
        chainId: 42220,
        urls: {
          apiURL: "https://api.celoscan.io/v2/api",
          browserURL: "https://celoscan.io",
        },
      },
    ],
  },
  sourcify: {
    enabled: true,
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
  },
  // Contract addresses for deployed contracts
  contractAddresses: {
    testnet: {
      staking: "0x2880B11bcEBF4DB7Bd5A4eE6aA07d3d04377C9A8",
      factory: "", // Add factory testnet address when available
      celo: "0x471ece3750da237f93b8e339c536989b8978a438",
    },
    mainnet: {
      staking: "0x6aF1Eb2d6C185a2a77c3d6877Dc9A4663CDfEeE4",
      factory: "0x93b6e0D3fdd69B4b254C282f3DA1137d3de45cA4",
      celo: "0x471ece3750da237f93b8e339c536989b8978a438",
      treasury: "0x53eaf4cd171842d8144e45211308e5d90b4b0088",
    },
  },
};

