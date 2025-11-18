import fs from "fs";
const privateKey = fs.readFileSync(".secret").toString().trim();
import { defineConfig } from "hardhat/config";

import hardhatEthers from "@nomicfoundation/hardhat-ethers";
import hardhatTypechain from "@nomicfoundation/hardhat-typechain";
import hardhatMocha from "@nomicfoundation/hardhat-mocha";
import hardhatEthersChaiMatchers from "@nomicfoundation/hardhat-ethers-chai-matchers";
import hardhatNetworkHelpers from "@nomicfoundation/hardhat-network-helpers";

export default defineConfig({
  plugins: [
    hardhatEthers,
    hardhatTypechain,
    hardhatMocha,
    hardhatEthersChaiMatchers,
    hardhatNetworkHelpers,
  ],
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    local: {
      type: "http",
      url: "http://127.0.0.1:8545",
    },
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    hardhatOp: {
      type: "edr-simulated",
      chainType: "op",
    },
    testnet: {
      type: "http",
      url: "https://rpc.hyperliquid-testnet.xyz/evm",
      chainType: "generic",
      chainId: 998,
      gasPrice: "auto",
      accounts: [privateKey],
      gas: 4000000,
      timeout: 120000,
    },
    mainnet: {
      type: "http",
      url: "https://rpc.hyperliquid.xyz/evm",
      chainType: "generic",
      chainId: 999,
      gasPrice: "auto",
      accounts: [privateKey],
      gas: 4000000,
      timeout: 120000,
    },
  },
});
