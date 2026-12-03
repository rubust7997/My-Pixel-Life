export interface LanHostingResult {
  ok: boolean;
  enabled: boolean;
  port: number;
  addresses: string[];
  error?: string;
}

declare global {
  interface Window {
    myPixelLifeDesktop?: {
      setLanHosting(enabled: boolean): Promise<LanHostingResult>;
    };
  }
}
