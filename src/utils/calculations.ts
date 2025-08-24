import { ethers } from 'ethers';

export function calculateSlippage(amount: string, slippagePercent: number): string {
  const amountBN = ethers.parseUnits(amount, 6); // USDC has 6 decimals
  const slippageBN = amountBN * BigInt(Math.floor(slippagePercent * 100)) / BigInt(10000);
  return ethers.formatUnits(amountBN - slippageBN, 6);
}

export function calculateMinAmountOut(amountOut: string, slippagePercent: number, decimals: number = 18): string {
  const amountOutBN = ethers.parseUnits(amountOut, decimals);
  const slippageBN = amountOutBN * BigInt(Math.floor(slippagePercent * 100)) / BigInt(10000);
  return (amountOutBN - slippageBN).toString();
}

export function formatTokenAmount(amount: string, decimals: number = 18): string {
  return ethers.formatUnits(amount, decimals);
}

export function parseTokenAmount(amount: string, decimals: number = 18): string {
  return ethers.parseUnits(amount, decimals).toString();
}

export function calculateDeadline(): number {
  return Math.floor(Date.now() / 1000) + 1200; // 20 minutes from now
}

export function estimateGas(baseGas: number, complexity: number = 1): number {
  return Math.floor(baseGas * complexity * 1.2); // 20% buffer
}

export function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

export function validateSlippage(slippage: number): boolean {
  return slippage >= 0.1 && slippage <= 5.0;
}

export function calculateLPRatio(reserveA: string, reserveB: string, amountA: string): string {
  const reserveABN = BigInt(reserveA);
  const reserveBBN = BigInt(reserveB);
  const amountABN = BigInt(amountA);
  
  if (reserveABN === 0n) return '0';
  
  return (amountABN * reserveBBN / reserveABN).toString();
}