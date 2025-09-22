
import hre from "hardhat";
const { ethers, upgrades } = hre;
import fs from "fs";

async function main() {
  console.log("Starting CreatorCoin platform deployment...");
  
  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  // Configuration
  const TRUSTED_FORWARDER = process.env.TRUSTED_FORWARDER || ethers.ZeroAddress;
  const PROTOCOL_TREASURY = process.env.PROTOCOL_TREASURY || deployer.address;
  const PROTOCOL_FEE_BPS = process.env.PROTOCOL_FEE_BPS || 100; // 1%

  console.log("Deployment configuration:");
  console.log("- Trusted Forwarder:", TRUSTED_FORWARDER);
  console.log("- Protocol Treasury:", PROTOCOL_TREASURY);
  console.log("- Protocol Fee:", PROTOCOL_FEE_BPS, "bps");

  try {
    // 1. Deploy CreatorCoin logic contract (implementation)
    console.log("\n1. Deploying CreatorCoin logic contract...");
    const CreatorCoin = await ethers.getContractFactory("CreatorCoin");
    const coinLogic = await CreatorCoin.deploy(TRUSTED_FORWARDER);
    await coinLogic.waitForDeployment();
    const coinLogicAddress = await coinLogic.getAddress();
    console.log("CreatorCoin logic deployed at:", coinLogicAddress);

    // 2. Deploy CreatorCoinFactory as upgradeable proxy
    console.log("\n2. Deploying CreatorCoinFactory...");
    const CreatorCoinFactory = await ethers.getContractFactory("CreatorCoinFactory");
    const factory = await upgrades.deployProxy(
      CreatorCoinFactory,
      [
        coinLogicAddress,
        TRUSTED_FORWARDER,
        PROTOCOL_TREASURY,
        PROTOCOL_FEE_BPS
      ],
      {
        initializer: "initialize",
        kind: "uups",
        constructorArgs: [TRUSTED_FORWARDER]
      }
    );
    await factory.waitForDeployment();
    const factoryAddress = await factory.getAddress();
    console.log("CreatorCoinFactory proxy deployed at:", factoryAddress);

    // 3. Verify deployment
    console.log("\n3. Verifying deployment...");
    const logicAddress = await factory.logicImplementation();
    const treasuryAddress = await factory.protocolTreasury();
    const feeBps = await factory.protocolFeeBps();
    
    console.log("Factory configuration:");
    console.log("- Logic Implementation:", logicAddress);
    console.log("- Protocol Treasury:", treasuryAddress);
    console.log("- Protocol Fee BPS:", feeBps.toString());

    // 4. Test deployment with a sample coin
    if (process.env.DEPLOY_SAMPLE_COIN === "true") {
      console.log("\n4. Deploying sample creator coin...");
      
      const sampleTx = await factory.createCreatorCoin(
        "Sample Creator Token",
        "SCT",
        "ipfs://QmSampleHashForTesting123456789",
        200, // 2% creator fee
        ethers.parseEther("1000000") // 1M tokens
      );
      
      const receipt = await sampleTx.wait();
      const event = receipt.logs?.find(log => {
        try {
          const parsed = factory.interface.parseLog(log);
          return parsed.name === "CreatorCoinDeployed";
        } catch {
          return false;
        }
      });
      
      if (event) {
        const parsed = factory.interface.parseLog(event);
        console.log("Sample coin deployed at:", parsed.args.coin);
        console.log("Sample coin creator:", parsed.args.creator);
        console.log("Sample coin name:", parsed.args.name);
        console.log("Sample coin symbol:", parsed.args.symbol);
      }
    }

    // 5. Generate deployment summary
    const network = await ethers.provider.getNetwork();
    console.log("\n" + "=".repeat(60));
    console.log("DEPLOYMENT SUMMARY");
    console.log("=".repeat(60));
    console.log("Network:", network.name);
    console.log("Chain ID:", network.chainId.toString());
    console.log("Deployer:", deployer.address);
    console.log("CreatorCoin Logic:", coinLogicAddress);
    console.log("CreatorCoinFactory:", factoryAddress);
    
    // 6. Save deployment addresses to file
    const deploymentData = {
      network: network.name,
      chainId: network.chainId.toString(),
      deployer: deployer.address,
      creatorCoinLogic: coinLogicAddress,
      creatorCoinFactory: factoryAddress,
      protocolTreasury: PROTOCOL_TREASURY,
      protocolFeeBps: PROTOCOL_FEE_BPS,
      trustedForwarder: TRUSTED_FORWARDER,
      deployedAt: new Date().toISOString()
    };
    
    // Create deployments directory if it doesn't exist
    if (!fs.existsSync("deployments")) {
      fs.mkdirSync("deployments");
    }
    
    fs.writeFileSync(
      `deployments/${network.name}.json`,
      JSON.stringify(deploymentData, null, 2)
    );
    
    console.log("\nDeployment data saved to deployments/" + network.name + ".json");
    
    // 7. Environment variables for frontend
    console.log("\n" + "=".repeat(60));
    console.log("FRONTEND ENVIRONMENT VARIABLES");
    console.log("=".repeat(60));
    console.log(`VITE_FACTORY_ADDRESS=${factoryAddress}`);
    console.log(`VITE_LOGIC_ADDRESS=${coinLogicAddress}`);
    console.log(`VITE_PROTOCOL_TREASURY=${PROTOCOL_TREASURY}`);
    console.log(`VITE_PROTOCOL_FEE_BPS=${PROTOCOL_FEE_BPS}`);
    
    console.log("\nDeployment completed successfully! 🚀");

  } catch (error) {
    console.error("Deployment failed:", error);
    process.exit(1);
  }
}

// Handle script execution
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

export { main };
