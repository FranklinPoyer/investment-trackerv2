# Investment Tracker

A simple, minimalistic personal investment tracker for monitoring capital growth, daily gross profit, daily net profit, monthly net profit, injections, and withdrawal readiness.

## Features

- Dashboard with key metrics
- Daily performance log
- Last 30 days table
- Capital tracker
- Profit target tracker
- Monthly injection scheduler
- Withdrawal indicator after Month 5
- Capital growth chart
- Dark/light mode
- Local browser storage
- JSON backup
- CSV export

## Baseline Calculations

The app uses the following assumptions:

- Gross daily yield baseline = 1.083% of current capital
- Net daily profit = 80% of gross profit
- Monthly net profit projection = 26% of current capital
- Target capital = 4,615 USD
- Monthly profit goal = 1,200 USD
- Monthly injection amount = 300 USD

## Setup

Install dependencies:

```bash
npm install