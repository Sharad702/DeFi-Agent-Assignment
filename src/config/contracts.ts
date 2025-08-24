import { PoolTokens, AerodromeAddresses } from '../types';

// Base mainnet addresses
export const POOL_TOKENS: PoolTokens = {
  USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  WETH: '0x4200000000000000000000000000000000000006',
  VIRTUAL: '0x0b3e328455c4059eeb9e3f84b5543f74e24e7e1b'
};

export const AERODROME_ADDRESSES: AerodromeAddresses = {
  router: '0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43',
  factory: '0x420DD381b31aEf6683db6B902084cB0FFECe40Da',
  gauge: '0x519BBD1Dd8C6A94C46080E24f316c14Ee758C025', // WETH-VIRTUAL gauge
  pool: '0x6cDcb1C4A4D1C3C6d054b27AC5B77e89eAFb971d' // WETH-VIRTUAL pool
};

export const BASE_CHAIN_ID = 8453;
export const BASE_RPC_URL = 'https://mainnet.base.org';

export const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function transferFrom(address from, address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function name() view returns (string)',
  'function symbol() view returns (string)'
];

export const AERODROME_ROUTER_ABI = [
  'function swapExactTokensForTokens(uint amountIn, uint amountOutMin, (address,address,bool,address)[] calldata routes, address to, uint deadline) external returns (uint[] memory amounts)',
  'function swapExactTokensForTokensSupportingFeeOnTransferTokens(uint amountIn, uint amountOutMin, (address,address,bool,address)[] calldata routes, address to, uint deadline) external',
  'function getAmountsOut(uint amountIn, (address,address,bool,address)[] calldata routes) external view returns (uint[] memory amounts)',
  'function getAmountsIn(uint amountOut, (address,address,bool,address)[] calldata routes) external view returns (uint[] memory amounts)',
  'function addLiquidity(address tokenA, address tokenB, bool stable, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) external returns (uint amountA, uint amountB, uint liquidity)',
  'function removeLiquidity(address tokenA, address tokenB, bool stable, uint liquidity, uint amountAMin, uint amountBMin, address to, uint deadline) external returns (uint amountA, uint amountB)',
  'function removeLiquidityWithPermit(address tokenA, address tokenB, bool stable, uint liquidity, uint amountAMin, uint amountBMin, address to, uint deadline, bool approveMax, uint8 v, bytes32 r, bytes32 s) external returns (uint amountA, uint amountB)',
  'function swapExactETHForTokens(uint amountOutMin, (address,address,bool,address)[] calldata routes, address to, uint deadline) external payable returns (uint[] memory amounts)',
  'function swapExactTokensForETH(uint amountIn, uint amountOutMin, (address,address,bool,address)[] calldata routes, address to, uint deadline) external returns (uint[] memory amounts)'
];

export const AERODROME_GAUGE_ABI = [
  'function deposit(uint256 amount) external',
  'function deposit(uint256 amount, address to) external',
  'function withdraw(uint256 amount) external',
  'function withdraw(uint256 amount, address to) external',
  'function balanceOf(address account) external view returns (uint256)',
  'function earned(address account) external view returns (uint256)',
  'function getReward() external',
  'function getReward(address to) external',
  'function totalSupply() external view returns (uint256)',
  'function rewardRate() external view returns (uint256)',
  'function periodFinish() external view returns (uint256)',
  'function lastUpdateTime() external view returns (uint256)',
  'function rewardPerTokenStored() external view returns (uint256)',
  'function userRewardPerTokenPaid(address account) external view returns (uint256)',
  'function rewards(address account) external view returns (uint256)'
];

export const PAIR_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function totalSupply() view returns (uint256)',
  'function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function stable() external view returns (bool)',
  'function factory() external view returns (address)',
  'function name() external view returns (string)',
  'function symbol() external view returns (string)',
  'function decimals() external view returns (uint8)'
];

export const AERODROME_FACTORY_ABI = [
  'function getPair(address tokenA, address tokenB, bool stable) external view returns (address pair)',
  'function allPairs(uint) external view returns (address pair)',
  'function allPairsLength() external view returns (uint)',
  'function createPair(address tokenA, address tokenB, bool stable) external returns (address pair)',
  'function feeTo() external view returns (address)',
  'function feeToSetter() external view returns (address)',
  'function setFeeTo(address) external',
  'function setFeeToSetter(address) external'
];

// Concentrated Liquidity Pool ABI (for future implementation)
export const CONCENTRATED_POOL_ABI = [
  'function positions(uint256 tokenId) external view returns (uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)',
  'function mint((address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline)) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function increaseLiquidity((uint256 tokenId, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, uint256 deadline)) external payable returns (uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function decreaseLiquidity((uint256 tokenId, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline)) external payable returns (uint256 amount0, uint256 amount1)',
  'function collect((uint256 tokenId, address recipient, uint128 amount0Max, uint128 amount1Max)) external payable returns (uint256 amount0, uint256 amount1)',
  'function burn(uint256 tokenId) external payable'
];