/* The payment system, in a thread of its own. The page can send it requests and cannot reach its ledger. */
import { createReceiver } from './rules.mjs';

let receiver;
onmessage = async ({ data: { id, call, value } }) => {
  try {
    if (call === 'open') receiver = createReceiver(value);
    const result = call === 'open' ? true : await receiver[call](value);
    postMessage({ id, result });
  } catch (error) { postMessage({ id, error: String(error.message ?? error) }); }
};
