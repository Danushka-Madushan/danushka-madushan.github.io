## Watts, Volts, and Amps in Simple Math

Think of electricity like water flowing through a pipe:

* **Voltage ($V$)** = **Water pressure** (how hard charges are pushed). Measured in **Volts ($\text{V}$)**.
* **Amperage / Current ($I$)** = **Flow rate** (how much charge passes per second). Measured in **Amps ($\text{A}$)**.
* **Wattage / Power ($P$)** = **Rate of work / energy use** (pressure times flow; $1\text{ W} = 1$ joule per second). Measured in **Watts ($\text{W}$)**.

The core formula connecting all three is:

$$
\text{Watts} = \text{Volts} \times \text{Amps} \quad (P = V \times I)
$$

### How to Get the Third Value When You Have Two

1. **Find Watts (given Volts and Amps):** Multiply them.
   
   * **Formula:** $P = V \times I$
   * **Example:** A phone charger outputs **$5\text{ V}$** and **$2\text{ A}$**.
     $$
     5 \times 2 = 10\text{ W}
     $$
2. **Find Amps (given Watts and Volts):** Divide Watts by Volts.
   
   * **Formula:** $I = \frac{P}{V}$
   * **Example:** A space heater uses **$1,200\text{ W}$** on a **$230\text{ V}$** line.
     $$
     \frac{1,200}{230} \approx 5.22\text{ A}
     $$
3. **Find Volts (given Watts and Amps):** Divide Watts by Amps.
   
   * **Formula:** $V = \frac{P}{I}$
   * **Example:** A small DC motor uses **$60\text{ W}$** while drawing **$5\text{ A}$**.
     $$
     \frac{60}{5} = 12\text{ V}
     $$

---

## Metric Prefixes (Micro, Milli, Base, Kilo, Mega, Giga)

Electrical units use metric prefixes to keep huge and tiny numbers readable. They work the **exact same way** for **Amps ($\text{A}$)**, **Volts ($\text{V}$)**, and **Watts ($\text{W}$)**.

| Prefix | Symbol | Multiplier vs. Base Unit | In Amps Example | In Volts Example | In Watts Example |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **Micro-** | $\mu$ | $0.000001$ ($10^{-6}$, one-millionth) | $500\text{ }\mu\text{A} = 0.0005\text{ A}$ | $100\text{ }\mu\text{V} = 0.0001\text{ V}$ | $250\text{ }\mu\text{W} = 0.00025\text{ W}$ |
| **Milli-** | $\text{m}$ | $0.001$ ($10^{-3}$, one-thousandth) | $250\text{ mA} = 0.25\text{ A}$ | $3,300\text{ mV} = 3.3\text{ V}$ | $500\text{ mW} = 0.5\text{ W}$ |
| *(Base unit)* | $\text{A}, \text{V}, \text{W}$ | $1$ ($10^{0}$) | $2\text{ A}$ | $230\text{ V}$ | $100\text{ W}$ |
| **Kilo-** | $\text{k}$ | $1,000$ ($10^{3}$, one thousand) | $1.5\text{ kA} = 1,500\text{ A}$ | $11\text{ kV} = 11,000\text{ V}$ | $2.5\text{ kW} = 2,500\text{ W}$ |
| **Mega-** | $\text{M}$ | $1,000,000$ ($10^{6}$, one million) | $1.5\text{ MA} = 1,500,000\text{ A}$ *(rare; e.g., fusion plasma currents)* | $1\text{ MV} = 1,000,000\text{ V}$ *(rare; e.g., lightning, particle accelerators)* | $50\text{ MW} = 50,000,000\text{ W}$ |
| **Giga-** | $\text{G}$ | $1,000,000,000$ ($10^{9}$, one billion) | - | - | $1.2\text{ GW} = 1,200,000,000\text{ W}$ |

### Step-by-Step Prefix Conversion Examples

**Rule:** Always convert mixed units to the **base unit** ($\text{A}$, $\text{V}$, $\text{W}$) first before multiplying or dividing.

1. **Milliwatts and Volts to Amps:**
   
   * Given: **$500\text{ mW}$** and **$5\text{ V}$**.
   * Step A (to base Watts): $500\text{ mW} \div 1,000 = 0.5\text{ W}$.
   * Step B (calculate Amps): $I = \frac{0.5\text{ W}}{5\text{ V}} = 0.1\text{ A}$ (which is also **$100\text{ mA}$**).
2. **Kilovolts and Amps to Megawatts:**
   
   * Given: **$33\text{ kV}$** and **$200\text{ A}$**.
   * Step A (to base Volts): $33\text{ kV} \times 1,000 = 33,000\text{ V}$.
   * Step B (calculate Watts): $P = 33,000\text{ V} \times 200\text{ A} = 6,600,000\text{ W}$.
   * Step C (to Megawatts): $6,600,000 \div 1,000,000 = 6.6\text{ MW}$.
3. **Microamps and Volts to Microwatts:**
   
   * Given: **$250\text{ }\mu\text{A}$** and **$3\text{ V}$**.
   * Step A (to base Amps): $250 \div 1,000,000 = 0.00025\text{ A}$.
   * Step B (calculate Watts): $P = 3\text{ V} \times 0.00025\text{ A} = 0.00075\text{ W}$.
   * Step C (back to microwatts): $0.00075 \times 1,000,000 = 750\text{ }\mu\text{W}$ (notice $250 \times 3 = 750\text{ }\mu\text{W}$ directly).

---

## Real-World Note (AC vs. DC)

* **Direct Current (DC)**-like batteries, USB chargers, and LED strips-uses $P = V \times I$ directly.
* **Alternating Current (AC)**-like household outlets-has a **power factor** ($\text{PF}$, a value between $0$ and $1$; typically $0.7$ to $1.0$ for appliances), so real power in watts is:
  
  $$
  P = V \times I \times \text{PF}
  $$
  
  Here $V$ and $I$ are the **RMS** (effective) values, which are the numbers printed on appliances and quoted for mains supply (for example, $230\text{ V}$).
  
  *(For purely resistive loads like basic space heaters, $\text{PF} = 1$, so $P = V \times I$ still holds).*
