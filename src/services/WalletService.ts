import { ethers } from 'ethers';
import { BASE_RPC_URL, BASE_CHAIN_ID } from '../config/contracts';

export class WalletService {
  private provider: ethers.JsonRpcProvider;
  private agentWallet: ethers.Wallet | null = null;
  
  constructor() {
    this.provider = new ethers.JsonRpcProvider(BASE_RPC_URL);
  }

  async initializeAgentWallet(privateKey: string): Promise<void> {
    try {
      this.agentWallet = new ethers.Wallet(privateKey, this.provider);
      
      // Verify wallet is connected to Base
      const network = await this.provider.getNetwork();
      if (Number(network.chainId) !== BASE_CHAIN_ID) {
        throw new Error(`Wrong network. Expected Base (${BASE_CHAIN_ID}), got ${network.chainId}`);
      }
      
      console.log('Agent wallet initialized:', this.agentWallet.address);
    } catch (error) {
      console.error('Failed to initialize agent wallet:', error);
      throw error;
    }
  }

  getAgentWallet(): ethers.Wallet {
    if (!this.agentWallet) {
      throw new Error('Agent wallet not initialized');
    }
    return this.agentWallet;
  }

  getProvider(): ethers.JsonRpcProvider {
    return this.provider;
  }

  async getAgentBalance(): Promise<string> {
    if (!this.agentWallet) return '0';
    
    const balance = await this.provider.getBalance(this.agentWallet.address);
    return ethers.formatEther(balance);
  }

  async getTokenBalance(tokenAddress: string, decimals: number = 18): Promise<string> {
    if (!this.agentWallet) return '0';
    
    const tokenContract = new ethers.Contract(
      tokenAddress,
      ['function balanceOf(address owner) view returns (uint256)'],
      this.provider
    );
    
    const balance = await tokenContract.balanceOf(this.agentWallet.address);
    return ethers.formatUnits(balance, decimals);
  }

  async estimateGasPrice(): Promise<string> {
    const feeData = await this.provider.getFeeData();
    return feeData.gasPrice?.toString() || '1000000000'; // 1 gwei fallback
  }

  generateNewWallet(): { address: string; privateKey: string } {
    const wallet = ethers.Wallet.createRandom();
    return {
      address: wallet.address,
      privateKey: wallet.privateKey
    };
  }

  async checkMinimumBalance(requiredETH: string = '0.01'): Promise<boolean> {
    const balance = await this.getAgentBalance();
    return parseFloat(balance) >= parseFloat(requiredETH);
  }

  async waitForTransaction(txHash: string, maxWait: number = 300000): Promise<ethers.TransactionReceipt> {
    console.log(`Waiting for transaction: ${txHash}`);
    
    const receipt = await this.provider.waitForTransaction(txHash, 1, maxWait);
    
    if (!receipt) {
      throw new Error(`Transaction ${txHash} was not mined within ${maxWait}ms`);
    }
    
    if (receipt.status === 0) {
      throw new Error(`Transaction ${txHash} failed`);
    }
    
    return receipt;
  }
}