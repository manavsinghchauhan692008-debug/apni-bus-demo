# Apni Bus Uttarakhand, a bus ticketing prototype (demo)

> **Solo project by:** Manav Singh Chauhan  
> **Live demo:** [manavsinghchauhan692008-debug.github.io/apni-bus-demo](https://manavsinghchauhan692008-debug.github.io/apni-bus-demo/)  
> **Portfolio:** [manavsinghchauhan692008-debug.github.io](https://manavsinghchauhan692008-debug.github.io/)  
> **Route:** Haridwar ISBT, Bhupatwala, Motichur / Raiwala (no-network forest zone), Nepali Farm, Rishikesh (24 km)

[![Apni Bus demo showing the passenger, driver and conductor screens side by side](screenshot.jpg)](https://manavsinghchauhan692008-debug.github.io/apni-bus-demo/)

*Click the picture to open the live demo.*

## What it is
A browser prototype for booking, ticketing and tracking buses on the Haridwar–Rishikesh route. It goes with a proposal for an 8-week, 5-bus pilot for Uttarakhand Transport Corporation (UTC), submitted to the Amrita Student Accelerator Program (ASAP).

It runs on sample data. The WhatsApp chat, voice note, GPS movement and UPI payments are simulated, and the demo is not connected to WhatsApp or UTC.

## Try this first
1. Press **Play the demo**. It books a seat, issues a ticket with no network and hands the cash to the depot, in about 23 seconds.
2. Press **Reset**, then **Move bus 4 km** once. The bus is at 12 km, where there is no network. Give a ticket on the conductor screen and it shows *Waiting*.
3. Press **Move bus 4 km** twice. The bus is out of the forest and the ticket shows *Synced*.

## The four screens
| # | Screen | File | What you can do |
|---|---|---|---|
| 1 | **Passenger chat** | `passenger.html` | Book a seat, check the bus ETA and send an SOS alert in a WhatsApp-style chat. Press हिंदी for replies in Hindi |
| 2 | **Driver screen** | `driver.html` | See the next stop, move the bus along the route and get an overspeed alert |
| 3 | **Conductor screen** | `conductor.html` | Issue cash or UPI tickets, find a ticket by its 4-digit PIN, and keep working without network |
| 4 | **Depot dashboard** | `depot.html` | See the buses on an OpenStreetMap map, match cash and UPI totals, and download the day's report as CSV |

## How it works
- Plain HTML, CSS and JavaScript. The demo does not need a backend.
- All four screens share the same data, saved in `localStorage`. When one screen changes it, `BroadcastChannel` tells the others to update.
- Each bus has its own seats, tickets and cash. Choosing another bus changes all four screens.
- A trip can start only after the cleaning check passes. Ending the trip empties the seats.
- When the network is off, new tickets go into a queue saved in the browser. They are marked as synced when it is switched back on, or when the bus leaves the forest.
- The depot map uses [Leaflet](https://leafletjs.com/) with OpenStreetMap tiles. A copy of Leaflet is in `vendor/leaflet` with its licence.

## How I made it
This is my own project, with no other team members. I used AI coding tools to write, test and fix the code.
