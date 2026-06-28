# Contract Tests

These tests validate that the API contracts match between backend and frontend.

## Test Categories

1. **Response shape tests** — Validate that API responses match expected DTOs
2. **Enum serialization tests** — Validate enum values are correct case and format
3. **Pagination tests** — Validate pagination meta is always present
4. **Nullable field tests** — Validate nullable fields are handled safely
5. **Response wrapper tests** — Validate consistent { success, data, error, meta } format

## Running

```bash
npm run test -- --testPathPattern=contract
```
