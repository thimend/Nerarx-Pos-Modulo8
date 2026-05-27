require("dotenv").config();

const net = require("net");
const { ethers } = require("ethers");

const participants = [
  {
    name: "Banco A",
    host: process.env.BANK_A_HOST || "127.0.0.1",
    port: Number(process.env.BANK_A_PORT || 5001),
  },
  {
    name: "Banco B",
    host: process.env.BANK_B_HOST || "127.0.0.1",
    port: Number(process.env.BANK_B_PORT || 5002),
  },
];

const abi = [
  "function recordDecision(string transactionId, uint8 decision, uint256 amount) public",
  "function getDecision(string transactionId) public view returns (uint8)",
];

function requiredEnv(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Configure ${name} no arquivo .env`);
  }

  return value;
}

function createContract() {
  const provider = new ethers.JsonRpcProvider(requiredEnv("SEPOLIA_RPC_URL"));
  const wallet = new ethers.Wallet(requiredEnv("PRIVATE_KEY"), provider);

  return new ethers.Contract(requiredEnv("CONTRACT_ADDRESS"), abi, wallet);
}

function sendMessage(participant, message) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();

    client.connect(participant.port, participant.host, () => {
      client.write(JSON.stringify(message));
    });

    client.on("data", (data) => {
      resolve(JSON.parse(data.toString()));
      client.destroy();
    });

    client.on("error", (error) => {
      reject(
        new Error(
          `Erro ao comunicar com ${participant.name} em ${participant.host}:${participant.port}: ${error.message}`
        )
      );
    });
  });
}

async function collectVotes(transactionId, amount) {
  const votes = [];

  for (const participant of participants) {
    const response = await sendMessage(participant, {
      type: "PREPARE",
      transactionId,
      amount,
    });

    console.log(`[Coordenador] Voto de ${participant.name}: ${response.vote}`);
    votes.push(response.vote);
  }

  return votes;
}

async function notifyDecision(transactionId, amount, decision) {
  for (const participant of participants) {
    await sendMessage(participant, {
      type: decision,
      transactionId,
      amount,
    });
  }
}

async function recordDecision(contract, transactionId, decision, amount) {
  const blockchainDecision = decision === "COMMIT" ? 1 : 2;

  console.log("[Coordenador] Registrando decisao na Sepolia...");

  const tx = await contract.recordDecision(
    transactionId,
    blockchainDecision,
    amount
  );
  await tx.wait();

  console.log("[Coordenador] Decisao registrada na blockchain.");
  console.log("Hash da transacao:", tx.hash);
}

async function run2PC() {
  const transactionPrefix = process.env.TRANSACTION_PREFIX || "tx";
  const transactionId = `${transactionPrefix}-${Date.now()}`;
  const amount = Number(process.env.TRANSACTION_AMOUNT || 50);
  const contract = createContract();

  console.log(`\nIniciando transacao ${transactionId}`);
  console.log(`Transferencia: Banco A -> Banco B | Valor: ${amount}`);

  const votes = await collectVotes(transactionId, amount);
  const decision = votes.every((vote) => vote === "YES") ? "COMMIT" : "ABORT";

  console.log(`[Coordenador] Decisao final: ${decision}`);

  await notifyDecision(transactionId, amount, decision);
  await recordDecision(contract, transactionId, decision, amount);
}

run2PC().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
