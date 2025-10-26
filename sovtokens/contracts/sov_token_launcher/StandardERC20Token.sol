// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title StandardERC20Token
 * @notice A simple ERC20 token with pause functionality and Uniswap V3 pool creation
 */
contract StandardERC20Token is ERC20, Pausable, Ownable {
    uint256 public immutable maxSupply;
    bool public immutable isUncapped;
    uint8 public immutable treasuryPct;
    uint8 public immutable creatorPct;
    uint8 public immutable liquidityPct;
    
    address public immutable creator;
    address public immutable treasury;
    
    // Uniswap V3 pool info
    address public poolAddress;
    uint24 public poolFee; // 500, 3000, or 10000 (0.05%, 0.3%, or 1%)
    uint256 public initialLiquidityLockUntil;
    uint256 public lockPeriod;
    
    event TokensMinted(address to, uint256 amount);
    event PoolCreated(address indexed pool, uint24 fee, uint256 lockUntil);
    event TradingStarted(address indexed pool);
    
    error MaxSupplyExceeded();
    error PoolAlreadyCreated();
    error StillLocked();
    error InvalidPool();
    
    constructor(
        string memory _name,
        string memory _symbol,
        uint256 _maxSupply,
        bool _uncapped,
        uint8 _treasuryPct,
        uint8 _creatorPct,
        address _creator,
        address _treasury,
        uint256 _lockPeriod
    ) ERC20(_name, _symbol) {
        maxSupply = _maxSupply;
        isUncapped = _uncapped;
        
        require(_treasuryPct + _creatorPct <= 20, "Fees too high");
        treasuryPct = _treasuryPct;
        creatorPct = _creatorPct;
        liquidityPct = 100 - _treasuryPct - _creatorPct;
        
        creator = _creator;
        treasury = _treasury;
        lockPeriod = _lockPeriod;
        
        _transferOwnership(_creator);
    }
    
    /**
     * @notice Mint initial supply to creator and treasury
     * @param _treasuryAmount Amount to send to treasury
     * @param _creatorAmount Amount to send to creator
     * @param _liquidityAmount Amount to hold for liquidity
     */
    function mintInitialSupply(
        uint256 _treasuryAmount,
        uint256 _creatorAmount,
        uint256 _liquidityAmount
    ) external onlyOwner {
        require(poolAddress == address(0), "Initial supply already minted");
        
        uint256 total = _treasuryAmount + _creatorAmount + _liquidityAmount;
        
        if (!isUncapped && total > maxSupply) {
            revert MaxSupplyExceeded();
        }
        
        // Mint to treasury
        if (_treasuryAmount > 0) {
            _mint(treasury, _treasuryAmount);
            emit TokensMinted(treasury, _treasuryAmount);
        }
        
        // Mint to creator
        if (_creatorAmount > 0) {
            _mint(creator, _creatorAmount);
            emit TokensMinted(creator, _creatorAmount);
        }
        
        // Mint to this contract for liquidity
        if (_liquidityAmount > 0) {
            _mint(address(this), _liquidityAmount);
            emit TokensMinted(address(this), _liquidityAmount);
        }
    }
    
    /**
     * @notice Set the Uniswap V3 pool address
     * @dev Called by factory after pool creation
     */
    function setPool(address _poolAddress, uint24 _fee) external onlyOwner {
        if (poolAddress != address(0)) revert PoolAlreadyCreated();
        require(_poolAddress != address(0), "Invalid pool address");
        
        poolAddress = _poolAddress;
        poolFee = _fee;
        initialLiquidityLockUntil = block.timestamp + lockPeriod;
        
        emit PoolCreated(_poolAddress, _fee, initialLiquidityLockUntil);
    }
    
    /**
     * @notice Get pool info
     */
    function getPoolInfo() external view returns (
        address _poolAddress,
        uint24 _fee,
        uint256 _lockUntil,
        bool _isLocked
    ) {
        return (poolAddress, poolFee, initialLiquidityLockUntil, _isLocked());
    }
    
    function _isLocked() internal view returns (bool) {
        return block.timestamp < initialLiquidityLockUntil;
    }
    
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @notice Standard ERC20 transfer with pause check
     */
    function transfer(address to, uint256 amount) public override whenNotPaused returns (bool) {
        return super.transfer(to, amount);
    }
    
    /**
     * @notice Standard ERC20 transferFrom with pause check
     */
    function transferFrom(address from, address to, uint256 amount) public override whenNotPaused returns (bool) {
        return super.transferFrom(from, to, amount);
    }
}

