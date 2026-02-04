'use strict';

const { CustodyContract } = require('./lib/custody-contract');
const { DecisionContract } = require('./lib/decision-contract');
const { TrustContract } = require('./lib/trust-contract');

module.exports.CustodyContract = CustodyContract;
module.exports.DecisionContract = DecisionContract;
module.exports.TrustContract = TrustContract;

module.exports.contracts = [CustodyContract, DecisionContract, TrustContract];