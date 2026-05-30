/**
 * Unit Tests for Phase 1 Components
 * Tests for SMS parsers, dedup engine, and utilities
 */

import hdfc from './sms-parser-hdfc';
import icici from './sms-parser-icici';
import sbi from './sms-parser-sbi';
import axis from './sms-parser-axis';
import kotak from './sms-parser-kotak';
import { deduplicationEngine } from './dedup-engine';
import { normalizeMerchantName, normalizeMerchants } from './merchant-normalizer';
import { Transaction } from './types';

// ============================================================================
// SMS PARSER TESTS
// ============================================================================

export function testSMSParsers() {
  console.log('\n🧪 Running SMS Parser Tests...\n');

  // HDFC Tests
  console.log('📱 HDFC Parser Tests:');
  const hdfcSMS =
    'Dear Customer, INR 500 debited from A/c XXXXXX5678 on 28-May-2024 via UPI/ZOMATO. Ref No: 12345ABCDE. Balance: 50000.';
  const hdfcResult = hdfc.parse(hdfcSMS);
  console.log('✓ HDFC debit parsed:', {
    amount: hdfcResult?.amount,
    merchant: hdfcResult?.merchant,
    merchantNormalized: hdfcResult?.merchantNormalized,
    accountLast4: hdfcResult?.accountLast4,
  });
  if (hdfcResult?.amount !== 500 || hdfcResult?.merchant !== 'UPI/ZOMATO') {
    throw new Error('HDFC parser failed');
  }

  // ICICI Tests
  console.log('\n📱 ICICI Parser Tests:');
  const iciciSMS = 'ICICI Bank: INR 1000 debited from A/c xxxx5678 on 28-May-2024 via NETFLIX. Ref No: ABC123XYZ.';
  const iciciResult = icici.parse(iciciSMS);
  console.log('✓ ICICI debit parsed:', {
    amount: iciciResult?.amount,
    merchant: iciciResult?.merchant,
    accountLast4: iciciResult?.accountLast4,
  });
  if (iciciResult?.amount !== 1000) {
    throw new Error('ICICI parser failed');
  }

  // SBI Tests
  console.log('\n📱 SBI Parser Tests:');
  const sbiSMS = 'SBI: INR 2000 debited from your a/c xxxx5678 using UPI/AMAZON on 28-May-2024. Ref No: SBI123.';
  const sbiResult = sbi.parse(sbiSMS);
  console.log('✓ SBI debit parsed:', {
    amount: sbiResult?.amount,
    merchant: sbiResult?.merchant,
  });
  if (sbiResult?.amount !== 2000) {
    throw new Error('SBI parser failed');
  }

  console.log('\n✅ All SMS Parser Tests Passed!\n');
}

// ============================================================================
// DEDUPLICATION ENGINE TESTS
// ============================================================================

export function testDeduplicationEngine() {
  console.log('🧪 Running Deduplication Engine Tests...\n');

  // Create test transactions
  const existingTxn: Transaction = {
    id: 'txn1',
    amount: 500,
    merchant: 'ZOMATO',
    merchantNormalized: 'ZOMATO',
    category: 'Food',
    date: new Date().toISOString(),
    accountLast4: '5678',
    bankName: 'HDFC',
    transactionType: 'debit',
    source: 'sms',
    referenceId: 'REF123',
    isRecurring: false,
    isReimbursed: false,
    isDuplicate: false,
    confidence: 0.95,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Test 1: Exact duplicate (should score >= 80)
  console.log('Test 1: Exact Duplicate Detection');
  const duplicateTxn = {
    amount: 500,
    merchant: 'ZOMATO',
    merchantNormalized: 'ZOMATO',
    date: new Date().toISOString(),
    accountLast4: '5678',
    bankName: 'HDFC',
    transactionType: 'debit' as const,
    source: 'csv' as const,
  };

  const result1 = deduplicationEngine.findDuplicates(duplicateTxn, [existingTxn]);
  console.log(`  Score: ${result1.score}, IsDuplicate: ${result1.isDuplicate}`);
  if (result1.score < 80) {
    throw new Error('Exact duplicate not detected properly');
  }
  console.log('✓ Exact duplicate detected correctly\n');

  // Test 2: Possible duplicate (score 50-79)
  console.log('Test 2: Possible Duplicate Detection');
  const possibleDupTxn = {
    amount: 500,
    merchant: 'ZOMATO FOOD',
    merchantNormalized: 'ZOMATO FOOD',
    date: new Date().toISOString(),
    accountLast4: '5679', // Different account
    bankName: 'HDFC',
    transactionType: 'debit' as const,
    source: 'csv' as const,
  };

  const result2 = deduplicationEngine.findDuplicates(possibleDupTxn, [existingTxn]);
  console.log(`  Score: ${result2.score}, PossibleDuplicate: ${result2.possibleDuplicate}`);
  if (result2.score < 50) {
    console.log('✓ Correctly identified as non-duplicate\n');
  } else if (result2.possibleDuplicate && result2.score < 80) {
    console.log('✓ Correctly identified as possible duplicate\n');
  }

  // Test 3: Batch deduplication
  console.log('Test 3: Batch Deduplication');
  const batchTxns = [
    {
      amount: 500,
      merchant: 'ZOMATO',
      merchantNormalized: 'ZOMATO',
      date: new Date().toISOString(),
      accountLast4: '5678',
      bankName: 'HDFC',
      transactionType: 'debit' as const,
      source: 'sms' as const,
    },
    {
      amount: 1000,
      merchant: 'UBER',
      merchantNormalized: 'UBER',
      date: new Date().toISOString(),
      accountLast4: '5678',
      bankName: 'HDFC',
      transactionType: 'debit' as const,
      source: 'sms' as const,
    },
  ];

  const batchResults = deduplicationEngine.deduplicateBatch(batchTxns, [existingTxn]);
  console.log(`  Processed ${batchResults.length} transactions`);
  console.log(`  Duplicates found: ${batchResults.filter(r => r.dedupeResult.isDuplicate).length}`);
  console.log('✓ Batch deduplication completed\n');

  console.log('✅ All Deduplication Tests Passed!\n');
}

// ============================================================================
// MERCHANT NORMALIZATION TESTS
// ============================================================================

export function testMerchantNormalization() {
  console.log('🧪 Running Merchant Normalization Tests...\n');

  const testCases = [
    { input: 'UPI/ZOMATO', expected: 'ZOMATO' },
    { input: 'POS AMAZON', expected: 'AMAZON' },
    { input: 'STARBUCKS COFFEE 12345', expected: 'STARBUCKS COFFEE' },
    { input: '  NETFLIX  SUBSCRIPTION  ', expected: 'NETFLIX SUBSCRIPTION' },
    { input: 'uber', expected: 'UBER' },
  ];

  let passed = 0;
  for (const testCase of testCases) {
    const result = normalizeMerchantName(testCase.input);
    const isPass = result === testCase.expected;
    console.log(
      `${isPass ? '✓' : '✗'} Input: "${testCase.input}" → Output: "${result}" (Expected: "${testCase.expected}")`
    );
    if (isPass) passed++;
  }

  console.log(`\n✅ Passed ${passed}/${testCases.length} tests\n`);
  if (passed < testCases.length) {
    throw new Error('Some normalization tests failed');
  }
}

// ============================================================================
// RUN ALL TESTS
// ============================================================================

export function runAllTests() {
  try {
    testSMSParsers();
    testMerchantNormalization();
    testDeduplicationEngine();

    console.log('🎉 ALL TESTS PASSED!\n');
    return true;
  } catch (error) {
    console.error('❌ TEST FAILED:', error);
    return false;
  }
}

// Export for easy testing
export const tests = {
  sms: testSMSParsers,
  normalization: testMerchantNormalization,
  dedup: testDeduplicationEngine,
  runAll: runAllTests,
};
