# Resistor Color Code & Resistance Calculation Guide

## Part 1: The Sri Lankan Memory Trick (`0` to `9`)

**"කඳු රට තැඹිලි කඩන කොට නින්ද අපට සුවයි"** maps directly to digits **`0` through `9`** (and also gives the multiplier power of $10$):

| Digit / $10^n$ | Sinhala Cue | Color | Value ($10^n$ Multiplier) |
| :---: | :--- | :--- | :--- |
| **0** | **ක**ඳු | **Black** | $\times 1\text{ }\Omega$ ($10^0$) |
| **1** | ක**ඳු** | **Brown** | $\times 10\text{ }\Omega$ ($10^1$) |
| **2** | **රට** | **Red** | $\times 100\text{ }\Omega$ ($10^2$) |
| **3** | **තැඹිලි** | **Orange** | $\times 1\text{ k}\Omega$ ($10^3$) |
| **4** | **ක**ඩන | **Yellow** | $\times 10\text{ k}\Omega$ ($10^4$) |
| **5** | **කො**ට | **Green** | $\times 100\text{ k}\Omega$ ($10^5$) |
| **6** | **නි**න්ද | **Blue** | $\times 1\text{ M}\Omega$ ($10^6$) |
| **7** | නින්**ද** | **Violet** | $\times 10\text{ M}\Omega$ ($10^7$) |
| **8** | **අ**පට | **Grey** | $\times 100\text{ M}\Omega$ ($10^8$) |
| **9** | **සු**වයි | **White** | $\times 1\text{ G}\Omega$ ($10^9$) |

* **Fractional multipliers (for small resistances):**
  * **Gold** = $\times 0.1\text{ }\Omega$ ($10^{-1}$)
  * **Silver** = $\times 0.01\text{ }\Omega$ ($10^{-2}$)

---

## Part 2: Which Way to Read & What Each Ring Means

1. **Find the start side:** Look for a **Gold** or **Silver** band, or a slight gap before the last band. Place that tolerance/end band on the **right** and read **left to right**.
2. **Simple math rule:**

$$
\text{Resistance} = (\text{Combined Digits}) \times (\text{Multiplier})
$$

### Band Layout by Type

* **3-Band:** `[1st Digit] [2nd Digit] [Multiplier]` - No tolerance ring; default tolerance is **$\pm 20\%$**.
* **4-Band:** `[1st Digit] [2nd Digit] [Multiplier] [Tolerance]` - Most common general-purpose resistor.
* **5-Band:** `[1st Digit] [2nd Digit] [3rd Digit] [Multiplier] [Tolerance]` - Higher precision ($\pm 1\%$ or better).
* **6-Band:** `[1st Digit] [2nd Digit] [3rd Digit] [Multiplier] [Tolerance] [Temp. Coefficient (ppm/K)]` - Precision + thermal drift rating.

### Common Tolerance & Temperature Coefficient Values

* **Tolerance:** Brown = $\pm 1\%$, Red = $\pm 2\%$, Green = $\pm 0.5\%$, Blue = $\pm 0.25\%$, Violet = $\pm 0.1\%$, Gold = $\pm 5\%$, Silver = $\pm 10\%$.
* **6th Band (TCR in $\text{ppm/K}$):** Brown = $100$, Red = $50$, Orange = $15$, Yellow = $25$, Blue = $10$, Violet = $5$.

---

## Part 3: Step-by-Step Math Examples (3, 4, 5, and 6 Bands)

### 1. 3-Band Example: **Red – Green – Red**
* **1st digit (Red / රට):** `2`
* **2nd digit (Green / කොට):** `5` $\rightarrow$ Combined digits = `25`
* **Multiplier (Red / රට):** $\times 100\text{ }\Omega$
* **Math:**

$$
25 \times 100\text{ }\Omega = 2,500\text{ }\Omega = \mathbf{2.5\text{ k}\Omega} \quad (\text{default }\pm 20\%)
$$

### 2. 4-Band Example: **Yellow – Violet – Orange – Gold**
* **1st digit (Yellow / කඩන):** `4`
* **2nd digit (Violet):** `7` $\rightarrow$ Combined digits = `47`
* **Multiplier (Orange / තැඹිලි):** $\times 1,000\text{ }\Omega$ ($1\text{ k}\Omega$)
* **Tolerance (Gold):** $\pm 5\%$
* **Math:**
  * Nominal: $47 \times 1,000\text{ }\Omega = \mathbf{47\text{ k}\Omega}$
  * Tolerance swing: $5\%$ of $47\text{ k}\Omega = 0.05 \times 47\text{ k}\Omega = 2.35\text{ k}\Omega$
  * Valid range: **$44.65\text{ k}\Omega$ to $49.35\text{ k}\Omega$**

### 3. 5-Band Example: **Brown – Black – Red – Brown – Brown**
* **1st digit (Brown / ඳු):** `1`
* **2nd digit (Black / ක):** `0`
* **3rd digit (Red / රට):** `2` $\rightarrow$ Combined digits = `102`
* **Multiplier (Brown / ඳු):** $\times 10\text{ }\Omega$
* **Tolerance (Brown):** $\pm 1\%$
* **Math:**
  * Nominal: $102 \times 10\text{ }\Omega = 1,020\text{ }\Omega = \mathbf{1.02\text{ k}\Omega}$
  * Tolerance swing: $1\%$ of $1,020\text{ }\Omega = 10.2\text{ }\Omega$
  * Valid range: **$1,009.8\text{ }\Omega$ to $1,030.2\text{ }\Omega$**

### 4. 6-Band Example: **Orange – Orange – Black – Black – Brown – Red**
* **1st, 2nd, 3rd digits (Orange, Orange, Black):** `3`, `3`, `0` $\rightarrow$ Combined digits = `330`
* **Multiplier (Black / ක):** $\times 1\text{ }\Omega$
* **Tolerance (Brown):** $\pm 1\%$
* **6th band (Red):** **$50\text{ ppm/K}$** (parts per million per Kelvin)
* **Math:**
  * Nominal resistance: $330 \times 1\text{ }\Omega = \mathbf{330\text{ }\Omega}$ ($\pm 1\%$, i.e., $326.7\text{ }\Omega$ to $333.3\text{ }\Omega$)
  * Thermal drift per $1^\circ\text{C}$ change:

$$
330 \times \frac{50}{1,000,000} = 0.0165\text{ }\Omega/^\circ\text{C}
$$

  Across a $20^\circ\text{C}$ temperature rise, resistance shifts by at most $0.0165 \times 20 = \mathbf{0.33\text{ }\Omega}$.

---

## Quick Practical Tip
When a band is faded or hard to distinguish (especially brown vs. red vs. orange, or blue vs. violet), verify with a **multimeter** in ohms ($\Omega$) mode-color bands give a fast estimate, while the meter gives the exact measured value.
