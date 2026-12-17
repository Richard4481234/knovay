| Exact value | Naive Number(n)/Number(d) | toNumber() (2C) |
|---|---|---|
| (10^400 + 1) / 10^399 | NaN | 10 |
| 10^400 / (3·10^400) | 0.3333333333333333 | 0.3333333333333333 |
| 1 / 10^320 (subnormal range) | 0 | 1e-320 |
| 1 / 10^400 (below the smallest double) | 0 | 0 |
| −10^400 (beyond the largest double) | -Infinity | -Infinity |
| (2^1100 + 1) / 2^1099 | NaN | 2 |
| 1/3 | 0.3333333333333333 | 0.3333333333333333 |
