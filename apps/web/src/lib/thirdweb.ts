import { createThirdwebClient } from "thirdweb";
import { createWallet, inAppWallet } from "thirdweb/wallets";

const clientId = process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID?.trim() ?? "";

export const isThirdwebConfigured = clientId.length > 0;

export const thirdwebClient = createThirdwebClient({
  clientId: clientId || "unconfigured-client-id",
});

export const supportedWallets = [
  createWallet("io.metamask"),
  createWallet("com.coinbase.wallet"),
  createWallet("me.rainbow"),
  createWallet("io.rabby"),
  createWallet("com.trustwallet.app"),
  inAppWallet({
    auth: {
      options: ["email", "google", "passkey"],
    },
  }),
];
