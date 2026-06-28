declare module 'flutterwave-node-v3' {
  export default class Flutterwave {
    constructor(publicKey: string, secretKey: string);
    Transaction: {
      verify: (payload: { id: string | number }) => Promise<any>;
      fetch: (payload: any) => Promise<any>;
      event: (payload: { id: string | number }) => Promise<any>;
    };
    Transfer: {
      initiate: (payload: any) => Promise<any>;
      get_a_transfer: (payload: { id: string | number }) => Promise<any>;
    };
  }
}