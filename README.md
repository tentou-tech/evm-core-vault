# evm-core-vault

A vault for solvers to keep liquidity between HyperEvm and Hyper Core

## Building and Testing

This project requires `Node.js` version 22.10.0 or higher and `yarn` 4.6.0 or higher. Before building, install dependencies:

```bash
yarn install
```

To compile the contracts, run:

```bash
npx hardhat compile
```

To run tests, use:

```bash
npx hardhat test
```

## Deployment

Deployment scripts are located in the `deploy/` directory. You can deploy the contracts using Hardhat's deploy plugin.
Make sure to configure your network settings in `hardhat.config.ts` before deploying.

```bash
npx hardhat deploy --network <network-name>
```
