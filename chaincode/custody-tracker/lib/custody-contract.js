'use strict';

const { Contract } = require('fabric-contract-api');
const crypto = require('crypto');

class CustodyContract extends Contract {

    constructor() {
        super('CustodyContract');
    }

    async initLedger(ctx) {
        console.info('============= START : Initialize Ledger ===========');
        console.info('============= END : Initialize Ledger ===========');
    }

    /**
     * Record a custody transfer event
     * @param {Context} ctx - The transaction context
     * @param {string} parcelId - The parcel identifier
     * @param {string} fromEntity - The entity transferring custody
     * @param {string} toEntity - The entity receiving custody
     * @param {string} location - The location of transfer (JSON string)
     * @param {string} metadata - Additional metadata (JSON string)
     * @returns {string} The custody transfer record
     */
    async recordCustodyTransfer(ctx, parcelId, fromEntity, toEntity, location, metadata) {
        console.info('============= START : Record Custody Transfer ===========');

        // Validate inputs
        if (!parcelId || !fromEntity || !toEntity) {
            throw new Error('Parcel ID, from entity, and to entity are required');
        }

        // Generate unique transfer ID
        const transferId = this._generateTransferId(parcelId, fromEntity, toEntity);
        
        // Get current timestamp
        const timestamp = new Date().toISOString();
        
        // Get transaction ID for audit trail
        const txId = ctx.stub.getTxID();
        
        // Parse location and metadata
        let parsedLocation, parsedMetadata;
        try {
            parsedLocation = location ? JSON.parse(location) : {};
            parsedMetadata = metadata ? JSON.parse(metadata) : {};
        } catch (error) {
            throw new Error('Invalid JSON format for location or metadata');
        }

        // Create custody transfer record
        const custodyTransfer = {
            transferId,
            parcelId,
            fromEntity,
            toEntity,
            location: parsedLocation,
            metadata: parsedMetadata,
            timestamp,
            txId,
            eventType: 'CUSTODY_TRANSFER',
            signature: this._generateSignature(transferId, parcelId, fromEntity, toEntity, timestamp)
        };

        // Store the custody transfer
        await ctx.stub.putState(transferId, Buffer.from(JSON.stringify(custodyTransfer)));

        // Create composite key for parcel history queries
        const parcelHistoryKey = ctx.stub.createCompositeKey('parcel-history', [parcelId, timestamp]);
        await ctx.stub.putState(parcelHistoryKey, Buffer.from(transferId));

        // Emit event
        ctx.stub.setEvent('CustodyTransferRecorded', Buffer.from(JSON.stringify({
            transferId,
            parcelId,
            fromEntity,
            toEntity,
            timestamp
        })));

        console.info('============= END : Record Custody Transfer ===========');
        return JSON.stringify(custodyTransfer);
    }

    /**
     * Get custody transfer by ID
     * @param {Context} ctx - The transaction context
     * @param {string} transferId - The transfer identifier
     * @returns {string} The custody transfer record
     */
    async getCustodyTransfer(ctx, transferId) {
        const transferAsBytes = await ctx.stub.getState(transferId);
        if (!transferAsBytes || transferAsBytes.length === 0) {
            throw new Error(`Custody transfer ${transferId} does not exist`);
        }
        return transferAsBytes.toString();
    }

    /**
     * Get complete custody history for a parcel
     * @param {Context} ctx - The transaction context
     * @param {string} parcelId - The parcel identifier
     * @returns {string} Array of custody transfer records
     */
    async getParcelCustodyHistory(ctx, parcelId) {
        console.info('============= START : Get Parcel Custody History ===========');

        const iterator = await ctx.stub.getStateByPartialCompositeKey('parcel-history', [parcelId]);
        const history = [];

        let result = await iterator.next();
        while (!result.done) {
            const transferId = result.value.value.toString();
            const transferRecord = await this.getCustodyTransfer(ctx, transferId);
            history.push(JSON.parse(transferRecord));
            result = await iterator.next();
        }

        await iterator.close();

        // Sort by timestamp
        history.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        console.info('============= END : Get Parcel Custody History ===========');
        return JSON.stringify(history);
    }

    /**
     * Get current custody holder for a parcel
     * @param {Context} ctx - The transaction context
     * @param {string} parcelId - The parcel identifier
     * @returns {string} The current custody holder
     */
    async getCurrentCustodyHolder(ctx, parcelId) {
        const historyJson = await this.getParcelCustodyHistory(ctx, parcelId);
        const history = JSON.parse(historyJson);
        
        if (history.length === 0) {
            throw new Error(`No custody history found for parcel ${parcelId}`);
        }

        // Return the most recent custody holder
        const latestTransfer = history[history.length - 1];
        return JSON.stringify({
            parcelId,
            currentHolder: latestTransfer.toEntity,
            lastTransferTime: latestTransfer.timestamp,
            transferId: latestTransfer.transferId
        });
    }

    /**
     * Verify custody chain integrity
     * @param {Context} ctx - The transaction context
     * @param {string} parcelId - The parcel identifier
     * @returns {string} Verification result
     */
    async verifyCustodyChain(ctx, parcelId) {
        console.info('============= START : Verify Custody Chain ===========');

        const historyJson = await this.getParcelCustodyHistory(ctx, parcelId);
        const history = JSON.parse(historyJson);

        if (history.length === 0) {
            return JSON.stringify({
                parcelId,
                isValid: false,
                error: 'No custody history found'
            });
        }

        const verification = {
            parcelId,
            isValid: true,
            totalTransfers: history.length,
            verificationDetails: [],
            errors: []
        };

        // Verify each transfer
        for (let i = 0; i < history.length; i++) {
            const transfer = history[i];
            const detail = {
                transferId: transfer.transferId,
                sequence: i + 1,
                isSignatureValid: this._verifySignature(transfer),
                hasRequiredFields: this._hasRequiredFields(transfer)
            };

            // Check chain continuity (except for first transfer)
            if (i > 0) {
                const previousTransfer = history[i - 1];
                detail.isContinuous = (previousTransfer.toEntity === transfer.fromEntity);
                if (!detail.isContinuous) {
                    verification.errors.push(`Chain break at transfer ${i + 1}: ${previousTransfer.toEntity} -> ${transfer.fromEntity}`);
                }
            } else {
                detail.isContinuous = true; // First transfer is always continuous
            }

            verification.verificationDetails.push(detail);

            // Update overall validity
            if (!detail.isSignatureValid || !detail.hasRequiredFields || !detail.isContinuous) {
                verification.isValid = false;
            }
        }

        console.info('============= END : Verify Custody Chain ===========');
        return JSON.stringify(verification);
    }

    /**
     * Query custody transfers by entity
     * @param {Context} ctx - The transaction context
     * @param {string} entityId - The entity identifier
     * @param {string} role - The role ('from', 'to', or 'any')
     * @returns {string} Array of custody transfer records
     */
    async queryCustodyTransfersByEntity(ctx, entityId, role = 'any') {
        console.info('============= START : Query Custody Transfers By Entity ===========');

        let queryString;
        if (role === 'from') {
            queryString = JSON.stringify({
                selector: {
                    eventType: 'CUSTODY_TRANSFER',
                    fromEntity: entityId
                }
            });
        } else if (role === 'to') {
            queryString = JSON.stringify({
                selector: {
                    eventType: 'CUSTODY_TRANSFER',
                    toEntity: entityId
                }
            });
        } else {
            queryString = JSON.stringify({
                selector: {
                    eventType: 'CUSTODY_TRANSFER',
                    $or: [
                        { fromEntity: entityId },
                        { toEntity: entityId }
                    ]
                }
            });
        }

        const iterator = await ctx.stub.getQueryResult(queryString);
        const results = [];

        let result = await iterator.next();
        while (!result.done) {
            const record = JSON.parse(result.value.value.toString());
            results.push(record);
            result = await iterator.next();
        }

        await iterator.close();

        console.info('============= END : Query Custody Transfers By Entity ===========');
        return JSON.stringify(results);
    }

    // Private helper methods

    _generateTransferId(parcelId, fromEntity, toEntity) {
        const timestamp = Date.now();
        const data = `${parcelId}-${fromEntity}-${toEntity}-${timestamp}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    _generateSignature(transferId, parcelId, fromEntity, toEntity, timestamp) {
        const data = `${transferId}:${parcelId}:${fromEntity}:${toEntity}:${timestamp}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    _verifySignature(transfer) {
        const expectedSignature = this._generateSignature(
            transfer.transferId,
            transfer.parcelId,
            transfer.fromEntity,
            transfer.toEntity,
            transfer.timestamp
        );
        return transfer.signature === expectedSignature;
    }

    _hasRequiredFields(transfer) {
        const requiredFields = ['transferId', 'parcelId', 'fromEntity', 'toEntity', 'timestamp', 'eventType'];
        return requiredFields.every(field => transfer.hasOwnProperty(field) && transfer[field] !== null && transfer[field] !== '');
    }
}

module.exports.CustodyContract = CustodyContract;