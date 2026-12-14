"use client";

import { useEffect, useRef, useState } from "react";
import {
  AREAS,
  ITEMS,
  createRationDesk,
  maskCnic,
  type Area,
  type Item,
  type RationDesk,
  type Status,
} from "../lib/ration-desk";

const STORAGE_KEY = "ration-desk-data";

type StoredFamilyView = {
  name: string;
  cnic: string;
  phone: string;
  area: Area;
  members: number;
  income: number;
  status: Status;
};

function isArea(value: unknown): value is Area {
  return typeof value === "string" && (AREAS as readonly string[]).includes(value);
}

function isStatus(value: unknown): value is Status {
  return value === "eligible" || value === "review" || value === "not_eligible";
}

function readFamilies(data: unknown): StoredFamilyView[] {
  if (typeof data !== "object" || data === null) return [];
  const families = (data as { families?: unknown }).families;
  if (!Array.isArray(families)) return [];

  const result: StoredFamilyView[] = [];
  for (const entry of families) {
    if (typeof entry !== "object" || entry === null) continue;
    const family = entry as Record<string, unknown>;
    if (typeof family.name !== "string") continue;
    if (typeof family.cnic !== "string") continue;
    if (typeof family.phone !== "string") continue;
    if (!isArea(family.area)) continue;
    if (typeof family.members !== "number" || !Number.isInteger(family.members)) continue;
    if (typeof family.income !== "number" || !Number.isInteger(family.income)) continue;
    if (!isStatus(family.status)) continue;
    result.push({
      name: family.name,
      cnic: family.cnic,
      phone: family.phone,
      area: family.area,
      members: family.members,
      income: family.income,
      status: family.status,
    });
  }
  return result;
}

function statusLabel(status: Status): string {
  if (status === "eligible") return "Eligible";
  if (status === "review") return "Review";
  return "Not eligible";
}

function itemLabel(item: Item): string {
  return item.charAt(0).toUpperCase() + item.slice(1);
}

const EMPTY_FAMILY_FORM = {
  name: "",
  cnic: "",
  phone: "",
  area: "" as "" | Area,
  members: "",
  income: "",
};

const EMPTY_STOCK_FORM = {
  item: "" as "" | Item,
  quantity: "",
};

const EMPTY_DISTRIBUTION_FORM = {
  cnic: "",
  date: "",
};

export default function Home() {
  const deskRef = useRef<RationDesk>(createRationDesk());
  const [families, setFamilies] = useState<StoredFamilyView[]>([]);
  const [stock, setStock] = useState<Record<Item, number>>({
    flour: 0,
    rice: 0,
    sugar: 0,
    oil: 0,
    daal: 0,
  });
  const [lowStockItems, setLowStockItems] = useState<Item[]>([]);
  const [form, setForm] = useState(EMPTY_FAMILY_FORM);
  const [stockForm, setStockForm] = useState(EMPTY_STOCK_FORM);
  const [distributionForm, setDistributionForm] = useState(EMPTY_DISTRIBUTION_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [stockError, setStockError] = useState("");
  const [stockSuccess, setStockSuccess] = useState("");
  const [distributionError, setDistributionError] = useState("");
  const [distributionSuccess, setDistributionSuccess] = useState("");
  const [loadMessage, setLoadMessage] = useState("");

  function refreshFromDesk() {
    setFamilies(readFamilies(deskRef.current.getData()));
    setStock(deskRef.current.getStock());
    setLowStockItems(deskRef.current.getLowStockItems());
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        deskRef.current = createRationDesk();
        refreshFromDesk();
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      deskRef.current = createRationDesk(parsed);
      refreshFromDesk();
    } catch {
      deskRef.current = createRationDesk();
      refreshFromDesk();
      setLoadMessage("Saved data could not be loaded. Starting fresh.");
    }
  }, []);

  function saveDesk() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(deskRef.current.getData()));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const members = form.members === "" ? Number.NaN : Number(form.members);
    const income = form.income === "" ? Number.NaN : Number(form.income);

    const result = deskRef.current.registerFamily({
      name: form.name,
      cnic: form.cnic,
      phone: form.phone,
      area: form.area,
      members,
      income,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    saveDesk();
    refreshFromDesk();
    setSuccess(`Family registered. Status: ${statusLabel(result.status)}.`);
    setForm(EMPTY_FAMILY_FORM);
  }

  function handleStockSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStockError("");
    setStockSuccess("");

    const quantity = stockForm.quantity === "" ? Number.NaN : Number(stockForm.quantity);
    const result = deskRef.current.addStock(stockForm.item, quantity);

    if (!result.ok) {
      setStockError(result.error);
      return;
    }

    saveDesk();
    refreshFromDesk();
    setStockSuccess(`${itemLabel(stockForm.item as Item)} stock added.`);
    setStockForm(EMPTY_STOCK_FORM);
  }

  function handleDistributionSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDistributionError("");
    setDistributionSuccess("");

    const result = deskRef.current.distribute(distributionForm.cnic, distributionForm.date);

    if (!result.ok) {
      setDistributionError(result.error);
      return;
    }

    saveDesk();
    refreshFromDesk();
    const pkg = ITEMS.map((item) => `${itemLabel(item)} ${result.package[item]}`).join(", ");
    setDistributionSuccess(`Distribution recorded. Slip: ${result.slip}. Package: ${pkg}.`);
    setDistributionForm(EMPTY_DISTRIBUTION_FORM);
  }

  return (
    <main>
      <header className="page-header">
        <p className="eyebrow">Welfare Desk</p>
        <h1>Ration Desk</h1>
        <p className="subtitle">
          Register families, manage stock, and record monthly ration distribution.
        </p>
      </header>

      {loadMessage ? <p className="notice notice-warning">{loadMessage}</p> : null}

      <section className="card">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Feature 1</p>
            <h2>Register family</h2>
          </div>
          <p className="section-note">CNIC is always shown masked.</p>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Head of family name
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ayesha Khan"
              autoComplete="off"
            />
          </label>

          <label>
            CNIC
            <input
              type="text"
              value={form.cnic}
              onChange={(e) => setForm({ ...form, cnic: e.target.value })}
              placeholder="42101-1234567-1"
              autoComplete="off"
            />
          </label>

          <label>
            Phone
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="03001234567"
              autoComplete="off"
            />
          </label>

          <label>
            Area
            <select
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value as "" | Area })}
            >
              <option value="">Select area</option>
              {AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </label>

          <label>
            Family members
            <input
              type="number"
              min="1"
              max="20"
              step="1"
              value={form.members}
              onChange={(e) => setForm({ ...form, members: e.target.value })}
              placeholder="4"
            />
          </label>

          <label>
            Monthly income (rupees)
            <input
              type="number"
              min="0"
              step="1"
              value={form.income}
              onChange={(e) => setForm({ ...form, income: e.target.value })}
              placeholder="32000"
            />
          </label>

          <div className="form-actions">
            <button type="submit">Register family</button>
          </div>
        </form>

        {error ? <p className="notice notice-error" role="alert">{error}</p> : null}
        {success ? <p className="notice notice-success">{success}</p> : null}
      </section>

      <section className="card">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Feature 2</p>
            <h2>Stock</h2>
          </div>
          <p className="section-note">Low means below a Large package amount.</p>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Quantity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((item) => {
                const isLow = lowStockItems.includes(item);
                return (
                  <tr key={item}>
                    <td>{itemLabel(item)}</td>
                    <td>{stock[item]}</td>
                    <td>
                      <span className={`status ${isLow ? "status-low" : "status-ok"}`}>
                        {isLow ? "Low stock" : "OK"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <form className="form-grid stock-form" onSubmit={handleStockSubmit}>
          <label>
            Item
            <select
              value={stockForm.item}
              onChange={(e) => setStockForm({ ...stockForm, item: e.target.value as "" | Item })}
            >
              <option value="">Select item</option>
              {ITEMS.map((item) => (
                <option key={item} value={item}>
                  {itemLabel(item)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Quantity to add
            <input
              type="number"
              min="1"
              step="1"
              value={stockForm.quantity}
              onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })}
              placeholder="10"
            />
          </label>

          <div className="form-actions">
            <button type="submit">Add stock</button>
          </div>
        </form>

        {stockError ? <p className="notice notice-error" role="alert">{stockError}</p> : null}
        {stockSuccess ? <p className="notice notice-success">{stockSuccess}</p> : null}
      </section>

      <section className="card">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Feature 3</p>
            <h2>Distribution</h2>
          </div>
          <p className="section-note">Eligible families can receive ration once per month.</p>
        </div>

        <form className="form-grid" onSubmit={handleDistributionSubmit}>
          <label>
            Family CNIC
            <input
              type="text"
              value={distributionForm.cnic}
              onChange={(e) => setDistributionForm({ ...distributionForm, cnic: e.target.value })}
              placeholder="42101-1234567-1"
              autoComplete="off"
            />
          </label>

          <label>
            Distribution date
            <input
              type="date"
              value={distributionForm.date}
              onChange={(e) => setDistributionForm({ ...distributionForm, date: e.target.value })}
            />
          </label>

          <div className="form-actions">
            <button type="submit">Distribute ration</button>
          </div>
        </form>

        {distributionError ? <p className="notice notice-error" role="alert">{distributionError}</p> : null}
        {distributionSuccess ? <p className="notice notice-success">{distributionSuccess}</p> : null}
      </section>

      <section className="card">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Records</p>
            <h2>Registered families</h2>
          </div>
          <p className="section-note">{families.length} total</p>
        </div>

        {families.length === 0 ? (
          <p className="empty">No families registered yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>CNIC</th>
                  <th>Area</th>
                  <th>Members</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {families.map((family) => (
                  <tr key={family.cnic}>
                    <td>{family.name}</td>
                    <td>{maskCnic(family.cnic)}</td>
                    <td>{family.area}</td>
                    <td>{family.members}</td>
                    <td>
                      <span className={`status status-${family.status}`}>
                        {statusLabel(family.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
