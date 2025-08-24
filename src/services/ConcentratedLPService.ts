import { ethers } from 'ethers';
import { WalletService } from './WalletService';
import { TokenService } from './TokenService';
import { POOL_TOKENS, CONCENTRATED_POOL_ABI } from '../config/contracts';

export interface PositionRange {
  tickLower: number;
  tickUpper: number;
  liquidity: string;
  fee: number;
}

export interface ConcentratedPosition {
  tokenId: string;
  token0: string;
  token1: string;
  fee: number;
  tickLower: number;
  tickUpper: number;
  liquidity: string;
  amount0: string;
  amount1: string;
  feeGrowthInside0LastX128: string;
  feeGrowthInside1LastX128: string;
  tokensOwed0: string;
  tokensOwed1: string;
}

export class ConcentratedLPService {
  private walletService: WalletService;
  private tokenService: TokenService;
  private poolContract: ethers.Contract;
  
  constructor(
    walletService: WalletService, 
    tokenService: TokenService,
    poolAddress: string
  ) {
    this.walletService = walletService;
    this.tokenService = tokenService;
    
    const wallet = walletService.getAgentWallet();
    this.poolContract = new ethers.Contract(poolAddress, CONCENTRATED_POOL_ABI, wallet);
  }

  async createPosition(
    token0: string,
    token1: string,
    fee: number,
    tickLower: number,
    tickUpper: number,
    amount0Desired: string,
    amount1Desired: string,
    amount0Min: string,
    amount1Min: string,
    recipient: string
  ): Promise<{ tokenId: string; liquidity: string; amount0: string; amount1: string }> {
    console.log(`Creating concentrated liquidity position:`);
    console.log(`Token0: ${token0}, Token1: ${token1}`);
    console.log(`Fee: ${fee}, Tick Range: [${tickLower}, ${tickUpper}]`);
    
    const params = {
      token0,
      token1,
      fee,
      tickLower,
      tickUpper,
      amount0Desired,
      amount1Desired,
      amount0Min,
      amount1Min,
      recipient,
      deadline: Math.floor(Date.now() / 1000) + 1200 // 20 minutes
    };

    const tx = await this.poolContract.mint(params, {
      gasLimit: 500000
    });

    console.log(`Position creation transaction: ${tx.hash}`);
    const receipt = await this.walletService.waitForTransaction(tx.hash);
    
    // Parse the mint event to get position details
    const mintEvent = receipt.logs.find((log: any) => 
      log.topics[0] === this.poolContract.interface.getEventTopic('IncreaseLiquidity')
    );
    
    if (!mintEvent) {
      throw new Error('Failed to parse mint event');
    }

    const decoded = this.poolContract.interface.parseLog(mintEvent);
    const [tokenId, liquidity, amount0, amount1] = decoded.args;

    return {
      tokenId: tokenId.toString(),
      liquidity: liquidity.toString(),
      amount0: amount0.toString(),
      amount1: amount1.toString()
    };
  }

  async increaseLiquidity(
    tokenId: string,
    amount0Desired: string,
    amount1Desired: string,
    amount0Min: string,
    amount1Min: string
  ): Promise<{ liquidity: string; amount0: string; amount1: string }> {
    console.log(`Increasing liquidity for position ${tokenId}`);
    
    const params = {
      tokenId,
      amount0Desired,
      amount1Desired,
      amount0Min,
      amount1Min,
      deadline: Math.floor(Date.now() / 1000) + 1200
    };

    const tx = await this.poolContract.increaseLiquidity(params, {
      gasLimit: 300000
    });

    console.log(`Increase liquidity transaction: ${tx.hash}`);
    const receipt = await this.walletService.waitForTransaction(tx.hash);
    
    const event = receipt.logs.find((log: any) => 
      log.topics[0] === this.poolContract.interface.getEventTopic('IncreaseLiquidity')
    );
    
    if (!event) {
      throw new Error('Failed to parse increase liquidity event');
    }

    const decoded = this.poolContract.interface.parseLog(event);
    const [liquidity, amount0, amount1] = decoded.args;

    return {
      liquidity: liquidity.toString(),
      amount0: amount0.toString(),
      amount1: amount1.toString()
    };
  }

  async decreaseLiquidity(
    tokenId: string,
    liquidity: string,
    amount0Min: string,
    amount1Min: string
  ): Promise<{ amount0: string; amount1: string }> {
    console.log(`Decreasing liquidity for position ${tokenId}`);
    
    const params = {
      tokenId,
      liquidity,
      amount0Min,
      amount1Min,
      deadline: Math.floor(Date.now() / 1000) + 1200
    };

    const tx = await this.poolContract.decreaseLiquidity(params, {
      gasLimit: 300000
    });

    console.log(`Decrease liquidity transaction: ${tx.hash}`);
    const receipt = await this.walletService.waitForTransaction(tx.hash);
    
    const event = receipt.logs.find((log: any) => 
      log.topics[0] === this.poolContract.interface.getEventTopic('DecreaseLiquidity')
    );
    
    if (!event) {
      throw new Error('Failed to parse decrease liquidity event');
    }

    const decoded = this.poolContract.interface.parseLog(event);
    const [amount0, amount1] = decoded.args;

    return {
      amount0: amount0.toString(),
      amount1: amount1.toString()
    };
  }

  async collectFees(
    tokenId: string,
    recipient: string,
    amount0Max: string = ethers.MaxUint128.toString(),
    amount1Max: string = ethers.MaxUint128.toString()
  ): Promise<{ amount0: string; amount1: string }> {
    console.log(`Collecting fees for position ${tokenId}`);
    
    const params = {
      tokenId,
      recipient,
      amount0Max,
      amount1Max
    };

    const tx = await this.poolContract.collect(params, {
      gasLimit: 200000
    });

    console.log(`Collect fees transaction: ${tx.hash}`);
    const receipt = await this.walletService.waitForTransaction(tx.hash);
    
    const event = receipt.logs.find((log: any) => 
      log.topics[0] === this.poolContract.interface.getEventTopic('Collect')
    );
    
    if (!event) {
      throw new Error('Failed to parse collect event');
    }

    const decoded = this.poolContract.interface.parseLog(event);
    const [amount0, amount1] = decoded.args;

    return {
      amount0: amount0.toString(),
      amount1: amount1.toString()
    };
  }

  async burnPosition(tokenId: string): Promise<void> {
    console.log(`Burning position ${tokenId}`);
    
    const tx = await this.poolContract.burn(tokenId, {
      gasLimit: 200000
    });

    console.log(`Burn position transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
  }

  async getPosition(tokenId: string): Promise<ConcentratedPosition> {
    const position = await this.poolContract.positions(tokenId);
    
    return {
      tokenId,
      token0: position.token0,
      token1: position.token1,
      fee: position.fee,
      tickLower: position.tickLower,
      tickUpper: position.tickUpper,
      liquidity: position.liquidity.toString(),
      amount0: position.amount0.toString(),
      amount1: position.amount1.toString(),
      feeGrowthInside0LastX128: position.feeGrowthInside0LastX128.toString(),
      feeGrowthInside1LastX128: position.feeGrowthInside1LastX128.toString(),
      tokensOwed0: position.tokensOwed0.toString(),
      tokensOwed1: position.tokensOwed1.toString()
    };
  }

  // Helper method to calculate optimal tick ranges based on current price
  calculateOptimalTickRange(
    currentPrice: number,
    priceRange: number = 0.1 // 10% range around current price
  ): { tickLower: number; tickUpper: number } {
    const logPrice = Math.log(currentPrice);
    const logRange = Math.log(1 + priceRange);
    
    const tickLower = Math.floor((logPrice - logRange) / Math.log(1.0001));
    const tickUpper = Math.ceil((logPrice + logRange) / Math.log(1.0001));
    
    return { tickLower, tickUpper };
  }

  // Helper method to check if position is in range
  isPositionInRange(
    currentTick: number,
    tickLower: number,
    tickUpper: number
  ): boolean {
    return currentTick >= tickLower && currentTick <= tickUpper;
  }

  // Helper method to calculate position value
  async calculatePositionValue(
    tokenId: string,
    token0Price: number,
    token1Price: number
  ): Promise<number> {
    const position = await this.getPosition(tokenId);
    
    const value0 = parseFloat(position.amount0) * token0Price;
    const value1 = parseFloat(position.amount1) * token1Price;
    
    return value0 + value1;
  }
}
