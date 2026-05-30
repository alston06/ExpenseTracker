import { transactionIngestPipeline } from './txn-ingest-pipeline';

/**
 * SMS Listener shim
 * Platform integration should call handleIncomingSMS(smsBody) for each received bank SMS.
 * Keeps parsing/dedup/categorization logic centralized in transactionIngestPipeline.
 */

export async function handleIncomingSMS(smsBody: string): Promise<void> {
  try {
    const res = await transactionIngestPipeline.ingestSMS(smsBody);
    if (res.status === 'created') {
      console.log('SMS ingested, txn id:', res.transactionId);
    } else if (res.status === 'possibleDuplicate') {
      console.warn('Possible duplicate SMS ingestion:', res.possibleDuplicateIds, res.transactionId);
    } else if (res.status === 'duplicate') {
      console.info('Duplicate SMS skipped:', res.duplicateId);
    } else {
      console.warn('SMS ingestion error:', res.error);
    }
  } catch (err) {
    console.error('handleIncomingSMS error:', err);
  }
}
