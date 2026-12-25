# Wartosh HGSM Digital Twin

Browser hardware-in-the-loop visualization for HoloGeo Seismic Mapping (Wartosh Private Limited).

## Problem thesis
1. Blind drilling is costly: a dry hole is estimated at ₹5L–₹10L, node screening at ₹1,525 (founder estimates).
2. Air–soil impedance mismatch reflects about 99.8% of acoustic energy, so sensors couple to the ground.
3. Edge processing keeps the field unit independent of the cloud.
4. Bench results, simulation and field targets are kept separate.

## Hardware (KiCad REV 2.1, SolidWorks Wartosh_SensorNode_v2.1)
| Item | Value |
|---|---|
| Enclosure | Al 6061-T6, 120 × 80 mm, 52,700 mm³ |
| Chassis mass | 142.3 g (loaded node about 185 g) |
| Transducers | 4 × PZT-4 |
| Analog | LM358 + AD8221, 1–200 Hz band-pass |
| ADC | ADS1256, 24-bit |
| MCU | STM32F4, 168 MHz |
| Radio / power | ESP32 WiFi/BT mesh (optional 868 MHz LoRa backhaul), TPS6300 |
| UAV | 4 nodes + 420 g airframe = 1.16 kg AUW |

## Dual-band architecture
| Band | Use | Reference figures |
|---|---|---|
| 1–200 Hz (2 kSPS) | subsurface array | spec +18 dB, ~10 ms CNN |
| 16 kHz | shallow bench | 75.49 dB tap SNR, 305,793 params, 298.63 KB INT8 |

## What is simulated
- Voxel confidence is a surrogate from node coverage and the selected target. No CNN weights are loaded.
- The filter is a stand-in for QAWS. Measured with rotor noise on: +4.2 dB (bench), +13.8 dB (seismic); 0.0 dB with it off.
- P-waves respond to impedance contrast, not Li/REE chemistry.

## TRL 4 → 6 roadmap
- TRL 4 (current, lab): 1D-CNN 84.2%+, REV 2.1 PCB, Al 6061-T6 CAD, Gazebo simulation.
- TRL 5: coupled-node tests in a relevant environment (planned, TEXMiN IIT-ISM).
- TRL 6: quarry pilot with borehole correlation. Beachhead targets: MECL, NMDC, Coal India.
- Planned pricing: HaaS ₹50K–2L/mo, DaaS ₹15K–80K/mo.

## Layout
`src/config` links and defaults; `src/physics` typed ray tracing and DSP; `src/scene` 3D models; `src/ui` runtime and HUD; `src/main.ts` bootstrap.
`ui/` and `scene/` still carry `// @ts-nocheck`; typing them is the next cleanup.

## Local setup
Node 18 or newer.

    npm install
    npm run dev
    npm run build && npm run preview

## Deploy to Vercel
Push to GitHub, then in Vercel choose **Add New → Project**, import the repo and deploy. The settings come from `vercel.json`. Set proof URLs in `src/config/deployLinks.ts`. The microphone needs HTTPS or localhost.
