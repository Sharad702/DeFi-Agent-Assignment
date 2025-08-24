export interface AgentConfig {
  rpcUrl: string;
  agentPrivateKey: string;
  slippageTolerance: number; // 0.1 - 5.0
  gasLimit: number;
  maxGasPrice: string;
}

export interface PoolTokens {
  USDC: string;
  WETH: string;
  VIRTUAL: string;
}

export interface AerodromeAddresses {
  router: string;
  factory: string;
  gauge: string;
  pool: string;
}

export interface LPPosition {
  id: string;
  user: string;
  lpTokens: string;
  stakedAmount: string;
  timestamp: number;
  initialUSDC: string;
}

export interface TransactionStep {
  id: string;
  name: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  txHash?: string;
  error?: string;
}

export interface SwapParams {
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  amountOutMin: string;
  to: string;
  deadline: number;
}

export interface LiquidityParams {
  tokenA: string;
  tokenB: string;
  amountADesired: string;
  amountBDesired: string;
  amountAMin: string;
  amountBMin: string;
  to: string;
  deadline: number;
}