# GALAXY CORE — target architecture

This document records the architecture the project owner previously specified.

```text
Android (Java)       iOS (Swift)       Web PWA
       \                 |              /
        +--------- HTTPS / WebSocket ---+
                         |
                Go Core API / Gateway
           auth · users · chats · groups
            channels · presence · events
                /        |        \\
          PostgreSQL  Object      Realtime
          data store  storage     gateway
                         |
              Python media/automation
                         |
              C++ native performance modules

          Push: FCM (Android) / APNs (iOS)
          E2E: Signal Protocol client-side
```

## Responsibilities

- **Go**: primary backend, authentication, authorization, chat and membership rules, REST API, WebSocket event gateway.
- **Python**: media processing and automation workers. It must not own canonical account or message state.
- **C++**: optional native performance modules behind a narrow, versioned interface. It is not a separate public network service by default.
- **Java / Android**: native Android client.
- **Swift / iOS**: native iOS client. The initial request specified both mobile platforms; Swift is the proposed iOS implementation language, not an already supplied source requirement.
- **PostgreSQL**: canonical persistence for users, devices, conversations, memberships, messages, receipts and metadata.
- **WebSocket**: realtime delivery, authenticated per connection and authorized per conversation.
- **Signal Protocol**: end-to-end encryption in clients. Server stores ciphertext and public/prekey material only; key handling and multi-device semantics require a dedicated design/review.
- **FCM / APNs**: push delivery. Push payloads should not contain plaintext message bodies.
- **Web PWA**: responsive web client, installable where supported.
- **Cloud**: hosted backend, database, object storage, HTTPS, monitoring and backups; home PC is not part of runtime.

## Deployment shape

For the initial free-tier prototype, keep the deployment small: one Go API service, one managed PostgreSQL instance, and static PWA hosting. Python worker and object storage can be added when media workflows are migrated. Free tiers may sleep, impose quotas, or remove persistent local disk; do not store production uploads or authoritative data on ephemeral service disks. A free deployment is a prototype, not an uptime guarantee.

## Migration order

1. Define PostgreSQL schema and migrations; move users/messages without data loss.
2. Implement Go API and authentication compatibility; add integration tests.
3. Port GitGram capabilities behind Galaxy domain models and authorization.
4. Replace client realtime contract with versioned WebSocket events.
5. Add media worker/object storage and upload scanning/limits.
6. Add Signal Protocol client integration and key lifecycle review.
7. Add FCM/APNs and native Android/iOS clients.
8. Add C++ only for measured bottlenecks; build/test per target platform.

## 2.3 implementation snapshot (do not confuse target with completion)

- **Active app path today:** responsive web/PWA → Node/Express + Socket.IO → SQLite. The new conversation endpoints and authenticated conversation rooms are wired into this path.
- **Go:** a separate health/readiness service is present. `/ready` checks `DATABASE_URL` connectivity through pgx; it is not yet the primary API.
- **PostgreSQL:** target schema exists, including message reactions, saved messages and preliminary Signal prekey tables. Node runtime is not migrated to it.
- **Python:** upload endpoint accepts a restricted set of media types, enforces a configurable byte limit, and stores to local disk. It is not yet connected to message attachment UI or durable object storage.
- **C++:** a small size-validation utility compiles as a static library; no mobile/Node binding exists.
- **Push:** optional Firebase Admin delivery supports generic notification payloads. Firebase credentials and APNs configuration are required; device registration alone does not deliver push.
- **Mobile:** Android/iOS WebView shells can open the hosted web app after its URL is configured. Native push, native calling and native Signal sessions are not implemented.
- **E2EE:** Signal Protocol remains a required future integration, not an implemented feature. Never send or store plaintext under a claim of Signal encryption.
