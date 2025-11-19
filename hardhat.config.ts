import fs from "fs";
const privateKey = fs.readFileSync(".secret").toString().trim();
import { defineConfig } from "hardhat/config";

import hardhatEthers from "@nomicfoundation/hardhat-ethers";
import hardhatTypechain from "@nomicfoundation/hardhat-typechain";
import hardhatMocha from "@nomicfoundation/hardhat-mocha";
import hardhatEthersChaiMatchers from "@nomicfoundation/hardhat-ethers-chai-matchers";
import hardhatNetworkHelpers from "@nomicfoundation/hardhat-network-helpers";
import HardhatDeploy from "hardhat-deploy";

export default defineConfig({
  plugins: [
    hardhatEthers,
    hardhatTypechain,
    hardhatMocha,
    hardhatEthersChaiMatchers,
    hardhatNetworkHelpers,
    HardhatDeploy,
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
      accounts: [privateKey],
      chainId: 998,
      gasPrice: "auto",
      gas: 10000000,
      timeout: 120000,
      gasMultiplier: 1.2,
    },
    mainnet: {
      type: "http",
      url: "https://rpc.hyperliquid.xyz/evm",
      chainType: "generic",
      chainId: 999,
      accounts: [privateKey],
      gasPrice: "auto",
      gas: 10000000,
      timeout: 120000,
      gasMultiplier: 1.2,
    },
    aeneidTestnet: {
      type: "http",
      url: "https://aeneid.storyrpc.io",
      chainType: "generic",
      chainId: 1315,
      accounts: [privateKey],
      gasPrice: "auto",
      gas: 10000000,
      timeout: 120000,
      gasMultiplier: 1.2,
    },
  },
});
