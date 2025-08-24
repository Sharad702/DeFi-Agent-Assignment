import { ethers } from 'ethers';
import { WalletService } from './WalletService';
import { TokenService } from './TokenService';
import { 
  AERODROME_ADDRESSES, 
  POOL_TOKENS, 
  AERODROME_ROUTER_ABI, 
  AERODROME_GAUGE_ABI,
  PAIR_ABI
} from '../config/contracts';
import { SwapParams, LiquidityParams } from '../types';
import { calculateMinAmountOut, calculateDeadline } from '../utils/calculations';

export class AerodromeService {
  private walletService: WalletService;
  private tokenService: TokenService;
  private routerContract: ethers.Contract;
  private gaugeContract: ethers.Contract;
  private pairContract: ethers.Contract;
  
  constructor(walletService: WalletService, tokenService: TokenService) {
    this.walletService = walletService;
    this.tokenService = tokenService;
    
    const wallet = walletService.getAgentWallet();
    
    this.routerContract = new ethers.Contract(
      AERODROME_ADDRESSES.router,
      AERODROME_ROUTER_ABI,
      wallet
    );
    
    this.gaugeContract = new ethers.Contract(
      AERODROME_ADDRESSES.gauge,
      AERODROME_GAUGE_ABI,
      wallet
    );
    
    this.pairContract = new ethers.Contract(
      AERODROME_ADDRESSES.pool,
      PAIR_ABI,
      wallet
    );
  }

  async swapUSDCToWETH(usdcAmount: string, slippage: number): Promise<string> {
    const route = [{
      from: POOL_TOKENS.USDC,
      to: POOL_TOKENS.WETH,
      stable: false,
      factory: AERODROME_ADDRESSES.factory
    }];
    
    // Get expected output amount
    const amountsOut = await this.routerContract.getAmountsOut(usdcAmount, route);
    const expectedWETH = amountsOut[1];
    const minAmountOut = calculateMinAmountOut(expectedWETH.toString(), slippage, 18);
    
    console.log(`Swapping ${ethers.formatUnits(usdcAmount, 6)} USDC to WETH`);
    console.log(`Expected WETH: ${ethers.formatUnits(expectedWETH, 18)}`);
    console.log(`Min WETH: ${ethers.formatUnits(minAmountOut, 18)}`);
    
    const tx = await this.routerContract.swapExactTokensForTokens(
      usdcAmount,
      minAmountOut,
      route,
      this.walletService.getAgentWallet().address,
      calculateDeadline(),
      { gasLimit: 300000 }
    );
    
    console.log(`USDC to WETH swap transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async swapUSDCToVIRTUAL(usdcAmount: string, slippage: number): Promise<string> {
    const route = [{
      from: POOL_TOKENS.USDC,
      to: POOL_TOKENS.VIRTUAL,
      stable: false,
      factory: AERODROME_ADDRESSES.factory
    }];
    
    // Get expected output amount
    const amountsOut = await this.routerContract.getAmountsOut(usdcAmount, route);
    const expectedVIRTUAL = amountsOut[1];
    const minAmountOut = calculateMinAmountOut(expectedVIRTUAL.toString(), slippage, 18);
    
    console.log(`Swapping ${ethers.formatUnits(usdcAmount, 6)} USDC to VIRTUAL`);
    console.log(`Expected VIRTUAL: ${ethers.formatUnits(expectedVIRTUAL, 18)}`);
    console.log(`Min VIRTUAL: ${ethers.formatUnits(minAmountOut, 18)}`);
    
    const tx = await this.routerContract.swapExactTokensForTokens(
      usdcAmount,
      minAmountOut,
      route,
      this.walletService.getAgentWallet().address,
      calculateDeadline(),
      { gasLimit: 300000 }
    );
    
    console.log(`USDC to VIRTUAL swap transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async addLiquidity(
    wethAmount: string,
    virtualAmount: string,
    slippage: number
  ): Promise<string> {
    const wethAmountBN = BigInt(wethAmount);
    const virtualAmountBN = BigInt(virtualAmount);
    
    const minWETH = wethAmountBN - (wethAmountBN * BigInt(Math.floor(slippage * 100)) / BigInt(10000));
    const minVIRTUAL = virtualAmountBN - (virtualAmountBN * BigInt(Math.floor(slippage * 100)) / BigInt(10000));
    
    console.log(`Adding liquidity:`);
    console.log(`WETH: ${ethers.formatUnits(wethAmount, 18)}`);
    console.log(`VIRTUAL: ${ethers.formatUnits(virtualAmount, 18)}`);
    console.log(`Min WETH: ${ethers.formatUnits(minWETH.toString(), 18)}`);
    console.log(`Min VIRTUAL: ${ethers.formatUnits(minVIRTUAL.toString(), 18)}`);
    
    const tx = await this.routerContract.addLiquidity(
      POOL_TOKENS.WETH,
      POOL_TOKENS.VIRTUAL,
      false, // volatile pool
      wethAmount,
      virtualAmount,
      minWETH.toString(),
      minVIRTUAL.toString(),
      this.walletService.getAgentWallet().address,
      calculateDeadline(),
      { gasLimit: 400000 }
    );
    
    console.log(`Add liquidity transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async stakeLPTokens(lpAmount: string): Promise<string> {
    console.log(`Staking ${ethers.formatUnits(lpAmount, 18)} LP tokens`);
    
    const tx = await this.gaugeContract.deposit(lpAmount, {
      gasLimit: 200000
    });
    
    console.log(`Stake LP tokens transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async unstakeLPTokens(lpAmount: string): Promise<string> {
    console.log(`Unstaking ${ethers.formatUnits(lpAmount, 18)} LP tokens`);
    
    const tx = await this.gaugeContract.withdraw(lpAmount, {
      gasLimit: 200000
    });
    
    console.log(`Unstake LP tokens transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async removeLiquidity(
    lpAmount: string,
    slippage: number
  ): Promise<string> {
    // Get reserves to calculate expected amounts
    const [reserve0, reserve1] = await this.pairContract.getReserves();
    const totalSupply = await this.pairContract.totalSupply();
    
    const lpAmountBN = BigInt(lpAmount);
    const totalSupplyBN = BigInt(totalSupply.toString());
    
    const expectedWETH = (lpAmountBN * BigInt(reserve0.toString())) / totalSupplyBN;
    const expectedVIRTUAL = (lpAmountBN * BigInt(reserve1.toString())) / totalSupplyBN;
    
    const minWETH = expectedWETH - (expectedWETH * BigInt(Math.floor(slippage * 100)) / BigInt(10000));
    const minVIRTUAL = expectedVIRTUAL - (expectedVIRTUAL * BigInt(Math.floor(slippage * 100)) / BigInt(10000));
    
    console.log(`Removing liquidity:`);
    console.log(`LP Amount: ${ethers.formatUnits(lpAmount, 18)}`);
    console.log(`Expected WETH: ${ethers.formatUnits(expectedWETH.toString(), 18)}`);
    console.log(`Expected VIRTUAL: ${ethers.formatUnits(expectedVIRTUAL.toString(), 18)}`);
    
    const tx = await this.routerContract.removeLiquidity(
      POOL_TOKENS.WETH,
      POOL_TOKENS.VIRTUAL,
      false, // volatile pool
      lpAmount,
      minWETH.toString(),
      minVIRTUAL.toString(),
      this.walletService.getAgentWallet().address,
      calculateDeadline(),
      { gasLimit: 400000 }
    );
    
    console.log(`Remove liquidity transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async swapWETHToUSDC(wethAmount: string, slippage: number): Promise<string> {
    const route = [{
      from: POOL_TOKENS.WETH,
      to: POOL_TOKENS.USDC,
      stable: false,
      factory: AERODROME_ADDRESSES.factory
    }];
    
    const amountsOut = await this.routerContract.getAmountsOut(wethAmount, route);
    const expectedUSDC = amountsOut[1];
    const minAmountOut = calculateMinAmountOut(expectedUSDC.toString(), slippage, 6);
    
    console.log(`Swapping ${ethers.formatUnits(wethAmount, 18)} WETH to USDC`);
    
    const tx = await this.routerContract.swapExactTokensForTokens(
      wethAmount,
      minAmountOut,
      route,
      this.walletService.getAgentWallet().address,
      calculateDeadline(),
      { gasLimit: 300000 }
    );
    
    await this.walletService.waitForTransaction(tx.hash);
    return tx.hash;
  }

  async swapVIRTUALToUSDC(virtualAmount: string, slippage: number): Promise<string> {
    const route = [{
      from: POOL_TOKENS.VIRTUAL,
      to: POOL_TOKENS.USDC,
      stable: false,
      factory: AERODROME_ADDRESSES.factory
    }];
    
    const amountsOut = await this.routerContract.getAmountsOut(virtualAmount, route);
    const expectedUSDC = amountsOut[1];
    const minAmountOut = calculateMinAmountOut(expectedUSDC.toString(), slippage, 6);
    
    console.log(`Swapping ${ethers.formatUnits(virtualAmount, 18)} VIRTUAL to USDC`);
    
    const tx = await this.routerContract.swapExactTokensForTokens(
      virtualAmount,
      minAmountOut,
      route,
      this.walletService.getAgentWallet().address,
      calculateDeadline(),
      { gasLimit: 300000 }
    );
    
    await this.walletService.waitForTransaction(tx.hash);
    return tx.hash;
  }

  async getStakedBalance(): Promise<string> {
    const wallet = this.walletService.getAgentWallet();
    const balance = await this.gaugeContract.balanceOf(wallet.address);
    return balance.toString();
  }

  async getLPTokenBalance(): Promise<string> {
    return await this.tokenService.getTokenBalance(AERODROME_ADDRESSES.pool, 18);
  }
}