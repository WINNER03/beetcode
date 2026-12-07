import type { DesignLesson } from "./types";

export type { DesignLesson } from "./types";

const interview: DesignLesson = {
  slug: "interview-framework",
  title: "How to Run a System Design Interview",
  kind: "fundamentals",
  important: true,
  summary: "A 45-minute game plan: scope, estimate, sketch, deep dive, wrap up.",
  overview: [
    "A system design interview is an open conversation, not a quiz. The interviewer wants to see how you **turn a vague prompt into a working design**, how you reason about trade-offs, and whether you can go deep when pushed. There is no single right answer.",
    "Drive the conversation yourself. Say what you are about to do, do it, then check in: *\"I'll pin down the requirements first, then size the system, then draw the main pieces.\"* Silence and jumping straight to databases are the two most common ways to lose points.",
    "Keep the whiteboard tidy: requirements in one corner, numbers in another, the diagram in the middle. You will point back at all three.",
  ],
  flows: [
    {
      title: "The five steps (with a rough clock)",
      steps: [
        "**Clarify scope (5 min).** Ask who the users are, what the core features are, and what is out of scope. Write down 3 to 5 functional requirements and the non-functional ones that matter (latency, availability, consistency, scale).",
        "**Estimate (5 min).** Daily users, requests per second (average and peak), storage per day and per year, bandwidth. Round aggressively. The goal is to know if this is one server or ten thousand.",
        "**Define the API and data (5 min).** List the handful of calls clients make and the main entities with their keys. This makes the design concrete before you draw boxes.",
        "**Draw the high-level design (10 min).** Client → load balancer → services → storage, plus caches, queues and a CDN where they earn their place. Walk one request through the diagram end to end.",
        "**Deep dive and wrap up (15 to 20 min).** Pick the hardest part (or let the interviewer pick) and go deep: scaling, failure handling, consistency, hot spots. Finish with bottlenecks and what you would build next.",
      ],
    },
  ],
  deepDives: [
    {
      title: "Building blocks you should be able to explain",
      body: [
        "**Load balancer**: spreads traffic over identical stateless servers; health checks remove dead ones. **Cache** (Redis, Memcached): keeps hot reads in memory; decide on cache-aside vs write-through and how entries expire. **CDN**: serves static files and media from servers near the user.",
        "**SQL vs NoSQL**: SQL for relations, transactions and flexible queries; wide-column or key-value stores (Cassandra, DynamoDB) for huge write volume with simple access patterns. **Sharding** splits data by a key; **replication** copies it for reads and failover.",
        "**Message queue / log** (Kafka, SQS): decouples producers from consumers, absorbs spikes and lets slow work happen in the background. **Object storage** (S3): cheap, durable blobs such as images and videos.",
      ],
    },
    {
      title: "Trade-offs interviewers love",
      body: [
        "**Consistency vs availability**: during a network split you can refuse requests (stay consistent) or answer with possibly stale data (stay available). Bank balances lean consistent; likes and feeds lean available.",
        "**Push vs pull**: precompute results at write time (fast reads, expensive writes) or compute at read time (cheap writes, slower reads). Social feeds often mix both.",
        "**Latency vs cost**: more replicas, more regions and more cache all cut latency but raise the bill. Say which one this product needs.",
      ],
    },
  ],
  pitfalls: [
    "Designing before asking questions. Five minutes of scoping saves twenty minutes of redesign.",
    "Naming technologies without saying why. \"Cassandra, because we need very high write throughput and only look messages up by conversation\" beats \"Cassandra\".",
    "Ignoring failure. Every box can die: say what happens when it does.",
    "Going deep on an easy part (login) and running out of time for the hard part.",
  ],
  followUps: [
    "Where is the single point of failure in your design?",
    "What happens if traffic grows 10x overnight?",
    "Which part would you build first, and how would you know it works (metrics, alerts)?",
  ],
};

const estimates: DesignLesson = {
  slug: "estimation",
  title: "Back-of-the-Envelope Estimates",
  kind: "fundamentals",
  summary: "The numbers to know by heart and how to size a system in two minutes.",
  overview: [
    "Estimates decide the shape of the design: 50 requests per second fits on one machine, 5 million needs sharding, queues and caches. Interviewers care about the **method and the order of magnitude**, not the exact digits.",
    "Round everything to powers of ten. A day has about **100,000 seconds** (86,400), so *X per day* ≈ *X / 100,000 per second*. Peak traffic is usually **2 to 5 times** the average.",
    "Work in a fixed order: users → actions per user → requests per second → bytes per request → storage per day → storage over the retention period → bandwidth.",
  ],
  estimates: [
    ["Seconds in a day", "≈ 10⁵", "86,400, rounded up"],
    ["1 million requests / day", "≈ 12 per second", "10⁶ / 86,400"],
    ["1 billion requests / day", "≈ 12,000 per second", "10⁹ / 86,400"],
    ["Memory read (1 MB)", "≈ 0.01 ms", "RAM is about 100x faster than SSD"],
    ["SSD random read", "≈ 0.1 ms", "about 10,000 reads per second per disk"],
    ["Round trip in one data center", "≈ 0.5 ms", "cheap enough to call several services"],
    ["Round trip across continents", "≈ 150 ms", "why we use CDNs and regional servers"],
    ["Short text message", "≈ 100 bytes", "text plus ids and a timestamp"],
    ["Photo / short video", "≈ 200 KB / 5 MB", "after compression"],
    ["One server", "≈ 10k to 100k req/s (simple), 100k+ idle sockets", "varies a lot; say your assumption"],
  ],
  deepDives: [
    {
      title: "Worked example: a photo sharing app",
      body: [
        "Assume **100 million daily users**, each viewing 50 photos and uploading 1 per day. Reads: 100M × 50 = 5 billion per day ≈ **50,000 per second**, peak ~150,000. Writes: 100M per day ≈ **1,200 per second**. It is read-heavy (40:1), so caching and a CDN matter most.",
        "Storage: 100M photos × 200 KB = **20 TB per day**, about **7 PB per year** before replication. That points to object storage, not a database, and to tiered storage for old photos.",
        "Bandwidth out: 50,000 views/s × 200 KB = **10 GB/s** at average. That number is the reason the CDN is not optional.",
      ],
    },
  ],
  pitfalls: [
    "Forgetting the peak: size for the busiest hour, not the average.",
    "Forgetting replication: three copies triple the storage bill.",
    "Spending ten minutes on arithmetic. Round, state the assumption, move on.",
  ],
};

const chatApp: DesignLesson = {
  slug: "chat-app",
  title: "Design a Chat App (WhatsApp)",
  kind: "case-study",
  important: true,
  diagram: "chat",
  summary: "Real-time 1:1 and group messaging with delivery receipts, presence, media and offline delivery.",
  overview: [
    "The prompt: *design a mobile messaging app like WhatsApp*. Users send text and media to one person or a group, see when a message was delivered and read, see who is online, and get every message even if their phone was off for a week.",
    "The heart of the problem is **keeping a live connection to hundreds of millions of phones** and routing each message to the right one quickly, exactly once, in order. Everything else (media, presence, push) hangs off that core.",
  ],
  requirements: {
    functional: [
      "Send and receive 1:1 text messages in real time.",
      "Group chats (up to a few hundred members).",
      "Delivery states: **sent** (server has it), **delivered** (reached the device), **read** (opened).",
      "Messages sent while the recipient is offline arrive when they reconnect, plus a push notification.",
      "Send photos, videos, voice notes and documents.",
      "Online status and \"last seen\".",
    ],
    nonFunctional: [
      "**Low latency**: under ~200 ms end to end when both users are online.",
      "**Durability**: an acknowledged message is never lost.",
      "**Ordering**: messages in a chat appear in the same order on every device.",
      "**High availability**: chatting keeps working when servers fail.",
      "**Scale**: billions of users, hundreds of millions connected at once.",
      "**Privacy**: end-to-end encryption, so servers cannot read content.",
    ],
    outOfScope: ["Voice and video calls", "Stories / status updates", "Payments", "Search across message history"],
  },
  estimates: [
    ["Registered users", "2 billion", "assumption"],
    ["Daily active users", "500 million", "assumption, ~25% of users"],
    ["Messages per day", "100 billion", "~200 per active user"],
    ["Message rate", "~1.2M/s avg, ~3.5M/s peak", "10¹¹ / 86,400, peak ≈ 3x"],
    ["Text storage", "~10 TB per day", "10¹¹ × 100 bytes, before replication"],
    ["Concurrent connections", "~300 million", "assumption at peak"],
    ["Gateway servers", "~3,000", "300M sockets / ~100k per server, plus headroom"],
    ["Media", "petabytes per day", "the biggest cost: goes to object storage + CDN"],
  ],
  components: [
    { name: "Mobile client", role: "Holds a persistent WebSocket (or MQTT) connection, stores the chat history locally, encrypts and decrypts messages." },
    { name: "Load balancer", role: "Spreads new connections across gateway servers; health checks drain dead ones." },
    { name: "Chat gateway", role: "Stateful server that owns open connections. Receives messages from clients and pushes messages down to them." },
    { name: "Session registry", role: "Redis map of user id → gateway server for every connected device, so any server can find where to deliver." },
    { name: "Message service", role: "Validates, assigns an ordering sequence number, stores the message and routes it to the recipient's gateway." },
    { name: "Message store", role: "Wide-column database (Cassandra / HBase) partitioned by chat id: huge write volume, simple reads." },
    { name: "Inbox queue", role: "Per-user list of messages not yet delivered; drained when the device reconnects." },
    { name: "Group service", role: "Stores group membership and fans each group message out to every member." },
    { name: "Presence service", role: "Tracks online / last seen from connection events and heartbeats; tells contacts about changes." },
    { name: "Push service", role: "Sends a notification through Apple / Google push when the recipient is offline." },
    { name: "Media service + object storage + CDN", role: "Handles uploads, stores encrypted blobs, serves downloads from edge locations." },
  ],
  flows: [
    {
      title: "Sending a 1:1 message (recipient online)",
      steps: [
        "Alice's app encrypts the message, gives it a client-generated id (for de-duplication) and sends it over her open WebSocket to gateway G1.",
        "G1 hands it to the message service, which assigns the next sequence number for the chat and writes it to the message store.",
        "Once the write succeeds, the server acks Alice: her app shows **one tick (sent)**.",
        "The message service looks up Bob in the session registry: he is connected to gateway G7. It forwards the message to G7, which pushes it to Bob's phone.",
        "Bob's app stores it locally and acks. The server marks it delivered and tells Alice: **two ticks (delivered)**.",
        "When Bob opens the chat, his app sends a read receipt that travels the same path: **read**.",
      ],
    },
    {
      title: "Recipient offline",
      steps: [
        "The session registry has no entry for Bob, so the message goes into Bob's inbox queue (it is already durable in the store).",
        "The push service sends a notification through Apple / Google push (no message content, or encrypted content only).",
        "When Bob reconnects, his gateway registers him and drains his inbox in sequence order; each message is acked and removed.",
        "Delivered receipts flow back to the senders, who may be offline themselves: receipts are queued exactly like messages.",
      ],
    },
    {
      title: "Sending a photo",
      steps: [
        "The app encrypts the photo with a fresh random key and uploads it to the media service, which stores it in object storage and returns a media id.",
        "The app sends a normal chat message containing the media id, the key and a small thumbnail. The message is small; the photo is not in the chat path.",
        "The recipient downloads the blob through the CDN and decrypts it with the key from the message.",
      ],
    },
  ],
  dataModel: [
    { name: "messages", store: "Cassandra", key: "chat_id (partition), seq (clustering)", fields: "message_id, sender_id, type, encrypted_body, media_id, created_at" },
    { name: "inbox", store: "Cassandra / Redis", key: "user_id, seq", fields: "chat_id, message_id (deleted once delivered)" },
    { name: "chats", store: "SQL or key-value", key: "chat_id", fields: "type (direct / group), members, created_at, last_seq" },
    { name: "users", store: "SQL", key: "user_id", fields: "phone, name, public keys, last_seen" },
    { name: "sessions", store: "Redis", key: "user_id → device_id", fields: "gateway server id, connected_at (expires on heartbeat timeout)" },
    { name: "media", store: "Object storage + metadata row", key: "media_id", fields: "size, mime type, owner, storage path" },
  ],
  api: [
    { method: "WS", path: "send {chatId, clientMsgId, body}", purpose: "Send a message; server replies with an ack and the sequence number" },
    { method: "WS", path: "ack {messageId, state}", purpose: "Delivered / read receipts from the recipient" },
    { method: "WS", path: "← message / receipt / presence", purpose: "Events the server pushes down the open connection" },
    { method: "GET", path: "/v1/chats/{chatId}/messages?after={seq}", purpose: "Catch up on history after a reconnect or on a new device" },
    { method: "POST", path: "/v1/groups", purpose: "Create a group with an initial member list" },
    { method: "POST", path: "/v1/media", purpose: "Upload an encrypted file; returns a media id" },
    { method: "GET", path: "/v1/media/{mediaId}", purpose: "Download through the CDN" },
  ],
  deepDives: [
    {
      title: "Why WebSockets, and how to scale stateful servers",
      body: [
        "Polling every few seconds would mean billions of empty requests and seconds of delay. A **persistent connection** (WebSocket, or MQTT on mobile) lets the server push the moment a message arrives and costs almost nothing while idle.",
        "Gateways are **stateful**: a user's connection lives on one machine. Keep them thin (no business logic) so each holds ~100k connections, and store the user → gateway mapping in the session registry. When a gateway dies, its clients reconnect through the load balancer to another one and re-register, then sync anything they missed using their last sequence number.",
      ],
    },
    {
      title: "Ordering and exactly-once delivery",
      body: [
        "Clocks on phones cannot be trusted, so the server assigns a **per-chat sequence number** (e.g. an atomic counter on the chat row, or a single owner per chat partition). Clients sort by it and can spot gaps: if they have 41 and receive 43, they fetch 42.",
        "Networks retry, so the same message can arrive twice. The **client-generated message id** makes writes idempotent: the server ignores an id it has already stored, and the client ignores a duplicate it has already shown. At-least-once delivery + de-duplication = effectively exactly once.",
      ],
    },
    {
      title: "Group messages: fan-out",
      body: [
        "Store a group message **once** in the message store (partitioned by group id), then fan out a small pointer to each member: online members get it pushed through their gateway, offline members get an inbox entry and a push.",
        "Capping groups at a few hundred members keeps fan-out bounded: one message becomes at most a few hundred deliveries. Huge broadcast channels would need a different design (members pull instead of being pushed to).",
        "Read receipts in groups are per member. Aggregate them on the server and send the sender a summary instead of one event per member.",
      ],
    },
    {
      title: "Presence without melting the system",
      body: [
        "The client sends a **heartbeat** every ~30 seconds; missing two heartbeats marks the user offline and records last seen. Store presence in Redis with a time-to-live so dead entries clean themselves up.",
        "Do not broadcast every change to every contact. Only send presence to people who currently have the chat open (subscribe on open, unsubscribe on close), and batch updates. Presence is allowed to be a few seconds stale.",
      ],
    },
    {
      title: "End-to-end encryption and multiple devices",
      body: [
        "Each device has its own key pair; public keys are published to the server. Senders encrypt each message for the recipient's devices (the Signal protocol adds per-message keys, so one leaked key does not expose history). The server only ever stores and routes ciphertext.",
        "With a phone, a laptop and a tablet, a message is encrypted and delivered **once per device**, and each device has its own inbox cursor. \"Delivered\" means at least one device got it; history sync for a new device comes from another device or an encrypted backup, not from the server.",
      ],
    },
    {
      title: "Storage and retention",
      body: [
        "Messages are written far more than they are searched, and always read by chat in order, which is exactly what a wide-column store partitioned by **chat id** and sorted by **sequence** is good at. Very busy chats can be split into time buckets so a partition never grows without bound.",
        "WhatsApp-style apps keep history on the device and delete it from the server once delivered, which keeps server storage small. If you keep history server-side, move old partitions to cheaper storage.",
      ],
    },
  ],
  tradeoffs: [
    "**Server keeps history vs device keeps history**: server-side history makes new devices and search easy but costs storage and weakens privacy; device-side history is private and cheap but needs backups.",
    "**Fan-out on write vs on read for groups**: push to every member (fast reads, more writes) works for small groups; pull for very large channels.",
    "**Strong ordering vs throughput**: one sequence counter per chat is simple and correct, but a single very hot chat can become a bottleneck.",
  ],
  pitfalls: [
    "Trusting client timestamps for ordering.",
    "Sending media through the chat servers instead of object storage + CDN.",
    "Acking the sender before the message is durably stored: a crash then loses it.",
    "Broadcasting every presence change to every contact.",
    "Forgetting that receipts and presence are also messages that need routing and offline queues.",
  ],
  followUps: [
    "A gateway crashes with 100k users on it. What do those users see, and how do they recover?",
    "How would you support a 100,000-member broadcast channel?",
    "How do you deliver to a user who has a phone and two laptops?",
    "How would you add message search if everything is end-to-end encrypted?",
  ],
};

export const DESIGN_LESSONS: DesignLesson[] = [interview, estimates, chatApp];

export function findDesignLesson(slug: string) {
  const i = DESIGN_LESSONS.findIndex((l) => l.slug === slug);
  if (i === -1) return null;
  return { lesson: DESIGN_LESSONS[i], prev: DESIGN_LESSONS[i - 1] ?? null, next: DESIGN_LESSONS[i + 1] ?? null };
}
