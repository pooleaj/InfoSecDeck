# How to Build a Cybersecurity Home Lab on a Budget

Light touch: a price caveat. See the pfSense on Raspberry Pi note in the summary; not edited because it needs your decision.

- **Hardware prices are unverified and move**
  - was: `Budget at a Glance`
  - now: `Budget at a Glance (approximate; hardware prices change, so check current listings)`

## Second pass: pfSense/OPNsense cannot run on a Raspberry Pi

Netgate's pfSense docs list a 64-bit amd64 (x86-64) CPU as the minimum on non-Netgate hardware, and OPNsense's docs say it is available for x86-64 (amd64). A Raspberry Pi (ARM) cannot run either.

- **Tier 2 label** (x1)
  - was: `$50–$150 · Raspberry Pi + pfSense`
  - now: `Used x86 mini PC + pfSense`
- **Hardware card** (x1)
  - was: `Raspberry Pi 4 (~$85)`
  - now: `Small x86 mini PC (used)`
- **pfSense/OPNsense hardware requirements (Netgate and OPNsense docs)** (x1)
  - was: `Runs pfSense or OPNsense as a software firewall. Sits between your lab network and the rest of your router.`
  - now: `pfSense and OPNsense both need an x86-64 (amd64) CPU, so a Raspberry Pi will not run them. A used mini PC with two network ports will. It sits between your lab network and the rest of your router.`
- **Unsourced usage claim** (x1)
  - was: `Full-featured open-source firewall. The same software used by small businesses and government agencies.`
  - now: `Full-featured open-source firewall and router software.`
- **Tier 2 text** (x1)
  - was: `Adding a Raspberry Pi running pfSense shifts`
  - now: `Adding a pfSense firewall shifts`
- **Budget summary label** (x1)
  - was: `Tier 2 — + Raspberry Pi pfSense firewall`
  - now: `Tier 2 — + Used mini PC running pfSense`
- **Price depended on the Pi; used-hardware prices vary** (x2)
  - was: `>~$85<`
  - now: `>varies<`
