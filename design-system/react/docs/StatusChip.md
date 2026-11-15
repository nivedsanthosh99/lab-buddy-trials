---
category: Status
---
# StatusChip

Icon + word + colour, never colour alone. Standard wording:

| status | Use for | Typical label |
| --- | --- | --- |
| `success` | In stock, OK, verified | In stock |
| `warning` | Low stock, expiring soon | Low stock · Expires in 5 days |
| `danger` | Expired, used up, missing | Expired · Used up |
| `info` | Shared, pending scan, neutral facts | Shared · Pending |
| `neutral` | Plain tags (type, owner) | Plasmid |

```tsx
<StatusChip status="warning">Low stock</StatusChip>
```
