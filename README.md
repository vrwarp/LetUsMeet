# LetUsMeet

LetUsMeet is a real-time, client-side encrypted meeting poll application built with Vite, React 19, and Firebase. It uses a zero-knowledge security model where all scheduling metadata, poll contents, and participant responses are encrypted in the browser before reaching Firestore.

## System architecture

```mermaid
graph TD
    subgraph Client ["Client Device (Browser)"]
        UI[React 19 Frontend] <--> State[React Hooks]
        State <--> Crypto[Zero-Knowledge Cryptographic Layer]
        Crypto <--> LocalDB[(IndexedDB / LocalStorage)]
        WebAuthn[WebAuthn PRF API] -->|Hardware Key Derivation| Crypto
    end

    subgraph Firebase ["Firebase Cloud Infrastructure"]
        Auth[Firebase Anonymous & Google Auth]
        Firestore[(Cloud Firestore)]
        CF[Cloud Functions]
        ChaffPool[Chaffing Pool Document]
    end

    subgraph External ["External AI Provider"]
        Gemini[Google Gemini API]
    end

    UI <-->|Auth Tokens| Auth
    Crypto <-->|Encrypted Ledger Events & Keystore| Firestore
    UI <-->|Natural Language Queries| CF
    CF <-->|Gemini Primary / Gemma Fallback| External
    Firestore -->|onSchedule Update| ChaffPool
```

## Cryptographic specification

### 1. WebAuthn PRF key derivation
To secure the user keystore without relying on cloud-stored master passwords:
* The client uses the **WebAuthn Pseudo-Random Function (PRF) extension** during hardware authentication (e.g., Touch ID, Face ID, Windows Hello).
* The PRF output generates a high-entropy 256-bit seed, which is imported into the browser's Web Crypto API to derive a **Master Keystore Key (MKK)** (AES-GCM 256-bit).
* The MKK encrypts and decrypts the user's remote Firestore keystore, which holds the keys for individual polls. The MKK never leaves the client; it is held in memory and cached locally in IndexedDB.

### 2. Asymmetric recovery phrase (AIRK scheme)
For multi-device synchronization and credential recovery:
* **Key generation:** A random **RSA-OAEP 2048-bit key pair** (the Asymmetric Identity Recovery Key, or AIRK) is generated on the client. A 24-word BIP39 mnemonic recovery phrase is created.
* **Protector derivation:** The client derives an AES-GCM 256-bit key from the recovery phrase using **PBKDF2-SHA256** with a fresh random per-record salt and the OWASP-recommended work factor (currently **600,000 iterations**, exported as `PBKDF2_ITERATIONS` in `charproof`). The salt and iteration count are stored alongside each record so the protector can be re-derived. Legacy recovery records created before random salts were introduced remain readable via a backward-compatibility path (constant salt `LetUsMeet-Recovery-Salt-v1`, 100,000 iterations).
* **Sealing:** The RSA private key (exported in PKCS#8 format) is encrypted using the derived protector key. The RSA public key is stored as plaintext inside the `recoveryMethods` map of the user's `account_keys/default` document in Firestore, alongside the encrypted private key payload.
* **AMK encryption:** The active **Account Master Key (AMK)** is encrypted using the RSA public key and saved under the recovery keyring.
* **Recovery:** When the user enters the 24-word phrase, the client reconstructs the protector key, decrypts the RSA private key, and unwraps the AMK to restore access to the keystore.

### 3. P2P device enrollment and key exchange
To securely add a new device to an existing account without sharing raw private keys:
1. **Request:** The new device generates a local device key pair (RSA-OAEP 2048-bit) and writes an authorization request containing its public key to `users/{uid}/pending_devices/{deviceId}`.
2. **Approval:** An already authorized device listens to the `pending_devices` collection, reads the public key, encrypts the current **AMK** using the new device's public key, updates the remote `account_keys/default` document, and deletes the pending request.
3. **Decryption:** The new device detects the updated keyring, decrypts the AMK using its local private key, and gains access to the user keystore.

### 4. Append-only blind event ledger
Poll progression is recorded using an append-only event-sourcing ledger:
* **Metadata shell:** The root `polls/{pollId}` document contains only public, structural metadata.
* **Encrypted event stream:** Actions (creating a poll, editing time slots, submitting responses, and confirming a time) are formatted as JSON payloads, signed by the organizer's or participant's cryptographic key, symmetrically encrypted on the client (AES-GCM), and appended to `polls/{pollId}/events/{eventId}`.
* **Integrity validation:** Clients subscribe to the event collection, fetch the encrypted stream, decrypt the payloads using the shared poll key, and verify signatures before executing a deterministic local reducer (`pollReducer.ts`) to compute the final state.

## Database schema and access rules

Firestore Security Rules (`firestore.rules`) enforce per-user data isolation and append-only ledgers:

| Path | Access controls | Schema requirements |
| :--- | :--- | :--- |
| `users/{userId}` | Read/Write if `request.auth.uid == userId` | User profile data |
| `users/{userId}/keystore/{entryId}` | Read/Write/Delete if `request.auth.uid == userId` | Requires `encryptedData`, `iv`, `amkId` (or specialized identity/MKK fields) |
| `users/{userId}/account_keys/default` | Read/Write/Delete if `request.auth.uid == userId` | Must contain `activeAmkId`, `devices`, and `keyring` |
| `users/{userId}/pending_devices/{deviceId}` | Read/Write if `request.auth.uid == userId` | P2P device authorization requests |
| `polls/{pollId}` | Get: open access<br>List: denied<br>Create: allowed | Read structural metadata. Direct enumeration is blocked. |
| `polls/{pollId}/events/{eventId}` | Read/Create if schema is valid<br>Update/Delete: denied | Append-only. Requires `eventId`, `createdAt` (matching server time), `encryptedData`, and `iv` |
| `chaff_pool/{docId}` | Read: open access<br>Write: denied | Updated by system cloud scheduler |

## Natural language AI slot extraction

LetUsMeet parses scheduling descriptions like *"next Tuesday after 2pm, except Friday"* into structured time slots:
* **Cloud Functions routing:** Handled by Firebase v2 Callable Functions (`extractTimeSlots` and `extractFuzzySlots`).
* **AI model hierarchy:** Built on a dual-model router (`functions/src/ai/router.ts`) backed by the Google Gemini API. Model identifiers are configurable via the `LETUSMEET_CONFIG` secret; the in-code defaults are:
  * **Primary:** `gemini-3.5-flash-lite`.
  * **Fallback:** `gemma-4-26b-a4b-it` when the primary fails (the router retries the primary once, then falls back).
* **Structured output validation:** Prompts enforce date math calculations relative to the current UTC timestamp and require the model to output a strict JSON schema containing a step-by-step logic field (`reasoning`) and the normalized slot array (`time_slots` or `fuzzy_slots`).

## Security and privacy mitigations

### Account deletion and data destruction (cryptographic shredding)
* Implemented via a Firebase Cloud Function (`deleteUserAccount`).
* Upon request, the function recursively purges all documents inside `users/{uid}`, deleting all stored zero-knowledge keys and device records before deleting the underlying Firebase Authentication account.

### Traffic analysis mitigation (chaffing queries)
* **Problem:** Passive eavesdroppers observing Firestore network connections could deduce poll activity by watching document update frequencies.
* **Solution:** A scheduled Cloud Function (`refreshChaffPool`) runs every 15 minutes to aggregate, shuffle, and publish a pool of 50 active poll IDs into `chaff_pool/current`. Client browsers periodically read from this public chaff pool and append indistinguishable decoy events to generate randomized traffic noise, masking actual user read/write patterns.

## Setup and development

### Prerequisites
* **Node.js:** v22 (configured in `.nvmrc`)
* **Docker:** Required to run Playwright testing containers.

### Setup instructions
1. Install workspace dependencies:
   ```bash
   npm install
   ```
2. Build the workspaces (`frontend` then `functions`):
   ```bash
   npm run build
   ```
   The zero-knowledge library is the published `charproof` npm package and is
   installed by `npm install`, not built from this repo.

### Running locally
Run the concurrent dev environment (starts Vite and the Firebase Emulators Suite for Auth, Firestore, Functions, Hosting, and Pub/Sub):
```bash
npm run dev
```

To run with persistent emulator databases (saves Firestore data to `./firebase-data` on exit):
```bash
npm run dev-persistent
```

To clear saved emulator data:
```bash
npm run clear-persistent
```

**Local ports** (see `frontend/vite.config.ts` and `firebase.json`):
* **Frontend application (Vite dev server):** [http://localhost:5273](http://localhost:5273) — the dev script runs `vite --host localhost`. Use the `localhost` host, **not** `127.0.0.1`: WebAuthn/passkey enrollment rejects bare IP addresses as an invalid relying-party domain, so poll creation fails on the IP host.
* **Firebase Emulator UI:** [http://localhost:4000](http://localhost:4000)
* Other emulators: Auth `9099`, Firestore `8081`, Functions `5001`, Hosting `5270`, Pub/Sub `8085`.

## Testing

Always invoke tests through the `npm test` / `npm run test:*` scripts (see `.agents/rules/testing.md`); do not call `vitest`/`playwright` directly.

```bash
# Full sequence: build the frontend, run Vitest unit tests, then run the
# Chromium + Firefox Playwright E2E suites (see test:e2e in package.json).
npm test

# Build the frontend and run Vitest unit tests only (no E2E)
npm run test:unit

# Generate unit-test coverage
npm run test:coverage

# Run the Playwright E2E suite against locally running emulators (no Docker)
npm run test:e2e:local
```

> The zero-knowledge crypto lives in the published `charproof` npm package, so it
> is installed (not built) by `npm install`; only `frontend/` and `functions/`
> are built locally.

### Containerized E2E tests (Playwright inside Docker)
To avoid environmental drift in browser rendering and OS-level dependencies, E2E tests run within isolated Docker containers:
```bash
# Run E2E tests in Chromium container
npm run test:e2e:chromium

# Run E2E tests in Firefox container
npm run test:e2e:firefox

# Run E2E tests in WebKit (Safari) container
npm run test:e2e:webkit
```

## Credits and attribution

LetUsMeet is built on the following standards, libraries, and services:

### 1. Cryptographic and protocol standards
* **WebAuthn PRF Extension:** W3C Web Authentication specification defining Pseudo-Random Functions for symmetric key derivation from hardware authenticators.
* **BIP39 (Bitcoin Improvement Proposal 39):** Standard protocol for generating high-entropy seeds from a 24-word human-readable mnemonic phrase.

### 2. Open-source libraries
* **charproof:** Client-side zero-knowledge encryption, device management, and ledger library (verified with XState and fast-check).
* **bip39:** JavaScript implementation of the BIP39 mnemonic standard for Node.js and browsers.
* **Lucide React:** React wrapper for the open-source Lucide vector icon suite.
* **Vite & React 19:** Build tool and UI library.
* **Tailwind CSS:** Utility-first CSS framework.

### 3. Backend and infrastructure
* **Firebase:** Anonymous and Google Authentication, Cloud Firestore, Cloud Functions, and the Local Emulator Suite.
* **Google Gemini API:** Natural language slot extraction (`gemini-3.5-flash-lite` primary, `gemma-4-26b-a4b-it` fallback).