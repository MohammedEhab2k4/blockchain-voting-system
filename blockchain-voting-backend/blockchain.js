const crypto = require("crypto");

class Block {
  constructor(index, previousHash, vote) {
    this.index = index;
    this.timestamp = new Date().toISOString();
    this.vote = vote; // { voter_id, candidate_id, election_id }
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
  }

  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(
        this.index +
        this.timestamp +
        JSON.stringify(this.vote) +
        this.previousHash
      )
      .digest("hex");
  }
}

class Blockchain {
  constructor() {
    this.chain = [this.createGenesisBlock()];
  }

  createGenesisBlock() {
    return new Block(0, "0", { info: "Genesis Block" });
  }

  getLastBlock() {
    return this.chain[this.chain.length - 1];
  }

  addVote(vote) {
    const newBlock = new Block(
      this.chain.length,
      this.getLastBlock().hash,
      vote
    );
    this.chain.push(newBlock);
    return newBlock;
  }

  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const current = this.chain[i];
      const previous = this.chain[i - 1];

      // Check if hash is still valid
      if (current.hash !== current.calculateHash()) {
        return false;
      }

      // Check if chain is properly linked
      if (current.previousHash !== previous.hash) {
        return false;
      }
    }
    return true;
  }

  getChain() {
    return this.chain;
  }
}

// Single instance shared across the app
const votingBlockchain = new Blockchain();

module.exports = votingBlockchain;