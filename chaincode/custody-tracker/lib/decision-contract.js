'use strict';

const { Contract } = require('fabric-contract-api');
const crypto = require('crypto');

class DecisionContract extends Contract {

    constructor() {
        super('DecisionContract');
    }

    /**
     * Record a consolidation decision
     * @param {Context} ctx - The transaction context
     * @param {string} decisionId - The decision identifier
     * @param {string} parcelId - The parcel identifier
     * @param {string} vehicleId - The vehicle identifier (null for rejections)
     * @param {string} decision - The decision type ('APPROVE' or 'REJECT')
     * @param {string} constraintAnalysis - Constraint analysis results (JSON string)
     * @param {string} approver - The approver identifier
     * @param {string} metadata - Additional metadata (JSON string)
     * @returns {string} The decision record
     */
    async recordConsolidationDecision(ctx, decisionId, parcelId, vehicleId, decision, constraintAnalysis, approver, metadata) {
        console.info('============= START : Record Consolidation Decision ===========');

        // Validate inputs
        if (!decisionId || !parcelId || !decision || !approver) {
            throw new Error('Decision ID, parcel ID, decision, and approver are required');
        }

        if (!['APPROVE', 'REJECT'].includes(decision)) {
            throw new Error('Decision must be either APPROVE or REJECT');
        }

        // Get current timestamp
        const timestamp = new Date().toISOString();
        
        // Get transaction ID for audit trail
        const txId = ctx.stub.getTxID();

        // Parse constraint analysis and metadata
        let parsedConstraintAnalysis, parsedMetadata;
        try {
            parsedConstraintAnalysis = constraintAnalysis ? JSON.parse(constraintAnalysis) : {};
            parsedMetadata = metadata ? JSON.parse(metadata) : {};
        } catch (error) {
            throw new Error('Invalid JSON format for constraint analysis or metadata');
        }

        // Create decision record
        const decisionRecord = {
            decisionId,
            parcelId,
            vehicleId: vehicleId || null,
            decision,
            constraintAnalysis: parsedConstraintAnalysis,
            approver,
            metadata: parsedMetadata,
            timestamp,
            txId,
            eventType: 'CONSOLIDATION_DECISION',
            signature: this._generateDecisionSignature(decisionId, parcelId, decision, approver, timestamp)
        };

        // Store the decision record
        await ctx.stub.putState(decisionId, Buffer.from(JSON.stringify(decisionRecord)));

        // Create composite keys for queries
        const parcelDecisionKey = ctx.stub.createCompositeKey('parcel-decisions', [parcelId, timestamp]);
        await ctx.stub.putState(parcelDecisionKey, Buffer.from(decisionId));

        const approverDecisionKey = ctx.stub.createCompositeKey('approver-decisions', [approver, timestamp]);
        await ctx.stub.putState(approverDecisionKey, Buffer.from(decisionId));

        if (vehicleId) {
            const vehicleDecisionKey = ctx.stub.createCompositeKey('vehicle-decisions', [vehicleId, timestamp]);
            await ctx.stub.putState(vehicleDecisionKey, Buffer.from(decisionId));
        }

        // Emit event
        ctx.stub.setEvent('ConsolidationDecisionRecorded', Buffer.from(JSON.stringify({
            decisionId,
            parcelId,
            vehicleId,
            decision,
            approver,
            timestamp
        })));

        console.info('============= END : Record Consolidation Decision ===========');
        return JSON.stringify(decisionRecord);
    }

    /**
     * Get decision by ID
     * @param {Context} ctx - The transaction context
     * @param {string} decisionId - The decision identifier
     * @returns {string} The decision record
     */
    async getDecision(ctx, decisionId) {
        const decisionAsBytes = await ctx.stub.getState(decisionId);
        if (!decisionAsBytes || decisionAsBytes.length === 0) {
            throw new Error(`Decision ${decisionId} does not exist`);
        }
        return decisionAsBytes.toString();
    }

    /**
     * Get all decisions for a parcel
     * @param {Context} ctx - The transaction context
     * @param {string} parcelId - The parcel identifier
     * @returns {string} Array of decision records
     */
    async getParcelDecisions(ctx, parcelId) {
        console.info('============= START : Get Parcel Decisions ===========');

        const iterator = await ctx.stub.getStateByPartialCompositeKey('parcel-decisions', [parcelId]);
        const decisions = [];

        let result = await iterator.next();
        while (!result.done) {
            const decisionId = result.value.value.toString();
            const decisionRecord = await this.getDecision(ctx, decisionId);
            decisions.push(JSON.parse(decisionRecord));
            result = await iterator.next();
        }

        await iterator.close();

        // Sort by timestamp
        decisions.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        console.info('============= END : Get Parcel Decisions ===========');
        return JSON.stringify(decisions);
    }

    /**
     * Get all decisions by an approver
     * @param {Context} ctx - The transaction context
     * @param {string} approver - The approver identifier
     * @returns {string} Array of decision records
     */
    async getApproverDecisions(ctx, approver) {
        console.info('============= START : Get Approver Decisions ===========');

        const iterator = await ctx.stub.getStateByPartialCompositeKey('approver-decisions', [approver]);
        const decisions = [];

        let result = await iterator.next();
        while (!result.done) {
            const decisionId = result.value.value.toString();
            const decisionRecord = await this.getDecision(ctx, decisionId);
            decisions.push(JSON.parse(decisionRecord));
            result = await iterator.next();
        }

        await iterator.close();

        // Sort by timestamp (most recent first)
        decisions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        console.info('============= END : Get Approver Decisions ===========');
        return JSON.stringify(decisions);
    }

    /**
     * Get all decisions for a vehicle
     * @param {Context} ctx - The transaction context
     * @param {string} vehicleId - The vehicle identifier
     * @returns {string} Array of decision records
     */
    async getVehicleDecisions(ctx, vehicleId) {
        console.info('============= START : Get Vehicle Decisions ===========');

        const iterator = await ctx.stub.getStateByPartialCompositeKey('vehicle-decisions', [vehicleId]);
        const decisions = [];

        let result = await iterator.next();
        while (!result.done) {
            const decisionId = result.value.value.toString();
            const decisionRecord = await this.getDecision(ctx, decisionId);
            decisions.push(JSON.parse(decisionRecord));
            result = await iterator.next();
        }

        await iterator.close();

        // Sort by timestamp
        decisions.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        console.info('============= END : Get Vehicle Decisions ===========');
        return JSON.stringify(decisions);
    }

    /**
     * Query decisions by criteria
     * @param {Context} ctx - The transaction context
     * @param {string} queryString - The query criteria (JSON string)
     * @returns {string} Array of decision records
     */
    async queryDecisions(ctx, queryString) {
        console.info('============= START : Query Decisions ===========');

        const iterator = await ctx.stub.getQueryResult(queryString);
        const results = [];

        let result = await iterator.next();
        while (!result.done) {
            const record = JSON.parse(result.value.value.toString());
            results.push(record);
            result = await iterator.next();
        }

        await iterator.close();

        console.info('============= END : Query Decisions ===========');
        return JSON.stringify(results);
    }

    /**
     * Get decision statistics for a time period
     * @param {Context} ctx - The transaction context
     * @param {string} startDate - Start date (ISO string)
     * @param {string} endDate - End date (ISO string)
     * @returns {string} Decision statistics
     */
    async getDecisionStatistics(ctx, startDate, endDate) {
        console.info('============= START : Get Decision Statistics ===========');

        const queryString = JSON.stringify({
            selector: {
                eventType: 'CONSOLIDATION_DECISION',
                timestamp: {
                    $gte: startDate,
                    $lte: endDate
                }
            }
        });

        const iterator = await ctx.stub.getQueryResult(queryString);
        const decisions = [];

        let result = await iterator.next();
        while (!result.done) {
            const record = JSON.parse(result.value.value.toString());
            decisions.push(record);
            result = await iterator.next();
        }

        await iterator.close();

        // Calculate statistics
        const stats = {
            totalDecisions: decisions.length,
            approvedDecisions: decisions.filter(d => d.decision === 'APPROVE').length,
            rejectedDecisions: decisions.filter(d => d.decision === 'REJECT').length,
            approvalRate: 0,
            uniqueParcels: new Set(decisions.map(d => d.parcelId)).size,
            uniqueVehicles: new Set(decisions.filter(d => d.vehicleId).map(d => d.vehicleId)).size,
            uniqueApprovers: new Set(decisions.map(d => d.approver)).size,
            period: {
                startDate,
                endDate
            }
        };

        if (stats.totalDecisions > 0) {
            stats.approvalRate = (stats.approvedDecisions / stats.totalDecisions * 100).toFixed(2);
        }

        console.info('============= END : Get Decision Statistics ===========');
        return JSON.stringify(stats);
    }

    /**
     * Verify decision integrity
     * @param {Context} ctx - The transaction context
     * @param {string} decisionId - The decision identifier
     * @returns {string} Verification result
     */
    async verifyDecisionIntegrity(ctx, decisionId) {
        console.info('============= START : Verify Decision Integrity ===========');

        const decisionRecord = JSON.parse(await this.getDecision(ctx, decisionId));

        const verification = {
            decisionId,
            isValid: true,
            checks: {
                hasRequiredFields: this._hasRequiredDecisionFields(decisionRecord),
                isSignatureValid: this._verifyDecisionSignature(decisionRecord),
                isDecisionValid: ['APPROVE', 'REJECT'].includes(decisionRecord.decision),
                hasConstraintAnalysis: decisionRecord.constraintAnalysis && Object.keys(decisionRecord.constraintAnalysis).length > 0
            },
            errors: []
        };

        // Check each validation
        Object.entries(verification.checks).forEach(([check, isValid]) => {
            if (!isValid) {
                verification.isValid = false;
                verification.errors.push(`Failed ${check} validation`);
            }
        });

        console.info('============= END : Verify Decision Integrity ===========');
        return JSON.stringify(verification);
    }

    // Private helper methods

    _generateDecisionSignature(decisionId, parcelId, decision, approver, timestamp) {
        const data = `${decisionId}:${parcelId}:${decision}:${approver}:${timestamp}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    _verifyDecisionSignature(decisionRecord) {
        const expectedSignature = this._generateDecisionSignature(
            decisionRecord.decisionId,
            decisionRecord.parcelId,
            decisionRecord.decision,
            decisionRecord.approver,
            decisionRecord.timestamp
        );
        return decisionRecord.signature === expectedSignature;
    }

    _hasRequiredDecisionFields(decisionRecord) {
        const requiredFields = ['decisionId', 'parcelId', 'decision', 'approver', 'timestamp', 'eventType'];
        return requiredFields.every(field => 
            decisionRecord.hasOwnProperty(field) && 
            decisionRecord[field] !== null && 
            decisionRecord[field] !== ''
        );
    }
}

module.exports.DecisionContract = DecisionContract;