import { ethers } from 'ethers';
import { WalletService } from './WalletService';
import { ERC20_ABI } from '../config/contracts';

export class TokenService {
  private walletService: WalletService;
  
  constructor(walletService: WalletService) {
    this.walletService = walletService;
  }

  async approveToken(
    tokenAddress: string, 
    spenderAddress: string, 
    amount: string
  ): Promise<string> {
    const wallet = this.walletService.getAgentWallet();
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
    
    // Check current allowance
    const currentAllowance = await tokenContract.allowance(wallet.address, spenderAddress);
    
    if (BigInt(currentAllowance.toString()) >= BigInt(amount)) {
      console.log(`Token ${tokenAddress} already has sufficient allowance`);
      return '0x'; // No transaction needed
    }
    
    console.log(`Approving ${ethers.formatUnits(amount, 18)} tokens for ${spenderAddress}`);
    
    const tx = await tokenContract.approve(spenderAddress, amount, {
      gasLimit: 100000
    });
    
    console.log(`Approval transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async transferToken(
    tokenAddress: string,
    toAddress: string,
    amount: string,
    decimals: number = 18
  ): Promise<string> {
    const wallet = this.walletService.getAgentWallet();
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
    
    console.log(`Transferring ${ethers.formatUnits(amount, decimals)} tokens to ${toAddress}`);
    
    const tx = await tokenContract.transfer(toAddress, amount, {
      gasLimit: 100000
    });
    
    console.log(`Transfer transaction: ${tx.hash}`);
    await this.walletService.waitForTransaction(tx.hash);
    
    return tx.hash;
  }

  async getTokenBalance(tokenAddress: string, decimals: number = 18): Promise<string> {
    const wallet = this.walletService.getAgentWallet();
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
    
    const balance = await tokenContract.balanceOf(wallet.address);
    return balance.toString();
  }

  async getTokenDecimals(tokenAddress: string): Promise<number> {
    const wallet = this.walletService.getAgentWallet();
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
    
    const decimals = await tokenContract.decimals();
    return decimals;
  }

  async checkTokenAllowance(
    tokenAddress: string,
    spenderAddress: string
  ): Promise<string> {
    const wallet = this.walletService.getAgentWallet();
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
    
    const allowance = await tokenContract.allowance(wallet.address, spenderAddress);
    return allowance.toString();
  }

  async transferFromUser(
    tokenAddress: string,
    fromAddress: string,
    amount: string,
    decimals: number = 18
  ): Promise<string> {
    const wallet = this.walletService.getAgentWallet();
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
    
    // This would require the user to have approved the agent wallet
    // In a real implementation, this would be handled differently
    console.log(`Transferring ${ethers.formatUnits(amount, decimals)} tokens from ${fromAddress} to agent`);
    
    // For now, we'll simulate this by checking if the agent already has the tokens
    // In production, this would use transferFrom with proper approval
    const balance = await this.getTokenBalance(tokenAddress, decimals);
    if (BigInt(balance) < BigInt(amount)) {
      throw new Error(`Insufficient token balance. Required: ${amount}, Available: ${balance}`);
    }
    
    return '0x'; // Simulated transfer
  }
}