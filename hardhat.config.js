const fs = require("fs");
const privateKey = fs.readFileSync(".secret").toString().trim();

require("@nomicfoundation/hardhat-toolbox");
require("@openzeppelin/hardhat-upgrades");
require("hardhat-gas-reporter");
require("hardhat-deploy");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.27",
  settings: {
    optimizer: {
      enabled: true,
      runs: 200,
    },
  },
  defaultNetwork: "hardhat",
  networks: {
    local: {
      url: "http://127.0.0.1:8545",
    },
    hardhat: {
      blockGasLimit: 7000000,
    },
    testnet: {
      url: "https://rpc.hyperliquid-testnet.xyz/evm",
      chainId: 998,
      throwOnTransactionFailures: true,
      gasPrice: "auto",
      accounts: [privateKey],
      gas: 4000000,
      timeout: 120000,
      allowUnlimitedContractSize: true,
    },
    mainnet: {
      url: "https://rpc.hyperliquid.xyz/evm",
      chainId: 999,
      throwOnTransactionFailures: true,
      gasPrice: "auto",
      accounts: [privateKey],
      gas: 4000000,
      timeout: 120000,
      allowUnlimitedContractSize: true,
    },
  },
  namedAccounts: {
    deployer: {
      default: 0,
    },
  },
  paths: {
    deploy: "scripts",
    deployments: "deployments",
  },
};
