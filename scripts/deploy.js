const { ethers, upgrades } = require("hardhat");

async function main() {
  console.log("Starting CreatorCoin platform deployment...");
  
  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // Configuration
  const TRUSTED_FORWARDER = process.env.TRUSTED_FORWARDER || ethers.constants.AddressZero;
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
    const coinLogic = await CreatorCoin.deploy();
    await coinLogic.deployed();
    console.log("CreatorCoin logic deployed at:", coinLogic.address);

    // 2. Deploy CreatorCoinFactory as upgradeable proxy
    console.log("\n2. Deploying CreatorCoinFactory...");
    const CreatorCoinFactory = await ethers.getContractFactory("CreatorCoinFactory");
    const factory = await upgrades.deployProxy(
      CreatorCoinFactory,
      [
        coinLogic.address,
        TRUSTED_FORWARDER,
        PROTOCOL_TREASURY,
        PROTOCOL_FEE_BPS
      ],
      {
        initializer: "initialize",
        kind: "uups"
      }
    );
    await factory.deployed();
    console.log("CreatorCoinFactory proxy deployed at:", factory.address);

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
        ethers.utils.parseEther("1000000") // 1M tokens
      );
      
      const receipt = await sampleTx.wait();
      const event = receipt.events?.find(e => e.event === "CreatorCoinDeployed");
      
      if (event) {
        console.log("Sample coin deployed at:", event.args.coin);
        console.log("Sample coin creator:", event.args.creator);
        console.log("Sample coin name:", event.args.name);
        console.log("Sample coin symbol:", event.args.symbol);
      }
    }

    // 5. Generate deployment summary
    console.log("\n" + "=".repeat(60));
    console.log("DEPLOYMENT SUMMARY");
    console.log("=".repeat(60));
    console.log("Network:", (await ethers.provider.getNetwork()).name);
    console.log("Chain ID:", (await ethers.provider.getNetwork()).chainId);
    console.log("Deployer:", deployer.address);
    console.log("CreatorCoin Logic:", coinLogic.address);
    console.log("CreatorCoinFactory:", factory.address);
    console.log("Gas Used: ~", receipt ? receipt.gasUsed.toString() : "N/A");
    
    // 6. Save deployment addresses to file
    const fs = require("fs");
    const deploymentData = {
      network: (await ethers.provider.getNetwork()).name,
      chainId: (await ethers.provider.getNetwork()).chainId,
      deployer: deployer.address,
      creatorCoinLogic: coinLogic.address,
      creatorCoinFactory: factory.address,
      protocolTreasury: PROTOCOL_TREASURY,
      protocolFeeBps: PROTOCOL_FEE_BPS,
      trustedForwarder: TRUSTED_FORWARDER,
      deployedAt: new Date().toISOString()
    };
    
    fs.writeFileSync(
      `deployments/${(await ethers.provider.getNetwork()).name}.json`,
      JSON.stringify(deploymentData, null, 2)
    );
    
    console.log("\nDeployment data saved to deployments/" + (await ethers.provider.getNetwork()).name + ".json");
    
    // 7. Environment variables for frontend
    console.log("\n" + "=".repeat(60));
    console.log("FRONTEND ENVIRONMENT VARIABLES");
    console.log("=".repeat(60));
    console.log(`VITE_FACTORY_ADDRESS=${factory.address}`);
    console.log(`VITE_LOGIC_ADDRESS=${coinLogic.address}`);
    console.log(`VITE_PROTOCOL_TREASURY=${PROTOCOL_TREASURY}`);
    console.log(`VITE_PROTOCOL_FEE_BPS=${PROTOCOL_FEE_BPS}`);
    
    console.log("\nDeployment completed successfully! 🚀");

  } catch (error) {
    console.error("Deployment failed:", error);
    process.exit(1);
  }
}

// Handle script execution
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { main };
