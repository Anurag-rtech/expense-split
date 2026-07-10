// Splits an amount equally among member IDs, distributing rounding
// remainder (in paise) to the first few members so totals reconcile exactly.
export function splitEqual(amount, memberIds) {
  const n = memberIds.length;
  if (n === 0) return [];

  const baseShare = Math.floor((amount * 100) / n) / 100;
  const totalBase = baseShare * n;
  let remainder = Math.round((amount - totalBase) * 100); // in paise

  return memberIds.map((userId) => {
    let share = baseShare;
    if (remainder > 0) {
      share += 0.01;
      remainder -= 1;
    }
    return { userId, shareAmount: Math.round(share * 100) / 100 };
  });
}

// exactShares: [{ userId, amount }]. Validates the sum matches total.
export function splitExact(amount, exactShares) {
  const sum = exactShares.reduce((s, e) => s + Number(e.amount || 0), 0);
  const valid = Math.abs(sum - amount) < 0.01;
  return {
    valid,
    shares: exactShares.map((e) => ({
      userId: e.userId,
      shareAmount: Math.round(Number(e.amount) * 100) / 100,
    })),
  };
}

// percentShares: [{ userId, percent }]. Percentages should sum to 100.
export function splitByPercentage(amount, percentShares) {
  const sumPct = percentShares.reduce((s, e) => s + Number(e.percent || 0), 0);
  const valid = Math.abs(sumPct - 100) < 0.01;
  const shares = percentShares.map((e) => ({
    userId: e.userId,
    shareAmount: Math.round(((amount * Number(e.percent)) / 100) * 100) / 100,
  }));
  return { valid, shares };
}

// Computes net balance per user within a group from expenses + shares + settlements.
// Positive balance = group owes this user. Negative = this user owes the group.
export function computeGroupBalances({ expenses, shares, settlements, members }) {
  const balance = {};
  members.forEach((m) => (balance[m.user_id] = 0));

  expenses.forEach((exp) => {
    balance[exp.paid_by] = (balance[exp.paid_by] || 0) + Number(exp.amount);
  });

  shares.forEach((s) => {
    balance[s.user_id] = (balance[s.user_id] || 0) - Number(s.share_amount);
  });

  settlements.forEach((s) => {
    balance[s.paid_by] = (balance[s.paid_by] || 0) + Number(s.amount);
    balance[s.paid_to] = (balance[s.paid_to] || 0) - Number(s.amount);
  });

  Object.keys(balance).forEach((k) => {
    balance[k] = Math.round(balance[k] * 100) / 100;
  });

  return balance;
}

// Simplifies a balance map into a minimal list of "who pays whom" transactions.
export function simplifyDebts(balanceMap) {
  const creditors = [];
  const debtors = [];

  Object.entries(balanceMap).forEach(([userId, amount]) => {
    if (amount > 0.01) creditors.push({ userId, amount });
    else if (amount < -0.01) debtors.push({ userId, amount: -amount });
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settled = Math.min(debtor.amount, creditor.amount);

    transactions.push({
      from: debtor.userId,
      to: creditor.userId,
      amount: Math.round(settled * 100) / 100,
    });

    debtor.amount -= settled;
    creditor.amount -= settled;

    if (debtor.amount < 0.01) i += 1;
    if (creditor.amount < 0.01) j += 1;
  }

  return transactions;
}
