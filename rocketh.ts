// ------------------------------------------------------------------------------------------------
// Typed Config
// ------------------------------------------------------------------------------------------------
import { UserConfig } from "rocketh";
export const config = {
  accounts: {
    deployer: {
      default: 0,
    },
  },
  data: {},
} as const satisfies UserConfig;

// ------------------------------------------------------------------------------------------------
// Imports and Re-exports
// ------------------------------------------------------------------------------------------------
// We regroup all what is needed for the deploy scripts
// so that they just need to import this file
// we add here the extension we need, so that they are available in the deploy scripts
// extensions are simply function that accept as their first argument the Environment
// by passing them to the setup function (see below) you get to access them through the environment object with type-safety
// this one provide a deploy function
import * as deployExtension from "@rocketh/deploy";
// this one provide read,execute functions
import * as readExecuteExtension from "@rocketh/read-execute";
// this one provide a deployViaProxy function that let you declaratively
//  deploy proxy based contracts
import * as deployProxyExtension from "@rocketh/proxy";

const extensions = {
  ...deployExtension,
  ...readExecuteExtension,
  ...deployProxyExtension,
};
// ------------------------------------------------------------------------------------------------
// we re-export the artifacts, so they are easily available from the alias
import * as artifacts from "./generated/artifacts/index.js";
export { artifacts };
// ------------------------------------------------------------------------------------------------
// we create the rocketh functions we need by passing the extensions to the
//  setup function
import { setup } from "rocketh";
const { deployScript, loadAndExecuteDeployments } = setup<
  typeof extensions,
  typeof config.accounts,
  typeof config.data
>(extensions);
// ------------------------------------------------------------------------------------------------
// we do the same for hardhat-deploy
import { setupHardhatDeploy } from "hardhat-deploy/helpers";
const { loadEnvironmentFromHardhat } = setupHardhatDeploy(extensions);
// ------------------------------------------------------------------------------------------------
// finally we export them
// - loadAndExecuteDeployments can be used in tests to ensure deployed contracts are available there
// - deployScript is the function used to create deploy script, see deploy/ folder
// - loadEnvironmentFromHardhat can be used in scripts and reuse hardhat network handling without deploying the contracts
export { loadAndExecuteDeployments, deployScript, loadEnvironmentFromHardhat };
