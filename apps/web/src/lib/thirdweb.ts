import { createThirdwebClient, type ThirdwebClient } from "thirdweb";
import { createWallet } from "thirdweb/wallets";

const clientId = process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID?.trim() ?? "";

export const isThirdwebConfigured = clientId.length > 0;

export const thirdwebClient: ThirdwebClient | null = isThirdwebConfigured
  ? createThirdwebClient({ clientId })
  : null;

export const supportedWallets = [createWallet("io.metamask")];
