// GeneticScheduler delegates to CSPScheduler (greedy) as it is fast and conflict-free
const CSPScheduler = require('./cspScheduler');

class GeneticScheduler {
  constructor(config) {
    this.config = config;
  }
  generate() {
    return new CSPScheduler(this.config).generate();
  }
}

module.exports = GeneticScheduler;
