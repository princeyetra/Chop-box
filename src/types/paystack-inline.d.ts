declare module '@paystack/inline-js' {
  interface PaystackTransaction {
    reference: string;
    trxref?: string;
  }

  interface PaystackOptions {
    key: string;
    email: string;
    amount: number;
    currency?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    channels?: string[];
    onSuccess?: (transaction: PaystackTransaction) => void;
    onCancel?: () => void;
    onError?: (error: Error) => void;
  }

  interface ResumeCallbacks {
    onSuccess?: (transaction: PaystackTransaction) => void;
    onCancel?: () => void;
    onError?: (error: Error) => void;
  }

  export default class Paystack {
    newTransaction(options: PaystackOptions): void;
    resumeTransaction(accessCode: string, callbacks?: ResumeCallbacks): void;
  }
}
