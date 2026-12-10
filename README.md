# Apni Bus Uttarakhand — Interactive 4-Interface Transit Suite (Public Demo)

> **Author & Solo Developer:** Manav Singh Chauhan *(100% independently designed, coded, tested, and documented solo)*  
> **Live Interactive Demo:** [manavsinghchauhan692008-debug.github.io/apni-bus-demo](https://manavsinghchauhan692008-debug.github.io/apni-bus-demo/)  
> **Portfolio:** [manavsinghchauhan692008-debug.github.io](https://manavsinghchauhan692008-debug.github.io/)  
> **Corridor:** Haridwar ISBT → Bhupatwala → Motichur / Raiwala (No-Network Forest Zone) → Nepali Farm → Rishikesh (24 km)

## Overview
A zero-disruption 8-week, 5-bus public transit digitization prototype engineered for **Uttarakhand Transport Corporation (UTC / UKSRTC)** and applied to the **Amrita TBI ASAP** track. All 4 role interfaces share real-time client-side state via `localStorage` + `BroadcastChannel` (`engine.js`), simulating offline-first ticketing, cryptographic anti-fraud audit logs, and live crew/depot telemetry.

## 4 Synchronized Interfaces Included in This Demo
| # | Interface | Entry File | Key Features |
|---|---|---|---|
| 1 | **Passenger WhatsApp Bot** | `passenger.html` | Natural Hinglish/Hindi/English ticket booking, ETA lookup, SOS alert, DPDP self-service controls |
| 2 | **Driver HUD** | `driver.html` | Overspeed/corridor stop alerts, next-stop telemetry, GPS trail simulation |
| 3 | **Conductor ETM App** | `conductor.html` | Offline QR/PIN ticket verification, dead-zone caching, zero-signal cash/UPI sync |
| 4 | **Depot Reconciliation Console** | `depot.html` | OpenStreetMap corridor visibility (`₹0` GIS licensing cost), fare reconciliation ledger |

*Note: This public repository hosts the sanitized static 4-screen frontend suite & technical overview. Full investor slide decks and internal server deployment configs remain private.*
