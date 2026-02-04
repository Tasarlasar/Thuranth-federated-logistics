'use strict';

const { Contract } = require('fabric-contract-api');
const crypto = require('crypto');

class TrustContract extends Contract {

    constructor() {
        super('TrustContract');
    }

    /**
     * Record a trust score update
     * @param {Context} ctx - The transaction context
     * @param {string} partnerId - The partner identifier
     * @param {string} scoreData - Trust score data (JSON string)
     * @param {string} evidence - Performance evidence (JSON string)
     * @param {string} calculatedBy - Who calculated the score
     * @returns {string} The trust score record
     */
    async recordTrustScore(ctx, partnerId, scoreData, evidence, calculatedBy) {
        console.info('============= START : Record Trust Score ===========');

        // Validate inputs
        if (!partnerId || !scoreData || !calculatedBy) {
            throw new Error('Partner ID, score data, and calculated by are required');
        }

        // Generate unique score record ID
        const scoreId = this._generateScoreId(partnerId);
        
        // Get current timestamp
        const timestamp = new Date().toISOString();
        
        // Get transaction ID for audit trail
        const txId = ctx.stub.getTxID();

        // Parse score data and evidence
        let parsedScoreData, parsedEvidence;
        try {
            parsedScoreData = JSON.parse(scoreData);
            parsedEvidence = evidence ? JSON.parse(evidence) : [];
        } catch (error) {
            throw new Error('Invalid JSON format for score data or evidence');
        }

        // Validate score data structure
        if (!this._isValidScoreData(parsedScoreData)) {
            throw new Error('Invalid score data structure');
        }

        // Create trust score record
        const trustScoreRecord = {
            scoreId,
            partnerId,
            score: parsedScoreData.score,
            components: parsedScoreData.components,
            evidence: parsedEvidence,
            calculatedBy,
            timestamp,
            validUntil: parsedScoreData.validUntil || this._calculateValidUntil(timestamp),
            txId,
            eventType: 'TRUST_SCORE_UPDATE',
            signature: this._generateTrustSignature(scoreId, partnerId, parsedScoreData.score, timestamp)
        };

        // Store the trust score record
        await ctx.stub.putState(scoreId, Buffer.from(JSON.stringify(trustScoreRecord)));

        // Create composite keys for queries
        const partnerScoreKey = ctx.stub.createCompositeKey('partner-scores', [partnerId, timestamp]);
        await ctx.stub.putState(partnerScoreKey, Buffer.from(scoreId));

        // Update current score pointer
        const currentScoreKey = `current-score-${partnerId}`;
        await ctx.stub.putState(currentScoreKey, Buffer.from(scoreId));

        // Emit event
        ctx.stub.setEvent('TrustScoreUpdated', Buffer.from(JSON.stringify({
            scoreId,
            partnerId,
            score: parsedScoreData.score,
            timestamp
        })));

        console.info('============= END : Record Trust Score ===========');
        return JSON.stringify(trustScoreRecord);
    }

    /**
     * Get trust score by ID
     * @param {Context} ctx - The transaction context
     * @param {string} scoreId - The score identifier
     * @returns {string} The trust score record
     */
    async getTrustScore(ctx, scoreId) {
        const scoreAsBytes = await ctx.stub.getState(scoreId);
        if (!scoreAsBytes || scoreAsBytes.length === 0) {
            throw new Error(`Trust score ${scoreId} does not exist`);
        }
        return scoreAsBytes.toString();
    }

    /**
     * Get current trust score for a partner
     * @param {Context} ctx - The transaction context
     * @param {string} partnerId - The partner identifier
     * @returns {string} The current trust score record
     */
    async getCurrentTrustScore(ctx, partnerId) {
        const currentScoreKey = `current-score-${partnerId}`;
        const currentScoreIdBytes = await ctx.stub.getState(currentScoreKey);
        
        if (!currentScoreIdBytes || currentScoreIdBytes.length === 0) {
            throw new Error(`No trust score found for partner ${partnerId}`);
        }

        const currentScoreId = currentScoreIdBytes.toString();
        return await this.getTrustScore(ctx, currentScoreId);
    }

    /**
     * Get trust score history for a partner
     * @param {Context} ctx - The transaction context
     * @param {string} partnerId - The partner identifier
     * @returns {string} Array of trust score records
     */
    async getPartnerTrustHistory(ctx, partnerId) {
        console.info('============= START : Get Partner Trust History ===========');

        const iterator = await ctx.stub.getStateByPartialCompositeKey('partner-scores', [partnerId]);
        const history = [];

        let result = await iterator.next();
        while (!result.done) {
            const scoreId = result.value.value.toString();
            const scoreRecord = await this.getTrustScore(ctx, scoreId);
            history.push(JSON.parse(scoreRecord));
            result = await iterator.next();
        }

        await iterator.close();

        // Sort by timestamp (most recent first)
        history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        console.info('============= END : Get Partner Trust History ===========');
        return JSON.stringify(history);
    }

    /**
     * Record performance evidence
     * @param {Context} ctx - The transaction context
     * @param {string} partnerId - The partner identifier
     * @param {string} evidenceData - Performance evidence (JSON string)
     * @returns {string} The evidence record
     */
    async recordPerformanceEvidence(ctx, partnerId, evidenceData) {
        console.info('============= START : Record Performance Evidence ===========');

        // Validate inputs
        if (!partnerId || !evidenceData) {
            throw new Error('Partner ID and evidence data are required');
        }

        // Generate unique evidence ID
        const evidenceId = this._generateEvidenceId(partnerId);
        
        // Get current timestamp
        const timestamp = new Date().toISOString();
        
        // Get transaction ID for audit trail
        const txId = ctx.stub.getTxID();

        // Parse evidence data
        let parsedEvidenceData;
        try {
            parsedEvidenceData = JSON.parse(evidenceData);
        } catch (error) {
            throw new Error('Invalid JSON format for evidence data');
        }

        // Create evidence record
        const evidenceRecord = {
            evidenceId,
            partnerId,
            evidenceType: parsedEvidenceData.type,
            data: parsedEvidenceData,
            timestamp,
            txId,
            eventType: 'PERFORMANCE_EVIDENCE',
            signature: this._generateEvidenceSignature(evidenceId, partnerId, timestamp)
        };

        // Store the evidence record
        await ctx.stub.putState(evidenceId, Buffer.from(JSON.stringify(evidenceRecord)));

        // Create composite key for partner evidence queries
        const partnerEvidenceKey = ctx.stub.createCompositeKey('partner-evidence', [partnerId, timestamp]);
        await ctx.stub.putState(partnerEvidenceKey, Buffer.from(evidenceId));

        // Emit event
        ctx.stub.setEvent('PerformanceEvidenceRecorded', Buffer.from(JSON.stringify({
            evidenceId,
            partnerId,
            evidenceType: parsedEvidenceData.type,
            timestamp
        })));

        console.info('============= END : Record Performance Evidence ===========');
        return JSON.stringify(evidenceRecord);
    }

    /**
     * Get performance evidence for a partner
     * @param {Context} ctx - The transaction context
     * @param {string} partnerId - The partner identifier
     * @param {string} evidenceType - Optional evidence type filter
     * @returns {string} Array of evidence records
     */
    async getPartnerEvidence(ctx, partnerId, evidenceType) {
        console.info('============= START : Get Partner Evidence ===========');

        const iterator = await ctx.stub.getStateByPartialCompositeKey('partner-evidence', [partnerId]);
        const evidence = [];

        let result = await iterator.next();
        while (!result.done) {
            const evidenceId = result.value.value.toString();
            const evidenceAsBytes = await ctx.stub.getState(evidenceId);
            const evidenceRecord = JSON.parse(evidenceAsBytes.toString());
            
            // Filter by evidence type if specified
            if (!evidenceType || evidenceRecord.evidenceType === evidenceType) {
                evidence.push(evidenceRecord);
            }
            
            result = await iterator.next();
        }

        await iterator.close();

        // Sort by timestamp (most recent first)
        evidence.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        console.info('============= END : Get Partner Evidence ===========');
        return JSON.stringify(evidence);
    }

    /**
     * Query trust scores by criteria
     * @param {Context} ctx - The transaction context
     * @param {string} queryString - The query criteria (JSON string)
     * @returns {string} Array of trust score records
     */
    async queryTrustScores(ctx, queryString) {
        console.info('============= START : Query Trust Scores ===========');

        const iterator = await ctx.stub.getQueryResult(queryString);
        const results = [];

        let result = await iterator.next();
        while (!result.done) {
            const record = JSON.parse(result.value.value.toString());
            results.push(record);
            result = await iterator.next();
        }

        await iterator.close();

        console.info('============= END : Query Trust Scores ===========');
        return JSON.stringify(results);
    }

    /**
     * Get trust score methodology
     * @param {Context} ctx - The transaction context
     * @returns {string} Trust score methodology
     */
    async getTrustScoreMethodology(ctx) {
        const methodology = {
            version: '1.0',
            description: 'Thuranth Trust Score Calculation Methodology',
            components: {
                deliveryPerformance: {
                    weight: 0.4,
                    description: 'On-time delivery rate and SLA compliance',
                    metrics: ['onTimeDeliveryRate', 'slaComplianceRate', 'averageDeliveryTime']
                },
                reliability: {
                    weight: 0.3,
                    description: 'Acceptance rate and completion rate',
                    metrics: ['acceptanceRate', 'completionRate', 'cancellationRate']
                },
                quality: {
                    weight: 0.2,
                    description: 'Customer feedback and damage rates',
                    metrics: ['customerRating', 'damageRate', 'complaintRate']
                },
                responsiveness: {
                    weight: 0.1,
                    description: 'Response time to requests and communication quality',
                    metrics: ['responseTime', 'communicationRating']
                }
            },
            calculation: 'Trust Score = Σ(Weight_i × Performance_i × Recency_Factor_i)',
            recencyFactor: 'Exponential decay with half-life of 30 days',
            scoreRange: {
                min: 0,
                max: 100,
                excellent: 90,
                good: 75,
                fair: 60,
                poor: 40
            },
            updateFrequency: 'Real-time with evidence recording'
        };

        return JSON.stringify(methodology);
    }

    /**
     * Verify trust score integrity
     * @param {Context} ctx - The transaction context
     * @param {string} scoreId - The score identifier
     * @returns {string} Verification result
     */
    async verifyTrustScoreIntegrity(ctx, scoreId) {
        console.info('============= START : Verify Trust Score Integrity ===========');

        const scoreRecord = JSON.parse(await this.getTrustScore(ctx, scoreId));

        const verification = {
            scoreId,
            isValid: true,
            checks: {
                hasRequiredFields: this._hasRequiredTrustFields(scoreRecord),
                isSignatureValid: this._verifyTrustSignature(scoreRecord),
                isScoreInRange: scoreRecord.score >= 0 && scoreRecord.score <= 100,
                hasValidComponents: this._hasValidComponents(scoreRecord.components),
                isNotExpired: new Date(scoreRecord.validUntil) > new Date()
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

        console.info('============= END : Verify Trust Score Integrity ===========');
        return JSON.stringify(verification);
    }

    // Private helper methods

    _generateScoreId(partnerId) {
        const timestamp = Date.now();
        const data = `score-${partnerId}-${timestamp}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    _generateEvidenceId(partnerId) {
        const timestamp = Date.now();
        const data = `evidence-${partnerId}-${timestamp}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    _generateTrustSignature(scoreId, partnerId, score, timestamp) {
        const data = `${scoreId}:${partnerId}:${score}:${timestamp}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    _generateEvidenceSignature(evidenceId, partnerId, timestamp) {
        const data = `${evidenceId}:${partnerId}:${timestamp}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    _verifyTrustSignature(scoreRecord) {
        const expectedSignature = this._generateTrustSignature(
            scoreRecord.scoreId,
            scoreRecord.partnerId,
            scoreRecord.score,
            scoreRecord.timestamp
        );
        return scoreRecord.signature === expectedSignature;
    }

    _isValidScoreData(scoreData) {
        return scoreData.hasOwnProperty('score') && 
               scoreData.hasOwnProperty('components') &&
               typeof scoreData.score === 'number' &&
               scoreData.score >= 0 && scoreData.score <= 100;
    }

    _hasRequiredTrustFields(scoreRecord) {
        const requiredFields = ['scoreId', 'partnerId', 'score', 'components', 'timestamp', 'eventType'];
        return requiredFields.every(field => 
            scoreRecord.hasOwnProperty(field) && 
            scoreRecord[field] !== null && 
            scoreRecord[field] !== ''
        );
    }

    _hasValidComponents(components) {
        const requiredComponents = ['deliveryPerformance', 'reliability', 'quality', 'responsiveness'];
        return requiredComponents.every(component => 
            components.hasOwnProperty(component) && 
            typeof components[component] === 'number'
        );
    }

    _calculateValidUntil(timestamp) {
        const date = new Date(timestamp);
        date.setDate(date.getDate() + 30); // Valid for 30 days
        return date.toISOString();
    }
}

module.exports.TrustContract = TrustContract;