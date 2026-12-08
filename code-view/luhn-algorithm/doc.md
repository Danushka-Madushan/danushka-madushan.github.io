## How the Luhn Algorithm Works.

The **Luhn algorithm** (modulus 10) is a checksum formula used to catch accidental typos-like mistyping a single digit or swapping two adjacent digits-in numbers such as credit cards, IMEIs, and ID numbers.

Take the example number **`79927398713`** (11 digits). We scan from **right to left**, treating the rightmost digit (`3`) as position `0` (the check digit):

1. **Keep even-offset digits as they are** (offsets `0, 2, 4, 6, 8, 10` from the right).

- Offsets from right: `3` (pos 0), `7` (pos 2), `9` (pos 4), `7` (pos 6), `9` (pos 8), `7` (pos 10).
- Kept values: `3 + 7 + 9 + 7 + 9 + 7 = 42`.

2. **Double odd-offset digits** (offsets `1, 3, 5, 7, 9` from the right).

- Odd-offset digits in `79927398713`: `1` (pos 1), `8` (pos 3), `3` (pos 5), `2` (pos 7), `9` (pos 9).
- Doubled values: `1×2 = 2`, `8×2 = 16`, `3×2 = 6`, `2×2 = 4`, `9×2 = 18`.

3. **Sum the digits of any doubled number that is 10 or higher** (or subtract `9`, which gives the exact same result).

- `2` stays `2`
- `16` -> `1 + 6 = 7` (same as `16 - 9 = 7`)
- `6` stays `6`
- `4` stays `4`
- `18` -> `1 + 8 = 9` (same as `18 - 9 = 9`)
- Adjusted odd-offset sum: `2 + 7 + 6 + 4 + 9 = 28`.

4. **Add both totals together and check divisibility by 10.**

- Total: `42 + 28 = 70`, and `70 % 10 = 0`, so `79927398713` is valid.
- Rule: If `total % 10 == 0`, the number passes the Luhn check; otherwise, it fails.

---

## Part 2: Example Python Code

```python
def is_valid(card_number):
  total = 0
  length = len(card_number)

  for i in range(length):
    digit = int(card_number[i])
    offset_from_end = length - 1 - i

    if offset_from_end % 2 == 0:
      total += digit
    elif digit < 5:
      total += 2 * digit
    else:
      total += 2 * digit - 9

  return (total % 10) == 0
```

Because the code loops **left to right** (`i = 0` to `length - 1`) instead of reversing the string first, it calculates how far each digit is from the rightmost end on the fly.

### Step-by-Step Walkthrough

- **`total = 0` and `length = len(card_number)`**
  Initializes the running sum and records total digit count (assumes `card_number` is a string of digits).
- **`offset_from_end = length - 1 - i`**
  Computes the right-to-left distance of index `i`:
- At the last character (`i = length - 1`), `offset_from_end` is `0`.
- Moving one character left increases `offset_from_end` by `1`.

- **`if offset_from_end % 2 == 0:`**
- **True (even offset from right):** Adds `digit` directly to `total` (Step 1 above).
- **False (odd offset from right):** The digit must be doubled (Step 2 above).

- **`elif digit < 5:` vs `else:`**
  When doubling a single digit (`0`–`9`):
- If `digit < 5` (at most `4`), `2 * digit` is **less than 10** (at most `8`), so no digit-summing is needed: `total += 2 * digit`.
- Otherwise (`digit >= 5`), `2 * digit` is between `10` and `18`. Adding the two digits of a two-digit number `10 + d` (`1 + d`) is algebraically identical to `(10 + d) - 9 = d + 1`. Thus `2 * digit - 9` does both steps in one operation.

- **`return (total % 10) == 0`**
  Returns `True` if `total` is a multiple of `10`, and `False` otherwise.

### Practical Caveat

This function checks **format/checksum only** it does not verify that a card is active, has funds, or belongs to a real account, and it expects a clean digit string without spaces or dashes.
