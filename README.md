# Lab 2PC + Blockchain Sepolia

Este projeto simula uma transferencia bancaria distribuida usando o protocolo
Two-Phase Commit (2PC) e registra a decisao final em um smart contract na rede
Sepolia.

## Objetivo

Simular uma transferencia de R$ 50 da Conta/Banco A para a Conta/Banco B:

1. O coordenador envia `PREPARE` para Banco A e Banco B.
2. Cada banco responde com voto `YES` ou `NO`.
3. O coordenador decide `COMMIT` se todos votarem `YES`; caso contrario decide `ABORT`.
4. A decisao final e registrada na blockchain Sepolia.

Neste lab, a blockchain funciona como trilha de auditoria publica e imutavel da
decisao tomada pelo coordenador 2PC.

## Arquitetura

```text
Cliente
  |
  v
Coordenador 2PC
  |          |
  v          v
Banco A    Banco B
  |
  v
Smart Contract Sepolia
```

## Estrutura

```text
.
├── src/
│   └── CommitLog.sol
├── script/
│   └── DeployCommitLog.s.sol
├── bankA.js
├── bankB.js
├── coordinator.js
├── foundry.toml
├── package.json
├── .env.example
└── README.md
```

## Pre-requisitos

- Node.js
- npm
- Foundry
- Carteira com ETH de teste na Sepolia
- Endpoint RPC da Sepolia, por exemplo Infura, Alchemy ou outro provedor

Instalacao do Foundry:

```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

## Configuracao

Instale as dependencias Node:

```bash
npm install
```

Crie o arquivo `.env` a partir do exemplo:

```bash
cp .env.example .env
```

Preencha as variaveis:

```bash
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/SUA_CHAVE
PRIVATE_KEY=0xSUA_PRIVATE_KEY
CONTRACT_ADDRESS=

TRANSACTION_AMOUNT=50
TRANSACTION_PREFIX=tx

BANK_A_HOST=127.0.0.1
BANK_A_PORT=5001
BANK_A_INITIAL_BALANCE=100

BANK_B_HOST=127.0.0.1
BANK_B_PORT=5002
BANK_B_INITIAL_BALANCE=20
```

O arquivo `.env` contem chave privada e nao deve ser versionado. Ele ja esta no
`.gitignore`. O arquivo `.env.example` fica no repositorio apenas como modelo.

## Smart Contract

O contrato `CommitLog` armazena:

- `transactionId`: identificador da transacao, no formato `tx-...`
- `decision`: `1` para `COMMIT` ou `2` para `ABORT`
- `timestamp`: horario do bloco
- `coordinator`: endereco que registrou a decisao
- `amount`: valor transferido

O enum de decisao e:

```text
0 = UNKNOWN
1 = COMMIT
2 = ABORT
```

## Compilar o contrato

```bash
forge build
```

## Deploy na Sepolia

Carregue as variaveis do `.env`:

```bash
source .env
```

Rode o deploy:

```bash
npm run deploy:sepolia
```

Ao final, o Foundry exibira o endereco do contrato. Copie esse endereco e
atualize o `.env`:

```bash
CONTRACT_ADDRESS=0xENDERECO_DO_CONTRATO
```

Exemplo de contrato usado no teste:

```text
0x7D3dFe09E193A7b8edE760971a834ece67613e2D
```

## Rodar o lab

Abra tres terminais.

Terminal 1:

```bash
npm run bank:a
```

Terminal 2:

```bash
npm run bank:b
```

Terminal 3:

```bash
npm run coordinator
```

O coordenador exibira:

- o identificador da transacao, por exemplo `tx-1779882909100`
- os votos dos bancos
- a decisao final
- o hash da transacao na Sepolia

Exemplo de execucao:

```text
Iniciando transacao tx-1779882909100
Transferencia: Banco A -> Banco B | Valor: 50
[Coordenador] Voto de Banco A: YES
[Coordenador] Voto de Banco B: YES
[Coordenador] Decisao final: COMMIT
Hash da transacao: 0xbc88999b4d25217a28d7abbc21fa1b43aec84cbfa88fa70d8512b8199e5103e6
```

## Consultar o registro na blockchain

Use o `transactionId` gerado pelo coordenador:

```bash
cast call $CONTRACT_ADDRESS \
  "records(string)(string,uint8,uint256,address,uint256)" \
  "tx-1779882909100" \
  --rpc-url $SEPOLIA_RPC_URL
```

Exemplo de retorno:

```text
"tx-1779882909100"
1
1779882912
0x8195E083173a7b3230e1602f395f26E7981C848e
50
```

Campos retornados:

```text
transactionId
decision
timestamp
coordinator
amount
```

## Testar ABORT

Para forcar um `ABORT`, altere no `.env`:

```bash
TRANSACTION_AMOUNT=150
```

Como o Banco A inicia com saldo `100`, ele votara `NO`. O coordenador decidira
`ABORT`, nenhum saldo sera alterado, e a decisao tambem sera registrada na
Sepolia.

## Scripts disponiveis

```bash
npm run bank:a          # inicia o Banco A
npm run bank:b          # inicia o Banco B
npm run coordinator     # executa o coordenador 2PC
npm run build:contract  # compila o contrato com Foundry
npm run deploy:sepolia  # faz deploy do contrato na Sepolia
```
