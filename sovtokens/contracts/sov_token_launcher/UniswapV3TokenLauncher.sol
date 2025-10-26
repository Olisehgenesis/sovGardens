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
}

interface INonfungiblePositionManager {
    struct MintParams {
        address token0;
        address token1;
        uint24 fee;
        int24 tickLower;
        int24 tickUpper;
        uint256 amount0Desired;
        uint256 amount1Desired;
        uint256 amount0Min;
        uint256 amount1Min;
        address recipient;
        uint256 deadline;
    }
    
    function mint(MintParams calldata params) external payable returns (
        uint256 tokenId,
        uint128 liquidity,
        uint256 amount0,
        uint256 amount1
    );
}

contract UniswapV3TokenLauncher is Ownable, ReentrancyGuard {
    struct LaunchParams {
        string name;
        string symbol;
        address quoteToken; // CELO or USDC
        uint256 initialSupply;
        uint256 initialPrice; // price in quote token per token (18 decimals)
        uint24 poolFee; // 500, 3000, or 10000
        uint256 maxSupply;
        bool uncapped;
        uint8 treasuryPct;
        uint8 creatorPct;
        uint256 lockPeriod;
        address creator;
    }
    
    address public sovTreasury;
    address public uniswapV3Factory;
    address public nonfungiblePositionManager;
    
    uint256 public launchCount;
    mapping(uint256 => address) public launches;
    mapping(address => bool) public isValidLaunch;
    mapping(address => uint256) public creatorLaunches;
    
    event LaunchCreated(
        uint256 indexed launchId,
        address indexed token,
        address indexed pool,
        address creator,
        string name,
        string symbol,
        address quoteToken
    );
    
    constructor(
        address _sovTreasury,
        address _uniswapV3Factory,
        address _nonfungiblePositionManager
    ) {
        sovTreasury = _sovTreasury;
        uniswapV3Factory = _uniswapV3Factory;
        nonfungiblePositionManager = _nonfungiblePositionManager;
    }
    
    /**
     * @notice Launch a new token with Uniswap V3 pool
     */
    function createLaunch(LaunchParams calldata params) external nonReentrant returns (
        address tokenAddress,
        address poolAddress
    ) {
        require(params.creator != address(0), "Invalid creator");
        require(params.quoteToken != address(0), "Invalid quote token");
        require(params.treasuryPct + params.creatorPct <= 20, "Fees too high");
        require(params.lockPeriod >= 24 hours, "Lock period too short");
        
        // Deploy new token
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
        
        // Calculate initial supply distribution
        uint256 treasuryAmount = (params.initialSupply * params.treasuryPct) / 100;
        uint256 creatorAmount = params.initialSupply - treasuryAmount;
        uint256 liquidityAmount = 0; // Will be used when adding to pool
        
        // Mint the supply
        token.mintInitialSupply(treasuryAmount, creatorAmount, liquidityAmount);
        
        // Transfer ownership back to creator
        token.transferOwnership(params.creator);
        
        // Create Uniswap V3 pool
        poolAddress = IUniswapV3Factory(uniswapV3Factory).createPool(
            tokenAddress,
            params.quoteToken,
            params.poolFee
        );
        
        // Initialize pool with initial price
        uint160 sqrtPriceX96 = _calculateSqrtPriceX96(params.initialPrice);
        IUniswapV3Pool(poolAddress).initialize(sqrtPriceX96);
        
        // Set pool in token contract
        token.setPool(poolAddress, params.poolFee);
        
        // Register launch
        launchCount++;
        launches[launchCount] = tokenAddress;
        isValidLaunch[tokenAddress] = true;
        creatorLaunches[params.creator]++;
        
        emit LaunchCreated(
            launchCount,
            tokenAddress,
            poolAddress,
            params.creator,
            params.name,
            params.symbol,
            params.quoteToken
        );
        
        return (tokenAddress, poolAddress);
    }
    
    /**
     * @notice Get pool price
     */
    function getPoolPrice(address pool) external view returns (uint256 price) {
        // Get price from Uniswap V3 pool
        IUniswapV3Pool poolContract = IUniswapV3Pool(pool);
        (uint160 sqrtPriceX96, , , , , , ) = poolContract.slot0();
        
        // Convert sqrtPriceX96 to human-readable price
        // This is simplified - actual calculation is more complex
        return uint256(sqrtPriceX96);
    }
    
    /**
     * @notice Get pool liquidity
     */
    function getPoolLiquidity(address pool) external view returns (uint128 liquidity) {
        IUniswapV3Pool poolContract = IUniswapV3Pool(pool);
        return poolContract.liquidity();
    }
    
    /**
     * @notice Get all launches for a creator
     */
    function getCreatorLaunches(address creator) external view returns (
        uint256[] memory launchIds,
        address[] memory tokenAddresses,
        string[] memory names,
        string[] memory symbols
    ) {
        uint256 count = creatorLaunches[creator];
        launchIds = new uint256[](count);
        tokenAddresses = new address[](count);
        names = new string[](count);
        symbols = new string[](count);
        
        uint256 index = 0;
        for (uint256 i = 1; i <= launchCount; i++) {
            address tokenAddr = launches[i];
            if (StandardERC20Token(tokenAddr).creator() == creator) {
                launchIds[index] = i;
                tokenAddresses[index] = tokenAddr;
                StandardERC20Token token = StandardERC20Token(tokenAddr);
                names[index] = token.name();
                symbols[index] = token.symbol();
                index++;
            }
        }
        
        return (launchIds, tokenAddresses, names, symbols);
    }
    
    /**
     * @notice Calculate sqrt price from initial price
     */
    function _calculateSqrtPriceX96(uint256 price) internal pure returns (uint160) {
        // price = tokenB/tokenA in 18 decimals
        // sqrtPriceX96 = sqrt(price) * 2^96
        // Simplified calculation
        uint256 sqrtPrice = sqrt(price * 2**192);
        return uint160(sqrtPrice >> 64);
    }
    
    /**
     * @notice Calculate square root (Babylonian method)
     */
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

