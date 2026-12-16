# Architecture Decision Records

Short records of the decisions that shape this codebase: the context, what was decided, and
what it costs. They are written in the order the decisions were made. A decision is only worth
recording if a reasonable engineer could have chosen otherwise.

| #                                                       | Decision                                                        | Status   |
| ------------------------------------------------------- | --------------------------------------------------------------- | -------- |
| [0001](0001-feature-oriented-architecture.md)           | Feature-oriented structure with enforced layer boundaries       | Accepted |
| [0002](0002-server-prefetch-client-ownership.md)        | Server prefetch for the first load, TanStack Query afterwards   | Accepted |
| [0003](0003-url-state-via-history-api.md)               | List state lives in the URL and is updated with the History API | Accepted |
| [0004](0004-csp-baseline-over-nonce.md)                 | A baseline Content-Security-Policy instead of a nonce policy    | Accepted |
| [0005](0005-in-memory-demo-storage.md)                  | In-memory storage for the demonstration API                     | Accepted |
| [0006](0006-native-first-ui-with-radix-for-overlays.md) | Native elements first, Radix UI only for overlays               | Accepted |
| [0007](0007-container-image-design.md)                  | Container image: opt-in standalone output, hardened runtime     | Accepted |

Format: Context, Decision, Consequences. To change a decision, add a new record that supersedes
the old one rather than editing history.
