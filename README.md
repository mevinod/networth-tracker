# Monthly Net Worth & Expense Snapshot

A lightweight, zero-dependency personal finance tracker built for **once-or-twice-a-month** updates instead of daily expense logging.

## Features

- **Three Core Buckets**: Track **Bank Accounts**, **Investments**, and **Money Given to People** side by side.
- **Carry-Forward Snapshots**: Creating a new month copies your latest balances so you only update what changed.
- **Monthly Insights**:
  - **Saved vs Last Month** (net worth change)
  - **Estimated Expenses** & **Savings Rate %** (when optional monthly income is entered)
  - **Avg Monthly Savings** across all recorded months
- **Monthly Notes**: Record why a month cost more or less (e.g., annual insurance, travel, car service).
- **Trend Chart**: Visualizes net worth over the last 12 months.
- **Excel & Backup Friendly**: Export all snapshots to **CSV** (Excel-ready) or **Backup / Restore** via JSON. Data is stored locally in `localStorage`.

## Quick Start (Local)

Open [index.html](index.html) directly in any browser—no build step or server required.

## Deploy on k3s (`homesrver`)

```bash
# 1. Build and import image into k3s
docker build -t expense-tracker:latest .
docker save expense-tracker:latest | sudo k3s ctr images import -

# 2. Apply Kubernetes manifests
kubectl apply -f k8s/
```

Update `host` in [k8s/ingress.yaml](k8s/ingress.yaml) if you use a different local domain.
