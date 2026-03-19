import { StrictMode, startTransition, useDeferredValue, useEffect, useEffectEvent, useId, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

type ViewId = "dashboard" | "planner" | "transactions" | "insights" | "settings";
type TrendTone = "calm" | "warn" | "alert" | "good";
type TxKind = "expense" | "income";
type BudgetStatus = "on-track" | "tight" | "over";

type Category = {
  id: string;
  label: string;
  color: string;
  soft: string;
  description: string;
};

type Transaction = {
  id: string;
  kind: TxKind;
  title: string;
  merchant: string;
  category: string;
  amount: number;
  account: string;
  date: string;
  note: string;
  city: string;
};

type QuickInsight = {
  id: string;
  label: string;
  value: string;
  detail: string;
  tone: TrendTone;
};

type BudgetLane = {
  id: string;
  label: string;
  limit: number;
  spent: number;
  status: BudgetStatus;
};

type PlannerItem = {
  id: string;
  title: string;
  detail: string;
  amount: number;
  due: string;
  done: boolean;
};

type DraftTransaction = {
  title: string;
  merchant: string;
  category: string;
  amount: string;
  account: string;
  date: string;
  note: string;
  city: string;
};

type PersistedState = {
  monthlyLimit: number;
  activeView: ViewId;
  search: string;
  categoryFilter: string;
  selectedMonth: string;
  plannerItems: PlannerItem[];
  transactions: Transaction[];
};

const storageKey = "expense-tracker-monofile-v1";

const viewTabs: { id: ViewId; label: string; eyebrow: string }[] = [
  { id: "dashboard", label: "Dashboard", eyebrow: "Overview" },
  { id: "planner", label: "Planner", eyebrow: "Upcoming" },
  { id: "transactions", label: "Transactions", eyebrow: "Ledger" },
  { id: "insights", label: "Insights", eyebrow: "Patterns" },
  { id: "settings", label: "Settings", eyebrow: "Guardrails" },
];

const categories: Category[] = [
  {
    id: "housing",
    label: "Housing",
    color: "#284b63",
    soft: "#d7ecff",
    description: "Rent, utilities, repairs",
  },
  {
    id: "groceries",
    label: "Groceries",
    color: "#587b7f",
    soft: "#def7ea",
    description: "Markets, meal prep, household goods",
  },
  {
    id: "transport",
    label: "Transport",
    color: "#b66d0d",
    soft: "#ffe5bd",
    description: "Taxi, fuel, metro, parking",
  },
  {
    id: "health",
    label: "Health",
    color: "#8d3b72",
    soft: "#ffd9ef",
    description: "Pharmacy, clinic, wellness",
  },
  {
    id: "entertainment",
    label: "Leisure",
    color: "#2e4057",
    soft: "#dae4ff",
    description: "Streaming, cinema, games",
  },
  {
    id: "shopping",
    label: "Shopping",
    color: "#7a5c61",
    soft: "#f9dfe3",
    description: "Clothing, gadgets, subscriptions",
  },
  {
    id: "education",
    label: "Learning",
    color: "#3a6b35",
    soft: "#e0f6d7",
    description: "Courses, books, workshops",
  },
  {
    id: "travel",
    label: "Travel",
    color: "#006d77",
    soft: "#d4fcff",
    description: "Trips, hotels, tickets",
  },
  {
    id: "dining",
    label: "Dining",
    color: "#9a3412",
    soft: "#ffe0d1",
    description: "Cafe, coffee, takeaway",
  },
  {
    id: "utilities",
    label: "Utilities",
    color: "#3d348b",
    soft: "#e2ddff",
    description: "Phone, cloud, internet, electricity",
  },
];

const accounts = ["Main Budget", "Cash Pocket", "Travel Card"] as const;

const monthOptions = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"];

const plannerSeed: PlannerItem[] = [
  {
    id: "planner-rent",
    title: "Pay studio rent",
    detail: "Keep rent outflow inside housing lane before the fifth.",
    amount: 1640,
    due: "2026-03-25",
    done: false,
  },
  {
    id: "planner-groceries",
    title: "Restock pantry",
    detail: "Bulk staples and freezer prep for the final ten days.",
    amount: 180,
    due: "2026-03-22",
    done: false,
  },
  {
    id: "planner-flight",
    title: "Book May weekend train",
    detail: "Lock transport before prices step up again.",
    amount: 96,
    due: "2026-03-27",
    done: false,
  },
  {
    id: "planner-health",
    title: "Quarterly checkup",
    detail: "Plan a quick clinic visit and pharmacy refill.",
    amount: 140,
    due: "2026-03-29",
    done: true,
  },
];

const transactionSeed: Transaction[] = [
  {
    id: "tx-0001",
    kind: "expense",
    title: "Housing spend 01-01-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 26.4,
    account: "Cash Pocket",
    date: "2026-01-01",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0002",
    kind: "expense",
    title: "Groceries spend 01-01-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 35.7,
    account: "Travel Card",
    date: "2026-01-01",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0003",
    kind: "expense",
    title: "Transport spend 01-01-3",
    merchant: "City Metro",
    category: "transport",
    amount: 45.0,
    account: "Main Budget",
    date: "2026-01-01",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0004",
    kind: "expense",
    title: "Housing spend 01-02-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 27.8,
    account: "Travel Card",
    date: "2026-01-02",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0005",
    kind: "expense",
    title: "Groceries spend 01-02-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 37.1,
    account: "Main Budget",
    date: "2026-01-02",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0006",
    kind: "expense",
    title: "Transport spend 01-02-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 46.4,
    account: "Cash Pocket",
    date: "2026-01-02",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0007",
    kind: "expense",
    title: "Housing spend 01-03-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 29.2,
    account: "Main Budget",
    date: "2026-01-03",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0008",
    kind: "expense",
    title: "Groceries spend 01-03-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 38.5,
    account: "Cash Pocket",
    date: "2026-01-03",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0009",
    kind: "expense",
    title: "Transport spend 01-03-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 47.8,
    account: "Travel Card",
    date: "2026-01-03",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0010",
    kind: "expense",
    title: "Housing spend 01-04-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 30.6,
    account: "Cash Pocket",
    date: "2026-01-04",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0011",
    kind: "expense",
    title: "Groceries spend 01-04-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 39.9,
    account: "Travel Card",
    date: "2026-01-04",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0012",
    kind: "expense",
    title: "Transport spend 01-04-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 49.2,
    account: "Main Budget",
    date: "2026-01-04",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0013",
    kind: "expense",
    title: "Housing spend 01-05-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 32.0,
    account: "Travel Card",
    date: "2026-01-05",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0014",
    kind: "expense",
    title: "Groceries spend 01-05-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 41.3,
    account: "Main Budget",
    date: "2026-01-05",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0015",
    kind: "expense",
    title: "Transport spend 01-05-3",
    merchant: "City Metro",
    category: "transport",
    amount: 50.6,
    account: "Cash Pocket",
    date: "2026-01-05",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0016",
    kind: "expense",
    title: "Housing spend 01-06-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 33.4,
    account: "Main Budget",
    date: "2026-01-06",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0017",
    kind: "expense",
    title: "Groceries spend 01-06-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 42.7,
    account: "Cash Pocket",
    date: "2026-01-06",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0018",
    kind: "expense",
    title: "Transport spend 01-06-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 52.0,
    account: "Travel Card",
    date: "2026-01-06",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0019",
    kind: "expense",
    title: "Housing spend 01-07-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 34.8,
    account: "Cash Pocket",
    date: "2026-01-07",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0020",
    kind: "expense",
    title: "Groceries spend 01-07-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 44.1,
    account: "Travel Card",
    date: "2026-01-07",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0021",
    kind: "expense",
    title: "Transport spend 01-07-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 53.4,
    account: "Main Budget",
    date: "2026-01-07",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0022",
    kind: "expense",
    title: "Housing spend 01-08-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 36.2,
    account: "Travel Card",
    date: "2026-01-08",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0023",
    kind: "expense",
    title: "Groceries spend 01-08-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 45.5,
    account: "Main Budget",
    date: "2026-01-08",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0024",
    kind: "expense",
    title: "Transport spend 01-08-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 54.8,
    account: "Cash Pocket",
    date: "2026-01-08",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0025",
    kind: "expense",
    title: "Housing spend 01-09-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 37.6,
    account: "Main Budget",
    date: "2026-01-09",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0026",
    kind: "expense",
    title: "Groceries spend 01-09-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 46.9,
    account: "Cash Pocket",
    date: "2026-01-09",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0027",
    kind: "expense",
    title: "Transport spend 01-09-3",
    merchant: "City Metro",
    category: "transport",
    amount: 56.2,
    account: "Travel Card",
    date: "2026-01-09",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0028",
    kind: "expense",
    title: "Housing spend 01-10-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 39.0,
    account: "Cash Pocket",
    date: "2026-01-10",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0029",
    kind: "expense",
    title: "Groceries spend 01-10-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 48.3,
    account: "Travel Card",
    date: "2026-01-10",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0030",
    kind: "expense",
    title: "Transport spend 01-10-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 57.6,
    account: "Main Budget",
    date: "2026-01-10",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0031",
    kind: "expense",
    title: "Housing spend 01-11-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 40.4,
    account: "Travel Card",
    date: "2026-01-11",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0032",
    kind: "expense",
    title: "Groceries spend 01-11-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 49.7,
    account: "Main Budget",
    date: "2026-01-11",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0033",
    kind: "expense",
    title: "Transport spend 01-11-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 59.0,
    account: "Cash Pocket",
    date: "2026-01-11",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0034",
    kind: "expense",
    title: "Housing spend 01-12-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 41.8,
    account: "Main Budget",
    date: "2026-01-12",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0035",
    kind: "expense",
    title: "Groceries spend 01-12-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 51.1,
    account: "Cash Pocket",
    date: "2026-01-12",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0036",
    kind: "expense",
    title: "Transport spend 01-12-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 60.4,
    account: "Travel Card",
    date: "2026-01-12",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0037",
    kind: "expense",
    title: "Housing spend 01-13-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 43.2,
    account: "Cash Pocket",
    date: "2026-01-13",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0038",
    kind: "expense",
    title: "Groceries spend 01-13-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 52.5,
    account: "Travel Card",
    date: "2026-01-13",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0039",
    kind: "expense",
    title: "Transport spend 01-13-3",
    merchant: "City Metro",
    category: "transport",
    amount: 61.8,
    account: "Main Budget",
    date: "2026-01-13",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0040",
    kind: "expense",
    title: "Housing spend 01-14-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 44.6,
    account: "Travel Card",
    date: "2026-01-14",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0041",
    kind: "expense",
    title: "Groceries spend 01-14-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 53.9,
    account: "Main Budget",
    date: "2026-01-14",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0042",
    kind: "expense",
    title: "Transport spend 01-14-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 63.2,
    account: "Cash Pocket",
    date: "2026-01-14",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0043",
    kind: "expense",
    title: "Housing spend 01-15-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 46.0,
    account: "Main Budget",
    date: "2026-01-15",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0044",
    kind: "expense",
    title: "Groceries spend 01-15-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 55.3,
    account: "Cash Pocket",
    date: "2026-01-15",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0045",
    kind: "expense",
    title: "Transport spend 01-15-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 64.6,
    account: "Travel Card",
    date: "2026-01-15",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0046",
    kind: "expense",
    title: "Housing spend 01-16-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 47.4,
    account: "Cash Pocket",
    date: "2026-01-16",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0047",
    kind: "expense",
    title: "Groceries spend 01-16-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 56.7,
    account: "Travel Card",
    date: "2026-01-16",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0048",
    kind: "expense",
    title: "Transport spend 01-16-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 66.0,
    account: "Main Budget",
    date: "2026-01-16",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0049",
    kind: "expense",
    title: "Housing spend 01-17-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 48.8,
    account: "Travel Card",
    date: "2026-01-17",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0050",
    kind: "expense",
    title: "Groceries spend 01-17-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 58.1,
    account: "Main Budget",
    date: "2026-01-17",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0051",
    kind: "expense",
    title: "Transport spend 01-17-3",
    merchant: "City Metro",
    category: "transport",
    amount: 67.4,
    account: "Cash Pocket",
    date: "2026-01-17",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0052",
    kind: "expense",
    title: "Housing spend 01-18-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 50.2,
    account: "Main Budget",
    date: "2026-01-18",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0053",
    kind: "expense",
    title: "Groceries spend 01-18-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 59.5,
    account: "Cash Pocket",
    date: "2026-01-18",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0054",
    kind: "expense",
    title: "Transport spend 01-18-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 68.8,
    account: "Travel Card",
    date: "2026-01-18",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0055",
    kind: "expense",
    title: "Housing spend 01-19-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 51.6,
    account: "Cash Pocket",
    date: "2026-01-19",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0056",
    kind: "expense",
    title: "Groceries spend 01-19-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 60.9,
    account: "Travel Card",
    date: "2026-01-19",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0057",
    kind: "expense",
    title: "Transport spend 01-19-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 70.2,
    account: "Main Budget",
    date: "2026-01-19",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0058",
    kind: "expense",
    title: "Housing spend 01-20-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 53.0,
    account: "Travel Card",
    date: "2026-01-20",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0059",
    kind: "expense",
    title: "Groceries spend 01-20-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 62.3,
    account: "Main Budget",
    date: "2026-01-20",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0060",
    kind: "expense",
    title: "Transport spend 01-20-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 71.6,
    account: "Cash Pocket",
    date: "2026-01-20",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0061",
    kind: "expense",
    title: "Housing spend 01-21-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 54.4,
    account: "Main Budget",
    date: "2026-01-21",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0062",
    kind: "expense",
    title: "Groceries spend 01-21-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 63.7,
    account: "Cash Pocket",
    date: "2026-01-21",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0063",
    kind: "expense",
    title: "Transport spend 01-21-3",
    merchant: "City Metro",
    category: "transport",
    amount: 73.0,
    account: "Travel Card",
    date: "2026-01-21",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0064",
    kind: "expense",
    title: "Housing spend 01-22-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 55.8,
    account: "Cash Pocket",
    date: "2026-01-22",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0065",
    kind: "expense",
    title: "Groceries spend 01-22-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 65.1,
    account: "Travel Card",
    date: "2026-01-22",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0066",
    kind: "expense",
    title: "Transport spend 01-22-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 74.4,
    account: "Main Budget",
    date: "2026-01-22",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0067",
    kind: "expense",
    title: "Housing spend 01-23-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 57.2,
    account: "Travel Card",
    date: "2026-01-23",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0068",
    kind: "expense",
    title: "Groceries spend 01-23-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 66.5,
    account: "Main Budget",
    date: "2026-01-23",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0069",
    kind: "expense",
    title: "Transport spend 01-23-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 75.8,
    account: "Cash Pocket",
    date: "2026-01-23",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0070",
    kind: "expense",
    title: "Housing spend 01-24-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 58.6,
    account: "Main Budget",
    date: "2026-01-24",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0071",
    kind: "expense",
    title: "Groceries spend 01-24-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 67.9,
    account: "Cash Pocket",
    date: "2026-01-24",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0072",
    kind: "expense",
    title: "Transport spend 01-24-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 77.2,
    account: "Travel Card",
    date: "2026-01-24",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0073",
    kind: "expense",
    title: "Housing spend 01-25-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 60.0,
    account: "Cash Pocket",
    date: "2026-01-25",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0074",
    kind: "expense",
    title: "Groceries spend 01-25-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 69.3,
    account: "Travel Card",
    date: "2026-01-25",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0075",
    kind: "expense",
    title: "Transport spend 01-25-3",
    merchant: "City Metro",
    category: "transport",
    amount: 78.6,
    account: "Main Budget",
    date: "2026-01-25",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0076",
    kind: "expense",
    title: "Housing spend 01-26-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 61.4,
    account: "Travel Card",
    date: "2026-01-26",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0077",
    kind: "expense",
    title: "Groceries spend 01-26-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 70.7,
    account: "Main Budget",
    date: "2026-01-26",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0078",
    kind: "expense",
    title: "Transport spend 01-26-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 80.0,
    account: "Cash Pocket",
    date: "2026-01-26",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0079",
    kind: "expense",
    title: "Housing spend 01-27-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 62.8,
    account: "Main Budget",
    date: "2026-01-27",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0080",
    kind: "expense",
    title: "Groceries spend 01-27-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 72.1,
    account: "Cash Pocket",
    date: "2026-01-27",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0081",
    kind: "expense",
    title: "Transport spend 01-27-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 81.4,
    account: "Travel Card",
    date: "2026-01-27",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0082",
    kind: "expense",
    title: "Housing spend 01-28-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 64.2,
    account: "Cash Pocket",
    date: "2026-01-28",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0083",
    kind: "expense",
    title: "Groceries spend 01-28-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 73.5,
    account: "Travel Card",
    date: "2026-01-28",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0084",
    kind: "expense",
    title: "Transport spend 01-28-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 82.8,
    account: "Main Budget",
    date: "2026-01-28",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0085",
    kind: "expense",
    title: "Housing spend 02-01-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 33.4,
    account: "Cash Pocket",
    date: "2026-02-01",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0086",
    kind: "expense",
    title: "Groceries spend 02-01-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 42.7,
    account: "Travel Card",
    date: "2026-02-01",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0087",
    kind: "expense",
    title: "Transport spend 02-01-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 52.0,
    account: "Main Budget",
    date: "2026-02-01",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0088",
    kind: "expense",
    title: "Housing spend 02-02-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 34.8,
    account: "Travel Card",
    date: "2026-02-02",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0089",
    kind: "expense",
    title: "Groceries spend 02-02-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 44.1,
    account: "Main Budget",
    date: "2026-02-02",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0090",
    kind: "expense",
    title: "Transport spend 02-02-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 53.4,
    account: "Cash Pocket",
    date: "2026-02-02",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0091",
    kind: "expense",
    title: "Housing spend 02-03-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 36.2,
    account: "Main Budget",
    date: "2026-02-03",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0092",
    kind: "expense",
    title: "Groceries spend 02-03-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 45.5,
    account: "Cash Pocket",
    date: "2026-02-03",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0093",
    kind: "expense",
    title: "Transport spend 02-03-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 54.8,
    account: "Travel Card",
    date: "2026-02-03",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0094",
    kind: "expense",
    title: "Housing spend 02-04-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 37.6,
    account: "Cash Pocket",
    date: "2026-02-04",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0095",
    kind: "expense",
    title: "Groceries spend 02-04-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 46.9,
    account: "Travel Card",
    date: "2026-02-04",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0096",
    kind: "expense",
    title: "Transport spend 02-04-3",
    merchant: "City Metro",
    category: "transport",
    amount: 56.2,
    account: "Main Budget",
    date: "2026-02-04",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0097",
    kind: "expense",
    title: "Housing spend 02-05-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 39.0,
    account: "Travel Card",
    date: "2026-02-05",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0098",
    kind: "expense",
    title: "Groceries spend 02-05-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 48.3,
    account: "Main Budget",
    date: "2026-02-05",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0099",
    kind: "expense",
    title: "Transport spend 02-05-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 57.6,
    account: "Cash Pocket",
    date: "2026-02-05",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0100",
    kind: "expense",
    title: "Housing spend 02-06-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 40.4,
    account: "Main Budget",
    date: "2026-02-06",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0101",
    kind: "expense",
    title: "Groceries spend 02-06-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 49.7,
    account: "Cash Pocket",
    date: "2026-02-06",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0102",
    kind: "expense",
    title: "Transport spend 02-06-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 59.0,
    account: "Travel Card",
    date: "2026-02-06",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0103",
    kind: "expense",
    title: "Housing spend 02-07-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 41.8,
    account: "Cash Pocket",
    date: "2026-02-07",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0104",
    kind: "expense",
    title: "Groceries spend 02-07-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 51.1,
    account: "Travel Card",
    date: "2026-02-07",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0105",
    kind: "expense",
    title: "Transport spend 02-07-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 60.4,
    account: "Main Budget",
    date: "2026-02-07",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0106",
    kind: "expense",
    title: "Housing spend 02-08-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 43.2,
    account: "Travel Card",
    date: "2026-02-08",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0107",
    kind: "expense",
    title: "Groceries spend 02-08-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 52.5,
    account: "Main Budget",
    date: "2026-02-08",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0108",
    kind: "expense",
    title: "Transport spend 02-08-3",
    merchant: "City Metro",
    category: "transport",
    amount: 61.8,
    account: "Cash Pocket",
    date: "2026-02-08",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0109",
    kind: "expense",
    title: "Housing spend 02-09-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 44.6,
    account: "Main Budget",
    date: "2026-02-09",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0110",
    kind: "expense",
    title: "Groceries spend 02-09-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 53.9,
    account: "Cash Pocket",
    date: "2026-02-09",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0111",
    kind: "expense",
    title: "Transport spend 02-09-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 63.2,
    account: "Travel Card",
    date: "2026-02-09",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0112",
    kind: "expense",
    title: "Housing spend 02-10-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 46.0,
    account: "Cash Pocket",
    date: "2026-02-10",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0113",
    kind: "expense",
    title: "Groceries spend 02-10-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 55.3,
    account: "Travel Card",
    date: "2026-02-10",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0114",
    kind: "expense",
    title: "Transport spend 02-10-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 64.6,
    account: "Main Budget",
    date: "2026-02-10",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0115",
    kind: "expense",
    title: "Housing spend 02-11-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 47.4,
    account: "Travel Card",
    date: "2026-02-11",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0116",
    kind: "expense",
    title: "Groceries spend 02-11-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 56.7,
    account: "Main Budget",
    date: "2026-02-11",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0117",
    kind: "expense",
    title: "Transport spend 02-11-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 66.0,
    account: "Cash Pocket",
    date: "2026-02-11",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0118",
    kind: "expense",
    title: "Housing spend 02-12-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 48.8,
    account: "Main Budget",
    date: "2026-02-12",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0119",
    kind: "expense",
    title: "Groceries spend 02-12-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 58.1,
    account: "Cash Pocket",
    date: "2026-02-12",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0120",
    kind: "expense",
    title: "Transport spend 02-12-3",
    merchant: "City Metro",
    category: "transport",
    amount: 67.4,
    account: "Travel Card",
    date: "2026-02-12",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0121",
    kind: "expense",
    title: "Housing spend 02-13-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 50.2,
    account: "Cash Pocket",
    date: "2026-02-13",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0122",
    kind: "expense",
    title: "Groceries spend 02-13-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 59.5,
    account: "Travel Card",
    date: "2026-02-13",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0123",
    kind: "expense",
    title: "Transport spend 02-13-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 68.8,
    account: "Main Budget",
    date: "2026-02-13",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0124",
    kind: "expense",
    title: "Housing spend 02-14-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 51.6,
    account: "Travel Card",
    date: "2026-02-14",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0125",
    kind: "expense",
    title: "Groceries spend 02-14-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 60.9,
    account: "Main Budget",
    date: "2026-02-14",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0126",
    kind: "expense",
    title: "Transport spend 02-14-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 70.2,
    account: "Cash Pocket",
    date: "2026-02-14",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0127",
    kind: "expense",
    title: "Housing spend 02-15-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 53.0,
    account: "Main Budget",
    date: "2026-02-15",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0128",
    kind: "expense",
    title: "Groceries spend 02-15-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 62.3,
    account: "Cash Pocket",
    date: "2026-02-15",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0129",
    kind: "expense",
    title: "Transport spend 02-15-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 71.6,
    account: "Travel Card",
    date: "2026-02-15",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0130",
    kind: "expense",
    title: "Housing spend 02-16-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 54.4,
    account: "Cash Pocket",
    date: "2026-02-16",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0131",
    kind: "expense",
    title: "Groceries spend 02-16-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 63.7,
    account: "Travel Card",
    date: "2026-02-16",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0132",
    kind: "expense",
    title: "Transport spend 02-16-3",
    merchant: "City Metro",
    category: "transport",
    amount: 73.0,
    account: "Main Budget",
    date: "2026-02-16",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0133",
    kind: "expense",
    title: "Housing spend 02-17-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 55.8,
    account: "Travel Card",
    date: "2026-02-17",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0134",
    kind: "expense",
    title: "Groceries spend 02-17-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 65.1,
    account: "Main Budget",
    date: "2026-02-17",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0135",
    kind: "expense",
    title: "Transport spend 02-17-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 74.4,
    account: "Cash Pocket",
    date: "2026-02-17",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0136",
    kind: "expense",
    title: "Housing spend 02-18-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 57.2,
    account: "Main Budget",
    date: "2026-02-18",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0137",
    kind: "expense",
    title: "Groceries spend 02-18-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 66.5,
    account: "Cash Pocket",
    date: "2026-02-18",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0138",
    kind: "expense",
    title: "Transport spend 02-18-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 75.8,
    account: "Travel Card",
    date: "2026-02-18",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0139",
    kind: "expense",
    title: "Housing spend 02-19-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 58.6,
    account: "Cash Pocket",
    date: "2026-02-19",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0140",
    kind: "expense",
    title: "Groceries spend 02-19-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 67.9,
    account: "Travel Card",
    date: "2026-02-19",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0141",
    kind: "expense",
    title: "Transport spend 02-19-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 77.2,
    account: "Main Budget",
    date: "2026-02-19",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0142",
    kind: "expense",
    title: "Housing spend 02-20-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 60.0,
    account: "Travel Card",
    date: "2026-02-20",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0143",
    kind: "expense",
    title: "Groceries spend 02-20-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 69.3,
    account: "Main Budget",
    date: "2026-02-20",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0144",
    kind: "expense",
    title: "Transport spend 02-20-3",
    merchant: "City Metro",
    category: "transport",
    amount: 78.6,
    account: "Cash Pocket",
    date: "2026-02-20",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0145",
    kind: "expense",
    title: "Housing spend 02-21-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 61.4,
    account: "Main Budget",
    date: "2026-02-21",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0146",
    kind: "expense",
    title: "Groceries spend 02-21-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 70.7,
    account: "Cash Pocket",
    date: "2026-02-21",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0147",
    kind: "expense",
    title: "Transport spend 02-21-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 80.0,
    account: "Travel Card",
    date: "2026-02-21",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0148",
    kind: "expense",
    title: "Housing spend 02-22-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 62.8,
    account: "Cash Pocket",
    date: "2026-02-22",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0149",
    kind: "expense",
    title: "Groceries spend 02-22-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 72.1,
    account: "Travel Card",
    date: "2026-02-22",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0150",
    kind: "expense",
    title: "Transport spend 02-22-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 81.4,
    account: "Main Budget",
    date: "2026-02-22",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0151",
    kind: "expense",
    title: "Housing spend 02-23-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 64.2,
    account: "Travel Card",
    date: "2026-02-23",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0152",
    kind: "expense",
    title: "Groceries spend 02-23-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 73.5,
    account: "Main Budget",
    date: "2026-02-23",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0153",
    kind: "expense",
    title: "Transport spend 02-23-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 82.8,
    account: "Cash Pocket",
    date: "2026-02-23",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0154",
    kind: "expense",
    title: "Housing spend 02-24-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 65.6,
    account: "Main Budget",
    date: "2026-02-24",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0155",
    kind: "expense",
    title: "Groceries spend 02-24-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 74.9,
    account: "Cash Pocket",
    date: "2026-02-24",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0156",
    kind: "expense",
    title: "Transport spend 02-24-3",
    merchant: "City Metro",
    category: "transport",
    amount: 84.2,
    account: "Travel Card",
    date: "2026-02-24",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0157",
    kind: "expense",
    title: "Housing spend 02-25-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 67.0,
    account: "Cash Pocket",
    date: "2026-02-25",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0158",
    kind: "expense",
    title: "Groceries spend 02-25-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 76.3,
    account: "Travel Card",
    date: "2026-02-25",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0159",
    kind: "expense",
    title: "Transport spend 02-25-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 85.6,
    account: "Main Budget",
    date: "2026-02-25",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0160",
    kind: "expense",
    title: "Housing spend 02-26-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 68.4,
    account: "Travel Card",
    date: "2026-02-26",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0161",
    kind: "expense",
    title: "Groceries spend 02-26-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 77.7,
    account: "Main Budget",
    date: "2026-02-26",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0162",
    kind: "expense",
    title: "Transport spend 02-26-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 87.0,
    account: "Cash Pocket",
    date: "2026-02-26",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0163",
    kind: "expense",
    title: "Housing spend 02-27-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 69.8,
    account: "Main Budget",
    date: "2026-02-27",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0164",
    kind: "expense",
    title: "Groceries spend 02-27-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 79.1,
    account: "Cash Pocket",
    date: "2026-02-27",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0165",
    kind: "expense",
    title: "Transport spend 02-27-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 88.4,
    account: "Travel Card",
    date: "2026-02-27",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0166",
    kind: "expense",
    title: "Housing spend 02-28-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 71.2,
    account: "Cash Pocket",
    date: "2026-02-28",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0167",
    kind: "expense",
    title: "Groceries spend 02-28-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 80.5,
    account: "Travel Card",
    date: "2026-02-28",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0168",
    kind: "expense",
    title: "Transport spend 02-28-3",
    merchant: "City Metro",
    category: "transport",
    amount: 89.8,
    account: "Main Budget",
    date: "2026-02-28",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0169",
    kind: "expense",
    title: "Housing spend 03-01-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 40.4,
    account: "Cash Pocket",
    date: "2026-03-01",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0170",
    kind: "expense",
    title: "Groceries spend 03-01-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 49.7,
    account: "Travel Card",
    date: "2026-03-01",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0171",
    kind: "expense",
    title: "Transport spend 03-01-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 59.0,
    account: "Main Budget",
    date: "2026-03-01",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0172",
    kind: "expense",
    title: "Housing spend 03-02-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 41.8,
    account: "Travel Card",
    date: "2026-03-02",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0173",
    kind: "expense",
    title: "Groceries spend 03-02-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 51.1,
    account: "Main Budget",
    date: "2026-03-02",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0174",
    kind: "expense",
    title: "Transport spend 03-02-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 60.4,
    account: "Cash Pocket",
    date: "2026-03-02",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0175",
    kind: "expense",
    title: "Housing spend 03-03-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 43.2,
    account: "Main Budget",
    date: "2026-03-03",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0176",
    kind: "expense",
    title: "Groceries spend 03-03-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 52.5,
    account: "Cash Pocket",
    date: "2026-03-03",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0177",
    kind: "expense",
    title: "Transport spend 03-03-3",
    merchant: "City Metro",
    category: "transport",
    amount: 61.8,
    account: "Travel Card",
    date: "2026-03-03",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0178",
    kind: "expense",
    title: "Housing spend 03-04-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 44.6,
    account: "Cash Pocket",
    date: "2026-03-04",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0179",
    kind: "expense",
    title: "Groceries spend 03-04-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 53.9,
    account: "Travel Card",
    date: "2026-03-04",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0180",
    kind: "expense",
    title: "Transport spend 03-04-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 63.2,
    account: "Main Budget",
    date: "2026-03-04",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0181",
    kind: "expense",
    title: "Housing spend 03-05-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 46.0,
    account: "Travel Card",
    date: "2026-03-05",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0182",
    kind: "expense",
    title: "Groceries spend 03-05-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 55.3,
    account: "Main Budget",
    date: "2026-03-05",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0183",
    kind: "expense",
    title: "Transport spend 03-05-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 64.6,
    account: "Cash Pocket",
    date: "2026-03-05",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0184",
    kind: "expense",
    title: "Housing spend 03-06-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 47.4,
    account: "Main Budget",
    date: "2026-03-06",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0185",
    kind: "expense",
    title: "Groceries spend 03-06-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 56.7,
    account: "Cash Pocket",
    date: "2026-03-06",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0186",
    kind: "expense",
    title: "Transport spend 03-06-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 66.0,
    account: "Travel Card",
    date: "2026-03-06",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0187",
    kind: "expense",
    title: "Housing spend 03-07-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 48.8,
    account: "Cash Pocket",
    date: "2026-03-07",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0188",
    kind: "expense",
    title: "Groceries spend 03-07-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 58.1,
    account: "Travel Card",
    date: "2026-03-07",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0189",
    kind: "expense",
    title: "Transport spend 03-07-3",
    merchant: "City Metro",
    category: "transport",
    amount: 67.4,
    account: "Main Budget",
    date: "2026-03-07",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0190",
    kind: "expense",
    title: "Housing spend 03-08-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 50.2,
    account: "Travel Card",
    date: "2026-03-08",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0191",
    kind: "expense",
    title: "Groceries spend 03-08-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 59.5,
    account: "Main Budget",
    date: "2026-03-08",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0192",
    kind: "expense",
    title: "Transport spend 03-08-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 68.8,
    account: "Cash Pocket",
    date: "2026-03-08",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0193",
    kind: "expense",
    title: "Housing spend 03-09-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 51.6,
    account: "Main Budget",
    date: "2026-03-09",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0194",
    kind: "expense",
    title: "Groceries spend 03-09-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 60.9,
    account: "Cash Pocket",
    date: "2026-03-09",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0195",
    kind: "expense",
    title: "Transport spend 03-09-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 70.2,
    account: "Travel Card",
    date: "2026-03-09",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0196",
    kind: "expense",
    title: "Housing spend 03-10-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 53.0,
    account: "Cash Pocket",
    date: "2026-03-10",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0197",
    kind: "expense",
    title: "Groceries spend 03-10-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 62.3,
    account: "Travel Card",
    date: "2026-03-10",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0198",
    kind: "expense",
    title: "Transport spend 03-10-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 71.6,
    account: "Main Budget",
    date: "2026-03-10",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0199",
    kind: "expense",
    title: "Housing spend 03-11-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 54.4,
    account: "Travel Card",
    date: "2026-03-11",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0200",
    kind: "expense",
    title: "Groceries spend 03-11-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 63.7,
    account: "Main Budget",
    date: "2026-03-11",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0201",
    kind: "expense",
    title: "Transport spend 03-11-3",
    merchant: "City Metro",
    category: "transport",
    amount: 73.0,
    account: "Cash Pocket",
    date: "2026-03-11",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0202",
    kind: "expense",
    title: "Housing spend 03-12-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 55.8,
    account: "Main Budget",
    date: "2026-03-12",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0203",
    kind: "expense",
    title: "Groceries spend 03-12-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 65.1,
    account: "Cash Pocket",
    date: "2026-03-12",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0204",
    kind: "expense",
    title: "Transport spend 03-12-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 74.4,
    account: "Travel Card",
    date: "2026-03-12",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0205",
    kind: "expense",
    title: "Housing spend 03-13-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 57.2,
    account: "Cash Pocket",
    date: "2026-03-13",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0206",
    kind: "expense",
    title: "Groceries spend 03-13-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 66.5,
    account: "Travel Card",
    date: "2026-03-13",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0207",
    kind: "expense",
    title: "Transport spend 03-13-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 75.8,
    account: "Main Budget",
    date: "2026-03-13",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0208",
    kind: "expense",
    title: "Housing spend 03-14-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 58.6,
    account: "Travel Card",
    date: "2026-03-14",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0209",
    kind: "expense",
    title: "Groceries spend 03-14-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 67.9,
    account: "Main Budget",
    date: "2026-03-14",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0210",
    kind: "expense",
    title: "Transport spend 03-14-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 77.2,
    account: "Cash Pocket",
    date: "2026-03-14",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0211",
    kind: "expense",
    title: "Housing spend 03-15-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 60.0,
    account: "Main Budget",
    date: "2026-03-15",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0212",
    kind: "expense",
    title: "Groceries spend 03-15-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 69.3,
    account: "Cash Pocket",
    date: "2026-03-15",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0213",
    kind: "expense",
    title: "Transport spend 03-15-3",
    merchant: "City Metro",
    category: "transport",
    amount: 78.6,
    account: "Travel Card",
    date: "2026-03-15",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0214",
    kind: "expense",
    title: "Housing spend 03-16-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 61.4,
    account: "Cash Pocket",
    date: "2026-03-16",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0215",
    kind: "expense",
    title: "Groceries spend 03-16-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 70.7,
    account: "Travel Card",
    date: "2026-03-16",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0216",
    kind: "expense",
    title: "Transport spend 03-16-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 80.0,
    account: "Main Budget",
    date: "2026-03-16",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0217",
    kind: "expense",
    title: "Housing spend 03-17-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 62.8,
    account: "Travel Card",
    date: "2026-03-17",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0218",
    kind: "expense",
    title: "Groceries spend 03-17-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 72.1,
    account: "Main Budget",
    date: "2026-03-17",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0219",
    kind: "expense",
    title: "Transport spend 03-17-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 81.4,
    account: "Cash Pocket",
    date: "2026-03-17",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0220",
    kind: "expense",
    title: "Housing spend 03-18-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 64.2,
    account: "Main Budget",
    date: "2026-03-18",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0221",
    kind: "expense",
    title: "Groceries spend 03-18-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 73.5,
    account: "Cash Pocket",
    date: "2026-03-18",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0222",
    kind: "expense",
    title: "Transport spend 03-18-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 82.8,
    account: "Travel Card",
    date: "2026-03-18",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0223",
    kind: "expense",
    title: "Housing spend 03-19-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 65.6,
    account: "Cash Pocket",
    date: "2026-03-19",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0224",
    kind: "expense",
    title: "Groceries spend 03-19-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 74.9,
    account: "Travel Card",
    date: "2026-03-19",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0225",
    kind: "expense",
    title: "Transport spend 03-19-3",
    merchant: "City Metro",
    category: "transport",
    amount: 84.2,
    account: "Main Budget",
    date: "2026-03-19",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0226",
    kind: "expense",
    title: "Housing spend 03-20-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 67.0,
    account: "Travel Card",
    date: "2026-03-20",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0227",
    kind: "expense",
    title: "Groceries spend 03-20-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 76.3,
    account: "Main Budget",
    date: "2026-03-20",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0228",
    kind: "expense",
    title: "Transport spend 03-20-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 85.6,
    account: "Cash Pocket",
    date: "2026-03-20",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0229",
    kind: "expense",
    title: "Housing spend 03-21-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 68.4,
    account: "Main Budget",
    date: "2026-03-21",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0230",
    kind: "expense",
    title: "Groceries spend 03-21-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 77.7,
    account: "Cash Pocket",
    date: "2026-03-21",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0231",
    kind: "expense",
    title: "Transport spend 03-21-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 87.0,
    account: "Travel Card",
    date: "2026-03-21",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0232",
    kind: "expense",
    title: "Housing spend 03-22-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 69.8,
    account: "Cash Pocket",
    date: "2026-03-22",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0233",
    kind: "expense",
    title: "Groceries spend 03-22-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 79.1,
    account: "Travel Card",
    date: "2026-03-22",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0234",
    kind: "expense",
    title: "Transport spend 03-22-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 88.4,
    account: "Main Budget",
    date: "2026-03-22",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0235",
    kind: "expense",
    title: "Housing spend 03-23-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 71.2,
    account: "Travel Card",
    date: "2026-03-23",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0236",
    kind: "expense",
    title: "Groceries spend 03-23-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 80.5,
    account: "Main Budget",
    date: "2026-03-23",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0237",
    kind: "expense",
    title: "Transport spend 03-23-3",
    merchant: "City Metro",
    category: "transport",
    amount: 89.8,
    account: "Cash Pocket",
    date: "2026-03-23",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0238",
    kind: "expense",
    title: "Housing spend 03-24-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 72.6,
    account: "Main Budget",
    date: "2026-03-24",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0239",
    kind: "expense",
    title: "Groceries spend 03-24-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 81.9,
    account: "Cash Pocket",
    date: "2026-03-24",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0240",
    kind: "expense",
    title: "Transport spend 03-24-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 91.2,
    account: "Travel Card",
    date: "2026-03-24",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0241",
    kind: "expense",
    title: "Housing spend 03-25-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 74.0,
    account: "Cash Pocket",
    date: "2026-03-25",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0242",
    kind: "expense",
    title: "Groceries spend 03-25-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 83.3,
    account: "Travel Card",
    date: "2026-03-25",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0243",
    kind: "expense",
    title: "Transport spend 03-25-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 92.6,
    account: "Main Budget",
    date: "2026-03-25",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0244",
    kind: "expense",
    title: "Housing spend 03-26-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 75.4,
    account: "Travel Card",
    date: "2026-03-26",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0245",
    kind: "expense",
    title: "Groceries spend 03-26-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 84.7,
    account: "Main Budget",
    date: "2026-03-26",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0246",
    kind: "expense",
    title: "Transport spend 03-26-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 94.0,
    account: "Cash Pocket",
    date: "2026-03-26",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0247",
    kind: "expense",
    title: "Housing spend 03-27-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 76.8,
    account: "Main Budget",
    date: "2026-03-27",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0248",
    kind: "expense",
    title: "Groceries spend 03-27-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 86.1,
    account: "Cash Pocket",
    date: "2026-03-27",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0249",
    kind: "expense",
    title: "Transport spend 03-27-3",
    merchant: "City Metro",
    category: "transport",
    amount: 95.4,
    account: "Travel Card",
    date: "2026-03-27",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0250",
    kind: "expense",
    title: "Housing spend 03-28-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 78.2,
    account: "Cash Pocket",
    date: "2026-03-28",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0251",
    kind: "expense",
    title: "Groceries spend 03-28-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 87.5,
    account: "Travel Card",
    date: "2026-03-28",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0252",
    kind: "expense",
    title: "Transport spend 03-28-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 96.8,
    account: "Main Budget",
    date: "2026-03-28",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0253",
    kind: "expense",
    title: "Housing spend 04-01-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 47.4,
    account: "Cash Pocket",
    date: "2026-04-01",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0254",
    kind: "expense",
    title: "Groceries spend 04-01-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 56.7,
    account: "Travel Card",
    date: "2026-04-01",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0255",
    kind: "expense",
    title: "Transport spend 04-01-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 66.0,
    account: "Main Budget",
    date: "2026-04-01",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0256",
    kind: "expense",
    title: "Housing spend 04-02-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 48.8,
    account: "Travel Card",
    date: "2026-04-02",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0257",
    kind: "expense",
    title: "Groceries spend 04-02-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 58.1,
    account: "Main Budget",
    date: "2026-04-02",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0258",
    kind: "expense",
    title: "Transport spend 04-02-3",
    merchant: "City Metro",
    category: "transport",
    amount: 67.4,
    account: "Cash Pocket",
    date: "2026-04-02",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0259",
    kind: "expense",
    title: "Housing spend 04-03-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 50.2,
    account: "Main Budget",
    date: "2026-04-03",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0260",
    kind: "expense",
    title: "Groceries spend 04-03-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 59.5,
    account: "Cash Pocket",
    date: "2026-04-03",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0261",
    kind: "expense",
    title: "Transport spend 04-03-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 68.8,
    account: "Travel Card",
    date: "2026-04-03",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0262",
    kind: "expense",
    title: "Housing spend 04-04-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 51.6,
    account: "Cash Pocket",
    date: "2026-04-04",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0263",
    kind: "expense",
    title: "Groceries spend 04-04-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 60.9,
    account: "Travel Card",
    date: "2026-04-04",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0264",
    kind: "expense",
    title: "Transport spend 04-04-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 70.2,
    account: "Main Budget",
    date: "2026-04-04",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0265",
    kind: "expense",
    title: "Housing spend 04-05-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 53.0,
    account: "Travel Card",
    date: "2026-04-05",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0266",
    kind: "expense",
    title: "Groceries spend 04-05-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 62.3,
    account: "Main Budget",
    date: "2026-04-05",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0267",
    kind: "expense",
    title: "Transport spend 04-05-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 71.6,
    account: "Cash Pocket",
    date: "2026-04-05",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0268",
    kind: "expense",
    title: "Housing spend 04-06-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 54.4,
    account: "Main Budget",
    date: "2026-04-06",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0269",
    kind: "expense",
    title: "Groceries spend 04-06-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 63.7,
    account: "Cash Pocket",
    date: "2026-04-06",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0270",
    kind: "expense",
    title: "Transport spend 04-06-3",
    merchant: "City Metro",
    category: "transport",
    amount: 73.0,
    account: "Travel Card",
    date: "2026-04-06",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0271",
    kind: "expense",
    title: "Housing spend 04-07-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 55.8,
    account: "Cash Pocket",
    date: "2026-04-07",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0272",
    kind: "expense",
    title: "Groceries spend 04-07-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 65.1,
    account: "Travel Card",
    date: "2026-04-07",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0273",
    kind: "expense",
    title: "Transport spend 04-07-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 74.4,
    account: "Main Budget",
    date: "2026-04-07",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0274",
    kind: "expense",
    title: "Housing spend 04-08-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 57.2,
    account: "Travel Card",
    date: "2026-04-08",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0275",
    kind: "expense",
    title: "Groceries spend 04-08-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 66.5,
    account: "Main Budget",
    date: "2026-04-08",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0276",
    kind: "expense",
    title: "Transport spend 04-08-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 75.8,
    account: "Cash Pocket",
    date: "2026-04-08",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0277",
    kind: "expense",
    title: "Housing spend 04-09-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 58.6,
    account: "Main Budget",
    date: "2026-04-09",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0278",
    kind: "expense",
    title: "Groceries spend 04-09-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 67.9,
    account: "Cash Pocket",
    date: "2026-04-09",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0279",
    kind: "expense",
    title: "Transport spend 04-09-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 77.2,
    account: "Travel Card",
    date: "2026-04-09",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0280",
    kind: "expense",
    title: "Housing spend 04-10-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 60.0,
    account: "Cash Pocket",
    date: "2026-04-10",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0281",
    kind: "expense",
    title: "Groceries spend 04-10-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 69.3,
    account: "Travel Card",
    date: "2026-04-10",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0282",
    kind: "expense",
    title: "Transport spend 04-10-3",
    merchant: "City Metro",
    category: "transport",
    amount: 78.6,
    account: "Main Budget",
    date: "2026-04-10",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0283",
    kind: "expense",
    title: "Housing spend 04-11-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 61.4,
    account: "Travel Card",
    date: "2026-04-11",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0284",
    kind: "expense",
    title: "Groceries spend 04-11-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 70.7,
    account: "Main Budget",
    date: "2026-04-11",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0285",
    kind: "expense",
    title: "Transport spend 04-11-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 80.0,
    account: "Cash Pocket",
    date: "2026-04-11",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0286",
    kind: "expense",
    title: "Housing spend 04-12-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 62.8,
    account: "Main Budget",
    date: "2026-04-12",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0287",
    kind: "expense",
    title: "Groceries spend 04-12-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 72.1,
    account: "Cash Pocket",
    date: "2026-04-12",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0288",
    kind: "expense",
    title: "Transport spend 04-12-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 81.4,
    account: "Travel Card",
    date: "2026-04-12",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0289",
    kind: "expense",
    title: "Housing spend 04-13-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 64.2,
    account: "Cash Pocket",
    date: "2026-04-13",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0290",
    kind: "expense",
    title: "Groceries spend 04-13-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 73.5,
    account: "Travel Card",
    date: "2026-04-13",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0291",
    kind: "expense",
    title: "Transport spend 04-13-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 82.8,
    account: "Main Budget",
    date: "2026-04-13",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0292",
    kind: "expense",
    title: "Housing spend 04-14-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 65.6,
    account: "Travel Card",
    date: "2026-04-14",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0293",
    kind: "expense",
    title: "Groceries spend 04-14-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 74.9,
    account: "Main Budget",
    date: "2026-04-14",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0294",
    kind: "expense",
    title: "Transport spend 04-14-3",
    merchant: "City Metro",
    category: "transport",
    amount: 84.2,
    account: "Cash Pocket",
    date: "2026-04-14",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0295",
    kind: "expense",
    title: "Housing spend 04-15-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 67.0,
    account: "Main Budget",
    date: "2026-04-15",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0296",
    kind: "expense",
    title: "Groceries spend 04-15-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 76.3,
    account: "Cash Pocket",
    date: "2026-04-15",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0297",
    kind: "expense",
    title: "Transport spend 04-15-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 85.6,
    account: "Travel Card",
    date: "2026-04-15",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0298",
    kind: "expense",
    title: "Housing spend 04-16-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 68.4,
    account: "Cash Pocket",
    date: "2026-04-16",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0299",
    kind: "expense",
    title: "Groceries spend 04-16-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 77.7,
    account: "Travel Card",
    date: "2026-04-16",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0300",
    kind: "expense",
    title: "Transport spend 04-16-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 87.0,
    account: "Main Budget",
    date: "2026-04-16",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0301",
    kind: "expense",
    title: "Housing spend 04-17-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 69.8,
    account: "Travel Card",
    date: "2026-04-17",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0302",
    kind: "expense",
    title: "Groceries spend 04-17-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 79.1,
    account: "Main Budget",
    date: "2026-04-17",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0303",
    kind: "expense",
    title: "Transport spend 04-17-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 88.4,
    account: "Cash Pocket",
    date: "2026-04-17",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0304",
    kind: "expense",
    title: "Housing spend 04-18-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 71.2,
    account: "Main Budget",
    date: "2026-04-18",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0305",
    kind: "expense",
    title: "Groceries spend 04-18-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 80.5,
    account: "Cash Pocket",
    date: "2026-04-18",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0306",
    kind: "expense",
    title: "Transport spend 04-18-3",
    merchant: "City Metro",
    category: "transport",
    amount: 89.8,
    account: "Travel Card",
    date: "2026-04-18",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0307",
    kind: "expense",
    title: "Housing spend 04-19-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 72.6,
    account: "Cash Pocket",
    date: "2026-04-19",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0308",
    kind: "expense",
    title: "Groceries spend 04-19-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 81.9,
    account: "Travel Card",
    date: "2026-04-19",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0309",
    kind: "expense",
    title: "Transport spend 04-19-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 91.2,
    account: "Main Budget",
    date: "2026-04-19",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0310",
    kind: "expense",
    title: "Housing spend 04-20-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 74.0,
    account: "Travel Card",
    date: "2026-04-20",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0311",
    kind: "expense",
    title: "Groceries spend 04-20-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 83.3,
    account: "Main Budget",
    date: "2026-04-20",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0312",
    kind: "expense",
    title: "Transport spend 04-20-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 92.6,
    account: "Cash Pocket",
    date: "2026-04-20",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0313",
    kind: "expense",
    title: "Housing spend 04-21-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 75.4,
    account: "Main Budget",
    date: "2026-04-21",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0314",
    kind: "expense",
    title: "Groceries spend 04-21-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 84.7,
    account: "Cash Pocket",
    date: "2026-04-21",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0315",
    kind: "expense",
    title: "Transport spend 04-21-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 94.0,
    account: "Travel Card",
    date: "2026-04-21",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0316",
    kind: "expense",
    title: "Housing spend 04-22-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 76.8,
    account: "Cash Pocket",
    date: "2026-04-22",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0317",
    kind: "expense",
    title: "Groceries spend 04-22-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 86.1,
    account: "Travel Card",
    date: "2026-04-22",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0318",
    kind: "expense",
    title: "Transport spend 04-22-3",
    merchant: "City Metro",
    category: "transport",
    amount: 95.4,
    account: "Main Budget",
    date: "2026-04-22",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0319",
    kind: "expense",
    title: "Housing spend 04-23-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 78.2,
    account: "Travel Card",
    date: "2026-04-23",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0320",
    kind: "expense",
    title: "Groceries spend 04-23-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 87.5,
    account: "Main Budget",
    date: "2026-04-23",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0321",
    kind: "expense",
    title: "Transport spend 04-23-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 96.8,
    account: "Cash Pocket",
    date: "2026-04-23",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0322",
    kind: "expense",
    title: "Housing spend 04-24-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 79.6,
    account: "Main Budget",
    date: "2026-04-24",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0323",
    kind: "expense",
    title: "Groceries spend 04-24-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 88.9,
    account: "Cash Pocket",
    date: "2026-04-24",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0324",
    kind: "expense",
    title: "Transport spend 04-24-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 98.2,
    account: "Travel Card",
    date: "2026-04-24",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0325",
    kind: "expense",
    title: "Housing spend 04-25-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 81.0,
    account: "Cash Pocket",
    date: "2026-04-25",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0326",
    kind: "expense",
    title: "Groceries spend 04-25-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 90.3,
    account: "Travel Card",
    date: "2026-04-25",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0327",
    kind: "expense",
    title: "Transport spend 04-25-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 99.6,
    account: "Main Budget",
    date: "2026-04-25",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0328",
    kind: "expense",
    title: "Housing spend 04-26-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 82.4,
    account: "Travel Card",
    date: "2026-04-26",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0329",
    kind: "expense",
    title: "Groceries spend 04-26-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 91.7,
    account: "Main Budget",
    date: "2026-04-26",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0330",
    kind: "expense",
    title: "Transport spend 04-26-3",
    merchant: "City Metro",
    category: "transport",
    amount: 101.0,
    account: "Cash Pocket",
    date: "2026-04-26",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0331",
    kind: "expense",
    title: "Housing spend 04-27-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 83.8,
    account: "Main Budget",
    date: "2026-04-27",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0332",
    kind: "expense",
    title: "Groceries spend 04-27-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 93.1,
    account: "Cash Pocket",
    date: "2026-04-27",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0333",
    kind: "expense",
    title: "Transport spend 04-27-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 102.4,
    account: "Travel Card",
    date: "2026-04-27",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0334",
    kind: "expense",
    title: "Housing spend 04-28-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 85.2,
    account: "Cash Pocket",
    date: "2026-04-28",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0335",
    kind: "expense",
    title: "Groceries spend 04-28-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 94.5,
    account: "Travel Card",
    date: "2026-04-28",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0336",
    kind: "expense",
    title: "Transport spend 04-28-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 103.8,
    account: "Main Budget",
    date: "2026-04-28",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0337",
    kind: "expense",
    title: "Housing spend 05-01-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 54.4,
    account: "Cash Pocket",
    date: "2026-05-01",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0338",
    kind: "expense",
    title: "Groceries spend 05-01-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 63.7,
    account: "Travel Card",
    date: "2026-05-01",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0339",
    kind: "expense",
    title: "Transport spend 05-01-3",
    merchant: "City Metro",
    category: "transport",
    amount: 73.0,
    account: "Main Budget",
    date: "2026-05-01",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0340",
    kind: "expense",
    title: "Housing spend 05-02-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 55.8,
    account: "Travel Card",
    date: "2026-05-02",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0341",
    kind: "expense",
    title: "Groceries spend 05-02-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 65.1,
    account: "Main Budget",
    date: "2026-05-02",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0342",
    kind: "expense",
    title: "Transport spend 05-02-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 74.4,
    account: "Cash Pocket",
    date: "2026-05-02",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0343",
    kind: "expense",
    title: "Housing spend 05-03-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 57.2,
    account: "Main Budget",
    date: "2026-05-03",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0344",
    kind: "expense",
    title: "Groceries spend 05-03-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 66.5,
    account: "Cash Pocket",
    date: "2026-05-03",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0345",
    kind: "expense",
    title: "Transport spend 05-03-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 75.8,
    account: "Travel Card",
    date: "2026-05-03",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0346",
    kind: "expense",
    title: "Housing spend 05-04-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 58.6,
    account: "Cash Pocket",
    date: "2026-05-04",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0347",
    kind: "expense",
    title: "Groceries spend 05-04-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 67.9,
    account: "Travel Card",
    date: "2026-05-04",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0348",
    kind: "expense",
    title: "Transport spend 05-04-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 77.2,
    account: "Main Budget",
    date: "2026-05-04",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0349",
    kind: "expense",
    title: "Housing spend 05-05-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 60.0,
    account: "Travel Card",
    date: "2026-05-05",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0350",
    kind: "expense",
    title: "Groceries spend 05-05-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 69.3,
    account: "Main Budget",
    date: "2026-05-05",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0351",
    kind: "expense",
    title: "Transport spend 05-05-3",
    merchant: "City Metro",
    category: "transport",
    amount: 78.6,
    account: "Cash Pocket",
    date: "2026-05-05",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0352",
    kind: "expense",
    title: "Housing spend 05-06-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 61.4,
    account: "Main Budget",
    date: "2026-05-06",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0353",
    kind: "expense",
    title: "Groceries spend 05-06-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 70.7,
    account: "Cash Pocket",
    date: "2026-05-06",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0354",
    kind: "expense",
    title: "Transport spend 05-06-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 80.0,
    account: "Travel Card",
    date: "2026-05-06",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0355",
    kind: "expense",
    title: "Housing spend 05-07-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 62.8,
    account: "Cash Pocket",
    date: "2026-05-07",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0356",
    kind: "expense",
    title: "Groceries spend 05-07-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 72.1,
    account: "Travel Card",
    date: "2026-05-07",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0357",
    kind: "expense",
    title: "Transport spend 05-07-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 81.4,
    account: "Main Budget",
    date: "2026-05-07",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0358",
    kind: "expense",
    title: "Housing spend 05-08-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 64.2,
    account: "Travel Card",
    date: "2026-05-08",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0359",
    kind: "expense",
    title: "Groceries spend 05-08-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 73.5,
    account: "Main Budget",
    date: "2026-05-08",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0360",
    kind: "expense",
    title: "Transport spend 05-08-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 82.8,
    account: "Cash Pocket",
    date: "2026-05-08",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0361",
    kind: "expense",
    title: "Housing spend 05-09-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 65.6,
    account: "Main Budget",
    date: "2026-05-09",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0362",
    kind: "expense",
    title: "Groceries spend 05-09-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 74.9,
    account: "Cash Pocket",
    date: "2026-05-09",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0363",
    kind: "expense",
    title: "Transport spend 05-09-3",
    merchant: "City Metro",
    category: "transport",
    amount: 84.2,
    account: "Travel Card",
    date: "2026-05-09",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0364",
    kind: "expense",
    title: "Housing spend 05-10-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 67.0,
    account: "Cash Pocket",
    date: "2026-05-10",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0365",
    kind: "expense",
    title: "Groceries spend 05-10-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 76.3,
    account: "Travel Card",
    date: "2026-05-10",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0366",
    kind: "expense",
    title: "Transport spend 05-10-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 85.6,
    account: "Main Budget",
    date: "2026-05-10",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0367",
    kind: "expense",
    title: "Housing spend 05-11-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 68.4,
    account: "Travel Card",
    date: "2026-05-11",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0368",
    kind: "expense",
    title: "Groceries spend 05-11-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 77.7,
    account: "Main Budget",
    date: "2026-05-11",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0369",
    kind: "expense",
    title: "Transport spend 05-11-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 87.0,
    account: "Cash Pocket",
    date: "2026-05-11",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0370",
    kind: "expense",
    title: "Housing spend 05-12-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 69.8,
    account: "Main Budget",
    date: "2026-05-12",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0371",
    kind: "expense",
    title: "Groceries spend 05-12-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 79.1,
    account: "Cash Pocket",
    date: "2026-05-12",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0372",
    kind: "expense",
    title: "Transport spend 05-12-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 88.4,
    account: "Travel Card",
    date: "2026-05-12",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0373",
    kind: "expense",
    title: "Housing spend 05-13-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 71.2,
    account: "Cash Pocket",
    date: "2026-05-13",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0374",
    kind: "expense",
    title: "Groceries spend 05-13-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 80.5,
    account: "Travel Card",
    date: "2026-05-13",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0375",
    kind: "expense",
    title: "Transport spend 05-13-3",
    merchant: "City Metro",
    category: "transport",
    amount: 89.8,
    account: "Main Budget",
    date: "2026-05-13",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0376",
    kind: "expense",
    title: "Housing spend 05-14-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 72.6,
    account: "Travel Card",
    date: "2026-05-14",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0377",
    kind: "expense",
    title: "Groceries spend 05-14-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 81.9,
    account: "Main Budget",
    date: "2026-05-14",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0378",
    kind: "expense",
    title: "Transport spend 05-14-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 91.2,
    account: "Cash Pocket",
    date: "2026-05-14",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0379",
    kind: "expense",
    title: "Housing spend 05-15-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 74.0,
    account: "Main Budget",
    date: "2026-05-15",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0380",
    kind: "expense",
    title: "Groceries spend 05-15-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 83.3,
    account: "Cash Pocket",
    date: "2026-05-15",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0381",
    kind: "expense",
    title: "Transport spend 05-15-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 92.6,
    account: "Travel Card",
    date: "2026-05-15",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0382",
    kind: "expense",
    title: "Housing spend 05-16-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 75.4,
    account: "Cash Pocket",
    date: "2026-05-16",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0383",
    kind: "expense",
    title: "Groceries spend 05-16-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 84.7,
    account: "Travel Card",
    date: "2026-05-16",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0384",
    kind: "expense",
    title: "Transport spend 05-16-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 94.0,
    account: "Main Budget",
    date: "2026-05-16",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0385",
    kind: "expense",
    title: "Housing spend 05-17-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 76.8,
    account: "Travel Card",
    date: "2026-05-17",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0386",
    kind: "expense",
    title: "Groceries spend 05-17-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 86.1,
    account: "Main Budget",
    date: "2026-05-17",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0387",
    kind: "expense",
    title: "Transport spend 05-17-3",
    merchant: "City Metro",
    category: "transport",
    amount: 95.4,
    account: "Cash Pocket",
    date: "2026-05-17",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0388",
    kind: "expense",
    title: "Housing spend 05-18-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 78.2,
    account: "Main Budget",
    date: "2026-05-18",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0389",
    kind: "expense",
    title: "Groceries spend 05-18-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 87.5,
    account: "Cash Pocket",
    date: "2026-05-18",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0390",
    kind: "expense",
    title: "Transport spend 05-18-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 96.8,
    account: "Travel Card",
    date: "2026-05-18",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0391",
    kind: "expense",
    title: "Housing spend 05-19-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 79.6,
    account: "Cash Pocket",
    date: "2026-05-19",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0392",
    kind: "expense",
    title: "Groceries spend 05-19-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 88.9,
    account: "Travel Card",
    date: "2026-05-19",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0393",
    kind: "expense",
    title: "Transport spend 05-19-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 98.2,
    account: "Main Budget",
    date: "2026-05-19",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0394",
    kind: "expense",
    title: "Housing spend 05-20-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 81.0,
    account: "Travel Card",
    date: "2026-05-20",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0395",
    kind: "expense",
    title: "Groceries spend 05-20-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 90.3,
    account: "Main Budget",
    date: "2026-05-20",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0396",
    kind: "expense",
    title: "Transport spend 05-20-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 99.6,
    account: "Cash Pocket",
    date: "2026-05-20",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0397",
    kind: "expense",
    title: "Housing spend 05-21-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 82.4,
    account: "Main Budget",
    date: "2026-05-21",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0398",
    kind: "expense",
    title: "Groceries spend 05-21-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 91.7,
    account: "Cash Pocket",
    date: "2026-05-21",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0399",
    kind: "expense",
    title: "Transport spend 05-21-3",
    merchant: "City Metro",
    category: "transport",
    amount: 101.0,
    account: "Travel Card",
    date: "2026-05-21",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0400",
    kind: "expense",
    title: "Housing spend 05-22-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 83.8,
    account: "Cash Pocket",
    date: "2026-05-22",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0401",
    kind: "expense",
    title: "Groceries spend 05-22-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 93.1,
    account: "Travel Card",
    date: "2026-05-22",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0402",
    kind: "expense",
    title: "Transport spend 05-22-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 102.4,
    account: "Main Budget",
    date: "2026-05-22",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0403",
    kind: "expense",
    title: "Housing spend 05-23-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 85.2,
    account: "Travel Card",
    date: "2026-05-23",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0404",
    kind: "expense",
    title: "Groceries spend 05-23-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 94.5,
    account: "Main Budget",
    date: "2026-05-23",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0405",
    kind: "expense",
    title: "Transport spend 05-23-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 103.8,
    account: "Cash Pocket",
    date: "2026-05-23",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0406",
    kind: "expense",
    title: "Housing spend 05-24-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 86.6,
    account: "Main Budget",
    date: "2026-05-24",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0407",
    kind: "expense",
    title: "Groceries spend 05-24-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 95.9,
    account: "Cash Pocket",
    date: "2026-05-24",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0408",
    kind: "expense",
    title: "Transport spend 05-24-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 105.2,
    account: "Travel Card",
    date: "2026-05-24",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0409",
    kind: "expense",
    title: "Housing spend 05-25-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 88.0,
    account: "Cash Pocket",
    date: "2026-05-25",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0410",
    kind: "expense",
    title: "Groceries spend 05-25-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 97.3,
    account: "Travel Card",
    date: "2026-05-25",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0411",
    kind: "expense",
    title: "Transport spend 05-25-3",
    merchant: "City Metro",
    category: "transport",
    amount: 106.6,
    account: "Main Budget",
    date: "2026-05-25",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0412",
    kind: "expense",
    title: "Housing spend 05-26-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 89.4,
    account: "Travel Card",
    date: "2026-05-26",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0413",
    kind: "expense",
    title: "Groceries spend 05-26-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 98.7,
    account: "Main Budget",
    date: "2026-05-26",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0414",
    kind: "expense",
    title: "Transport spend 05-26-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 108.0,
    account: "Cash Pocket",
    date: "2026-05-26",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0415",
    kind: "expense",
    title: "Housing spend 05-27-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 90.8,
    account: "Main Budget",
    date: "2026-05-27",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0416",
    kind: "expense",
    title: "Groceries spend 05-27-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 100.1,
    account: "Cash Pocket",
    date: "2026-05-27",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0417",
    kind: "expense",
    title: "Transport spend 05-27-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 109.4,
    account: "Travel Card",
    date: "2026-05-27",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0418",
    kind: "expense",
    title: "Housing spend 05-28-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 92.2,
    account: "Cash Pocket",
    date: "2026-05-28",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0419",
    kind: "expense",
    title: "Groceries spend 05-28-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 101.5,
    account: "Travel Card",
    date: "2026-05-28",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0420",
    kind: "expense",
    title: "Transport spend 05-28-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 110.8,
    account: "Main Budget",
    date: "2026-05-28",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0421",
    kind: "expense",
    title: "Housing spend 06-01-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 61.4,
    account: "Cash Pocket",
    date: "2026-06-01",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0422",
    kind: "expense",
    title: "Groceries spend 06-01-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 70.7,
    account: "Travel Card",
    date: "2026-06-01",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0423",
    kind: "expense",
    title: "Transport spend 06-01-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 80.0,
    account: "Main Budget",
    date: "2026-06-01",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0424",
    kind: "expense",
    title: "Housing spend 06-02-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 62.8,
    account: "Travel Card",
    date: "2026-06-02",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0425",
    kind: "expense",
    title: "Groceries spend 06-02-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 72.1,
    account: "Main Budget",
    date: "2026-06-02",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0426",
    kind: "expense",
    title: "Transport spend 06-02-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 81.4,
    account: "Cash Pocket",
    date: "2026-06-02",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0427",
    kind: "expense",
    title: "Housing spend 06-03-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 64.2,
    account: "Main Budget",
    date: "2026-06-03",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0428",
    kind: "expense",
    title: "Groceries spend 06-03-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 73.5,
    account: "Cash Pocket",
    date: "2026-06-03",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0429",
    kind: "expense",
    title: "Transport spend 06-03-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 82.8,
    account: "Travel Card",
    date: "2026-06-03",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0430",
    kind: "expense",
    title: "Housing spend 06-04-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 65.6,
    account: "Cash Pocket",
    date: "2026-06-04",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0431",
    kind: "expense",
    title: "Groceries spend 06-04-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 74.9,
    account: "Travel Card",
    date: "2026-06-04",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0432",
    kind: "expense",
    title: "Transport spend 06-04-3",
    merchant: "City Metro",
    category: "transport",
    amount: 84.2,
    account: "Main Budget",
    date: "2026-06-04",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0433",
    kind: "expense",
    title: "Housing spend 06-05-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 67.0,
    account: "Travel Card",
    date: "2026-06-05",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0434",
    kind: "expense",
    title: "Groceries spend 06-05-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 76.3,
    account: "Main Budget",
    date: "2026-06-05",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0435",
    kind: "expense",
    title: "Transport spend 06-05-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 85.6,
    account: "Cash Pocket",
    date: "2026-06-05",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0436",
    kind: "expense",
    title: "Housing spend 06-06-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 68.4,
    account: "Main Budget",
    date: "2026-06-06",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0437",
    kind: "expense",
    title: "Groceries spend 06-06-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 77.7,
    account: "Cash Pocket",
    date: "2026-06-06",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0438",
    kind: "expense",
    title: "Transport spend 06-06-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 87.0,
    account: "Travel Card",
    date: "2026-06-06",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0439",
    kind: "expense",
    title: "Housing spend 06-07-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 69.8,
    account: "Cash Pocket",
    date: "2026-06-07",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0440",
    kind: "expense",
    title: "Groceries spend 06-07-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 79.1,
    account: "Travel Card",
    date: "2026-06-07",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0441",
    kind: "expense",
    title: "Transport spend 06-07-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 88.4,
    account: "Main Budget",
    date: "2026-06-07",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0442",
    kind: "expense",
    title: "Housing spend 06-08-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 71.2,
    account: "Travel Card",
    date: "2026-06-08",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0443",
    kind: "expense",
    title: "Groceries spend 06-08-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 80.5,
    account: "Main Budget",
    date: "2026-06-08",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0444",
    kind: "expense",
    title: "Transport spend 06-08-3",
    merchant: "City Metro",
    category: "transport",
    amount: 89.8,
    account: "Cash Pocket",
    date: "2026-06-08",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0445",
    kind: "expense",
    title: "Housing spend 06-09-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 72.6,
    account: "Main Budget",
    date: "2026-06-09",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0446",
    kind: "expense",
    title: "Groceries spend 06-09-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 81.9,
    account: "Cash Pocket",
    date: "2026-06-09",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0447",
    kind: "expense",
    title: "Transport spend 06-09-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 91.2,
    account: "Travel Card",
    date: "2026-06-09",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0448",
    kind: "expense",
    title: "Housing spend 06-10-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 74.0,
    account: "Cash Pocket",
    date: "2026-06-10",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0449",
    kind: "expense",
    title: "Groceries spend 06-10-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 83.3,
    account: "Travel Card",
    date: "2026-06-10",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0450",
    kind: "expense",
    title: "Transport spend 06-10-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 92.6,
    account: "Main Budget",
    date: "2026-06-10",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0451",
    kind: "expense",
    title: "Housing spend 06-11-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 75.4,
    account: "Travel Card",
    date: "2026-06-11",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0452",
    kind: "expense",
    title: "Groceries spend 06-11-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 84.7,
    account: "Main Budget",
    date: "2026-06-11",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0453",
    kind: "expense",
    title: "Transport spend 06-11-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 94.0,
    account: "Cash Pocket",
    date: "2026-06-11",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0454",
    kind: "expense",
    title: "Housing spend 06-12-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 76.8,
    account: "Main Budget",
    date: "2026-06-12",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0455",
    kind: "expense",
    title: "Groceries spend 06-12-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 86.1,
    account: "Cash Pocket",
    date: "2026-06-12",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0456",
    kind: "expense",
    title: "Transport spend 06-12-3",
    merchant: "City Metro",
    category: "transport",
    amount: 95.4,
    account: "Travel Card",
    date: "2026-06-12",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0457",
    kind: "expense",
    title: "Housing spend 06-13-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 78.2,
    account: "Cash Pocket",
    date: "2026-06-13",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0458",
    kind: "expense",
    title: "Groceries spend 06-13-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 87.5,
    account: "Travel Card",
    date: "2026-06-13",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0459",
    kind: "expense",
    title: "Transport spend 06-13-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 96.8,
    account: "Main Budget",
    date: "2026-06-13",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0460",
    kind: "expense",
    title: "Housing spend 06-14-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 79.6,
    account: "Travel Card",
    date: "2026-06-14",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0461",
    kind: "expense",
    title: "Groceries spend 06-14-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 88.9,
    account: "Main Budget",
    date: "2026-06-14",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0462",
    kind: "expense",
    title: "Transport spend 06-14-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 98.2,
    account: "Cash Pocket",
    date: "2026-06-14",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0463",
    kind: "expense",
    title: "Housing spend 06-15-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 81.0,
    account: "Main Budget",
    date: "2026-06-15",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0464",
    kind: "expense",
    title: "Groceries spend 06-15-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 90.3,
    account: "Cash Pocket",
    date: "2026-06-15",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0465",
    kind: "expense",
    title: "Transport spend 06-15-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 99.6,
    account: "Travel Card",
    date: "2026-06-15",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0466",
    kind: "expense",
    title: "Housing spend 06-16-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 82.4,
    account: "Cash Pocket",
    date: "2026-06-16",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0467",
    kind: "expense",
    title: "Groceries spend 06-16-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 91.7,
    account: "Travel Card",
    date: "2026-06-16",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0468",
    kind: "expense",
    title: "Transport spend 06-16-3",
    merchant: "City Metro",
    category: "transport",
    amount: 101.0,
    account: "Main Budget",
    date: "2026-06-16",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0469",
    kind: "expense",
    title: "Housing spend 06-17-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 83.8,
    account: "Travel Card",
    date: "2026-06-17",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0470",
    kind: "expense",
    title: "Groceries spend 06-17-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 93.1,
    account: "Main Budget",
    date: "2026-06-17",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0471",
    kind: "expense",
    title: "Transport spend 06-17-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 102.4,
    account: "Cash Pocket",
    date: "2026-06-17",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0472",
    kind: "expense",
    title: "Housing spend 06-18-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 85.2,
    account: "Main Budget",
    date: "2026-06-18",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0473",
    kind: "expense",
    title: "Groceries spend 06-18-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 94.5,
    account: "Cash Pocket",
    date: "2026-06-18",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0474",
    kind: "expense",
    title: "Transport spend 06-18-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 103.8,
    account: "Travel Card",
    date: "2026-06-18",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0475",
    kind: "expense",
    title: "Housing spend 06-19-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 86.6,
    account: "Cash Pocket",
    date: "2026-06-19",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0476",
    kind: "expense",
    title: "Groceries spend 06-19-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 95.9,
    account: "Travel Card",
    date: "2026-06-19",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0477",
    kind: "expense",
    title: "Transport spend 06-19-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 105.2,
    account: "Main Budget",
    date: "2026-06-19",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0478",
    kind: "expense",
    title: "Housing spend 06-20-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 88.0,
    account: "Travel Card",
    date: "2026-06-20",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0479",
    kind: "expense",
    title: "Groceries spend 06-20-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 97.3,
    account: "Main Budget",
    date: "2026-06-20",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0480",
    kind: "expense",
    title: "Transport spend 06-20-3",
    merchant: "City Metro",
    category: "transport",
    amount: 106.6,
    account: "Cash Pocket",
    date: "2026-06-20",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0481",
    kind: "expense",
    title: "Housing spend 06-21-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 89.4,
    account: "Main Budget",
    date: "2026-06-21",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0482",
    kind: "expense",
    title: "Groceries spend 06-21-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 98.7,
    account: "Cash Pocket",
    date: "2026-06-21",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0483",
    kind: "expense",
    title: "Transport spend 06-21-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 108.0,
    account: "Travel Card",
    date: "2026-06-21",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0484",
    kind: "expense",
    title: "Housing spend 06-22-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 90.8,
    account: "Cash Pocket",
    date: "2026-06-22",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0485",
    kind: "expense",
    title: "Groceries spend 06-22-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 100.1,
    account: "Travel Card",
    date: "2026-06-22",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0486",
    kind: "expense",
    title: "Transport spend 06-22-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 109.4,
    account: "Main Budget",
    date: "2026-06-22",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0487",
    kind: "expense",
    title: "Housing spend 06-23-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 92.2,
    account: "Travel Card",
    date: "2026-06-23",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0488",
    kind: "expense",
    title: "Groceries spend 06-23-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 101.5,
    account: "Main Budget",
    date: "2026-06-23",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0489",
    kind: "expense",
    title: "Transport spend 06-23-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 110.8,
    account: "Cash Pocket",
    date: "2026-06-23",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0490",
    kind: "expense",
    title: "Housing spend 06-24-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 93.6,
    account: "Main Budget",
    date: "2026-06-24",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0491",
    kind: "expense",
    title: "Groceries spend 06-24-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 102.9,
    account: "Cash Pocket",
    date: "2026-06-24",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0492",
    kind: "expense",
    title: "Transport spend 06-24-3",
    merchant: "City Metro",
    category: "transport",
    amount: 112.2,
    account: "Travel Card",
    date: "2026-06-24",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0493",
    kind: "expense",
    title: "Housing spend 06-25-1",
    merchant: "Urban Utility",
    category: "housing",
    amount: 95.0,
    account: "Cash Pocket",
    date: "2026-06-25",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0494",
    kind: "expense",
    title: "Groceries spend 06-25-2",
    merchant: "Daily Market",
    category: "groceries",
    amount: 104.3,
    account: "Travel Card",
    date: "2026-06-25",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0495",
    kind: "expense",
    title: "Transport spend 06-25-3",
    merchant: "Orbit Taxi",
    category: "transport",
    amount: 113.6,
    account: "Main Budget",
    date: "2026-06-25",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Osaka",
  },
  {
    id: "tx-0496",
    kind: "expense",
    title: "Housing spend 06-26-1",
    merchant: "North Harbor Rent",
    category: "housing",
    amount: 96.4,
    account: "Travel Card",
    date: "2026-06-26",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0497",
    kind: "expense",
    title: "Groceries spend 06-26-2",
    merchant: "Corner Foods",
    category: "groceries",
    amount: 105.7,
    account: "Main Budget",
    date: "2026-06-26",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0498",
    kind: "expense",
    title: "Transport spend 06-26-3",
    merchant: "Fuel Dock",
    category: "transport",
    amount: 115.0,
    account: "Cash Pocket",
    date: "2026-06-26",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Berlin",
  },
  {
    id: "tx-0499",
    kind: "expense",
    title: "Housing spend 06-27-1",
    merchant: "Skyline Property",
    category: "housing",
    amount: 97.8,
    account: "Main Budget",
    date: "2026-06-27",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Seoul",
  },
  {
    id: "tx-0500",
    kind: "expense",
    title: "Groceries spend 06-27-2",
    merchant: "Green Basket",
    category: "groceries",
    amount: 107.1,
    account: "Cash Pocket",
    date: "2026-06-27",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Lisbon",
  },
  {
    id: "tx-0501",
    kind: "expense",
    title: "Transport spend 06-27-3",
    merchant: "Park Lane",
    category: "transport",
    amount: 116.4,
    account: "Travel Card",
    date: "2026-06-27",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Prague",
  },
  {
    id: "tx-0502",
    kind: "expense",
    title: "Housing spend 06-28-1",
    merchant: "HomeFix Crew",
    category: "housing",
    amount: 99.2,
    account: "Cash Pocket",
    date: "2026-06-28",
    note: "Routine housing expense tracked for trend accuracy.",
    city: "Tbilisi",
  },
  {
    id: "tx-0503",
    kind: "expense",
    title: "Groceries spend 06-28-2",
    merchant: "Metro Fresh",
    category: "groceries",
    amount: 108.5,
    account: "Travel Card",
    date: "2026-06-28",
    note: "Routine groceries expense tracked for trend accuracy.",
    city: "Tallinn",
  },
  {
    id: "tx-0504",
    kind: "expense",
    title: "Transport spend 06-28-3",
    merchant: "City Metro",
    category: "transport",
    amount: 117.8,
    account: "Main Budget",
    date: "2026-06-28",
    note: "Routine transport expense tracked for trend accuracy.",
    city: "Tokyo",
  },
  {
    id: "tx-0505",
    kind: "income",
    title: "Income batch 01-01",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 393.5,
    account: "Cash Pocket",
    date: "2026-01-03",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0506",
    kind: "income",
    title: "Income batch 01-02",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 412.0,
    account: "Travel Card",
    date: "2026-01-05",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0507",
    kind: "income",
    title: "Income batch 01-03",
    merchant: "Cashback",
    category: "utilities",
    amount: 430.5,
    account: "Main Budget",
    date: "2026-01-07",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0508",
    kind: "income",
    title: "Income batch 01-04",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 449.0,
    account: "Cash Pocket",
    date: "2026-01-09",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0509",
    kind: "income",
    title: "Income batch 01-05",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 467.5,
    account: "Travel Card",
    date: "2026-01-11",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0510",
    kind: "income",
    title: "Income batch 01-06",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 486.0,
    account: "Main Budget",
    date: "2026-01-13",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0511",
    kind: "income",
    title: "Income batch 01-07",
    merchant: "Cashback",
    category: "utilities",
    amount: 504.5,
    account: "Cash Pocket",
    date: "2026-01-15",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0512",
    kind: "income",
    title: "Income batch 01-08",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 523.0,
    account: "Travel Card",
    date: "2026-01-17",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0513",
    kind: "income",
    title: "Income batch 01-09",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 541.5,
    account: "Main Budget",
    date: "2026-01-19",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0514",
    kind: "income",
    title: "Income batch 01-10",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 560.0,
    account: "Cash Pocket",
    date: "2026-01-21",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0515",
    kind: "income",
    title: "Income batch 02-01",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 448.5,
    account: "Cash Pocket",
    date: "2026-02-03",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0516",
    kind: "income",
    title: "Income batch 02-02",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 467.0,
    account: "Travel Card",
    date: "2026-02-05",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0517",
    kind: "income",
    title: "Income batch 02-03",
    merchant: "Cashback",
    category: "utilities",
    amount: 485.5,
    account: "Main Budget",
    date: "2026-02-07",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0518",
    kind: "income",
    title: "Income batch 02-04",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 504.0,
    account: "Cash Pocket",
    date: "2026-02-09",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0519",
    kind: "income",
    title: "Income batch 02-05",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 522.5,
    account: "Travel Card",
    date: "2026-02-11",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0520",
    kind: "income",
    title: "Income batch 02-06",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 541.0,
    account: "Main Budget",
    date: "2026-02-13",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0521",
    kind: "income",
    title: "Income batch 02-07",
    merchant: "Cashback",
    category: "utilities",
    amount: 559.5,
    account: "Cash Pocket",
    date: "2026-02-15",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0522",
    kind: "income",
    title: "Income batch 02-08",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 578.0,
    account: "Travel Card",
    date: "2026-02-17",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0523",
    kind: "income",
    title: "Income batch 02-09",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 596.5,
    account: "Main Budget",
    date: "2026-02-19",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0524",
    kind: "income",
    title: "Income batch 02-10",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 615.0,
    account: "Cash Pocket",
    date: "2026-02-21",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0525",
    kind: "income",
    title: "Income batch 03-01",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 503.5,
    account: "Cash Pocket",
    date: "2026-03-03",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0526",
    kind: "income",
    title: "Income batch 03-02",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 522.0,
    account: "Travel Card",
    date: "2026-03-05",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0527",
    kind: "income",
    title: "Income batch 03-03",
    merchant: "Cashback",
    category: "utilities",
    amount: 540.5,
    account: "Main Budget",
    date: "2026-03-07",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0528",
    kind: "income",
    title: "Income batch 03-04",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 559.0,
    account: "Cash Pocket",
    date: "2026-03-09",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0529",
    kind: "income",
    title: "Income batch 03-05",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 577.5,
    account: "Travel Card",
    date: "2026-03-11",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0530",
    kind: "income",
    title: "Income batch 03-06",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 596.0,
    account: "Main Budget",
    date: "2026-03-13",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0531",
    kind: "income",
    title: "Income batch 03-07",
    merchant: "Cashback",
    category: "utilities",
    amount: 614.5,
    account: "Cash Pocket",
    date: "2026-03-15",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0532",
    kind: "income",
    title: "Income batch 03-08",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 633.0,
    account: "Travel Card",
    date: "2026-03-17",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0533",
    kind: "income",
    title: "Income batch 03-09",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 651.5,
    account: "Main Budget",
    date: "2026-03-19",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0534",
    kind: "income",
    title: "Income batch 03-10",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 670.0,
    account: "Cash Pocket",
    date: "2026-03-21",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0535",
    kind: "income",
    title: "Income batch 04-01",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 558.5,
    account: "Cash Pocket",
    date: "2026-04-03",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0536",
    kind: "income",
    title: "Income batch 04-02",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 577.0,
    account: "Travel Card",
    date: "2026-04-05",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0537",
    kind: "income",
    title: "Income batch 04-03",
    merchant: "Cashback",
    category: "utilities",
    amount: 595.5,
    account: "Main Budget",
    date: "2026-04-07",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0538",
    kind: "income",
    title: "Income batch 04-04",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 614.0,
    account: "Cash Pocket",
    date: "2026-04-09",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0539",
    kind: "income",
    title: "Income batch 04-05",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 632.5,
    account: "Travel Card",
    date: "2026-04-11",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0540",
    kind: "income",
    title: "Income batch 04-06",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 651.0,
    account: "Main Budget",
    date: "2026-04-13",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0541",
    kind: "income",
    title: "Income batch 04-07",
    merchant: "Cashback",
    category: "utilities",
    amount: 669.5,
    account: "Cash Pocket",
    date: "2026-04-15",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0542",
    kind: "income",
    title: "Income batch 04-08",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 688.0,
    account: "Travel Card",
    date: "2026-04-17",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0543",
    kind: "income",
    title: "Income batch 04-09",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 706.5,
    account: "Main Budget",
    date: "2026-04-19",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0544",
    kind: "income",
    title: "Income batch 04-10",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 725.0,
    account: "Cash Pocket",
    date: "2026-04-21",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0545",
    kind: "income",
    title: "Income batch 05-01",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 613.5,
    account: "Cash Pocket",
    date: "2026-05-03",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0546",
    kind: "income",
    title: "Income batch 05-02",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 632.0,
    account: "Travel Card",
    date: "2026-05-05",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0547",
    kind: "income",
    title: "Income batch 05-03",
    merchant: "Cashback",
    category: "utilities",
    amount: 650.5,
    account: "Main Budget",
    date: "2026-05-07",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0548",
    kind: "income",
    title: "Income batch 05-04",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 669.0,
    account: "Cash Pocket",
    date: "2026-05-09",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0549",
    kind: "income",
    title: "Income batch 05-05",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 687.5,
    account: "Travel Card",
    date: "2026-05-11",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0550",
    kind: "income",
    title: "Income batch 05-06",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 706.0,
    account: "Main Budget",
    date: "2026-05-13",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0551",
    kind: "income",
    title: "Income batch 05-07",
    merchant: "Cashback",
    category: "utilities",
    amount: 724.5,
    account: "Cash Pocket",
    date: "2026-05-15",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0552",
    kind: "income",
    title: "Income batch 05-08",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 743.0,
    account: "Travel Card",
    date: "2026-05-17",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0553",
    kind: "income",
    title: "Income batch 05-09",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 761.5,
    account: "Main Budget",
    date: "2026-05-19",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0554",
    kind: "income",
    title: "Income batch 05-10",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 780.0,
    account: "Cash Pocket",
    date: "2026-05-21",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0555",
    kind: "income",
    title: "Income batch 06-01",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 668.5,
    account: "Cash Pocket",
    date: "2026-06-03",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0556",
    kind: "income",
    title: "Income batch 06-02",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 687.0,
    account: "Travel Card",
    date: "2026-06-05",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0557",
    kind: "income",
    title: "Income batch 06-03",
    merchant: "Cashback",
    category: "utilities",
    amount: 705.5,
    account: "Main Budget",
    date: "2026-06-07",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0558",
    kind: "income",
    title: "Income batch 06-04",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 724.0,
    account: "Cash Pocket",
    date: "2026-06-09",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0559",
    kind: "income",
    title: "Income batch 06-05",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 742.5,
    account: "Travel Card",
    date: "2026-06-11",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0560",
    kind: "income",
    title: "Income batch 06-06",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 761.0,
    account: "Main Budget",
    date: "2026-06-13",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
  {
    id: "tx-0561",
    kind: "income",
    title: "Income batch 06-07",
    merchant: "Cashback",
    category: "utilities",
    amount: 779.5,
    account: "Cash Pocket",
    date: "2026-06-15",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tokyo",
  },
  {
    id: "tx-0562",
    kind: "income",
    title: "Income batch 06-08",
    merchant: "Studio Payroll",
    category: "utilities",
    amount: 798.0,
    account: "Travel Card",
    date: "2026-06-17",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Berlin",
  },
  {
    id: "tx-0563",
    kind: "income",
    title: "Income batch 06-09",
    merchant: "Freelance Client",
    category: "utilities",
    amount: 816.5,
    account: "Main Budget",
    date: "2026-06-19",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tbilisi",
  },
  {
    id: "tx-0564",
    kind: "income",
    title: "Income batch 06-10",
    merchant: "Tax Refund",
    category: "utilities",
    amount: 835.0,
    account: "Cash Pocket",
    date: "2026-06-21",
    note: "Income entry kept in the same ledger for cashflow balance.",
    city: "Tallinn",
  },
];

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const preciseFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const longDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const formatMoney = (value: number) => formatter.format(value);
const formatPreciseMoney = (value: number) => preciseFormatter.format(value);
const formatDateLabel = (value: string) => dateFormatter.format(new Date(`${value}T12:00:00`));
const formatLongDate = (value: string) => longDateFormatter.format(new Date(`${value}T12:00:00`));

const categoryMap = new Map(categories.map((category) => [category.id, category]));

function getCategory(categoryId: string) {
  return categoryMap.get(categoryId) ?? categories[0];
}

function toMonth(date: string) {
  return date.slice(0, 7);
}

function getMonthLabel(month: string) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date(`${month}-01T12:00:00`));
}

function summarizeCategorySpending(transactions: Transaction[]) {
  return categories
    .map((category) => {
      const spent = transactions
        .filter((transaction) => transaction.kind === "expense" && transaction.category === category.id)
        .reduce((sum, transaction) => sum + transaction.amount, 0);

      return {
        ...category,
        spent,
      };
    })
    .sort((left, right) => right.spent - left.spent);
}

function buildDailySeries(transactions: Transaction[], selectedMonth: string) {
  const entries = Array.from({ length: 31 }, (_, index) => ({
    day: index + 1,
    spent: 0,
    income: 0,
  }));

  for (const transaction of transactions) {
    if (toMonth(transaction.date) !== selectedMonth) {
      continue;
    }

    const dayIndex = Number.parseInt(transaction.date.slice(8, 10), 10) - 1;
    if (dayIndex < 0 || dayIndex >= entries.length) {
      continue;
    }

    if (transaction.kind === "expense") {
      entries[dayIndex].spent += transaction.amount;
    } else {
      entries[dayIndex].income += transaction.amount;
    }
  }

  return entries;
}

function getBudgetStatus(spent: number, limit: number): BudgetStatus {
  if (spent > limit) {
    return "over";
  }
  if (spent > limit * 0.82) {
    return "tight";
  }
  return "on-track";
}

function getBudgetTone(status: BudgetStatus): TrendTone {
  if (status === "over") {
    return "alert";
  }
  if (status === "tight") {
    return "warn";
  }
  return "good";
}

function getToneLabel(tone: TrendTone) {
  if (tone === "alert") {
    return "Needs action";
  }
  if (tone === "warn") {
    return "Watch closely";
  }
  if (tone === "good") {
    return "Healthy";
  }
  return "Stable";
}

function createDraft(selectedMonth: string): DraftTransaction {
  return {
    title: "",
    merchant: "",
    category: categories[0].id,
    amount: "",
    account: accounts[0],
    date: `${selectedMonth}-19`,
    note: "",
    city: "Tokyo",
  };
}

function loadState(): PersistedState {
  if (typeof window === "undefined") {
    return {
      monthlyLimit: 4200,
      activeView: "dashboard",
      search: "",
      categoryFilter: "all",
      selectedMonth: "2026-03",
      plannerItems: plannerSeed,
      transactions: transactionSeed,
    };
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      throw new Error("missing");
    }

    const parsed = JSON.parse(raw) as PersistedState;
    return {
      monthlyLimit: typeof parsed.monthlyLimit === "number" ? parsed.monthlyLimit : 4200,
      activeView: parsed.activeView ?? "dashboard",
      search: parsed.search ?? "",
      categoryFilter: parsed.categoryFilter ?? "all",
      selectedMonth: parsed.selectedMonth ?? "2026-03",
      plannerItems: Array.isArray(parsed.plannerItems) ? parsed.plannerItems : plannerSeed,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : transactionSeed,
    };
  } catch {
    return {
      monthlyLimit: 4200,
      activeView: "dashboard",
      search: "",
      categoryFilter: "all",
      selectedMonth: "2026-03",
      plannerItems: plannerSeed,
      transactions: transactionSeed,
    };
  }
}

function App() {
  const persisted = useMemo(loadState, []);
  const searchId = useId();
  const limitId = useId();
  const draftAmountId = useId();
  const [activeView, setActiveView] = useState<ViewId>(persisted.activeView);
  const [search, setSearch] = useState(persisted.search);
  const [categoryFilter, setCategoryFilter] = useState(persisted.categoryFilter);
  const [selectedMonth, setSelectedMonth] = useState(persisted.selectedMonth);
  const [monthlyLimit, setMonthlyLimit] = useState(persisted.monthlyLimit);
  const [transactions, setTransactions] = useState<Transaction[]>(persisted.transactions);
  const [plannerItems, setPlannerItems] = useState<PlannerItem[]>(persisted.plannerItems);
  const [draft, setDraft] = useState<DraftTransaction>(() => createDraft(persisted.selectedMonth));
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [flash, setFlash] = useState("Loaded six months of tracked spending.");

  const deferredSearch = useDeferredValue(search.trim().toLowerCase());
  const deferredCategory = useDeferredValue(categoryFilter);
  const deferredMonth = useDeferredValue(selectedMonth);

  useEffect(() => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        monthlyLimit,
        activeView,
        search,
        categoryFilter,
        selectedMonth,
        plannerItems,
        transactions,
      } satisfies PersistedState),
    );
  }, [activeView, categoryFilter, monthlyLimit, plannerItems, search, selectedMonth, transactions]);

  const announceFlash = useEffectEvent((next: string) => {
    setFlash(next);
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setFlash(""), 2800);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useEffect(() => {
    setDraft((current) => {
      if (current.date.startsWith(selectedMonth)) {
        return current;
      }
      return {
        ...current,
        date: `${selectedMonth}-19`,
      };
    });
  }, [selectedMonth]);

  const monthTransactions = useMemo(
    () => transactions.filter((transaction) => toMonth(transaction.date) === deferredMonth),
    [transactions, deferredMonth],
  );

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((transaction) => {
      const searchTarget = `${transaction.title} ${transaction.merchant} ${transaction.note} ${transaction.city}`.toLowerCase();
      const searchMatch = deferredSearch.length === 0 || searchTarget.includes(deferredSearch);
      const categoryMatch = deferredCategory === "all" || transaction.category === deferredCategory;
      return searchMatch && categoryMatch;
    });
  }, [deferredCategory, deferredSearch, monthTransactions]);

  const monthExpenses = useMemo(
    () => monthTransactions.filter((transaction) => transaction.kind === "expense"),
    [monthTransactions],
  );

  const monthIncome = useMemo(
    () => monthTransactions.filter((transaction) => transaction.kind === "income"),
    [monthTransactions],
  );

  const spentThisMonth = useMemo(
    () => monthExpenses.reduce((sum, transaction) => sum + transaction.amount, 0),
    [monthExpenses],
  );

  const earnedThisMonth = useMemo(
    () => monthIncome.reduce((sum, transaction) => sum + transaction.amount, 0),
    [monthIncome],
  );

  const netFlow = earnedThisMonth - spentThisMonth;
  const budgetStatus = getBudgetStatus(spentThisMonth, monthlyLimit);
  const budgetRatio = monthlyLimit === 0 ? 0 : clamp(spentThisMonth / monthlyLimit, 0, 1.35);
  const categoryBreakdown = useMemo(() => summarizeCategorySpending(monthTransactions), [monthTransactions]);
  const largestCategory = categoryBreakdown[0];
  const dailySeries = useMemo(() => buildDailySeries(monthTransactions, deferredMonth), [monthTransactions, deferredMonth]);
  const recentTransactions = useMemo(
    () => [...filteredTransactions].sort((left, right) => right.date.localeCompare(left.date)).slice(0, 18),
    [filteredTransactions],
  );

  const budgetLanes = useMemo<BudgetLane[]>(() => {
    const topFour = categoryBreakdown.slice(0, 4);
    const base = topFour.map((category, index) => {
      const limit = Math.max(220, Math.round(monthlyLimit * [0.33, 0.24, 0.18, 0.12][index]));
      return {
        id: category.id,
        label: category.label,
        limit,
        spent: category.spent,
        status: getBudgetStatus(category.spent, limit),
      };
    });

    return base;
  }, [categoryBreakdown, monthlyLimit]);

  const insightCards = useMemo<QuickInsight[]>(() => {
    const averagePerExpense = monthExpenses.length === 0 ? 0 : spentThisMonth / monthExpenses.length;
    const savingsRatio = earnedThisMonth === 0 ? 0 : netFlow / earnedThisMonth;
    const recurringUtility = categoryBreakdown.find((entry) => entry.id === "utilities")?.spent ?? 0;

    return [
      {
        id: "pace",
        label: "Spend pace",
        value: formatMoney(spentThisMonth / 31),
        detail: "Average spend per calendar day in the active month.",
        tone: getBudgetTone(budgetStatus),
      },
      {
        id: "ticket",
        label: "Average ticket",
        value: formatPreciseMoney(averagePerExpense),
        detail: "Typical outflow size across expense transactions.",
        tone: averagePerExpense > 120 ? "warn" : "calm",
      },
      {
        id: "savings",
        label: "Savings ratio",
        value: `${Math.round(savingsRatio * 100)}%`,
        detail: "Share of income left after this month spending.",
        tone: savingsRatio > 0.35 ? "good" : savingsRatio > 0.18 ? "calm" : "warn",
      },
      {
        id: "utilities",
        label: "Utility drag",
        value: formatMoney(recurringUtility),
        detail: "Combined phone, cloud, internet and power cost.",
        tone: recurringUtility > 420 ? "warn" : "good",
      },
    ];
  }, [budgetStatus, categoryBreakdown, earnedThisMonth, monthExpenses.length, netFlow, spentThisMonth]);

  const topSignals = useMemo(() => {
    const signals: string[] = [];

    if (largestCategory) {
      signals.push(`${largestCategory.label} leads spending at ${formatMoney(largestCategory.spent)}.`);
    }
    if (budgetStatus === "over") {
      signals.push(`You are above the monthly limit by ${formatMoney(spentThisMonth - monthlyLimit)}.`);
    } else if (budgetStatus === "tight") {
      signals.push(`You have ${formatMoney(monthlyLimit - spentThisMonth)} left before hitting the limit.`);
    } else {
      signals.push(`You still have ${formatMoney(monthlyLimit - spentThisMonth)} in safe room this month.`);
    }
    if (netFlow < 0) {
      signals.push(`Cashflow is negative by ${formatMoney(Math.abs(netFlow))}; reduce discretionary spend or move income sooner.`);
    } else {
      signals.push(`Cashflow remains positive by ${formatMoney(netFlow)} after this month activity.`);
    }

    return signals;
  }, [budgetStatus, largestCategory, monthlyLimit, netFlow, spentThisMonth]);

  const spendingByAccount = useMemo(() => {
    return accounts.map((account) => {
      const spent = monthExpenses
        .filter((transaction) => transaction.account === account)
        .reduce((sum, transaction) => sum + transaction.amount, 0);

      return {
        account,
        spent,
      };
    });
  }, [monthExpenses]);

  const totalPlannerAmount = plannerItems.filter((item) => !item.done).reduce((sum, item) => sum + item.amount, 0);

  const handleDraftChange = <K extends keyof DraftTransaction>(key: K, value: DraftTransaction[K]) => {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const togglePlannerItem = (id: string) => {
    startTransition(() => {
      setPlannerItems((current) =>
        current.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
      );
      announceFlash("Planner item updated.");
    });
  };

  const addTransaction = () => {
    const amount = Number.parseFloat(draft.amount);
    if (!draft.title.trim() || !draft.merchant.trim() || Number.isNaN(amount) || amount <= 0) {
      announceFlash("Fill title, merchant and a valid amount before saving.");
      return;
    }

    const nextTransaction: Transaction = {
      id: `tx-manual-${Date.now()}`,
      kind: "expense",
      title: draft.title.trim(),
      merchant: draft.merchant.trim(),
      category: draft.category,
      amount,
      account: draft.account,
      date: draft.date,
      note: draft.note.trim() || "Added manually from the quick composer.",
      city: draft.city.trim() || "Tokyo",
    };

    startTransition(() => {
      setTransactions((current) => [nextTransaction, ...current]);
      setDraft(createDraft(selectedMonth));
      setIsComposerOpen(false);
      setActiveView("transactions");
      announceFlash(`Added ${nextTransaction.title} for ${formatMoney(nextTransaction.amount)}.`);
    });
  };

  const chartMax = Math.max(...dailySeries.map((entry) => Math.max(entry.spent, entry.income)), 1);
  const spentPath = dailySeries
    .map((entry, index) => {
      const x = 20 + index * 18;
      const y = 210 - (entry.spent / chartMax) * 170;
      return `${index === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");
  const incomePath = dailySeries
    .map((entry, index) => {
      const x = 20 + index * 18;
      const y = 210 - (entry.income / chartMax) * 170;
      return `${index === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");

  return (
    <>
      <style>{styles}</style>
      <div className="expense-shell">
        <div className="expense-backdrop expense-backdrop-a" />
        <div className="expense-backdrop expense-backdrop-b" />
        <div className="expense-app">
          <aside className="sidebar">
            <div className="brand-card card glass">
              <p className="eyebrow">0009 expense tracker</p>
              <h1>Ledger Atlas</h1>
              <p className="muted">Single-file tracker for category spending, charting, month limits and recent activity.</p>
            </div>
            <nav className="nav-stack card glass">
              {viewTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`nav-button ${activeView === tab.id ? "active" : ""}`}
                  onClick={() => setActiveView(tab.id)}
                >
                  <span>{tab.label}</span>
                  <small>{tab.eyebrow}</small>
                </button>
              ))}
            </nav>
            <section className="limit-card card glass accent-warm">
              <div className="section-heading compact">
                <div>
                  <p className="eyebrow">Monthly limit</p>
                  <h2>{formatMoney(monthlyLimit)}</h2>
                </div>
                <span className={`tone-pill tone-${getBudgetTone(budgetStatus)}`}>{getToneLabel(getBudgetTone(budgetStatus))}</span>
              </div>
              <label className="field-label" htmlFor={limitId}>Adjust ceiling</label>
              <input
                id={limitId}
                className="range-input"
                type="range"
                min="1800"
                max="9000"
                step="50"
                value={monthlyLimit}
                onChange={(event) => setMonthlyLimit(Number(event.target.value))}
              />
              <div className="meter-track">
                <div className={`meter-fill meter-${budgetStatus}`} style={{ width: `${Math.min(100, budgetRatio * 100)}%` }} />
              </div>
              <p className="muted">Spent {formatMoney(spentThisMonth)} this month. Safe room: {formatMoney(Math.max(monthlyLimit - spentThisMonth, 0))}.</p>
            </section>
            <section className="signal-card card glass accent-cool">
              <div className="section-heading compact">
                <div>
                  <p className="eyebrow">Top signals</p>
                  <h2>Quick read</h2>
                </div>
              </div>
              <div className="signal-list">
                {topSignals.map((signal) => (
                  <p key={signal} className="signal-row">{signal}</p>
                ))}
              </div>
            </section>
          </aside>

          <main className="main-column">
            <header className="hero card glass">
              <div>
                <p className="eyebrow">Budget control</p>
                <h2>{getMonthLabel(selectedMonth)}</h2>
                <p className="muted">Expenses grouped by category, activity chart, upcoming payments and a full transaction ledger.</p>
              </div>
              <div className="hero-actions">
                <label className="field-group search-group" htmlFor={searchId}>
                  <span>Search</span>
                  <input
                    id={searchId}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Merchant, note, city"
                  />
                </label>
                <label className="field-group select-group">
                  <span>Month</span>
                  <select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>
                    {monthOptions.map((month) => (
                      <option key={month} value={month}>{getMonthLabel(month)}</option>
                    ))}
                  </select>
                </label>
                <label className="field-group select-group">
                  <span>Category</span>
                  <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                    <option value="all">All categories</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.label}</option>
                    ))}
                  </select>
                </label>
                <button type="button" className="primary-button" onClick={() => setIsComposerOpen(true)}>Add expense</button>
              </div>
            </header>

            <section className="stats-grid">
              <article className="stat-card card glass accent-cool">
                <p className="eyebrow">Spent</p>
                <h3>{formatMoney(spentThisMonth)}</h3>
                <p className="muted">{monthExpenses.length} expense transactions in the month.</p>
              </article>
              <article className="stat-card card glass accent-good">
                <p className="eyebrow">Income</p>
                <h3>{formatMoney(earnedThisMonth)}</h3>
                <p className="muted">Income stays in the same ledger for cashflow reality.</p>
              </article>
              <article className="stat-card card glass accent-warm">
                <p className="eyebrow">Net flow</p>
                <h3>{formatMoney(netFlow)}</h3>
                <p className="muted">Positive when income still covers active month spending.</p>
              </article>
              <article className="stat-card card glass accent-soft">
                <p className="eyebrow">Top category</p>
                <h3>{largestCategory ? largestCategory.label : "None"}</h3>
                <p className="muted">{largestCategory ? `${formatMoney(largestCategory.spent)} total in this lane.` : "No spending yet."}</p>
              </article>
            </section>

            {(activeView === "dashboard" || activeView === "insights") && (
              <section className="panel-grid panel-grid-wide">
                <article className="card chart-card glass">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Activity chart</p>
                      <h2>Daily cashflow</h2>
                    </div>
                    <p className="muted">Expenses versus income through the month.</p>
                  </div>
                  <svg viewBox="0 0 600 240" className="chart-svg" role="img" aria-label="Daily spending and income chart">
                    <defs>
                      <linearGradient id="spentGradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#f97316" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#f97316" stopOpacity="0.05" />
                      </linearGradient>
                      <linearGradient id="incomeGradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.05" />
                      </linearGradient>
                    </defs>
                    {[0, 1, 2, 3].map((index) => {
                      const y = 30 + index * 45;
                      return <line key={index} x1="20" y1={y} x2="578" y2={y} className="chart-grid" />;
                    })}
                    <path d={`${spentPath} L560,210 L20,210 Z`} fill="url(#spentGradient)" opacity="0.5" />
                    <path d={spentPath} className="chart-line chart-line-spent" />
                    <path d={incomePath} className="chart-line chart-line-income" />
                    {dailySeries.filter((entry) => entry.day <= 28).map((entry, index) => {
                      const x = 20 + index * 18;
                      const spentY = 210 - (entry.spent / chartMax) * 170;
                      return <circle key={`spent-${entry.day}`} cx={x} cy={spentY} r="2.5" className="chart-dot chart-dot-spent" />;
                    })}
                  </svg>
                  <div className="chart-footer">
                    <span><strong>{formatMoney(spentThisMonth)}</strong> spent</span>
                    <span><strong>{formatMoney(earnedThisMonth)}</strong> income</span>
                    <span><strong>{formatMoney(spentThisMonth / 31)}</strong> avg daily</span>
                  </div>
                </article>

                <article className="card glass insight-stack">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Insight cards</p>
                      <h2>Pattern monitor</h2>
                    </div>
                  </div>
                  <div className="insight-grid">
                    {insightCards.map((insight) => (
                      <div key={insight.id} className={`insight-card tone-${insight.tone}`}>
                        <p>{insight.label}</p>
                        <strong>{insight.value}</strong>
                        <span>{insight.detail}</span>
                      </div>
                    ))}
                  </div>
                  <div className="account-stack">
                    {spendingByAccount.map((entry) => (
                      <div key={entry.account} className="account-row">
                        <span>{entry.account}</span>
                        <strong>{formatMoney(entry.spent)}</strong>
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            )}

            {(activeView === "dashboard" || activeView === "planner") && (
              <section className="panel-grid">
                <article className="card glass">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Category spend</p>
                      <h2>Where money goes</h2>
                    </div>
                    <p className="muted">Each lane compares current month spend inside its category.</p>
                  </div>
                  <div className="category-grid">
                    {categoryBreakdown.map((category) => {
                      const ratio = spentThisMonth === 0 ? 0 : category.spent / spentThisMonth;
                      return (
                        <article key={category.id} className="category-card" style={{ background: category.soft }}>
                          <div className="category-card-top">
                            <div>
                              <p>{category.label}</p>
                              <small>{category.description}</small>
                            </div>
                            <span>{Math.round(ratio * 100)}%</span>
                          </div>
                          <strong>{formatMoney(category.spent)}</strong>
                          <div className="mini-meter">
                            <div className="mini-meter-fill" style={{ width: `${Math.min(100, ratio * 100)}%`, background: category.color }} />
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </article>

                <article className="card glass">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Planner</p>
                      <h2>Upcoming outflows</h2>
                    </div>
                    <p className="muted">Open items total {formatMoney(totalPlannerAmount)}.</p>
                  </div>
                  <div className="planner-list">
                    {plannerItems.map((item) => (
                      <button key={item.id} type="button" className={`planner-row ${item.done ? "done" : ""}`} onClick={() => togglePlannerItem(item.id)}>
                        <div>
                          <strong>{item.title}</strong>
                          <p>{item.detail}</p>
                        </div>
                        <div className="planner-meta">
                          <span>{formatMoney(item.amount)}</span>
                          <small>{formatLongDate(item.due)}</small>
                        </div>
                      </button>
                    ))}
                  </div>
                </article>
              </section>
            )}

            {(activeView === "transactions" || activeView === "dashboard") && (
              <section className="panel-grid transactions-layout">
                <article className="card glass">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Recent transactions</p>
                      <h2>Ledger feed</h2>
                    </div>
                    <p className="muted">Showing {recentTransactions.length} matching entries in {getMonthLabel(selectedMonth)}.</p>
                  </div>
                  <div className="transaction-table">
                    {recentTransactions.map((transaction) => {
                      const category = getCategory(transaction.category);
                      return (
                        <div key={transaction.id} className="transaction-row">
                          <div className="transaction-main">
                            <span className="category-dot" style={{ background: category.color }} />
                            <div>
                              <strong>{transaction.title}</strong>
                              <p>{transaction.merchant} · {transaction.city} · {formatDateLabel(transaction.date)}</p>
                            </div>
                          </div>
                          <div className="transaction-side">
                            <span className={`kind-pill ${transaction.kind}`}>{transaction.kind}</span>
                            <strong className={transaction.kind === "expense" ? "amount-expense" : "amount-income"}>
                              {transaction.kind === "expense" ? "-" : "+"}{formatPreciseMoney(transaction.amount)}
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>

                <article className="card glass lanes-card">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Budget lanes</p>
                      <h2>Guardrails</h2>
                    </div>
                  </div>
                  <div className="lane-list">
                    {budgetLanes.map((lane) => {
                      const tone = getBudgetTone(lane.status);
                      const ratio = lane.limit === 0 ? 0 : clamp(lane.spent / lane.limit, 0, 1.4);
                      return (
                        <div key={lane.id} className={`lane-row tone-${tone}`}>
                          <div className="lane-head">
                            <strong>{lane.label}</strong>
                            <span>{formatMoney(lane.spent)} / {formatMoney(lane.limit)}</span>
                          </div>
                          <div className="meter-track compact-meter">
                            <div className={`meter-fill meter-${lane.status}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              </section>
            )}

            {activeView === "settings" && (
              <section className="panel-grid">
                <article className="card glass settings-card">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Tracker rules</p>
                      <h2>Single-file controls</h2>
                    </div>
                  </div>
                  <div className="settings-list">
                    <div className="settings-row">
                      <span>Storage</span>
                      <strong>Local browser storage only</strong>
                    </div>
                    <div className="settings-row">
                      <span>Data horizon</span>
                      <strong>Six seeded months plus manual additions</strong>
                    </div>
                    <div className="settings-row">
                      <span>Project format</span>
                      <strong>Everything lives in this one `App.tsx` file</strong>
                    </div>
                    <div className="settings-row">
                      <span>Minimum size</span>
                      <strong>More than five thousand source lines</strong>
                    </div>
                  </div>
                </article>
              </section>
            )}
          </main>
        </div>

        {flash ? <div className="flash-toast">{flash}</div> : null}

        {isComposerOpen ? (
          <div className="composer-backdrop" onClick={() => setIsComposerOpen(false)}>
            <section className="composer card glass" onClick={(event) => event.stopPropagation()}>
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Quick add</p>
                  <h2>New expense</h2>
                </div>
                <button type="button" className="ghost-button" onClick={() => setIsComposerOpen(false)}>Close</button>
              </div>
              <div className="composer-grid">
                <label className="field-group">
                  <span>Title</span>
                  <input value={draft.title} onChange={(event) => handleDraftChange("title", event.target.value)} placeholder="Groceries restock" />
                </label>
                <label className="field-group">
                  <span>Merchant</span>
                  <input value={draft.merchant} onChange={(event) => handleDraftChange("merchant", event.target.value)} placeholder="Daily Market" />
                </label>
                <label className="field-group">
                  <span>Category</span>
                  <select value={draft.category} onChange={(event) => handleDraftChange("category", event.target.value)}>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.label}</option>
                    ))}
                  </select>
                </label>
                <label className="field-group" htmlFor={draftAmountId}>
                  <span>Amount</span>
                  <input id={draftAmountId} value={draft.amount} onChange={(event) => handleDraftChange("amount", event.target.value)} placeholder="0.00" />
                </label>
                <label className="field-group">
                  <span>Account</span>
                  <select value={draft.account} onChange={(event) => handleDraftChange("account", event.target.value)}>
                    {accounts.map((account) => (
                      <option key={account} value={account}>{account}</option>
                    ))}
                  </select>
                </label>
                <label className="field-group">
                  <span>Date</span>
                  <input type="date" value={draft.date} onChange={(event) => handleDraftChange("date", event.target.value)} />
                </label>
                <label className="field-group">
                  <span>City</span>
                  <input value={draft.city} onChange={(event) => handleDraftChange("city", event.target.value)} placeholder="Tokyo" />
                </label>
                <label className="field-group field-wide">
                  <span>Note</span>
                  <textarea value={draft.note} onChange={(event) => handleDraftChange("note", event.target.value)} placeholder="Optional context for later review" rows={4} />
                </label>
              </div>
              <div className="composer-actions">
                <button type="button" className="ghost-button" onClick={() => setDraft(createDraft(selectedMonth))}>Reset</button>
                <button type="button" className="primary-button" onClick={addTransaction}>Save expense</button>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </>
  );
}

const styles = `
:root {
  color-scheme: light;
  font-family: "IBM Plex Sans", "Segoe UI", sans-serif;
  background: #f7efe5;
  color: #161616;
}

* {
  box-sizing: border-box;
}

html, body, #root {
  margin: 0;
  min-height: 100%;
}

body {
  background:
    radial-gradient(circle at top left, rgba(255, 220, 182, 0.8), transparent 30%),
    radial-gradient(circle at 80% 0%, rgba(161, 218, 255, 0.75), transparent 28%),
    linear-gradient(160deg, #f4ebdf 0%, #f8f6f1 44%, #eef4fb 100%);
  color: #13212c;
}

button,
input,
select,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.expense-shell {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
}

.expense-backdrop {
  position: fixed;
  inset: auto;
  border-radius: 999px;
  filter: blur(90px);
  opacity: 0.55;
  pointer-events: none;
}

.expense-backdrop-a {
  width: 28rem;
  height: 28rem;
  top: -10rem;
  right: -6rem;
  background: rgba(255, 154, 68, 0.42);
}

.expense-backdrop-b {
  width: 30rem;
  height: 30rem;
  left: -8rem;
  bottom: -12rem;
  background: rgba(78, 177, 255, 0.28);
}

.expense-app {
  position: relative;
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 1.5rem;
  padding: 1.4rem;
}

.sidebar,
.main-column {
  display: grid;
  gap: 1.25rem;
  align-content: start;
}

.card {
  border: 1px solid rgba(19, 33, 44, 0.08);
  border-radius: 28px;
  box-shadow: 0 20px 60px rgba(26, 39, 51, 0.08);
}

.glass {
  backdrop-filter: blur(18px);
  background: rgba(255, 255, 255, 0.72);
}

.brand-card,
.limit-card,
.signal-card,
.hero,
.chart-card,
.insight-stack,
.settings-card,
.lanes-card {
  padding: 1.25rem;
}

.brand-card h1,
.hero h2,
.section-heading h2,
.stat-card h3,
.limit-card h2 {
  margin: 0;
  font-family: "IBM Plex Serif", Georgia, serif;
  letter-spacing: -0.04em;
}

.brand-card h1 {
  font-size: 2.1rem;
  margin-top: 0.35rem;
}

.eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.22em;
  font-size: 0.72rem;
  color: #6b7280;
}

.muted {
  color: #5b6674;
}

.nav-stack {
  display: grid;
  gap: 0.55rem;
  padding: 0.65rem;
}

.nav-button {
  border: 0;
  background: transparent;
  padding: 0.95rem 1rem;
  border-radius: 22px;
  text-align: left;
  display: grid;
  gap: 0.25rem;
  transition: transform 160ms ease, background 160ms ease;
}

.nav-button span {
  font-weight: 700;
}

.nav-button small {
  color: #66707f;
}

.nav-button:hover,
.nav-button.active {
  transform: translateX(4px);
  background: rgba(19, 33, 44, 0.08);
}

.section-heading {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.section-heading.compact {
  margin-bottom: 0.75rem;
}

.stats-grid,
.panel-grid,
.panel-grid-wide,
.category-grid,
.insight-grid,
.composer-grid {
  display: grid;
  gap: 1rem;
}

.stats-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.panel-grid {
  grid-template-columns: minmax(0, 1.45fr) minmax(320px, 0.9fr);
}

.panel-grid-wide {
  grid-template-columns: minmax(0, 1.6fr) minmax(320px, 0.9fr);
}

.stat-card {
  padding: 1.15rem;
}

.stat-card h3 {
  font-size: 2rem;
  margin: 0.45rem 0 0.35rem;
}

.accent-cool {
  background: linear-gradient(180deg, rgba(213, 240, 255, 0.95), rgba(255, 255, 255, 0.78));
}

.accent-good {
  background: linear-gradient(180deg, rgba(220, 247, 227, 0.95), rgba(255, 255, 255, 0.78));
}

.accent-warm {
  background: linear-gradient(180deg, rgba(255, 232, 211, 0.95), rgba(255, 255, 255, 0.78));
}

.accent-soft {
  background: linear-gradient(180deg, rgba(237, 232, 255, 0.95), rgba(255, 255, 255, 0.78));
}

.hero {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: end;
}

.hero-actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.8rem;
  width: min(100%, 820px);
}

.field-group {
  display: grid;
  gap: 0.45rem;
}

.field-group span,
.field-label {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: #66707f;
}

.field-group input,
.field-group select,
.field-group textarea,
.search-group input,
.select-group select {
  width: 100%;
  border: 1px solid rgba(19, 33, 44, 0.12);
  border-radius: 18px;
  padding: 0.84rem 0.95rem;
  background: rgba(255, 255, 255, 0.82);
  color: #11202b;
}

.field-group textarea {
  resize: vertical;
}

.primary-button,
.ghost-button {
  border-radius: 18px;
  border: 0;
  padding: 0.92rem 1.1rem;
  font-weight: 700;
}

.primary-button {
  background: linear-gradient(135deg, #1c5d99, #f97316);
  color: white;
  box-shadow: 0 16px 34px rgba(28, 93, 153, 0.24);
}

.ghost-button {
  background: rgba(19, 33, 44, 0.08);
  color: #11202b;
}

.range-input {
  width: 100%;
  margin: 0.8rem 0;
}

.meter-track,
.mini-meter {
  width: 100%;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(19, 33, 44, 0.1);
}

.meter-track {
  height: 12px;
}

.compact-meter {
  height: 10px;
}

.mini-meter {
  height: 9px;
}

.meter-fill,
.mini-meter-fill {
  height: 100%;
  border-radius: inherit;
}

.meter-on-track {
  background: linear-gradient(90deg, #0ea5e9, #22c55e);
}

.meter-tight {
  background: linear-gradient(90deg, #f59e0b, #f97316);
}

.meter-over {
  background: linear-gradient(90deg, #ef4444, #dc2626);
}

.tone-pill,
.kind-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 0.38rem 0.72rem;
  font-size: 0.75rem;
  font-weight: 700;
}

.tone-calm,
.tone-pill.tone-calm {
  background: rgba(14, 165, 233, 0.14);
  color: #0c6a93;
}

.tone-good,
.tone-pill.tone-good {
  background: rgba(34, 197, 94, 0.14);
  color: #177245;
}

.tone-warn,
.tone-pill.tone-warn {
  background: rgba(245, 158, 11, 0.16);
  color: #9a5807;
}

.tone-alert,
.tone-pill.tone-alert {
  background: rgba(239, 68, 68, 0.16);
  color: #a51d2d;
}

.signal-list {
  display: grid;
  gap: 0.85rem;
}

.signal-row {
  margin: 0;
  padding: 0.8rem 0.9rem;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.6);
}

.chart-svg {
  width: 100%;
  height: auto;
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(250, 250, 250, 0.88), rgba(240, 246, 252, 0.88));
}

.chart-grid {
  stroke: rgba(17, 32, 43, 0.12);
  stroke-width: 1;
}

.chart-line {
  fill: none;
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chart-line-spent {
  stroke: #f97316;
}

.chart-line-income {
  stroke: #0891b2;
}

.chart-dot-spent {
  fill: #ea580c;
}

.chart-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: 0.9rem;
  color: #50606d;
}

.insight-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.insight-card {
  display: grid;
  gap: 0.4rem;
  border-radius: 22px;
  padding: 1rem;
  border: 1px solid rgba(19, 33, 44, 0.08);
  background: rgba(255, 255, 255, 0.72);
}

.insight-card p,
.insight-card span,
.account-row span,
.planner-row p,
.transaction-row p,
.category-card small {
  margin: 0;
}

.insight-card strong {
  font-size: 1.5rem;
}

.account-stack,
.lane-list,
.settings-list {
  display: grid;
  gap: 0.8rem;
  margin-top: 1rem;
}

.account-row,
.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.9rem 1rem;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.62);
}

.category-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.category-card {
  border-radius: 24px;
  padding: 1rem;
  border: 1px solid rgba(19, 33, 44, 0.08);
}

.category-card-top,
.lane-head,
.transaction-row,
.transaction-main,
.transaction-side,
.planner-row,
.planner-meta,
.composer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.category-card strong {
  display: block;
  margin: 0.8rem 0 0.75rem;
  font-size: 1.5rem;
}

.planner-list,
.transaction-table {
  display: grid;
  gap: 0.75rem;
}

.planner-row {
  border: 0;
  width: 100%;
  text-align: left;
  padding: 1rem;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.72);
}

.planner-row.done {
  opacity: 0.6;
}

.planner-meta {
  flex-direction: column;
  align-items: end;
}

.transaction-table {
  max-height: 720px;
  overflow: auto;
  padding-right: 0.25rem;
}

.transaction-row {
  padding: 0.9rem 0.95rem;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.62);
}

.transaction-main {
  justify-content: start;
}

.category-dot {
  width: 12px;
  height: 12px;
  border-radius: 999px;
  flex: 0 0 auto;
}

.kind-pill.expense {
  background: rgba(249, 115, 22, 0.14);
  color: #b45309;
}

.kind-pill.income {
  background: rgba(14, 165, 233, 0.14);
  color: #0f6b93;
}

.amount-expense {
  color: #b91c1c;
}

.amount-income {
  color: #0f766e;
}

.lane-row {
  border-radius: 22px;
  padding: 0.95rem;
  border: 1px solid rgba(19, 33, 44, 0.08);
  background: rgba(255, 255, 255, 0.66);
}

.flash-toast {
  position: fixed;
  right: 1.5rem;
  bottom: 1.5rem;
  z-index: 30;
  padding: 0.85rem 1.05rem;
  border-radius: 18px;
  background: rgba(17, 32, 43, 0.92);
  color: white;
  box-shadow: 0 18px 45px rgba(17, 32, 43, 0.35);
}

.composer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgba(14, 20, 27, 0.42);
  backdrop-filter: blur(10px);
}

.composer {
  width: min(880px, 100%);
  padding: 1.2rem;
}

.composer-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.field-wide {
  grid-column: 1 / -1;
}

@media (max-width: 1180px) {
  .expense-app {
    grid-template-columns: 1fr;
  }

  .stats-grid,
  .panel-grid,
  .panel-grid-wide,
  .hero-actions,
  .category-grid,
  .insight-grid,
  .composer-grid {
    grid-template-columns: 1fr;
  }

  .hero {
    align-items: start;
    flex-direction: column;
  }
}

@media (max-width: 720px) {
  .expense-app {
    padding: 0.85rem;
  }

  .brand-card h1,
  .hero h2 {
    font-size: 1.7rem;
  }

  .transaction-row,
  .transaction-side,
  .planner-row,
  .category-card-top,
  .lane-head,
  .hero-actions {
    align-items: start;
    flex-direction: column;
  }

  .transaction-side,
  .planner-meta {
    align-items: start;
  }
}
`;

const rootElement = document.getElementById("root");

if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
