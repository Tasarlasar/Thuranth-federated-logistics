/*
 * SPDX-License-Identifier: Apache-2.0
 * Thuranth Parcel Tracking Chaincode
 * Tracks parcel lifecycle and custody chain with immutable audit trail
 */

'use strict';

const { Contract } = require('fabric-contract-api');

class ParcelContract extends Contract {

    // Initialize the ledger with sample data
    async initLedger(ctx) {
        console.info('============= START : Initialize Ledger ===========');
        
        const parcels = [
            {
                trackingId: 'TH001234567',
                senderOrg: 'ThurantHQ',
                recipientInfo: {
                    name: 'John Doe',
                    address: 'Koramangala, Bangalore',
                    phone: '+91-9876543210'
                },
                parcelDetails: {
                    weight: 2.5,
                    dimensions: '20x15x10',
                    category: 'MEDIUM',
                    specialHandling: ['fragile']
                },
                slaDeadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
                status: 'CREATED',
                createdAt: new Date().toISOString(),
                custodyChain: [{
                    organization: 'ThurantHQ',
                    custodian: 'warehouse-001',
                    timestamp: new Date().toISOString(),
                    action: 'CREATED',
                    location: 'Thuranth Warehouse, Bangalore',
                    proofHash: this.generateProofHash('CREATED', 'warehouse-001')
                }]
            }
        ];

        for (let i = 0; i < parcels.length; i++) {
            parcels[i].docType = 'parcel';
            await ctx.stub.putState(parcels[i].trackingId, Buffer.from(JSON.stringify(parcels[i])));
            console.info('Added <--> ', parcels[i]);
        }
        
        console.info('============= END : Initialize Ledger ===========');
    }

    // Create a new parcel record
    async createParcel(ctx, trackingId, senderOrg, recipientInfo, parcelDetails, slaDeadline) {
        console.info('============= START : Create Parcel ===========');

        // Validate input
        if (!trackingId || !senderOrg || !recipientInfo || !slaDeadline) {
            throw new Error('Missing required parameters');
        }

        // Check if parcel already exists
        const parcelAsBytes = await ctx.stub.getState(trackingId);
        if (parcelAsBytes && parcelAsBytes.length > 0) {
            throw new Error(`Parcel ${trackingId} already exists`);
        }

        // Get transaction timestamp and submitter
        const timestamp = new Date(ctx.stub.getTxTimestamp().seconds * 1000).toISOString();
        const submitter = ctx.clientIdentity.getID();

        const parcel = {
            docType: 'parcel',
            trackingId,
            senderOrg,
            recipientInfo: JSON.parse(recipientInfo),
            parcelDetails: JSON.parse(parcelDetails),
            slaDeadline,
            status: 'CREATED',
            createdAt: timestamp,
            createdBy: submitter,
            custodyChain: [{
                organization: senderOrg,
                custodian: submitter,
                timestamp,
                action: 'CREATED',
                location: 'Warehouse',
                proofHash: this.generateProofHash('CREATED', submitter),
                txId: ctx.stub.getTxID()
            }]
        };

        // Store parcel on ledger
        await ctx.stub.putState(trackingId, Buffer.from(JSON.stringify(parcel)));

        // Emit event
        const eventPayload = {
            trackingId,
            senderOrg,
            status: 'CREATED',
            timestamp
        };
        ctx.stub.setEvent('ParcelCreated', Buffer.from(JSON.stringify(eventPayload)));

        console.info('============= END : Create Parcel ===========');
        return JSON.stringify(parcel);
    }

    // Transfer custody of parcel
    async transferCustody(ctx, trackingId, newCustodian, newOrganization, location, action, proofData) {
        console.info('============= START : Transfer Custody ===========');

        const parcelAsBytes = await ctx.stub.getState(trackingId);
        if (!parcelAsBytes || parcelAsBytes.length === 0) {
            throw new Error(`Parcel ${trackingId} does not exist`);
        }

        const parcel = JSON.parse(parcelAsBytes.toString());
        const timestamp = new Date(ctx.stub.getTxTimestamp().seconds * 1000).toISOString();
        const submitter = ctx.clientIdentity.getID();

        // Validate custody transfer
        const lastCustody = parcel.custodyChain[parcel.custodyChain.length - 1];
        if (lastCustody.custodian !== submitter && lastCustody.organization !== ctx.clientIdentity.getMSPID()) {
            throw new Error('Only current custodian can transfer custody');
        }

        // Add new custody record
        const custodyRecord = {
            organization: newOrganization,
            custodian: newCustodian,
            timestamp,
            action,
            location,
            proofHash: this.generateProofHash(action, newCustodian, proofData),
            proofData: proofData ? JSON.parse(proofData) : null,
            txId: ctx.stub.getTxID(),
            transferredBy: submitter
        };

        parcel.custodyChain.push(custodyRecord);

        // Update parcel status based on action
        switch (action) {
            case 'ASSIGNED_TO_DRIVER':
                parcel.status = 'ASSIGNED';
                break;
            case 'PICKED_UP':
                parcel.status = 'IN_TRANSIT';
                break;
            case 'DELIVERED':
                parcel.status = 'DELIVERED';
                parcel.deliveredAt = timestamp;
                break;
            default:
                parcel.status = action;
        }

        parcel.lastUpdated = timestamp;

        // Store updated parcel
        await ctx.stub.putState(trackingId, Buffer.from(JSON.stringify(parcel)));

        // Emit event
        const eventPayload = {
            trackingId,
            action,
            newCustodian,
            newOrganization,
            location,
            timestamp
        };
        ctx.stub.setEvent('CustodyTransferred', Buffer.from(JSON.stringify(eventPayload)));

        console.info('============= END : Transfer Custody ===========');
        return JSON.stringify(parcel);
    }

    // Update parcel status
    async updateParcelStatus(ctx, trackingId, newStatus, location, additionalData) {
        console.info('============= START : Update Parcel Status ===========');

        const parcelAsBytes = await ctx.stub.getState(trackingId);
        if (!parcelAsBytes || parcelAsBytes.length === 0) {
            throw new Error(`Parcel ${trackingId} does not exist`);
        }

        const parcel = JSON.parse(parcelAsBytes.toString());
        const timestamp = new Date(ctx.stub.getTxTimestamp().seconds * 1000).toISOString();
        const submitter = ctx.clientIdentity.getID();

        // Add status update to custody chain
        const statusRecord = {
            organization: ctx.clientIdentity.getMSPID(),
            custodian: submitter,
            timestamp,
            action: `STATUS_UPDATE_${newStatus}`,
            location,
            proofHash: this.generateProofHash(`STATUS_UPDATE_${newStatus}`, submitter),
            additionalData: additionalData ? JSON.parse(additionalData) : null,
            txId: ctx.stub.getTxID()
        };

        parcel.custodyChain.push(statusRecord);
        parcel.status = newStatus;
        parcel.lastUpdated = timestamp;

        // Store updated parcel
        await ctx.stub.putState(trackingId, Buffer.from(JSON.stringify(parcel)));

        // Emit event
        const eventPayload = {
            trackingId,
            newStatus,
            location,
            timestamp
        };
        ctx.stub.setEvent('ParcelStatusUpdated', Buffer.from(JSON.stringify(eventPayload)));

        console.info('============= END : Update Parcel Status ===========');
        return JSON.stringify(parcel);
    }

    // Query parcel by tracking ID
    async queryParcel(ctx, trackingId) {
        const parcelAsBytes = await ctx.stub.getState(trackingId);
        if (!parcelAsBytes || parcelAsBytes.length === 0) {
            throw new Error(`Parcel ${trackingId} does not exist`);
        }
        return parcelAsBytes.toString();
    }

    // Get parcel history (all transactions)
    async getParcelHistory(ctx, trackingId) {
        console.info('============= START : Get Parcel History ===========');

        const iterator = await ctx.stub.getHistoryForKey(trackingId);
        const allResults = [];

        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
            } catch (err) {
                console.log(err);
                record = strValue;
            }

            allResults.push({
                txId: result.value.txId,
                timestamp: new Date(result.value.timestamp.seconds * 1000).toISOString(),
                isDelete: result.value.isDelete,
                value: record
            });

            result = await iterator.next();
        }
        await iterator.close();

        console.info('============= END : Get Parcel History ===========');
        return JSON.stringify(allResults);
    }

    // Query parcels by organization
    async queryParcelsByOrg(ctx, organization) {
        const queryString = {
            selector: {
                docType: 'parcel',
                senderOrg: organization
            }
        };

        const iterator = await ctx.stub.getQueryResult(JSON.stringify(queryString));
        const allResults = [];

        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
            } catch (err) {
                console.log(err);
                record = strValue;
            }
            allResults.push({ Key: result.value.key, Record: record });
            result = await iterator.next();
        }
        await iterator.close();

        return JSON.stringify(allResults);
    }

    // Query parcels by status
    async queryParcelsByStatus(ctx, status) {
        const queryString = {
            selector: {
                docType: 'parcel',
                status: status
            }
        };

        const iterator = await ctx.stub.getQueryResult(JSON.stringify(queryString));
        const allResults = [];

        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
            } catch (err) {
                console.log(err);
                record = strValue;
            }
            allResults.push({ Key: result.value.key, Record: record });
            result = await iterator.next();
        }
        await iterator.close();

        return JSON.stringify(allResults);
    }

    // Verify custody chain integrity
    async verifyCustodyChain(ctx, trackingId) {
        const parcelAsBytes = await ctx.stub.getState(trackingId);
        if (!parcelAsBytes || parcelAsBytes.length === 0) {
            throw new Error(`Parcel ${trackingId} does not exist`);
        }

        const parcel = JSON.parse(parcelAsBytes.toString());
        const custodyChain = parcel.custodyChain;

        let isValid = true;
        const validationResults = [];

        for (let i = 0; i < custodyChain.length; i++) {
            const record = custodyChain[i];
            const expectedHash = this.generateProofHash(record.action, record.custodian, record.proofData);
            
            const recordValid = record.proofHash === expectedHash;
            isValid = isValid && recordValid;

            validationResults.push({
                index: i,
                action: record.action,
                custodian: record.custodian,
                timestamp: record.timestamp,
                isValid: recordValid,
                expectedHash,
                actualHash: record.proofHash
            });
        }

        return JSON.stringify({
            trackingId,
            isValid,
            totalRecords: custodyChain.length,
            validationResults
        });
    }

    // Generate proof hash for custody records
    generateProofHash(action, custodian, additionalData) {
        const crypto = require('crypto');
        const data = `${action}:${custodian}:${additionalData || ''}:${Date.now()}`;
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    // Get compliance report
    async getComplianceReport(ctx, trackingId) {
        const parcelAsBytes = await ctx.stub.getState(trackingId);
        if (!parcelAsBytes || parcelAsBytes.length === 0) {
            throw new Error(`Parcel ${trackingId} does not exist`);
        }

        const parcel = JSON.parse(parcelAsBytes.toString());
        const now = new Date();
        const slaDeadline = new Date(parcel.slaDeadline);
        const isOnTime = parcel.status === 'DELIVERED' ? 
            new Date(parcel.deliveredAt) <= slaDeadline : 
            now <= slaDeadline;

        const report = {
            trackingId,
            currentStatus: parcel.status,
            slaDeadline: parcel.slaDeadline,
            isOnTime,
            custodyTransfers: parcel.custodyChain.length,
            organizations: [...new Set(parcel.custodyChain.map(c => c.organization))],
            totalTransitTime: parcel.deliveredAt ? 
                new Date(parcel.deliveredAt) - new Date(parcel.createdAt) : 
                now - new Date(parcel.createdAt),
            complianceScore: this.calculateComplianceScore(parcel)
        };

        return JSON.stringify(report);
    }

    // Calculate compliance score
    calculateComplianceScore(parcel) {
        let score = 100;
        
        // Deduct points for late delivery
        if (parcel.status === 'DELIVERED') {
            const deliveryTime = new Date(parcel.deliveredAt);
            const slaDeadline = new Date(parcel.slaDeadline);
            if (deliveryTime > slaDeadline) {
                const hoursLate = (deliveryTime - slaDeadline) / (1000 * 60 * 60);
                score -= Math.min(50, hoursLate * 5); // 5 points per hour late, max 50 points
            }
        }

        // Deduct points for excessive custody transfers
        const excessiveTransfers = Math.max(0, parcel.custodyChain.length - 5);
        score -= excessiveTransfers * 2; // 2 points per excessive transfer

        return Math.max(0, Math.round(score));
    }
}

module.exports = ParcelContract;