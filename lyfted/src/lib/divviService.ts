import { getReferralTag, submitReferral } from '@divvi/referral-sdk';
import { ethers } from 'ethers';

export interface DivviConfig {
  consumerAddress: string;
  isMainnet: boolean;
}

export interface ReferralData {
  user: string;
  consumer: string;
}

export interface TransactionReferral {
  txHash: string;
  chainId: number;
}

export class DivviService {
  private config: DivviConfig;

  constructor(config: DivviConfig) {
    this.config = config;
  }

  /**
   * Generate a referral tag for a user transaction
   */
  generateReferralTag(userAddress: string): string {
    try {
      const referralTag = getReferralTag({
        user: userAddress as `0x${string}`,
        consumer: this.config.consumerAddress as `0x${string}`,
      });
      
      console.log('🏷️ Generated Divvi referral tag:', {
        user: userAddress,
        consumer: this.config.consumerAddress,
        tag: referralTag,
        tagType: typeof referralTag
      });
      
      // The referral tag from Divvi SDK should already be a hex string without 0x prefix
      return referralTag;
    } catch (error) {
      console.error('❌ Error generating Divvi referral tag:', error);
      return '';
    }
  }

  /**
   * Append referral tag to transaction data
   */
  appendReferralTagToData(originalData: string, userAddress: string): string {
    const referralTag = this.generateReferralTag(userAddress);
    if (!referralTag) {
      console.warn('⚠️ No referral tag generated, using original data');
      return originalData;
    }
    
    // Ensure originalData starts with 0x
    const cleanOriginalData = originalData.startsWith('0x') ? originalData : `0x${originalData}`;
    
    // Ensure referral tag doesn't have 0x prefix (it should be raw hex)
    const cleanReferralTag = referralTag.startsWith('0x') ? referralTag.substring(2) : referralTag;
    
    // Append the tag to the end of the calldata
    const appendedData = `${cleanOriginalData}${cleanReferralTag}`;
    
    console.log('📎 Appended referral tag to transaction data:', {
      originalData: cleanOriginalData,
      referralTag: cleanReferralTag,
      appendedData,
      originalLength: cleanOriginalData.length,
      tagLength: cleanReferralTag.length,
      finalLength: appendedData.length
    });
    
    return appendedData;
  }

  /**
   * Submit referral to Divvi after transaction confirmation
   */
  async submitReferral(txHash: string): Promise<boolean> {
    try {
      const chainId = this.config.isMainnet ? 42220 : 11142220; // Celo Mainnet/Testnet
      
      console.log('📬 Submitting referral to Divvi:', {
        txHash,
        chainId,
        consumer: this.config.consumerAddress
      });

      await submitReferral({
        txHash: txHash as `0x${string}`,
        chainId,
      });

      console.log('✅ Referral submitted successfully to Divvi');
      return true;
    } catch (error) {
      console.error('❌ Error submitting referral to Divvi:', error);
      return false;
    }
  }

  /**
   * Submit off-chain signed message referral
   */
  async submitSignedMessageReferral(
    message: string,
    signature: string,
    userAddress: string
  ): Promise<boolean> {
    try {
      const chainId = this.config.isMainnet ? 42220 : 11142220;
      
      console.log('📝 Submitting signed message referral to Divvi:', {
        userAddress,
        chainId,
        consumer: this.config.consumerAddress
      });

      await submitReferral({
        message: message as `0x${string}`,
        signature: signature as `0x${string}`,
        chainId,
      });

      console.log('✅ Signed message referral submitted successfully to Divvi');
      return true;
    } catch (error) {
      console.error('❌ Error submitting signed message referral to Divvi:', error);
      return false;
    }
  }

  /**
   * Create a signed message with referral data
   */
  async createSignedMessageReferral(
    signer: ethers.Signer,
    customMessage?: string
  ): Promise<{ message: string; signature: string } | null> {
    try {
      const userAddress = await signer.getAddress();
      const referralTag = this.generateReferralTag(userAddress);
      
      if (!referralTag) {
        throw new Error('Failed to generate referral tag');
      }

      const message = customMessage || `Divvi Referral Attribution
Referral Tag: ${referralTag}
Timestamp: ${Date.now()}
Consumer: ${this.config.consumerAddress}`;

      const signature = await signer.signMessage(message);

      console.log('✍️ Created signed message referral:', {
        userAddress,
        messageLength: message.length,
        signatureLength: signature.length
      });

      return { message, signature };
    } catch (error) {
      console.error('❌ Error creating signed message referral:', error);
      return null;
    }
  }

  /**
   * Get the consumer address
   */
  getConsumerAddress(): string {
    return this.config.consumerAddress;
  }

  /**
   * Check if Divvi is enabled
   */
  isEnabled(): boolean {
    return !!this.config.consumerAddress;
  }
}

// Create a singleton instance
let divviServiceInstance: DivviService | null = null;

export const getDivviService = (isMainnet: boolean = false): DivviService => {
  if (!divviServiceInstance) {
    divviServiceInstance = new DivviService({
      consumerAddress: '0x53eaF4CD171842d8144e45211308e5D90B4b0088',
      isMainnet,
    });
  }
  return divviServiceInstance;
};

export const resetDivviService = (isMainnet: boolean = false): DivviService => {
  divviServiceInstance = new DivviService({
    consumerAddress: '0x53eaF4CD171842d8144e45211308e5D90B4b0088',
    isMainnet,
  });
  return divviServiceInstance;
};
