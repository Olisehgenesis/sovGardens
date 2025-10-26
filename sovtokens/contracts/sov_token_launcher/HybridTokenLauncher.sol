// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./StandardERC20Token.sol";

interface IUniswapV3Factory {
    function createPool(address tokenA, address tokenB, uint24 fee) external returns (address pool);
    function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool);
}

interface IUniswapV3Pool {
    function initialize(uint160 sqrtPriceX96) external;
    function token0() external view returns (address);
    function token1() external view returns (address);
    function slot0() external view returns (
        uint160 sqrtPriceX96,
        int24 tick,
        uint16 observationIndex,
        uint16 observationCardinality,
        uint16 observationCardinalityNext,
        uint8 feeProtocol,
        bool unlocked
    );
}

/**
 * @title Hybrid Token Launcher
 * @notice Launches ERC20 tokens with Uniswap V3 pools
 * @dev Price increases with supply like bonding curve, but trades on Uniswap
 */
contract HybridTokenLauncher is Ownable, ReentrancyGuard {
    struct LaunchParams {
        string name;
        string symbol;
        address quoteToken;        // CELO or USDC
        uint256 initialSupply;    // Total supply to mint
        uint256 startPrice;       // Starting price in quote token (18 decimals)
        uint256 priceSlope;      // How much price increases per token (18 decimals)
        uint256 maxSupply;       // Max tokens
        bool uncapped;
        uint8 treasuryPct;       // % of supply to treasury
        uint8 creatorPct;        // % of supply to creator
        uint24 poolFee;         // Uniswap fee tier
        uint256 lockPeriod;      // Liquidity lock period
        address creator;
    }
    
    struct TokenInfo {
        address token;
        address pool;
        address quoteToken;
        uint256 startPrice;
        uint256 priceSlope;
        uint256 totalSupply;
        uint256 maxSupply;
        uint256 currentPrice; // Calculated from bonding curve
        bool isActive;
    }
    
    address public sovTreasury;
    address public uniswapV3Factory;
    
    uint256 public launchCount;
    mapping(uint256 => address) public launches;
    mapping(address => bool) public isValidLaunch;
    mapping(address => uint256) public creatorLaunches;
    mapping(address => TokenInfo) public tokenInfo;
    
    event LaunchCreated(
        uint256 indexed launchId,
        address indexed token,
        address indexed pool,
        address creator,
        string name,
        string symbol
    );
    
    constructor(address _sovTreasury, address _uniswapV3Factory) {
        sovTreasury = _sovTreasury;
        uniswapV3Factory = _uniswapV3Factory;
    }
    
    /**
     * @notice Launch token with bonding curve pricing but Uniswap V3 trading
     */
    function createLaunch(LaunchParams calldata params) external nonReentrant returns (
        address tokenAddress,
        address poolAddress
    ) {
        require(params.creator != address(0), "Invalid creator");
        require(params.quoteToken != address(0), "Invalid quote token");
        require(params.treasuryPct + params.creatorPct <= 20, "Fees too high");
        require(params.lockPeriod >= 24 hours, "Lock period too short");
        
        // Deploy token
        StandardERC20Token token = new StandardERC20Token(
            params.name,
            params.symbol,
            params.maxSupply,
            params.uncapped,
            params.treasuryPct,
            params.creatorPct,
            params.creator,
            sovTreasury,
            params.lockPeriod
        );
        
        tokenAddress = address(token);
        
        // Calculate and mint initial supply
        uint256 treasuryAmount = (params.initialSupply * params.treasuryPct) / 100;
        uint256 creatorAmount = (params.initialSupply * params.creatorPct) / 100;
        uint256 liquidityAmount = params.initialSupply - treasuryAmount - creatorAmount;
        
        token.mintInitialSupply(treasuryAmount, creatorAmount, liquidityAmount);
        token.transferOwnership(params.creator);
        
        // Create Uniswap V3 pool (we'll add liquidity later)
        poolAddress = IUniswapV3Factory(uniswapV3Factory).createPool(
            tokenAddress,
            params.quoteToken,
            params.poolFee
        );
        
        // Initialize pool at calculated initial price
        uint160 sqrtPriceX96 = calculateSqrtPriceX96(params.startPrice);
        IUniswapV3Pool(poolAddress).initialize(sqrtPriceX96);
        
        // Set pool in token
        token.setPool(poolAddress, params.poolFee);
        
        // Store token info
        tokenInfo[tokenAddress] = TokenInfo({
            token: tokenAddress,
            pool: poolAddress,
            quoteToken: params.quoteToken,
            startPrice: params.startPrice,
            priceSlope: params.priceSlope,
            totalSupply: params.initialSupply,
            maxSupply: params.maxSupply,
            currentPrice: params.startPrice,
            isActive: true
        });
        
        // Register launch
        launchCount++;
        launches[launchCount] = tokenAddress;
        isValidLaunch[tokenAddress] = true;
        creatorLaunches[params.creator]++;
        
        emit LaunchCreated(launchCount, tokenAddress, poolAddress, params.creator, params.name, params.symbol);
        
        return (tokenAddress, poolAddress);
    }
    
    /**
     * @notice Get current price based on bonding curve formula
     * @dev Price = startPrice + (slope * totalSupply)
     */
    function getCurrentPrice(address token) external view returns (uint256) {
        TokenInfo memory info = tokenInfo[token];
        require(info.token != address(0), "Token not found");
        
        uint256 currentSupply = StandardERC20Token(token).totalSupply();
        return info.startPrice + (info.priceSlope * currentSupply / 1e18);
    }
    
    /**
     * @notice Calculate cost to buy tokens (bonding curve)
     * @param token Token address
     * @param tokenAmount Amount of tokens to buy
     */
    function calculateBuyCost(address token, uint256 tokenAmount) external view returns (uint256 cost) {
        TokenInfo memory info = tokenInfo[token];
        require(info.token != address(0), "Token not found");
        
        uint256 currentSupply = StandardERC20Token(token).totalSupply();
        uint256 newSupply = currentSupply + tokenAmount;
        
        // Bonding curve cost
        uint256 linearCost = info.startPrice * tokenAmount;
        uint256 quadraticCost = (info.priceSlope * (newSupply * newSupply - currentSupply * currentSupply)) / 2;
        
        return (linearCost + quadraticCost) / 1e18;
    }
    
    /**
     * @notice Simulate buy and get new price
     */
    function simulateBuy(address token, uint256 tokenAmount) external view returns (
        uint256 cost,
        uint256 newPrice
    ) {
        cost = this.calculateBuyCost(token, tokenAmount);
        
        uint256 currentSupply = StandardERC20Token(token).totalSupply();
        uint256 newSupply = currentSupply + tokenAmount;
        TokenInfo memory info = tokenInfo[token];
        
        newPrice = info.startPrice + (info.priceSlope * newSupply / 1e18);
        
        return (cost, newPrice);
    }
    
    /**
     * @notice Get all token info
     */
    function getTokenInfo(address token) external view returns (TokenInfo memory) {
        return tokenInfo[token];
    }
    
    /**
     * @notice Get token price from Uniswap pool
     */
    function getPoolPrice(address pool) external view returns (uint256) {
        IUniswapV3Pool poolContract = IUniswapV3Pool(pool);
        (uint160 sqrtPriceX96, , , , , , ) = poolContract.slot0();
        
        // Convert to human-readable price
        uint256 price = uint256(sqrtPriceX96) * uint256(sqrtPriceX96) / (2 ** 192);
        return price;
    }
    
    /**
     * @notice Calculate sqrtPriceX96 from human-readable price
     */
    function calculateSqrtPriceX96(uint256 price) public pure returns (uint160) {
        // price is in quote token per 1e18 tokens (18 decimals)
        // sqrtPriceX96 = sqrt(price) * 2^96
        
        uint256 sqrtPrice = sqrt(price * (2 ** 96) * (2 ** 96));
        return uint160(sqrtPrice >> 64);
    }
    
    function sqrt(uint256 x) internal pure returns (uint256) {
        if (x == 0) return 0;
        uint256 z = (x + 1) / 2;
        uint256 y = x;
        while (z < y) {
            y = z;
            z = (x / z + z) / 2;
        }
        return y;
    }
}

