/**
 * Delegated authority — illustrative per-transaction procurement policy.
 * Pure evaluator: no network, DOM, or model dependencies.
 * Input flags represent assumed evidence, not actual identity verification.
 */
(function (root) {
    'use strict';

    const messages = {
        INVALID_AMOUNT: 'Enter whole-dollar amounts between 0 and 1,000,000; request must be positive.',
        IDENTITY_UNVERIFIED: 'Runtime identity is not verified.',
        DELEGATION_INVALID: 'Delegation is invalid or outside its permitted scope.',
        SCOPE_ESCALATION: 'Agent mandate exceeds principal authority.',
        DELEGATED_LIMIT_EXCEEDED: 'Requested amount exceeds available authority.',
        APPROVAL_MISSING: 'Required independent approval is missing.'
    };

    function evaluate(inputs) {
        const { principal, delegated, requested } = inputs;
        const validAmounts = [principal, delegated, requested].every(
            amount => Number.isSafeInteger(amount) && amount >= 0 && amount <= 1_000_000
        ) && requested > 0;
        const reasonCodes = [];

        // Validate amounts and independently supplied assurance conditions.
        if (!validAmounts) {
            reasonCodes.push('INVALID_AMOUNT');
        }
        if (inputs.identity !== true) {
            reasonCodes.push('IDENTITY_UNVERIFIED');
        }
        if (inputs.delegation !== true) {
            reasonCodes.push('DELEGATION_INVALID');
        }

        // Delegation cannot expand the principal's authority.
        if (validAmounts && delegated > principal) {
            reasonCodes.push('SCOPE_ESCALATION');
        }
        if (validAmounts && requested > Math.min(principal, delegated)) {
            reasonCodes.push('DELEGATED_LIMIT_EXCEEDED');
        }

        // Approval is required unless explicitly disabled by the scenario.
        // Approval cannot override any other policy violation.
        if (inputs.approvalRequired !== false && inputs.approval !== true) {
            reasonCodes.push('APPROVAL_MISSING');
        }

        const validMandate = validAmounts && delegated <= principal &&
            inputs.identity === true && inputs.delegation === true;

        // A valid ceiling is not itself permission to execute a transaction.
        return {
            model: 'delegated-authority',
            version: '1.0',
            currency: 'USD',
            inputs: { ...inputs },
            effectiveLimit: validMandate ? delegated : null,
            decision: reasonCodes.length ? 'deny' : 'permit',
            reasonCodes
        };
    }

    // Expose the same evaluator to Node.js and browser consumers.
    const api = { evaluate, messages };
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.DelegatedAuthority = api;
    }
})(globalThis);
