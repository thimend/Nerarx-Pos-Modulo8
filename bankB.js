require("dotenv").config();

const net = require("net");

const host = process.env.BANK_B_HOST || "127.0.0.1";
const port = Number(process.env.BANK_B_PORT || 5002);
let balance = Number(process.env.BANK_B_INITIAL_BALANCE || 20);

function send(socket, payload) {
  socket.write(JSON.stringify(payload));
}

function handlePrepare(socket) {
  console.log("[Banco B] PREPARE recebido");
  send(socket, { vote: "YES" });
}

function handleCommit(socket, msg) {
  balance += msg.amount;
  console.log(`[Banco B] COMMIT. Novo saldo: ${balance}`);
  send(socket, { status: "OK" });
}

function handleAbort(socket) {
  console.log("[Banco B] ABORT. Nenhuma alteracao feita.");
  send(socket, { status: "OK" });
}

const server = net.createServer((socket) => {
  socket.on("data", (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === "PREPARE") {
      handlePrepare(socket);
      return;
    }

    if (msg.type === "COMMIT") {
      handleCommit(socket, msg);
      return;
    }

    if (msg.type === "ABORT") {
      handleAbort(socket);
    }
  });
});

server.listen(port, host, () => {
  console.log(`[Banco B] Escutando em ${host}:${port}`);
  console.log(`[Banco B] Saldo inicial: ${balance}`);
});
