require("dotenv").config();

const net = require("net");

const host = process.env.BANK_A_HOST || "127.0.0.1";
const port = Number(process.env.BANK_A_PORT || 5001);
let balance = Number(process.env.BANK_A_INITIAL_BALANCE || 100);

function send(socket, payload) {
  socket.write(JSON.stringify(payload));
}

function handlePrepare(socket, msg) {
  console.log("[Banco A] PREPARE recebido");

  if (balance >= msg.amount) {
    send(socket, { vote: "YES" });
    return;
  }

  send(socket, { vote: "NO" });
}

function handleCommit(socket, msg) {
  balance -= msg.amount;
  console.log(`[Banco A] COMMIT. Novo saldo: ${balance}`);
  send(socket, { status: "OK" });
}

function handleAbort(socket) {
  console.log("[Banco A] ABORT. Nenhuma alteracao feita.");
  send(socket, { status: "OK" });
}

const server = net.createServer((socket) => {
  socket.on("data", (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === "PREPARE") {
      handlePrepare(socket, msg);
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
  console.log(`[Banco A] Escutando em ${host}:${port}`);
  console.log(`[Banco A] Saldo inicial: ${balance}`);
});
