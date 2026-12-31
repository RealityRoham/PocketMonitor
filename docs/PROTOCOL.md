# Local mailbox v1

The trust boundary is the server owner's OS account. The Agent creates a random 256-bit pairing secret encoded as lowercase hex in plugin_data/PocketMonitorAgent/pair.key. Grant access only to the same trusted owner. The strings of hexadecimal characters are the HMAC key bytes. Stop both processes and remove the key to rotate it. Restart PMMP before reconnecting.

The desktop atomically replaces request.json with an envelope containing a UTF-8 JSON string body and its HMAC-SHA256 hex over the prefix request: followed by those bytes. The body carries protocol v, Unix seconds ts, a new 128-bit nonce, instance, cmd and world. A read challenge uses an empty cmd. The Agent checks the MAC, a six-second clock window and recent nonces. It publishes snapshot.json with a snapshot: domain prefix, echoed nonce, process-specific instance, sequence and Unix timestamp. The reader verifies freshness, schema and sequence. Nine seconds without a request ends the lease. Polling slows during errors. A disconnected database row contains NULLs.

Control additionally requires the current instance and a local allow-control marker. Bounded CPU testing also requires test-only. Remove the markers to withdraw permission. No remote command interpreter is exposed. Control results in the UI refer to the latest Agent action. An accepted desktop dispatch does not guarantee PMMP command success. Read the console output. Main-thread timing data may include nested calls, count overlaps and PMMP sampling filters.

## Agent 0.2

The signed v1 request accepts manage with a structured world field carrying the operation. Instance binding, nonce freshness and allow-control remain mandatory. Commands are queued and the next result reports acceptance. The seed operation queues a bounded async job. Check atlas.status for completion. Control snapshots add atlas, roster, inspected, slots, queries and feed. Update the desktop before using the new Agent.
