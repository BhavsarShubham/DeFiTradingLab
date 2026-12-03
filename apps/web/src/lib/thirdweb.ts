import { createThirdwebClient } from "thirdweb";
import { createWallet } from "thirdweb/wallets";

const clientId = process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID?.trim() ?? "";

export const isThirdwebConfigured = clientId.length > 0;

export const thirdwebClient = createThirdwebClient({
  clientId: clientId || "unconfigured-client-id",
});

export const metamaskWallets = [createWallet("io.metamask")];
