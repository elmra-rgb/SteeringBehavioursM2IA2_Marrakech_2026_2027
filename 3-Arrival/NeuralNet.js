// NeuralNet.js – Feedforward Neural Network with Genetic Algorithm crossover/mutation
export class NeuralNet {
  constructor(inputNodes = 5, hiddenNodes = 6, outputNodes = 2) {
    this.inputNodes = inputNodes;
    this.hiddenNodes = hiddenNodes;
    this.outputNodes = outputNodes;

    this.wIH = this._randomMatrix(hiddenNodes, inputNodes);
    this.bH = this._randomArray(hiddenNodes);
    this.wHO = this._randomMatrix(outputNodes, hiddenNodes);
    this.bO = this._randomArray(outputNodes);
  }

  _randomMatrix(rows, cols) {
    return Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => Math.random() * 2 - 1)
    );
  }

  _randomArray(len) {
    return Array.from({ length: len }, () => Math.random() * 2 - 1);
  }

  predict(inputs) {
    const hidden = new Array(this.hiddenNodes);
    for (let i = 0; i < this.hiddenNodes; i++) {
      let sum = this.bH[i];
      for (let j = 0; j < this.inputNodes; j++) {
        sum += this.wIH[i][j] * (inputs[j] || 0);
      }
      hidden[i] = Math.tanh(sum);
    }

    const outputs = new Array(this.outputNodes);
    for (let i = 0; i < this.outputNodes; i++) {
      let sum = this.bO[i];
      for (let j = 0; j < this.hiddenNodes; j++) {
        sum += this.wHO[i][j] * hidden[j];
      }
      outputs[i] = Math.tanh(sum);
    }
    return outputs;
  }

  clone() {
    const copy = new NeuralNet(this.inputNodes, this.hiddenNodes, this.outputNodes);
    copy.wIH = this.wIH.map((r) => [...r]);
    copy.bH = [...this.bH];
    copy.wHO = this.wHO.map((r) => [...r]);
    copy.bO = [...this.bO];
    return copy;
  }

  mutate(rate = 0.15) {
    const mut = (v) => (Math.random() < rate ? Math.max(-2, Math.min(2, v + (Math.random() * 2 - 1) * 0.45)) : v);
    this.wIH = this.wIH.map((r) => r.map(mut));
    this.bH = this.bH.map(mut);
    this.wHO = this.wHO.map((r) => r.map(mut));
    this.bO = this.bO.map(mut);
  }
}

export default NeuralNet;
